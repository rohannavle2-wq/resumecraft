import nodemailer, { type Transporter } from 'nodemailer';
import { integrations } from '../env';

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!integrations.smtp) return null;
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT ?? 587) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/** Returns true when the message was handed to an SMTP server. */
export async function sendMail(mail: Mail): Promise<{ sent: boolean; reason?: string }> {
  const tx = getTransporter();
  if (!tx) return { sent: false, reason: 'SMTP not configured' };
  try {
    await tx.sendMail({
      from: process.env.SMTP_FROM ?? 'ResumeCraft <no-reply@resumecraft.app>',
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
    return { sent: true };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[resumecraft] mail send failed', (err as Error).message);
    return { sent: false, reason: (err as Error).message };
  }
}
