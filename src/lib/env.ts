export const webEnv = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4001',
  socketUrl: process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:4001',
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? 'Wedora',
  /**
   * Razorpay / Cashfree checkout, refunds and beneficiary routing. Off by default:
   * guests pay gift goals with UPI QR instead. Set NEXT_PUBLIC_PAYMENT_GATEWAY_ENABLED=true to restore.
   */
  paymentGatewayEnabled: process.env.NEXT_PUBLIC_PAYMENT_GATEWAY_ENABLED === 'true',
  /**
   * Mobile (SMS) OTP sign-in for guests. Off for now: guests sign in with an email OTP.
   * Set NEXT_PUBLIC_SMS_OTP_ENABLED=true (and SMS_OTP_ENABLED=true on the API) to restore.
   */
  smsOtpEnabled: process.env.NEXT_PUBLIC_SMS_OTP_ENABLED === 'true',
  /** "Continue with Google" buttons. Needs GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET on the API. */
  googleSsoEnabled: process.env.NEXT_PUBLIC_GOOGLE_SSO_ENABLED === 'true',
} as const;
