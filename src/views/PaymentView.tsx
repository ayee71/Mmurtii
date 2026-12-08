import React, { useState } from 'react';
import { ShieldCheck, CheckCircle2, Lock, Smartphone, Globe, Clock, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  PRICING_PLANS,
  processPaymentSubmission,
  verifyTransactionReferenceWithBackend,
  OFFICIAL_OWNER_PAYMENT_ACCOUNTS,
} from '../services/paymentService';

interface PaymentViewProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const getSyncStatusLabel = (status: string = 'pending', _lang: string = 'om') => {
  const normalized = (status || '').toLowerCase();
  if (normalized === 'verified' || normalized === 'completed' || normalized === 'settled') {
    return {
      statusText: status.toUpperCase(),
      label: 'Verified & Active',
      badgeClass: 'bg-emerald-500/20 text-emerald-300',
      icon: '✅',
    };
  }
  if (normalized === 'rejected' || normalized === 'failed') {
    return {
      statusText: status.toUpperCase(),
      label: 'Verification Failed',
      badgeClass: 'bg-rose-500/20 text-rose-300',
      icon: '⚠️',
    };
  }
  return {
    statusText: status.toUpperCase(),
    label: 'Pending Verification',
    badgeClass: 'bg-amber-500/20 text-amber-300',
    icon: '⏳',
  };
};

export const PaymentView: React.FC<PaymentViewProps> = ({ onSuccess, onCancel }) => {
  const { user, profile } = useAuth();
  const [selectedPlanId, setSelectedPlanId] = useState<'starter' | 'pro' | 'unlimited'>('pro');
  const [selectedMethod, setSelectedMethod] = useState<'telebirr' | 'cbe' | 'chapa'>('telebirr');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [transactionReference, setTransactionReference] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submissionState, setSubmissionState] = useState<'idle' | 'verified' | 'pending'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  const selectedPlan = PRICING_PLANS.find((p) => p.id === selectedPlanId) || PRICING_PLANS[1];

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user?.uid) {
      setErrorMsg('Maaloo dursa herrega keessaniin seenaa (Please sign in first to record and verify your payment).');
      return;
    }

    const cleanRef = transactionReference.trim();
    if (cleanRef.length < 4) {
      setErrorMsg('Maaloo lakkoofsa mirkaneessaa kaffaltii (Transaction Reference ID) sirrii galchaa.');
      return;
    }

    setLoading(true);
    try {
      const submission = await processPaymentSubmission(
        selectedPlanId,
        selectedMethod,
        'telebirr',
        cleanRef,
        user.email || '',
        user.displayName || profile?.visitorName || phoneNumber || 'Subscriber',
        user.uid
      );

      if (!submission.success) {
        setErrorMsg(submission.diagnosticOm || submission.diagnosticEn);
        return;
      }

      const verification = await verifyTransactionReferenceWithBackend(cleanRef);
      if (verification.verified) {
        setSubmissionState('verified');
        setStatusMessage(
          `Kaffaltiin Lakk. ${cleanRef} server-side irratti mirkanaa'eera! (${selectedPlan.name.om})`
        );
        if (onSuccess) onSuccess();
      } else {
        setSubmissionState('pending');
        setStatusMessage(
          `Lakk. mirkaneessaa ${cleanRef} galmaa'eera (PENDING_TELEBIRR_VERIFICATION). Mirkaneessaa carrier/admin erga xumuramee booda ni banama.`
        );
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Kaffaltii mirkaneessuun hin danda\'amne.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 text-slate-900 dark:text-slate-100">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-xl font-bold">SEERAAI Premium Upgrade</h2>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>

      {submissionState === 'verified' ? (
        <div className="text-center py-6 space-y-4">
          <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
          <h3 className="text-xl font-bold">Kaffaltiin Mirkanaa'eera! (Verified)</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">{statusMessage}</p>
        </div>
      ) : submissionState === 'pending' ? (
        <div className="text-center py-6 space-y-4">
          <Clock className="w-14 h-14 text-amber-500 mx-auto" />
          <h3 className="text-lg font-bold">Mirkaneessa Eegaa Jira (Pending Verification)</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{statusMessage}</p>
          <button
            type="button"
            onClick={() => {
              setSubmissionState('idle');
              setTransactionReference('');
            }}
            className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-semibold cursor-pointer"
          >
            Lakk. Birroo Galchi (Check Another Reference)
          </button>
        </div>
      ) : (
        <form onSubmit={handlePay} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Karoora Filadhu (Select Plan)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PRICING_PLANS.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setSelectedPlanId(plan.id)}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                    selectedPlanId === plan.id
                      ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 font-bold'
                      : 'border-slate-200 dark:border-slate-700 text-xs'
                  }`}
                >
                  <div className="text-xs capitalize">{plan.id}</div>
                  <div className="text-[11px] font-mono">{plan.priceETB} ETB</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSelectedMethod('telebirr')}
              className={`p-3 rounded-xl border flex flex-col items-center gap-1 font-medium transition-all cursor-pointer ${
                selectedMethod === 'telebirr'
                  ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
              }`}
            >
              <Smartphone className="w-5 h-5 text-indigo-500" />
              <span className="text-xs">Telebirr</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedMethod('cbe')}
              className={`p-3 rounded-xl border flex flex-col items-center gap-1 font-medium transition-all cursor-pointer ${
                selectedMethod === 'cbe'
                  ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
              }`}
            >
              <Globe className="w-5 h-5 text-purple-500" />
              <span className="text-xs">CBE Birr</span>
            </button>
          </div>

          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/70 text-[11px] space-y-1 text-slate-600 dark:text-slate-300">
            <div>
              <strong>Telebirr:</strong> {OFFICIAL_OWNER_PAYMENT_ACCOUNTS.telebirrDisplay}
            </div>
            <div>
              <strong>CBE:</strong> {OFFICIAL_OWNER_PAYMENT_ACCOUNTS.cbeAccount}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Lakkoofsa Bilbilaa (Payer Phone)
            </label>
            <input
              type="text"
              required
              placeholder="+251 9..."
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Lakk. Mirkaneessaa (Transaction Reference ID) *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. TXN / Telebirr Receipt Reference"
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg text-xs space-y-1 text-slate-600 dark:text-slate-400">
            <div className="flex justify-between font-semibold text-slate-900 dark:text-slate-100">
              <span>{selectedPlan.name.om}</span>
              <span>{selectedPlan.priceETB} ETB</span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 pt-1">
              <Lock className="w-3 h-3" /> Server-side verification via /api/payment/verify
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl shadow-lg shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Verifying...' : 'Kaffaltii Galmeessi & Mirkaneessi (Submit & Verify)'}
          </button>
        </form>
      )}
    </div>
  );
};

export default PaymentView;
