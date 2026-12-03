import type { PrismaClient } from '@prisma/client';
import { env } from '../config/env';
import {
  defaultEmailSender,
  EmailDeliveryError,
  escapeHtml,
  type EmailSender,
} from '../services/email.service';

const POLL_INTERVAL_MS = 15_000;
const BATCH_SIZE = 20;
/** Never pick up a stale backlog (e.g. after email was disabled for a while). */
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

interface PendingEmailNotification {
  id: string;
  title: string;
  body: string;
  dataJson: unknown;
  recipientUser: { email: string | null; fullName: string | null };
}

/** Notifications may carry `dataJson.actionPath` (an in-app path) and `actionLabel` for the email button. */
function resolveAction(dataJson: unknown): { url: string; label: string } {
  const baseUrl = env.WEB_BASE_URL.replace(/\/$/, '');
  const data = (dataJson && typeof dataJson === 'object' ? dataJson : {}) as Record<string, unknown>;
  const path = typeof data.actionPath === 'string' && data.actionPath.startsWith('/') ? data.actionPath : '/login';
  const label = typeof data.actionLabel === 'string' && data.actionLabel ? data.actionLabel : 'Open Wedora';
  return { url: `${baseUrl}${path}`, label };
}

function renderNotificationEmail(notification: PendingEmailNotification) {
  const { url: actionUrl, label: actionLabel } = resolveAction(notification.dataJson);
  const greeting = notification.recipientUser.fullName ? `Hello ${notification.recipientUser.fullName},` : 'Hello,';

  const htmlContent = `
    <div style="font-family:Arial,sans-serif;color:#28231F;background:#FAF7F2;padding:24px">
      <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:12px;padding:32px">
        <h2 style="margin:0 0 16px;color:#7D263D">${escapeHtml(notification.title)}</h2>
        <p style="margin:0 0 12px">${escapeHtml(greeting)}</p>
        <p style="margin:0 0 24px;white-space:pre-wrap">${escapeHtml(notification.body)}</p>
        <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#9B6B43;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600">${escapeHtml(actionLabel)}</a>
        <p style="margin:24px 0 0;font-size:12px;color:#8a7f74">If you weren't expecting this email, you can ignore it.</p>
      </div>
    </div>
  `;

  const textContent = `${greeting}\n\n${notification.body}\n\n${actionLabel}: ${actionUrl}`;

  return { htmlContent, textContent };
}

/**
 * Delivers Notification rows with channel EMAIL that have not been sent yet.
 * Each row is claimed by setting sentAt before sending, so concurrent API instances never double-send.
 * Transient failures (network, 429, 5xx) release the claim for a retry on the next tick.
 */
export async function dispatchPendingEmailNotifications(
  db: PrismaClient,
  sendEmail: EmailSender = defaultEmailSender,
): Promise<number> {
  const pending = await db.notification.findMany({
    where: {
      channel: 'EMAIL',
      sentAt: null,
      createdAt: { gte: new Date(Date.now() - MAX_AGE_MS) },
    },
    orderBy: { createdAt: 'asc' },
    take: BATCH_SIZE,
    select: {
      id: true,
      title: true,
      body: true,
      dataJson: true,
      recipientUser: { select: { email: true, fullName: true } },
    },
  });

  let sent = 0;
  for (const notification of pending) {
    const claimedAt = new Date();
    const claim = await db.notification.updateMany({
      where: { id: notification.id, sentAt: null },
      data: { sentAt: claimedAt },
    });
    if (claim.count === 0) continue;

    const recipientEmail = notification.recipientUser.email;
    if (!recipientEmail) {
      console.warn(`[email] Notification ${notification.id} has no recipient email; skipping`);
      continue;
    }

    try {
      await sendEmail({
        to: { email: recipientEmail, name: notification.recipientUser.fullName ?? undefined },
        subject: notification.title,
        ...renderNotificationEmail(notification),
      });
      sent += 1;
    } catch (error) {
      const retryable = !(error instanceof EmailDeliveryError) || error.retryable;
      console.error(
        `[email] Failed to send notification ${notification.id} (${retryable ? 'will retry' : 'giving up'}):`,
        (error as Error).message,
      );
      if (retryable) {
        await db.notification.updateMany({
          where: { id: notification.id, sentAt: claimedAt },
          data: { sentAt: null },
        });
      }
    }
  }

  return sent;
}

export function startEmailNotificationWorker(db: PrismaClient): () => void {
  let running = false;

  const tick = async (): Promise<void> => {
    if (running) return;
    running = true;
    try {
      await dispatchPendingEmailNotifications(db);
    } catch (error) {
      console.error('[email] Notification dispatch tick failed:', error);
    } finally {
      running = false;
    }
  };

  void tick();
  const timer = setInterval(() => void tick(), POLL_INTERVAL_MS);
  timer.unref();

  return () => clearInterval(timer);
}
