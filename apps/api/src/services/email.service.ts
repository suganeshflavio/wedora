import { env } from '../config/env';

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

export interface EmailMessage {
  to: { email: string; name?: string | null };
  subject: string;
  htmlContent: string;
  textContent?: string;
  replyTo?: { email: string; name?: string };
}

export class EmailDeliveryError extends Error {
  constructor(
    message: string,
    /** false for 4xx responses (bad recipient, invalid payload) that will never succeed on retry */
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = 'EmailDeliveryError';
  }
}

export type EmailSender = (message: EmailMessage) => Promise<void>;

export function isEmailDeliveryConfigured(): boolean {
  return Boolean(env.BREVO_API_KEY && env.BREVO_SENDER_EMAIL);
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Sends a transactional email through Brevo's HTTP API (same integration as the Appster site).
 * Without BREVO_API_KEY / BREVO_SENDER_EMAIL it logs the message instead, mirroring the CONSOLE OTP provider.
 */
export const defaultEmailSender: EmailSender = async (message) => {
  if (!isEmailDeliveryConfigured()) {
    console.info(
      `[email:console] To: ${message.to.email} | Subject: ${message.subject}\n${message.textContent ?? ''}`,
    );
    return;
  }

  let response: Response;
  try {
    response = await fetch(BREVO_ENDPOINT, {
      method: 'POST',
      headers: {
        'api-key': env.BREVO_API_KEY as string,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: env.BREVO_SENDER_NAME, email: env.BREVO_SENDER_EMAIL },
        to: [message.to.name ? { email: message.to.email, name: message.to.name } : { email: message.to.email }],
        ...(message.replyTo ? { replyTo: message.replyTo } : {}),
        subject: message.subject,
        htmlContent: message.htmlContent,
        ...(message.textContent ? { textContent: message.textContent } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    throw new EmailDeliveryError(`Brevo request failed: ${(error as Error).message}`, true);
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new EmailDeliveryError(
      `Brevo responded ${response.status}: ${detail.slice(0, 300)}`,
      response.status === 429 || response.status >= 500,
    );
  }
};
