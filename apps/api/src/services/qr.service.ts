import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { env } from '../config/env';

/**
 * Generates a 256-bit cryptographically random URL-safe invitation token.
 */
export function generateInvitationToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function buildInvitationJoinUrl(token: string): string {
  const base = env.WEB_BASE_URL.replace(/\/+$/, '');
  return `${base}/join/${token}`;
}

export async function generateQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: 'svg',
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 320,
    color: {
      dark: '#28231F',
      light: '#FAF7F2',
    },
  });
}

export async function generateQrPngBuffer(url: string): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    type: 'png',
    errorCorrectionLevel: 'H',
    margin: 2,
    width: 640,
    color: {
      dark: '#28231F',
      light: '#FAF7F2',
    },
  });
}
