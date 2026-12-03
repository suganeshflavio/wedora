import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { dispatchPendingEmailNotifications } from '../src/jobs/email-notifications.job';
import { EmailDeliveryError, type EmailMessage } from '../src/services/email.service';

interface Row {
  id: string;
  title: string;
  body: string;
  dataJson: unknown;
  sentAt: Date | null;
  recipientUser: { email: string | null; fullName: string | null };
}

function fakeDb(rows: Row[]) {
  const db = {
    notification: {
      findMany: vi.fn(async () => rows.filter((r) => r.sentAt === null)),
      updateMany: vi.fn(
        async ({ where, data }: { where: { id: string; sentAt: Date | null }; data: { sentAt: Date | null } }) => {
          const row = rows.find(
            (r) => r.id === where.id && (r.sentAt?.getTime() ?? null) === (where.sentAt?.getTime() ?? null),
          );
          if (!row) return { count: 0 };
          row.sentAt = data.sentAt;
          return { count: 1 };
        },
      ),
    },
  };
  return db as unknown as PrismaClient;
}

const row = (id: string, overrides: Partial<Row> = {}): Row => ({
  id,
  title: `Title ${id}`,
  body: `Body ${id}`,
  dataJson: null,
  sentAt: null,
  recipientUser: { email: `${id}@example.com`, fullName: 'Asha <Rao>' },
  ...overrides,
});

describe('email notification worker', () => {
  it('sends pending EMAIL notifications once, with escaped HTML and the action link', async () => {
    const rows = [row('a', { dataJson: { actionPath: '/guest/receipt/1', actionLabel: 'View receipt' } }), row('b')];
    const db = fakeDb(rows);
    const sent: EmailMessage[] = [];
    const sender = vi.fn(async (message: EmailMessage) => {
      sent.push(message);
    });

    expect(await dispatchPendingEmailNotifications(db, sender)).toBe(2);
    expect(rows.every((r) => r.sentAt instanceof Date)).toBe(true);
    expect(sent[0].to.email).toBe('a@example.com');
    expect(sent[0].htmlContent).toContain('Asha &lt;Rao&gt;');
    expect(sent[0].htmlContent).toContain('/guest/receipt/1');
    expect(sent[0].htmlContent).toContain('View receipt');
    expect(sent[1].htmlContent).toContain('/login');

    // Second tick finds nothing new
    expect(await dispatchPendingEmailNotifications(db, sender)).toBe(0);
    expect(sender).toHaveBeenCalledTimes(2);
  });

  it('releases the claim on transient failures and keeps it on permanent ones', async () => {
    const rows = [row('transient'), row('permanent')];
    const db = fakeDb(rows);
    const sender = vi.fn(async (message: EmailMessage) => {
      throw new EmailDeliveryError('boom', message.to.email.startsWith('transient'));
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(await dispatchPendingEmailNotifications(db, sender)).toBe(0);
    expect(rows.find((r) => r.id === 'transient')!.sentAt).toBeNull();
    expect(rows.find((r) => r.id === 'permanent')!.sentAt).toBeInstanceOf(Date);
  });

  it('skips recipients without an email address', async () => {
    const rows = [row('noemail', { recipientUser: { email: null, fullName: null } })];
    const sender = vi.fn();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    expect(await dispatchPendingEmailNotifications(fakeDb(rows), sender)).toBe(0);
    expect(sender).not.toHaveBeenCalled();
  });
});
