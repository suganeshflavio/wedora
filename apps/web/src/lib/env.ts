export const webEnv = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4001',
  socketUrl: process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:4001',
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? 'Wedora',
  /**
   * Razorpay / Cashfree checkout, refunds and beneficiary routing. Off by default:
   * guests pay gift goals with UPI QR instead. Set NEXT_PUBLIC_PAYMENT_GATEWAY_ENABLED=true to restore.
   */
  paymentGatewayEnabled: process.env.NEXT_PUBLIC_PAYMENT_GATEWAY_ENABLED === 'true',
} as const;
