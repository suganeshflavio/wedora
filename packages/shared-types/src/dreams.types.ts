import type {
  GiftGoalVisibility,
  LedgerAccountBucket,
  LedgerDirection,
  LedgerEntryType,
  PaymentGateway,
  PaymentStatus,
} from './domain.enums';
import type { ContributionStatus, GatewayKycStatus } from './super-admin.types';

export interface GiftGoalItem {
  id: string;
  organisationId: string;
  eventId: string;
  title: string;
  description: string | null;
  category: string | null;
  coverImageUrl: string | null;
  targetAmountPaise: number;
  collectedAmountPaise: number;
  progressPercent: number;
  currency: string;
  visibility: GiftGoalVisibility;
  isPublished: boolean;
  publishedAt: string | null;
  sortOrder: number;
  isCompleted: boolean;
  contributionsCount: number;
  /** UPI IDs guests can pay this goal into (shown as UPI QR at checkout). */
  upiAccounts: GiftGoalUpiAccount[];
  createdAt: string;
  updatedAt: string;
}

export interface CoupleBeneficiaryConfig {
  eventId: string;
  eventTitle: string;
  coupleNames: string;
  weddingDate: string;
  venueName: string | null;
  venueCity: string | null;
  organisationName: string;
  giftsEnabled: boolean;
  coupleBeneficiaryAccountId: string | null;
  platformFeeBps: number;
  gatewayKycStatus: GatewayKycStatus;
  settlementModel: 'DIRECT_BENEFICIARY_SPLIT';
  walletHeldByWedora: false;
}

export interface EventDreamsOverview {
  event: CoupleBeneficiaryConfig;
  goals: GiftGoalItem[];
  totals: {
    publishedGoalsCount: number;
    draftGoalsCount: number;
    totalTargetPaise: number;
    totalCollectedPaise: number;
    totalRefundedPaise: number;
    totalPlatformFeePaise: number;
    totalNetBeneficiaryPaise: number;
    capturedCount: number;
  };
}

export interface PublicContributionBlessing {
  id: string;
  giftGoalId: string;
  giftGoalTitle: string;
  contributorDisplayName: string;
  message: string | null;
  grossAmountPaise: number;
  createdAt: string;
}

export interface ContributionPaymentSummary {
  contributionId: string;
  paymentId: string;
  eventId: string;
  giftGoalId: string;
  giftGoalTitle: string;
  contributorName: string;
  isAnonymous: boolean;
  isMessagePublic: boolean;
  message: string | null;
  grossAmountPaise: number;
  platformFeePaise: number;
  gatewayFeePaise: number;
  netBeneficiaryPaise: number;
  refundedAmountPaise: number;
  currency: string;
  status: ContributionStatus;
  paymentStatus: PaymentStatus;
  gateway: PaymentGateway;
  gatewayMode: 'SANDBOX' | 'LIVE_API';
  gatewayKeyId: string;
  gatewayOrderId: string;
  gatewayPaymentId: string | null;
  gatewayTransferId: string | null;
  gatewayRefundId: string | null;
  beneficiaryAccountId: string | null;
  receiptNumber: string | null;
  receiptUrl: string | null;
  idempotencyKey: string;
  awaitingWebhookSettlement: boolean;
  /** One UPI QR payload per UPI ID on the gift goal (empty when none are configured). */
  upiOptions: UpiPaymentDetails[];
  refundReason: string | null;
  refundedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InitiateContributionResult {
  reusedFromIdempotency: boolean;
  checkout: {
    gateway: PaymentGateway;
    gatewayMode: 'SANDBOX' | 'LIVE_API';
    keyId: string;
    orderId: string;
    amountPaise: number;
    currency: string;
    name: string;
    description: string;
    beneficiaryAccountId: string | null;
    transferNote: string;
  };
  contribution: ContributionPaymentSummary;
}

export interface VerifyPaymentResult {
  signatureVerified: boolean;
  awaitingWebhookSettlement: boolean;
  contribution: ContributionPaymentSummary;
}

export interface PaymentLedgerEntryItem {
  id: string;
  paymentId: string;
  contributionId: string;
  entryType: LedgerEntryType;
  direction: LedgerDirection;
  amountPaise: number;
  accountBucket: LedgerAccountBucket;
  gatewayReferenceId: string | null;
  description: string;
  createdAt: string;
}

export interface DigitalReceiptPayload {
  receiptNumber: string;
  contributionId: string;
  issuedAt: string;
  status: ContributionStatus;
  currency: string;
  grossAmountPaise: number;
  platformFeePaise: number;
  gatewayFeePaise: number;
  netBeneficiaryPaise: number;
  refundedAmountPaise: number;
  eventId: string;
  eventTitle: string;
  coupleNames: string;
  weddingDate: string;
  organisationName: string;
  giftGoalId: string;
  giftGoalTitle: string;
  contributorName: string;
  contributorEmail: string | null;
  message: string | null;
  gateway: PaymentGateway;
  gatewayOrderId: string;
  gatewayPaymentId: string | null;
  gatewayTransferId: string | null;
  gatewayRefundId: string | null;
  beneficiaryAccountId: string | null;
  settlementModel: 'DIRECT_BENEFICIARY_SPLIT';
  receiptUrl: string;
}

export interface CoupleMemberItem {
  eventMemberId: string;
  userId: string;
  fullName: string | null;
  email: string | null;
  mobileE164: string | null;
  role: 'COUPLE';
  createdAt: string;
}

export interface UpiPaymentDetails {
  payeeUpiId: string;
  payeeName: string;
  amountRupees: string;
  amountPaise: number;
  currency: 'INR';
  transactionNote: string;
  transactionRef: string;
  /** Standard NPCI deep link (upi://pay?...) encoded into the QR. */
  upiUri: string;
}

export interface GiftGoalUpiAccount {
  upiId: string;
  payeeName: string | null;
}
