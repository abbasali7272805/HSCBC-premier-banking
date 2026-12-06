import { CheckCircle2, Download, Loader2, Printer, X } from 'lucide-react';
import { useEffect } from 'react';
import { formatCurrency, generateReceiptText } from '../banking/engine';
import type { CurrencyCode, TransferReceipt } from '../banking/types';
import { HsbcMark } from './HsbcMark';

interface TransferProcessingModalProps {
  amount: number;
  currency: CurrencyCode;
  recipientName: string;
}

export function TransferProcessingModal({
  amount,
  currency,
  recipientName,
}: TransferProcessingModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
      <div
        role="status"
        aria-live="polite"
        data-testid="transfer-loading-modal"
        className="w-full max-w-[520px] bg-white border border-neutral-300 rounded-xl shadow-xl overflow-hidden"
      >
        <div className="h-1.5 w-full bg-[#DB0011]" />

        <div className="px-6 pt-5 pb-4 border-b border-neutral-200 flex items-center gap-3">
          <HsbcMark size={28} className="shrink-0" />
          <div>
            <p className="font-display text-sm font-bold tracking-tight text-neutral-900">
              HSBC UK · Premier
            </p>
            <p className="text-xs text-neutral-500">
              Payment Processing &amp; Verification
            </p>
          </div>
        </div>

        <div className="px-6 py-10 flex flex-col items-center text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-[#F7F7F7] border border-neutral-200 flex items-center justify-center">
            <Loader2
              className="w-7 h-7 text-[#DB0011] animate-spin"
              aria-hidden="true"
            />
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-lg font-bold text-neutral-900">
              Sending Payment...
            </h2>
            <p className="font-mono text-lg font-semibold text-neutral-900 tabular-nums">
              {formatCurrency(amount, currency)}
            </p>
            <p className="text-xs sm:text-sm text-neutral-600 max-w-xs mx-auto">
              Authorising transfer to {recipientName} and generating your official HSBC payment receipt.
            </p>
          </div>

          <div className="w-full max-w-xs h-1.5 bg-neutral-100 rounded-full overflow-hidden">
            <div className="w-full h-full bg-[#DB0011] rounded-full origin-left animate-transfer-progress" />
          </div>
        </div>
      </div>
    </div>
  );
}

interface PaymentReceiptModalProps {
  receipt: TransferReceipt;
  onClose: () => void;
  onViewLedger: () => void;
}

export function PaymentReceiptModal({
  receipt,
  onClose,
  onViewLedger,
}: PaymentReceiptModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleDownloadSlip = () => {
    const content = generateReceiptText(receipt);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${receipt.receiptReference.toLowerCase()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintSlip = () => {
    window.print();
  };

  const isCrossCurrency = receipt.sentCurrency !== receipt.creditedCurrency;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-slip-title"
        data-testid="payment-receipt-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] max-h-[92vh] overflow-y-auto bg-white border border-neutral-300 rounded-xl shadow-xl print:shadow-none print:max-h-none print:border-neutral-400"
      >
        {/* Top HSBC Crimson Brand Bar */}
        <div className="h-1.5 w-full bg-[#DB0011]" />

        {/* Official HSBC Slip Header */}
        <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 sm:pb-4 border-b border-neutral-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <HsbcMark size={28} className="shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold tracking-tight text-neutral-900 truncate">
                HSBC UK · Premier
              </p>
              <p className="text-[11px] sm:text-xs text-neutral-500">
                Electronic Payment Receipt
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment receipt"
            className="p-1.5 -mr-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition-colors shrink-0 print:hidden focus-visible:outline-2 focus-visible:outline-[#DB0011]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Hero Confirmation Amount Band */}
        <div className="px-4 sm:px-6 py-4 sm:py-5 bg-[#F7F7F7] border-b border-dashed border-neutral-300 text-center">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-700" aria-hidden="true" />
          </div>

          <h2
            id="receipt-slip-title"
            className="mt-2 font-display text-sm sm:text-base font-bold text-neutral-900"
          >
            {receipt.statusLabel}
          </h2>

          <p
            data-testid="receipt-sent-amount"
            className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 tabular-nums"
          >
            {formatCurrency(receipt.sentAmount, receipt.sentCurrency)}
          </p>

          {isCrossCurrency && (
            <p className="mt-1 text-xs font-medium text-neutral-700 tabular-nums">
              Recipient credited{' '}
              <span className="font-mono font-semibold text-neutral-900">
                {formatCurrency(receipt.creditedAmount, receipt.creditedCurrency)}
              </span>
              {receipt.fxRateUsed !== undefined && (
                <>
                  {' '}
                  · Spot 1 {receipt.sentCurrency} = {receipt.fxRateUsed}{' '}
                  {receipt.creditedCurrency}
                </>
              )}
            </p>
          )}

          <p className="mt-1 text-[11px] sm:text-xs text-neutral-500">
            Paid to {receipt.recipientName} · {receipt.timestampLabel}
          </p>
        </div>

        {/* Detailed Payment Slip Ledger */}
        <dl className="px-4 sm:px-6 py-1 sm:py-2.5 divide-y divide-neutral-200 text-xs sm:text-sm">
          <div className="py-2 sm:py-2.5 flex items-center justify-between gap-4">
            <dt className="text-neutral-500 shrink-0">Receipt No.</dt>
            <dd className="text-right font-mono text-xs font-semibold text-neutral-900 tabular-nums">
              {receipt.receiptReference}
            </dd>
          </div>

          <div className="py-2 sm:py-2.5 flex items-start justify-between gap-4">
            <dt className="text-neutral-500 shrink-0">Payment Method</dt>
            <dd className="text-right font-medium text-neutral-900">
              {receipt.paymentMethod}
            </dd>
          </div>

          <div className="py-2 sm:py-3 flex items-start justify-between gap-4">
            <dt className="text-neutral-500 shrink-0">From Account</dt>
            <dd className="text-right">
              <p className="font-semibold text-neutral-900">{receipt.fromAccountName}</p>
              <p className="font-mono text-[11px] sm:text-xs text-neutral-500 mt-0.5 tabular-nums">
                {receipt.senderName} · {receipt.fromAccountDetails}
              </p>
            </dd>
          </div>

          <div className="py-2 sm:py-3 flex items-start justify-between gap-4">
            <dt className="text-neutral-500 shrink-0">To Recipient</dt>
            <dd className="text-right">
              <p className="font-semibold text-neutral-900">{receipt.recipientName}</p>
              <p className="text-[11px] sm:text-xs text-neutral-500 mt-0.5">
                {receipt.recipientBank}
              </p>
              <p className="font-mono text-[11px] sm:text-xs text-neutral-500 mt-0.5 tabular-nums">
                {receipt.recipientDetails}
              </p>
            </dd>
          </div>

          <div className="py-2 sm:py-3 flex items-start justify-between gap-4">
            <dt className="text-neutral-500 shrink-0">Payment Reference</dt>
            <dd className="text-right font-medium text-neutral-900 break-words">
              {receipt.reference}
            </dd>
          </div>

          <div className="py-2 sm:py-3 flex items-center justify-between gap-4">
            <dt className="text-neutral-500 shrink-0">Transfer Fee</dt>
            <dd className="font-mono font-semibold text-emerald-700 tabular-nums">
              {receipt.feeLabel}
            </dd>
          </div>

          <div className="py-2 sm:py-3 flex items-center justify-between gap-4">
            <dt className="text-neutral-500 shrink-0">Remaining Balance</dt>
            <dd className="font-mono font-semibold text-neutral-900 tabular-nums">
              {formatCurrency(receipt.updatedSourceBalance, receipt.sentCurrency)}
            </dd>
          </div>
        </dl>

        {/* Perforated Slip Footer & Actions */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 bg-[#F7F7F7] border-t border-dashed border-neutral-300 space-y-2.5 sm:space-y-3">
          <p className="text-[11px] text-neutral-500 leading-relaxed">
            This electronic slip confirms your simulated HSBC Premier transfer instruction has been settled locally.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSlip}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-neutral-700 bg-white border border-neutral-300 hover:bg-neutral-50 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Slip</span>
              </button>
              <button
                type="button"
                onClick={handlePrintSlip}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-neutral-700 bg-white border border-neutral-300 hover:bg-neutral-50 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print</span>
              </button>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewLedger();
                }}
                className="px-3 py-2 text-xs font-medium text-neutral-700 hover:text-neutral-900 underline whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011]"
              >
                View in Ledger
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#DB0011] hover:bg-[#B8000E] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
