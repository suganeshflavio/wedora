import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { PaymentGateway } from '@wedora/shared-types';
import { env } from '../config/env';
import { AppError } from '../utils/app-error';

export interface CreateGatewayOrderInput {
  amountPaise: number;
  currency: 'INR';
  receiptReference: string;
  contributionId: string;
  eventId: string;
  organisationId: string;
  giftGoalId: string;
  beneficiaryAccountId: string | null;
  netBeneficiaryPaise: number;
  platformFeePaise: number;
}

export interface CreateGatewayOrderResult {
  gateway: PaymentGateway;
  gatewayMode: 'SANDBOX' | 'LIVE_API';
  keyId: string;
  gatewayOrderId: string;
  gatewayTransferId: string | null;
  rawOrderPayload: Record<string, unknown>;
}

export interface CreateGatewayRefundInput {
  gateway: PaymentGateway;
  gatewayPaymentId: string;
  amountPaise: number;
  reason: string;
  contributionId: string;
}

export interface CreateGatewayRefundResult {
  gatewayRefundId: string;
  status: 'pending' | 'processed';
  rawRefundPayload: Record<string, unknown>;
}

export interface ParsedWebhookEvent {
  gateway: PaymentGateway;
  gatewayEventId: string;
  eventType:
    | 'payment.captured'
    | 'payment.failed'
    | 'refund.processed'
    | 'refund.failed'
    | 'ignored';
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  gatewayRefundId: string | null;
  gatewayTransferId: string | null;
  amountPaise: number | null;
  refundAmountPaise: number | null;
  gatewayFeePaise: number;
  failureCode: string | null;
  failureReason: string | null;
  rawPayload: Record<string, unknown>;
}

function timingSafeHexEquals(expectedHex: string, actualHex: string): boolean {
  const normalizedExpected = expectedHex.trim().toLowerCase();
  const normalizedActual = actualHex.trim().toLowerCase();
  if (
    normalizedExpected.length === 0 ||
    normalizedExpected.length !== normalizedActual.length
  ) {
    return false;
  }
  return timingSafeEqual(
    Buffer.from(normalizedExpected, 'utf8'),
    Buffer.from(normalizedActual, 'utf8'),
  );
}

function timingSafeBase64Equals(expectedB64: string, actualB64: string): boolean {
  const normalizedExpected = expectedB64.trim();
  const normalizedActual = actualB64.trim();
  if (
    normalizedExpected.length === 0 ||
    normalizedExpected.length !== normalizedActual.length
  ) {
    return false;
  }
  return timingSafeEqual(
    Buffer.from(normalizedExpected, 'utf8'),
    Buffer.from(normalizedActual, 'utf8'),
  );
}

export interface PaymentGatewayAdapter {
  readonly provider: PaymentGateway;
  readonly mode: 'SANDBOX' | 'LIVE_API';
  getClientKeyId(gateway: PaymentGateway): string;
  createOrder(input: CreateGatewayOrderInput): Promise<CreateGatewayOrderResult>;
  verifyCheckoutSignature(params: {
    gateway: PaymentGateway;
    gatewayOrderId: string;
    gatewayPaymentId: string;
    gatewaySignature: string;
  }): boolean;
  verifyWebhookSignature(params: {
    gateway: PaymentGateway;
    rawBody: Buffer;
    signatureHeader: string | undefined;
    timestampHeader?: string | undefined;
  }): boolean;
  parseWebhookPayload(
    gateway: PaymentGateway,
    payload: Record<string, unknown>,
  ): ParsedWebhookEvent;
  createRefund(input: CreateGatewayRefundInput): Promise<CreateGatewayRefundResult>;
  signSandboxCheckout(params: {
    gateway: PaymentGateway;
    gatewayOrderId: string;
    gatewayPaymentId: string;
  }): string;
  signSandboxWebhook(params: {
    gateway: PaymentGateway;
    rawBody: Buffer;
    timestamp?: string;
  }): string;
}

export class ConfigurablePaymentGatewayAdapter implements PaymentGatewayAdapter {
  public readonly provider: PaymentGateway;
  public readonly mode: 'SANDBOX' | 'LIVE_API';

  constructor(
    provider: PaymentGateway = env.PAYMENT_GATEWAY_PROVIDER,
    mode: 'SANDBOX' | 'LIVE_API' = env.PAYMENT_GATEWAY_MODE,
  ) {
    this.provider = provider;
    this.mode = mode;
  }

  getClientKeyId(gateway: PaymentGateway): string {
    return gateway === 'RAZORPAY' ? env.RAZORPAY_KEY_ID : env.CASHFREE_APP_ID;
  }

  async createOrder(
    input: CreateGatewayOrderInput,
  ): Promise<CreateGatewayOrderResult> {
    if (!Number.isInteger(input.amountPaise) || input.amountPaise < 100) {
      throw new AppError(400, 'INVALID_AMOUNT_PAISE', 'Amount must be integer paise >= 100');
    }

    if (this.provider === 'CASHFREE') {
      return this.createCashfreeOrder(input);
    }

    return this.createRazorpayOrder(input);
  }

  private async createRazorpayOrder(
    input: CreateGatewayOrderInput,
  ): Promise<CreateGatewayOrderResult> {
    if (this.mode === 'LIVE_API') {
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
        throw new AppError(
          503,
          'PAYMENT_GATEWAY_MISCONFIGURED',
          'Razorpay credentials are not configured for live API calls',
        );
      }

      const authHeader = Buffer.from(
        `${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`,
      ).toString('base64');

      const requestBody: Record<string, unknown> = {
        amount: input.amountPaise,
        currency: input.currency,
        receipt: input.receiptReference,
        notes: {
          contributionId: input.contributionId,
          eventId: input.eventId,
          organisationId: input.organisationId,
          giftGoalId: input.giftGoalId,
          settlementModel: 'DIRECT_BENEFICIARY_SPLIT',
        },
        ...(input.beneficiaryAccountId
          ? {
              transfers: [
                {
                  account: input.beneficiaryAccountId,
                  amount: input.netBeneficiaryPaise,
                  currency: input.currency,
                  on_hold: false,
                  notes: {
                    contributionId: input.contributionId,
                    platformFeePaise: String(input.platformFeePaise),
                  },
                },
              ],
            }
          : {}),
      };

      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new AppError(
          502,
          'PAYMENT_GATEWAY_ERROR',
          `Razorpay order creation failed (${res.status}): ${text.slice(0, 180)}`,
        );
      }

      const orderJson = (await res.json()) as Record<string, unknown>;
      const orderId = String(orderJson.id ?? '');
      if (!orderId) {
        throw new AppError(502, 'PAYMENT_GATEWAY_ERROR', 'Razorpay returned empty order id');
      }

      const transfers = Array.isArray(orderJson.transfers)
        ? (orderJson.transfers as Array<Record<string, unknown>>)
        : [];
      const transferId = transfers[0]?.id ? String(transfers[0].id) : null;

      return {
        gateway: 'RAZORPAY',
        gatewayMode: 'LIVE_API',
        keyId: env.RAZORPAY_KEY_ID,
        gatewayOrderId: orderId,
        gatewayTransferId: transferId,
        rawOrderPayload: orderJson,
      };
    }

    const gatewayOrderId = `order_sbx_${randomBytes(9).toString('hex')}`;
    const gatewayTransferId = input.beneficiaryAccountId
      ? `trf_sbx_${randomBytes(8).toString('hex')}`
      : null;

    const rawOrderPayload: Record<string, unknown> = {
      id: gatewayOrderId,
      entity: 'order',
      sandbox: true,
      amount: input.amountPaise,
      currency: input.currency,
      receipt: input.receiptReference,
      status: 'created',
      settlementModel: 'DIRECT_BENEFICIARY_SPLIT',
      transfers: input.beneficiaryAccountId
        ? [
            {
              id: gatewayTransferId,
              account: input.beneficiaryAccountId,
              amount: input.netBeneficiaryPaise,
              currency: input.currency,
              on_hold: false,
            },
          ]
        : [],
    };

    return {
      gateway: 'RAZORPAY',
      gatewayMode: 'SANDBOX',
      keyId: env.RAZORPAY_KEY_ID,
      gatewayOrderId,
      gatewayTransferId,
      rawOrderPayload,
    };
  }

  private async createCashfreeOrder(
    input: CreateGatewayOrderInput,
  ): Promise<CreateGatewayOrderResult> {
    if (this.mode === 'LIVE_API') {
      if (!env.CASHFREE_APP_ID || !env.CASHFREE_SECRET_KEY) {
        throw new AppError(
          503,
          'PAYMENT_GATEWAY_MISCONFIGURED',
          'Cashfree credentials are not configured for live API calls',
        );
      }

      const orderAmountRupees = Number((input.amountPaise / 100).toFixed(2));
      const res = await fetch('https://sandbox.cashfree.com/pg/orders', {
        method: 'POST',
        headers: {
          'x-client-id': env.CASHFREE_APP_ID,
          'x-client-secret': env.CASHFREE_SECRET_KEY,
          'x-api-version': '2023-08-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          order_id: input.receiptReference,
          order_amount: orderAmountRupees,
          order_currency: input.currency,
          order_note: `Wedora Dreams contribution ${input.contributionId}`,
          ...(input.beneficiaryAccountId
            ? {
                order_splits: [
                  {
                    vendor_id: input.beneficiaryAccountId,
                    amount: Number((input.netBeneficiaryPaise / 100).toFixed(2)),
                  },
                ],
              }
            : {}),
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new AppError(
          502,
          'PAYMENT_GATEWAY_ERROR',
          `Cashfree order creation failed (${res.status}): ${text.slice(0, 180)}`,
        );
      }

      const cfJson = (await res.json()) as Record<string, unknown>;
      const orderId = String(cfJson.order_id ?? cfJson.cf_order_id ?? '');
      return {
        gateway: 'CASHFREE',
        gatewayMode: 'LIVE_API',
        keyId: env.CASHFREE_APP_ID,
        gatewayOrderId: orderId,
        gatewayTransferId: input.beneficiaryAccountId ? `split_${orderId}` : null,
        rawOrderPayload: cfJson,
      };
    }

    const gatewayOrderId = `cf_order_sbx_${randomBytes(8).toString('hex')}`;
    const gatewayTransferId = input.beneficiaryAccountId
      ? `cf_split_sbx_${randomBytes(7).toString('hex')}`
      : null;

    return {
      gateway: 'CASHFREE',
      gatewayMode: 'SANDBOX',
      keyId: env.CASHFREE_APP_ID,
      gatewayOrderId,
      gatewayTransferId,
      rawOrderPayload: {
        order_id: gatewayOrderId,
        sandbox: true,
        order_amount_paise: input.amountPaise,
        order_currency: input.currency,
        settlementModel: 'DIRECT_BENEFICIARY_SPLIT',
        order_splits: input.beneficiaryAccountId
          ? [
              {
                vendor_id: input.beneficiaryAccountId,
                amount_paise: input.netBeneficiaryPaise,
              },
            ]
          : [],
      },
    };
  }

  verifyCheckoutSignature(params: {
    gateway: PaymentGateway;
    gatewayOrderId: string;
    gatewayPaymentId: string;
    gatewaySignature: string;
  }): boolean {
    if (params.gateway === 'CASHFREE') {
      if (!env.CASHFREE_SECRET_KEY) return false;
      const expected = createHmac('sha256', env.CASHFREE_SECRET_KEY)
        .update(`${params.gatewayOrderId}|${params.gatewayPaymentId}`)
        .digest('hex');
      return timingSafeHexEquals(expected, params.gatewaySignature);
    }

    if (!env.RAZORPAY_KEY_SECRET) return false;
    const expected = createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${params.gatewayOrderId}|${params.gatewayPaymentId}`)
      .digest('hex');
    return timingSafeHexEquals(expected, params.gatewaySignature);
  }

  verifyWebhookSignature(params: {
    gateway: PaymentGateway;
    rawBody: Buffer;
    signatureHeader: string | undefined;
    timestampHeader?: string | undefined;
  }): boolean {
    if (!params.signatureHeader) return false;

    if (params.gateway === 'CASHFREE') {
      if (!env.CASHFREE_WEBHOOK_SECRET) return false;
      const payloadToSign = `${params.timestampHeader ?? ''}${params.rawBody.toString('utf8')}`;
      const expectedBase64 = createHmac('sha256', env.CASHFREE_WEBHOOK_SECRET)
        .update(payloadToSign)
        .digest('base64');
      if (timingSafeBase64Equals(expectedBase64, params.signatureHeader)) {
        return true;
      }
      const expectedHex = createHmac('sha256', env.CASHFREE_WEBHOOK_SECRET)
        .update(params.rawBody)
        .digest('hex');
      return timingSafeHexEquals(expectedHex, params.signatureHeader);
    }

    if (!env.RAZORPAY_WEBHOOK_SECRET) return false;
    const expected = createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(params.rawBody)
      .digest('hex');
    return timingSafeHexEquals(expected, params.signatureHeader);
  }

  parseWebhookPayload(
    gateway: PaymentGateway,
    payload: Record<string, unknown>,
  ): ParsedWebhookEvent {
    if (gateway === 'CASHFREE') {
      const eventName = String(payload.type ?? payload.event ?? '');
      const data = (payload.data ?? {}) as Record<string, unknown>;
      const orderObj = (data.order ?? {}) as Record<string, unknown>;
      const paymentObj = (data.payment ?? {}) as Record<string, unknown>;
      const refundObj = (data.refund ?? {}) as Record<string, unknown>;
      const gatewayEventId = String(
        payload.event_id ??
          payload.id ??
          `${eventName}:${orderObj.order_id ?? 'unknown'}:${paymentObj.cf_payment_id ?? refundObj.cf_refund_id ?? '0'}`,
      );

      let normalizedType: ParsedWebhookEvent['eventType'] = 'ignored';
      if (eventName === 'PAYMENT_SUCCESS_WEBHOOK' || eventName === 'payment.captured') {
        normalizedType = 'payment.captured';
      } else if (eventName === 'PAYMENT_FAILED_WEBHOOK' || eventName === 'payment.failed') {
        normalizedType = 'payment.failed';
      } else if (eventName === 'REFUND_STATUS_WEBHOOK' || eventName === 'refund.processed') {
        const refundStatus = String(refundObj.refund_status ?? 'SUCCESS').toUpperCase();
        normalizedType = refundStatus === 'FAILED' ? 'refund.failed' : 'refund.processed';
      }

      const rawAmountRupees =
        typeof paymentObj.payment_amount === 'number' ? paymentObj.payment_amount : null;
      const rawAmountPaise =
        typeof paymentObj.amount_paise === 'number'
          ? paymentObj.amount_paise
          : rawAmountRupees !== null
            ? Math.round(rawAmountRupees * 100)
            : null;
      const rawRefundPaise =
        typeof refundObj.refund_amount_paise === 'number'
          ? refundObj.refund_amount_paise
          : typeof refundObj.refund_amount === 'number'
            ? Math.round(refundObj.refund_amount * 100)
            : null;

      return {
        gateway,
        gatewayEventId,
        eventType: normalizedType,
        gatewayOrderId: orderObj.order_id ? String(orderObj.order_id) : null,
        gatewayPaymentId: paymentObj.cf_payment_id ? String(paymentObj.cf_payment_id) : null,
        gatewayRefundId: refundObj.cf_refund_id ? String(refundObj.cf_refund_id) : null,
        gatewayTransferId: paymentObj.transfer_id ? String(paymentObj.transfer_id) : null,
        amountPaise: rawAmountPaise,
        refundAmountPaise: rawRefundPaise,
        gatewayFeePaise:
          typeof paymentObj.fee_paise === 'number' ? Math.max(0, Math.round(paymentObj.fee_paise)) : 0,
        failureCode: paymentObj.error_code ? String(paymentObj.error_code) : null,
        failureReason: paymentObj.error_description
          ? String(paymentObj.error_description)
          : null,
        rawPayload: payload,
      };
    }

    // Razorpay format (supports both x-razorpay-event-id / nested payload entities & concise sandbox format)
    const eventName = String(payload.event ?? '');
    const payloadWrap = (payload.payload ?? {}) as Record<string, unknown>;
    const paymentEntity = ((payloadWrap.payment as Record<string, unknown> | undefined)?.entity ??
      {}) as Record<string, unknown>;
    const orderEntity = ((payloadWrap.order as Record<string, unknown> | undefined)?.entity ??
      {}) as Record<string, unknown>;
    const refundEntity = ((payloadWrap.refund as Record<string, unknown> | undefined)?.entity ??
      {}) as Record<string, unknown>;

    let normalizedType: ParsedWebhookEvent['eventType'] = 'ignored';
    if (eventName === 'payment.captured' || eventName === 'order.paid') {
      normalizedType = 'payment.captured';
    } else if (eventName === 'payment.failed') {
      normalizedType = 'payment.failed';
    } else if (eventName === 'refund.processed' || eventName === 'refund.created') {
      normalizedType = 'refund.processed';
    } else if (eventName === 'refund.failed') {
      normalizedType = 'refund.failed';
    }

    const gatewayOrderId =
      paymentEntity.order_id ?? orderEntity.id ?? refundEntity.order_id ?? null;
    const gatewayPaymentId = paymentEntity.id ?? refundEntity.payment_id ?? null;
    const gatewayRefundId = refundEntity.id ?? null;
    const gatewayEventId = String(
      payload.id ??
        payload.event_id ??
        `${eventName}:${String(gatewayOrderId ?? 'ord')}:${String(gatewayPaymentId ?? gatewayRefundId ?? '0')}`,
    );

    return {
      gateway,
      gatewayEventId,
      eventType: normalizedType,
      gatewayOrderId: gatewayOrderId ? String(gatewayOrderId) : null,
      gatewayPaymentId: gatewayPaymentId ? String(gatewayPaymentId) : null,
      gatewayRefundId: gatewayRefundId ? String(gatewayRefundId) : null,
      gatewayTransferId: paymentEntity.transfer_id
        ? String(paymentEntity.transfer_id)
        : null,
      amountPaise:
        typeof paymentEntity.amount === 'number'
          ? Math.round(paymentEntity.amount)
          : typeof orderEntity.amount === 'number'
            ? Math.round(orderEntity.amount)
            : null,
      refundAmountPaise:
        typeof refundEntity.amount === 'number' ? Math.round(refundEntity.amount) : null,
      gatewayFeePaise:
        typeof paymentEntity.fee === 'number' ? Math.max(0, Math.round(paymentEntity.fee)) : 0,
      failureCode: paymentEntity.error_code ? String(paymentEntity.error_code) : null,
      failureReason: paymentEntity.error_description
        ? String(paymentEntity.error_description)
        : null,
      rawPayload: payload,
    };
  }

  async createRefund(
    input: CreateGatewayRefundInput,
  ): Promise<CreateGatewayRefundResult> {
    if (!Number.isInteger(input.amountPaise) || input.amountPaise < 100) {
      throw new AppError(400, 'INVALID_REFUND_AMOUNT', 'Refund amount must be integer paise >= 100');
    }

    if (input.gateway === 'RAZORPAY' && this.mode === 'LIVE_API') {
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
        throw new AppError(
          503,
          'PAYMENT_GATEWAY_MISCONFIGURED',
          'Razorpay credentials are not configured',
        );
      }
      const authHeader = Buffer.from(
        `${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`,
      ).toString('base64');

      const res = await fetch(
        `https://api.razorpay.com/v1/payments/${encodeURIComponent(input.gatewayPaymentId)}/refund`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: input.amountPaise,
            notes: {
              contributionId: input.contributionId,
              reason: input.reason,
            },
          }),
        },
      );

      if (!res.ok) {
        const text = await res.text();
        throw new AppError(
          502,
          'PAYMENT_REFUND_ERROR',
          `Razorpay refund request failed (${res.status}): ${text.slice(0, 180)}`,
        );
      }

      const refundJson = (await res.json()) as Record<string, unknown>;
      return {
        gatewayRefundId: String(refundJson.id),
        status: refundJson.status === 'processed' ? 'processed' : 'pending',
        rawRefundPayload: refundJson,
      };
    }

    const gatewayRefundId = `rfnd_sbx_${randomBytes(8).toString('hex')}`;
    return {
      gatewayRefundId,
      status: 'pending',
      rawRefundPayload: {
        id: gatewayRefundId,
        payment_id: input.gatewayPaymentId,
        amount: input.amountPaise,
        currency: 'INR',
        status: 'pending',
        sandbox: true,
        notes: {
          contributionId: input.contributionId,
          reason: input.reason,
        },
      },
    };
  }

  signSandboxCheckout(params: {
    gateway: PaymentGateway;
    gatewayOrderId: string;
    gatewayPaymentId: string;
  }): string {
    const secret =
      params.gateway === 'CASHFREE' ? env.CASHFREE_SECRET_KEY : env.RAZORPAY_KEY_SECRET;
    return createHmac('sha256', secret)
      .update(`${params.gatewayOrderId}|${params.gatewayPaymentId}`)
      .digest('hex');
  }

  signSandboxWebhook(params: {
    gateway: PaymentGateway;
    rawBody: Buffer;
    timestamp?: string;
  }): string {
    if (params.gateway === 'CASHFREE') {
      return createHmac('sha256', env.CASHFREE_WEBHOOK_SECRET)
        .update(`${params.timestamp ?? ''}${params.rawBody.toString('utf8')}`)
        .digest('base64');
    }
    return createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(params.rawBody)
      .digest('hex');
  }
}
