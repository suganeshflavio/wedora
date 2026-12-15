'use client';

import { App, QRCode } from 'antd';
import { Copy, Download, Smartphone } from 'lucide-react';
import { useRef, useState } from 'react';
import type { UpiPaymentDetails } from '@wedora/shared-types';
import { WedoraButton } from '@/components/ui/wedora-button';

interface UpiQrPaymentProps {
  upi: UpiPaymentDetails;
}

/**
 * Standard UPI deep-link QR (upi://pay, NPCI format), generated in the browser —
 * the same approach as upiqr.online. Scannable by GPay, PhonePe, Paytm, BHIM and
 * any bank UPI app. Display only: scanning does not confirm the payment in Wedora.
 */
export function UpiQrPayment({ upi }: UpiQrPaymentProps) {
  const { message } = App.useApp();
  const qrWrapperRef = useRef<HTMLDivElement>(null);
  const amountLabel = `₹${Number(upi.amountRupees).toLocaleString('en-IN', {
    minimumFractionDigits: upi.amountRupees.endsWith('.00') ? 0 : 2,
  })}`;

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      message.success(`${label} copied`);
    } catch {
      message.error('Copy failed');
    }
  };

  const downloadPng = () => {
    const canvas = qrWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `wedora-upi-${upi.transactionRef}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="space-y-3 rounded-xl border border-border-gold/60 bg-surface p-4 text-center">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">
          Pay with any UPI app
        </p>
        <p className="font-serif text-2xl font-semibold text-ink">{amountLabel}</p>
      </div>

      <div ref={qrWrapperRef} className="flex justify-center">
        {/* Black on white keeps the QR reliably scannable in every UPI app */}
        <QRCode
          value={upi.upiUri}
          size={220}
          color="#000000"
          bgColor="#FFFFFF"
          errorLevel="M"
          bordered
        />
      </div>

      <p className="text-xs text-ink-secondary">
        Scan with Google Pay, PhonePe, Paytm, BHIM or your bank app. The amount is pre-filled.
      </p>

      <div className="space-y-1 rounded-lg bg-surface-tinted px-3 py-2 text-left text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ink-secondary">Paying</span>
          <span className="truncate font-semibold text-ink">{upi.payeeName}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-ink-secondary">UPI ID</span>
          <button
            type="button"
            onClick={() => void copy(upi.payeeUpiId, 'UPI ID')}
            className="flex min-w-0 items-center gap-1 font-mono text-ink hover:text-primary"
          >
            <span className="truncate">{upi.payeeUpiId}</span>
            <Copy className="h-3 w-3 shrink-0" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-ink-secondary">Reference</span>
          <span className="font-mono text-ink">{upi.transactionRef}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {/* Opens the installed UPI app directly on phones */}
        <a href={upi.upiUri} className="block">
          <WedoraButton variant="primary" className="h-10 w-full text-xs">
            <Smartphone className="h-4 w-4" />
            <span>Open UPI App</span>
          </WedoraButton>
        </a>
        <WedoraButton variant="outline" className="h-10 text-xs" onClick={downloadPng}>
          <Download className="h-4 w-4" />
          <span>Download QR</span>
        </WedoraButton>
      </div>
    </div>
  );
}

/** Lets the guest pick which of the goal's UPI IDs to pay, then shows that QR. */
export function UpiPaymentOptions({ options }: { options: UpiPaymentDetails[] }) {
  const [selected, setSelected] = useState(0);
  const active = options[Math.min(selected, options.length - 1)];
  if (!active) return null;

  return (
    <div className="space-y-2">
      {options.length > 1 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-ink">Choose a UPI ID to pay</p>
          <div className="grid gap-1.5" role="radiogroup" aria-label="UPI ID">
            {options.map((option, index) => (
              <button
                key={option.payeeUpiId}
                type="button"
                role="radio"
                aria-checked={index === selected}
                onClick={() => setSelected(index)}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                  index === selected
                    ? 'border-gold bg-surface font-semibold text-ink shadow-sm'
                    : 'border-border-subtle bg-surface-tinted text-ink-secondary hover:border-border-gold'
                }`}
              >
                <span className="truncate">{option.payeeName}</span>
                <span className="truncate font-mono">{option.payeeUpiId}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <UpiQrPayment key={active.payeeUpiId} upi={active} />
    </div>
  );
}
