import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Floating customer-chat widget backed by Rohan's Botpress bot.
 *
 * The bot is loaded from Botpress' hosted shareable page, so nothing about the
 * conversation lives in this app: no keys, no message history. The iframe is
 * only created once the visitor opens the widget, so it never slows the first
 * paint, and it is hidden from print/PDF output.
 */
const BOTPRESS_URL =
  'https://cdn.botpress.cloud/webchat/v3.7/shareable.html?configUrl=https://files.bpcontent.cloud/2026/12/14/03/20261214033940-XL1TA68A.json';

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [started, setStarted] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const launcherRef = useRef<HTMLButtonElement | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    launcherRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  return (
    <div className="print:hidden">
      {open && (
        <section
          id="resumecraft-chat-panel"
          aria-label="Chat with ResumeCraft"
          className="fixed inset-x-3 bottom-3 top-16 z-50 flex flex-col overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-lift sm:inset-x-auto sm:right-5 sm:top-auto sm:bottom-24 sm:h-[600px] sm:max-h-[calc(100vh-8rem)] sm:w-[380px]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-navy-100 bg-navy-900 px-4 py-3 text-white">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Chat with ResumeCraft</p>
              <p className="truncate text-xs text-navy-200">Ask about templates, plans or your resume</p>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label="Close chat"
              className="rounded-lg p-1.5 text-navy-100 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
            >
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </header>

          <div className="relative flex-1 bg-navy-50">
            {!loaded && (
              <div className="absolute inset-0 grid place-items-center text-sm text-navy-400">Opening chat…</div>
            )}
            {started && (
              <iframe
                title="ResumeCraft chat"
                src={BOTPRESS_URL}
                onLoad={() => setLoaded(true)}
                allow="clipboard-write; microphone"
                className="h-full w-full border-0"
              />
            )}
          </div>
        </section>
      )}

      <button
        ref={launcherRef}
        type="button"
        onClick={() => {
          setStarted(true);
          setOpen((value) => !value);
        }}
        aria-expanded={open}
        aria-controls={open ? 'resumecraft-chat-panel' : undefined}
        aria-label={open ? 'Close chat' : 'Open chat'}
        className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-lift transition hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 sm:right-5 sm:bottom-5"
      >
        {open ? (
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M17 9.5c0 3.6-3.1 6.5-7 6.5-.9 0-1.8-.2-2.6-.5L4 17l.9-2.7A6.2 6.2 0 013 9.5C3 5.9 6.1 3 10 3s7 2.9 7 6.5z"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </svg>
        )}
        <span className="hidden sm:inline">{open ? 'Close chat' : 'Chat with us'}</span>
      </button>
    </div>
  );
}
