import { ApiError } from '../lib/http';
import { integrationHints } from '../env';

export interface AiRequest {
  system: string;
  user: string;
  json?: boolean;
  temperature?: number;
  maxTokens?: number;
}

export interface AiResult {
  text: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
}

function provider(): 'openai' | 'gemini' | null {
  if (process.env.OPENAI_API_KEY) return 'openai';
  if (process.env.GEMINI_API_KEY) return 'gemini';
  return null;
}

export function aiConfigured(): boolean {
  return provider() !== null;
}

export function aiProviderName(): string | null {
  return provider();
}

export function aiNotConfigured(): ApiError {
  return new ApiError(503, 'AI_NOT_CONFIGURED', 'AI features are not connected on this deployment.', {
    hint: integrationHints.ai,
  });
}

async function callOpenai(req: AiRequest): Promise<AiResult> {
  const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: req.system },
        { role: 'user', content: req.user },
      ],
      temperature: req.temperature ?? 0.4,
      max_tokens: req.maxTokens ?? 900,
      ...(req.json ? { response_format: { type: 'json_object' } } : {}),
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new ApiError(502, 'AI_PROVIDER_ERROR', 'The AI provider rejected the request.', {
      status: res.status,
      detail: detail.slice(0, 400),
    });
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  return {
    text: data.choices?.[0]?.message?.content?.trim() ?? '',
    model,
    tokensIn: data.usage?.prompt_tokens ?? 0,
    tokensOut: data.usage?.completion_tokens ?? 0,
  };
}

async function callGemini(req: AiRequest): Promise<AiResult> {
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const key = process.env.GEMINI_API_KEY;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: 'user', parts: [{ text: req.user }] }],
        generationConfig: {
          temperature: req.temperature ?? 0.4,
          maxOutputTokens: req.maxTokens ?? 900,
          ...(req.json ? { responseMimeType: 'application/json' } : {}),
        },
      }),
    },
  );
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new ApiError(502, 'AI_PROVIDER_ERROR', 'The AI provider rejected the request.', {
      status: res.status,
      detail: detail.slice(0, 400),
    });
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  return {
    text: text.trim(),
    model,
    tokensIn: data.usageMetadata?.promptTokenCount ?? 0,
    tokensOut: data.usageMetadata?.candidatesTokenCount ?? 0,
  };
}

export async function complete(req: AiRequest): Promise<AiResult> {
  const p = provider();
  if (!p) throw aiNotConfigured();
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new ApiError(504, 'AI_TIMEOUT', 'The AI provider took too long to answer. Try again.')), 45_000),
  );
  const call = p === 'openai' ? callOpenai(req) : callGemini(req);
  return Promise.race([call, timeout]);
}
