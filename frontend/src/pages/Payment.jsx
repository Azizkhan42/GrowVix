import { useState, useEffect } from 'react';
import {
  Phone,
  Copy,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  Upload,
  ChevronRight,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { PLANS, getPlan, formatPrice } from '../data/plans';
import api from '../services/api';

export default function Payment() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [planId, setPlanId] = useState(searchParams.get('plan') || 'pro');
  const [plan, setPlan] = useState(getPlan('pro'));
  const [paymentSettings, setPaymentSettings] = useState({
    easypaisa: { enabled: false, accountTitle: '', mobileNumber: '' },
    jazzcash: { enabled: false, accountTitle: '', mobileNumber: '' },
    instructions: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('easypaisa');
  const [transactionId, setTransactionId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [notes, setNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [copied, setCopied] = useState(null);

  useEffect(() => {
    setPlan(getPlan(planId));
    setPaymentAmount(plan.priceMonthly.toString());
  }, [planId]);

  useEffect(() => {
    fetchPaymentSettings();
  }, []);

  const fetchPaymentSettings = async () => {
    try {
      const { data } = await api.get('/payment/settings');
      setPaymentSettings(data);
    } catch (err) {
      console.error('Failed to load payment settings:', err.message);
    }
  };

  const getMethodDetails = () => {
    return paymentMethod === 'easypaisa'
      ? paymentSettings.easypaisa
      : paymentSettings.jazzcash;
  };

  const handleCopy = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied('copied');
    setTimeout(() => setCopied(null), 2000);
  };

  const handleReceiptChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setError('Only JPG, PNG and PDF files are allowed.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be under 10MB.');
      return;
    }
    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!paymentMethod || !transactionId || !paymentAmount || !paymentDate || !receiptFile) {
      setError('All fields including receipt are required.');
      return;
    }

    const methodDetails = getMethodDetails();
    if (!methodDetails.accountTitle || !methodDetails.mobileNumber) {
      setError(`${paymentMethod.charAt(0).toUpperCase() + paymentMethod.slice(1)} details are not configured by admin.`);
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('planId', planId);
      formData.append('planName', plan.name);
      formData.append('amount', paymentAmount);
      formData.append('currency', 'PKR');
      formData.append('paymentMethod', paymentMethod);
      formData.append('transactionId', transactionId.trim());
      formData.append('paymentDate', paymentDate);
      formData.append('notes', notes);
      formData.append('receipt', receiptFile);

      const { data } = await api.post('/payment/submit', formData, {
        headers: {
          'Content-Type': undefined, // Let axios set multipart/form-data with boundary
        },
      });
      setSuccess(data.message || 'Payment submitted successfully.');
      setTransactionId('');
      setPaymentAmount('');
      setPaymentDate('');
      setNotes('');
      setReceiptFile(null);
      setReceiptPreview(null);
      e.target.reset();
    } catch (err) {
      setError(err.response?.data?.message || 'Payment submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpgrade = (pid) => {
    setPlanId(pid);
    setError(null);
    setSuccess(null);
  };

  if (!user) return null;

  const methodDetails = getMethodDetails();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1 flex items-center gap-3">
            <Phone size={20} className="text-violet-600" /> Manual Payment
          </h1>
          <p className="text-slate-500">
            Pay via Easypaisa or JazzCash. An admin will verify your payment and activate your subscription.
          </p>
        </div>
        <button
          onClick={() => navigate('/subscription')}
          className="bg-slate-900 text-white px-5 py-2.5 rounded-lg font-medium transition-all hover:bg-slate-800 flex items-center gap-2"
        >
          <ArrowRight size={16} /> Back to Subscription
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 flex items-center gap-3 text-sm text-rose-800">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 flex items-center gap-3 text-sm text-emerald-800">
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}

      {/* Plan Selection */}
      <section className="glass-card p-6 md:p-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-6 flex items-center gap-2">
          <Send size={18} className="text-violet-600" /> Select Plan to Pay For
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PLANS.filter((p) => p.isPaid).map((p) => {
            const isSelected = planId === p.id;
            return (
              <div
                key={p.id}
                onClick={() => handleUpgrade(p.id)}
                className={`p-5 rounded-xl border-2 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-violet-500 bg-violet-50'
                    : 'border-slate-200 bg-white hover:border-violet-300 hover:shadow-md'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-slate-900">{p.name}</span>
                  {p.popular && (
                    <span className="bg-violet-100 text-violet-700 text-[10px] font-bold px-2 py-0.5 rounded-full">Popular</span>
                  )}
                </div>
                <div className="text-2xl font-bold text-slate-900 mb-1">
                  {formatPrice(p.priceMonthly)}
                  <span className="text-xs text-slate-500 ml-1"> / month</span>
                </div>
                <p className="text-xs text-slate-500 mb-4">{p.description}</p>
                <button
                  disabled={isSelected}
                  className={`w-full py-2 rounded-lg text-sm font-semibold transition ${isSelected
                    ? 'bg-violet-500 text-white hover:bg-violet-600'
                    : 'gradient-brand text-white hover:opacity-95'}`}
                >
                  {isSelected ? 'Selected' : `Pay Rs. ${p.priceMonthly.toLocaleString()}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Payment Form */}
      <section className="glass-card p-6 md:p-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-6 flex items-center gap-2">
          <Clock size={18} className="text-amber-600" /> Payment Details
        </h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="flex items-center gap-1 text-sm font-semibold text-slate-700">
              Payment Method <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3 mt-2">
              <button
                onClick={() => setPaymentMethod('easypaisa')}
                className={`px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                  paymentMethod === 'easypaisa'
                    ? 'border-violet-500 bg-violet-50 text-violet-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                Easypaisa
              </button>
              <button
                onClick={() => setPaymentMethod('jazzcash')}
                className={`px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                  paymentMethod === 'jazzcash'
                    ? 'border-violet-500 bg-violet-50 text-violet-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                JazzCash
              </button>
            </div>
          </div>

          {/* Payment Method Display Card */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
            <div className="flex items-start gap-3 mb-4">
              <Phone size={24} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-slate-900 capitalize">{paymentMethod} Account</h3>
                <p className="text-xs text-slate-500">Transfer the exact amount to this account</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Account Title</p>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-700 break-all">{methodDetails.accountTitle || 'Not configured'}</span>
                  {methodDetails.accountTitle && (
                    <button
                      onClick={() => handleCopy(methodDetails.accountTitle)}
                      className="text-xs text-violet-600 hover:text-violet-800 underline"
                    >
                      {copied === 'copied' ? 'Copied!' : 'Copy'}
                    </button>
                  )}
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Mobile Number</p>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-700 font-mono">{methodDetails.mobileNumber || 'Not configured'}</span>
                  {methodDetails.mobileNumber && (
                    <button
                      onClick={() => handleCopy(methodDetails.mobileNumber)}
                      className="text-xs text-violet-600 hover:text-violet-800 underline"
                    >
                      {copied === 'copied' ? 'Copied!' : 'Copy'}
                    </button>
                  )}
                </div>
              </div>
            </div>
            {paymentSettings.instructions && (
              <div className="mt-4 pt-4 border-t border-amber-200">
                <p className="text-xs text-slate-500">{paymentSettings.instructions}</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Transaction ID <span className="text-rose-500">*</span></label>
              <input
                type="text"
                placeholder="e.g. EASY123456789"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                className="w-full bg-dark-bg border border-dark-border rounded-lg p-3 text-slate-900 focus:outline-none focus:border-primary-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Amount (PKR) <span className="text-rose-500">*</span></label>
              <input
                type="number"
                placeholder="0"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="w-full bg-dark-bg border border-dark-border rounded-lg p-3 text-slate-900 focus:outline-none focus:border-primary-500"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Payment Date <span className="text-rose-500">*</span></label>
            <input
              type="datetime-local"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full bg-dark-bg border border-dark-border rounded-lg p-3 text-slate-900 focus:outline-none focus:border-primary-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Receipt Upload <span className="text-rose-500">*</span></label>
            <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-violet-300 transition-colors cursor-pointer relative">
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={handleReceiptChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Upload size={24} className="text-slate-400 mb-2" />
              <p className="text-sm text-slate-600 mb-1">
                {receiptFile ? receiptFile.name : 'Upload payment receipt (JPG, PNG, PDF)'}
              </p>
              <p className="text-xs text-slate-400">Max 10MB • Screenshot or photo of the transfer</p>
              {receiptPreview && !/application\/pdf/.test(receiptFile?.type) && (
                <img src={receiptPreview} alt="Receipt preview" className="mt-3 rounded-lg border border-slate-200 max-h-48 object-cover" />
              )}
              {receiptPreview && /application\/pdf/.test(receiptFile?.type) && (
                <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                  <Send size={14} className="text-slate-400" />
                  <span>PDF receipt attached</span>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">Notes (Optional)</label>
            <textarea
              rows={3}
              placeholder="Any additional payment notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-dark-bg border border-dark-border rounded-lg p-3 text-slate-900 focus:outline-none focus:border-primary-500 resize-y"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="gradient-brand w-full py-4 rounded-xl text-white font-semibold transition disabled:opacity-70 flex items-center justify-center gap-2 shadow-lg hover:opacity-95"
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Submitting Payment...
              </>
            ) : (
              <>
                <Send size={16} />
                Submit for Verification
              </>
            )}
          </button>
        </form>
      </section>

      <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">How it works</h3>
        <ol className="text-sm text-slate-600 space-y-2 list-decimal list-inside">
          <li>Select your plan and payment method (Easypaisa or JazzCash).</li>
          <li>Transfer the exact amount to the displayed account.</li>
          <li>Upload a receipt/screenshot of the transaction.</li>
          <li>Enter your transaction ID and payment details.</li>
          <li>An admin will verify the payment and activate your subscription.</li>
          <li>You will receive an in-app notification once approved.</li>
        </ol>
      </div>
    </div>
  );
}
