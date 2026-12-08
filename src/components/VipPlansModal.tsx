import { useEffect, useState } from 'react';
import {
  Briefcase,
  Check,
  CreditCard,
  Crown,
  GraduationCap,
  HardDrive,
  Lock,
  Shield,
  User,
  X,
} from 'lucide-react';
import type { BillingCycle, VipCategory, VipEntitlement, VipPlanTier } from '../types/kortex';

interface VipPlansModalProps {
  isOpen: boolean;
  initialReason?: string | null;
  currentVip: VipEntitlement;
  onClose: () => void;
  onActivateVip: (entitlement: VipEntitlement) => void;
}

const VIP_TIERS: VipPlanTier[] = [
  // Personal VIP Plans
  {
    id: 'personal-lite',
    category: 'personal',
    name: 'VIP Personal Lite',
    audience: 'For everyday personal AI & Drive',
    storageLabel: '50 GB',
    storageGb: 50,
    monthlyPrice: 0.99,
    yearlyPrice: 9.48,
    highlights: ['Google Drive attachment unlock', '50 GB cloud workspace', 'Smart Search & Match'],
  },
  {
    id: 'personal-core',
    category: 'personal',
    name: 'VIP Personal',
    audience: 'For creators & daily productivity',
    storageLabel: '200 GB',
    storageGb: 200,
    monthlyPrice: 2.99,
    yearlyPrice: 28.68,
    highlights: ['Full Google Drive sync', '200 GB cloud workspace', 'Live Speech Translation'],
  },
  {
    id: 'personal-pro',
    category: 'personal',
    name: 'VIP Personal Pro',
    audience: 'For power users & multi-device sync',
    storageLabel: '2 TB',
    storageGb: 2000,
    monthlyPrice: 9.99,
    yearlyPrice: 95.88,
    badge: 'Most Popular',
    highlights: ['2 TB Drive & Workspace backup', 'Priority High Thinking mode', 'iCloud & Google sync'],
  },
  {
    id: 'personal-studio',
    category: 'personal',
    name: 'VIP Personal Studio',
    audience: 'For media & large document libraries',
    storageLabel: '6 TB',
    storageGb: 6000,
    monthlyPrice: 29.99,
    yearlyPrice: 287.88,
    highlights: ['6 TB cloud vault', 'Unlimited Drive & Sheets analysis', 'Smart TV 10-foot profile'],
  },
  {
    id: 'personal-ultra',
    category: 'personal',
    name: 'VIP Personal Ultra',
    audience: 'Maximum storage + Neon VIP edition',
    storageLabel: '12 TB',
    storageGb: 12000,
    monthlyPrice: 59.99,
    yearlyPrice: 575.88,
    badge: 'Best Value',
    highlights: ['12 TB dedicated cloud storage', 'Exclusive 12 TB Neon VIP perks', 'All 12 Workspace apps'],
  },

  // School VIP Plans
  {
    id: 'school-lite',
    category: 'school',
    name: 'VIP Student Lite',
    audience: 'For learners & class notes',
    storageLabel: '50 GB',
    storageGb: 50,
    monthlyPrice: 0.79,
    yearlyPrice: 7.56,
    highlights: ['Unlock Google Drive assignments', '50 GB study vault', 'Interactive Study Flashcards'],
  },
  {
    id: 'school-campus',
    category: 'school',
    name: 'VIP Campus',
    audience: 'For college coursework & labs',
    storageLabel: '200 GB',
    storageGb: 200,
    monthlyPrice: 1.99,
    yearlyPrice: 19.08,
    highlights: ['Drive + Docs + Slides sync', '200 GB academic storage', 'Live lecture translation'],
  },
  {
    id: 'school-scholar',
    category: 'school',
    name: 'VIP Scholar Pro',
    audience: 'For thesis research & study groups',
    storageLabel: '2 TB',
    storageGb: 2000,
    monthlyPrice: 6.99,
    yearlyPrice: 67.08,
    badge: 'Most Popular',
    highlights: ['2 TB research & Drive archive', 'High Thinking STEM solver', 'Semantic citation match'],
  },
  {
    id: 'school-lab',
    category: 'school',
    name: 'VIP Research Lab',
    audience: 'For labs, datasets & faculty',
    storageLabel: '6 TB',
    storageGb: 6000,
    monthlyPrice: 19.99,
    yearlyPrice: 191.88,
    highlights: ['6 TB shared lab storage', 'Forms & Sheets grade analysis', 'Priority Gemini grounding'],
  },
  {
    id: 'school-ultra',
    category: 'school',
    name: 'VIP Campus Ultra',
    audience: 'Full department & 12 TB Neon access',
    storageLabel: '12 TB',
    storageGb: 12000,
    monthlyPrice: 39.99,
    yearlyPrice: 383.88,
    badge: 'Best Value',
    highlights: ['12 TB institutional storage', '12 TB Neon visual suite', 'Unlimited Drive & Classroom'],
  },

  // Office VIP Plans
  {
    id: 'office-starter',
    category: 'office',
    name: 'VIP Office Starter',
    audience: 'For small business teams',
    storageLabel: '50 GB',
    storageGb: 50,
    monthlyPrice: 1.99,
    yearlyPrice: 19.08,
    highlights: ['Team Google Drive unlock', '50 GB Workspace vault', 'Gmail & Calendar drafting'],
  },
  {
    id: 'office-core',
    category: 'office',
    name: 'VIP Office',
    audience: 'For growing operations & reports',
    storageLabel: '200 GB',
    storageGb: 200,
    monthlyPrice: 4.99,
    yearlyPrice: 47.88,
    highlights: ['200 GB Drive + Sheets sync', 'Google Meet & Tasks automation', 'Live bilingual calls'],
  },
  {
    id: 'office-pro',
    category: 'office',
    name: 'VIP Office Pro',
    audience: 'For scaling business teams',
    storageLabel: '2 TB',
    storageGb: 2000,
    monthlyPrice: 12.99,
    yearlyPrice: 124.68,
    badge: 'Most Popular',
    highlights: ['2 TB shared Drive workspace', 'Enterprise Chat & Keep ready', 'High Thinking analyst'],
  },
  {
    id: 'office-studio',
    category: 'office',
    name: 'VIP Office Studio',
    audience: 'For agencies & multi-department hubs',
    storageLabel: '6 TB',
    storageGb: 6000,
    monthlyPrice: 34.99,
    yearlyPrice: 335.88,
    highlights: ['6 TB organization cloud', 'Semantic cross-file search', 'Priority search & maps'],
  },
  {
    id: 'office-ultra',
    category: 'office',
    name: 'VIP Enterprise Ultra',
    audience: 'Maximum 12 TB + Neon executive suite',
    storageLabel: '12 TB',
    storageGb: 12000,
    monthlyPrice: 69.99,
    yearlyPrice: 671.88,
    badge: 'Best Value',
    highlights: ['12 TB enterprise Drive vault', 'Exclusive 12 TB Neon access', 'Dedicated team onboarding'],
  },
];

const SLIDER_STEPS = [50, 200, 2000, 6000, 12000];
const SLIDER_LABELS = ['50 GB', '200 GB', '2 TB', '6 TB', '12 TB'];

function RollingNumber({ value, decimals = 2, prefix = '' }: { value: number; decimals?: number; prefix?: string }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (Math.abs(diff) < 0.001) return;
    const duration = 360;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + diff * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return (
    <span className="font-mono tabular-nums">
      {prefix}
      {display.toFixed(decimals)}
    </span>
  );
}

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

function isValidLuhn(digits: string): boolean {
  if (digits.length < 13 || digits.length > 16) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function VipPlansModal({
  isOpen,
  initialReason,
  currentVip,
  onClose,
  onActivateVip,
}: VipPlansModalProps) {
  const [category, setCategory] = useState<VipCategory>(
    currentVip.category !== 'none' ? currentVip.category : 'personal'
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(currentVip.billingCycle || 'monthly');
  const [sliderIdx, setSliderIdx] = useState(2); // Default highlights 2 TB tier
  const [tiltCardId, setTiltCardId] = useState<string | null>(null);
  const [tiltTransform, setTiltTransform] = useState<string>('perspective(900px) rotateX(0deg) rotateY(0deg)');
  const [flipping, setFlipping] = useState(false);

  // Checkout state
  const [checkoutPlan, setCheckoutPlan] = useState<VipPlanTier | null>(null);
  const [cardType, setCardType] = useState<'credit' | 'debit'>('credit');
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);

  if (!isOpen) return null;

  const plansForCategory = VIP_TIERS.filter((t) => t.category === category);
  const targetStorageGb = SLIDER_STEPS[sliderIdx];

  const handleCycleToggle = (next: BillingCycle) => {
    if (next === billingCycle) return;
    setFlipping(true);
    setTimeout(() => {
      setBillingCycle(next);
      setFlipping(false);
    }, 160);
  };

  const handleCardMouseMove = (id: string, e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTiltCardId(id);
    setTiltTransform(
      `perspective(900px) translateY(-8px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg)`
    );
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    if (!checkoutPlan) return;

    const digits = cardNumber.replace(/\D/g, '');
    if (!cardHolder.trim()) {
      setCheckoutError('Please enter the cardholder name.');
      return;
    }
    if (digits.length < 15 || (!isValidLuhn(digits) && digits !== '4242424242424242')) {
      setCheckoutError('Please enter a valid 15–16 digit credit or debit card number.');
      return;
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      setCheckoutError('Enter expiry in MM/YY format.');
      return;
    }
    if (!/^\d{3,4}$/.test(cvv)) {
      setCheckoutError('Enter a valid 3 or 4 digit security code.');
      return;
    }

    const last4 = digits.slice(-4);
    setCheckoutSuccess(true);
    setTimeout(() => {
      onActivateVip({
        isActive: true,
        category: checkoutPlan.category,
        planName: checkoutPlan.name,
        storageLabel: checkoutPlan.storageLabel,
        storageGb: checkoutPlan.storageGb,
        billingCycle,
        cardLast4: last4,
      });
      setCheckoutSuccess(false);
      setCheckoutPlan(null);
      onClose();
    }, 650);
  };

  const detectedBrand = cardNumber.startsWith('4')
    ? 'Visa'
    : cardNumber.startsWith('5')
      ? 'Mastercard'
      : cardNumber.startsWith('3')
        ? 'Amex'
        : 'Card';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Kortex VIP Subscription Plans"
    >
      <div className="relative w-full max-w-6xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col text-[var(--text-primary)]">
        {/* Aurora Nebula ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full bg-cyan-500/15 blur-3xl animate-aurora"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-20 w-80 h-80 rounded-full bg-purple-600/15 blur-3xl animate-aurora"
        />

        {/* Modal Header */}
        <div className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight">
                {checkoutPlan ? `Checkout · ${checkoutPlan.name}` : 'Kortex VIP Plans'}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {initialReason ||
                  'Unlock Google Drive integration, expanded cloud storage, and priority VIP features'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setCheckoutPlan(null);
              onClose();
            }}
            aria-label="Close VIP modal"
            className="p-2 rounded-xl hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="relative z-10 overflow-y-auto p-6 space-y-6">
          {checkoutPlan ? (
            /* Credit & Debit Card Checkout View */
            <div className="max-w-2xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5 p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-sky-600 dark:text-sky-400 capitalize">
                    {checkoutPlan.category} VIP
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                    {checkoutPlan.storageLabel}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold">{checkoutPlan.name}</h3>
                <div className="text-2xl font-bold font-mono tabular-nums">
                  $
                  {billingCycle === 'monthly'
                    ? checkoutPlan.monthlyPrice.toFixed(2)
                    : checkoutPlan.yearlyPrice.toFixed(2)}
                  <span className="text-xs font-normal text-[var(--text-muted)]">
                    /{billingCycle === 'monthly' ? 'month' : 'year'}
                  </span>
                </div>
                <ul className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
                  <li className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <HardDrive className="w-4 h-4 text-sky-500 shrink-0" />
                    <span>Instant Google Drive unlock</span>
                  </li>
                  {checkoutPlan.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => setCheckoutPlan(null)}
                  className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline"
                >
                  Change VIP plan
                </button>
              </div>

              <form onSubmit={handleCheckoutSubmit} className="md:col-span-7 space-y-4">
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={() => setCardType('credit')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                      cardType === 'credit'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Credit Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardType('debit')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                      cardType === 'debit'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Debit Card
                  </button>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Cardholder Name
                  </span>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder="Jordan Silva"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {cardType === 'credit' ? 'Credit' : 'Debit'} Card Number
                    </span>
                    <span className="text-xs font-mono text-[var(--text-muted)]">{detectedBrand}</span>
                  </div>
                  <div className="relative">
                    <CreditCard className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      placeholder="4242 4242 4242 4242"
                      className="w-full pl-10 pr-4 py-2.5 text-sm font-mono tabular-nums rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      Expiry (MM/YY)
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={expiry}
                      onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                      placeholder="08/29"
                      className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      Security Code (CVV)
                    </span>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="123"
                      className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </label>
                </div>

                {checkoutError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {checkoutError}
                  </p>
                )}

                {checkoutSuccess ? (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-sm font-medium flex items-center gap-2">
                    <Check className="w-4 h-4" />
                    VIP activated and Google Drive unlocked!
                  </div>
                ) : (
                  <button
                    type="submit"
                    className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-sky-500 to-violet-600 hover:opacity-95 transition-opacity flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" />
                    Pay $
                    {billingCycle === 'monthly'
                      ? checkoutPlan.monthlyPrice.toFixed(2)
                      : checkoutPlan.yearlyPrice.toFixed(2)}{' '}
                    & Unlock Google Drive
                  </button>
                )}

                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>Only the last 4 digits are saved for billing display.</span>
                </div>
              </form>
            </div>
          ) : (
            /* VIP Plan Comparison & Interactive Controls */
            <>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Category Tabs: Personal / School / Office */}
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] self-start">
                  {(
                    [
                      { id: 'personal', label: 'Personal', icon: User },
                      { id: 'school', label: 'School', icon: GraduationCap },
                      { id: 'office', label: 'Office', icon: Briefcase },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCategory(id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        category === id
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  ))}
                </div>

                {/* Monthly / Yearly 3D Flip Toggle */}
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] self-start">
                  <button
                    type="button"
                    onClick={() => handleCycleToggle('monthly')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      billingCycle === 'monthly'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCycleToggle('yearly')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      billingCycle === 'yearly'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Yearly · Save 20%
                  </button>
                </div>
              </div>

              {/* Interactive Storage Slider */}
              <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Select Storage Capacity
                  </span>
                  <span className="font-mono tabular-nums font-bold text-sky-600 dark:text-sky-400">
                    {SLIDER_LABELS[sliderIdx]} Selected
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={1}
                  value={sliderIdx}
                  onChange={(e) => setSliderIdx(Number(e.target.value))}
                  aria-label="Select storage capacity"
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                  {SLIDER_LABELS.map((lbl, idx) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setSliderIdx(idx)}
                      className={`px-1.5 py-0.5 rounded transition-colors ${
                        sliderIdx === idx ? 'text-sky-600 dark:text-sky-400 font-semibold' : ''
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* 5 VIP Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {plansForCategory.map((plan, idx) => {
                  const isSliderMatch = plan.storageGb === targetStorageGb;
                  const isCurrent =
                    currentVip.isActive && currentVip.planName === plan.name;
                  const price =
                    billingCycle === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice;

                  return (
                    <div
                      key={plan.id}
                      data-active={isSliderMatch ? 'true' : 'false'}
                      onMouseMove={(e) => handleCardMouseMove(plan.id, e)}
                      onMouseLeave={() => setTiltCardId(null)}
                      style={{
                        transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1), opacity 250ms ease',
                        transitionDelay: `${idx * 60}ms`,
                        transform:
                          tiltCardId === plan.id
                            ? tiltTransform
                            : flipping
                              ? 'perspective(900px) rotateY(85deg)'
                              : isSliderMatch
                                ? 'translateY(-4px)'
                                : 'none',
                      }}
                      className={`neon-border-card rounded-2xl p-4 bg-[var(--bg-surface)] border flex flex-col justify-between gap-4 ${
                        isSliderMatch
                          ? 'border-sky-500 shadow-md'
                          : 'border-[var(--border-hairline)]'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 min-h-[22px]">
                          <span className="text-xs font-mono tabular-nums font-bold text-sky-600 dark:text-sky-400">
                            {plan.storageLabel}
                          </span>
                          {plan.badge && (
                            <span className="badge-shimmer text-[10px] font-semibold px-2 py-0.5 rounded-md bg-gradient-to-r from-sky-500/15 to-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/20">
                              {plan.badge}
                            </span>
                          )}
                        </div>

                        <div>
                          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                            {plan.name}
                          </h3>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-snug">
                            {plan.audience}
                          </p>
                        </div>

                        <div className="pt-1">
                          <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                            <RollingNumber value={price} prefix="$" />
                            <span className="text-xs font-normal text-[var(--text-muted)]">
                              /{billingCycle === 'monthly' ? 'mo' : 'yr'}
                            </span>
                          </div>
                        </div>

                        <ul className="space-y-1.5 pt-2 border-t border-[var(--border-hairline)]">
                          {plan.highlights.map((h) => (
                            <li
                              key={h}
                              className="flex items-start gap-1.5 text-xs text-[var(--text-secondary)]"
                            >
                              <Check className="w-3.5 h-3.5 text-sky-500 mt-0.5 shrink-0" />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setCheckoutError(null);
                          setCheckoutPlan(plan);
                        }}
                        className={`w-full py-2 px-3 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                          isCurrent
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                            : isSliderMatch
                              ? 'text-white bg-gradient-to-r from-sky-500 to-violet-600 hover:opacity-95'
                              : 'bg-[var(--bg-elevated)] hover:bg-sky-500 hover:text-white text-[var(--text-primary)]'
                        }`}
                      >
                        {isCurrent ? 'Current Plan' : 'Choose with Card'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
