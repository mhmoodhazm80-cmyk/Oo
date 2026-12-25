import { motion } from 'framer-motion';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Package,
  Search,
  Truck,
  Wallet,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ORDER_STAGES } from '../shared/constants.ts';
import type { Order, OrderStage, SiteContent } from '../shared/types.ts';
import { trackOrder } from '../lib/api.ts';

interface OrderTrackerProps {
  prefill?: { code: string; phone: string } | null;
  content: SiteContent;
}

const STAGE_ICONS: Record<OrderStage, typeof Clock> = {
  pending: Clock,
  preparing: Package,
  with_courier: Truck,
  delivered: CheckCircle2,
};

function formatRemainingText(order: Order): string {
  if (order.stage === 'delivered') return 'تم تسليم الطلب للعميل بنجاح';
  if (order.stage === 'with_courier') {
    return order.estimatedDeliveryDate
      ? `مع المندوب — الموعد المتوقع: ${order.estimatedDeliveryDate}`
      : 'خرج للتوصيل مع شركة الشحن الآن';
  }
  const parts: string[] = [];
  if (order.estimatedDays && order.estimatedDays > 0) {
    parts.push(`خلال ${order.estimatedDays} ${order.estimatedDays === 1 ? 'يوم' : 'أيام'}`);
  } else if (order.estimatedPrepMinutes > 0) {
    parts.push(`خلال حوالي ${order.estimatedPrepMinutes} دقيقة`);
  }
  if (order.estimatedDeliveryDate) {
    parts.push(`(${order.estimatedDeliveryDate})`);
  }
  return parts.length > 0 ? `الموعد المتوقع: ${parts.join(' ')}` : 'جاري تحديد موعد التسليم';
}

export function OrderTracker({ prefill, content }: OrderTrackerProps) {
  const [code, setCode] = useState(prefill?.code || '');
  const [phone, setPhone] = useState(prefill?.phone || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ order: Order; walletNumber: string } | null>(null);
  const [copiedWallet, setCopiedWallet] = useState(false);

  useEffect(() => {
    if (prefill?.code && prefill?.phone) {
      setCode(prefill.code);
      setPhone(prefill.phone);
    }
  }, [prefill]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await trackOrder(code.trim(), phone.trim());
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'تعذر العثور على الطلب.');
    } finally {
      setLoading(false);
    }
  };

  const activeStageIndex = result
    ? ORDER_STAGES.findIndex((s) => s.id === result.order.stage)
    : -1;

  const copyWallet = async (wallet: string) => {
    try {
      await navigator.clipboard.writeText(wallet);
      setCopiedWallet(true);
      setTimeout(() => setCopiedWallet(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <section
      id="track-order"
      className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-zinc-200 dark:border-zinc-800"
    >
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-2xl mx-auto mb-10 space-y-3"
        >
          <p className="text-xs font-semibold text-red-600 dark:text-red-500">
            {content.trackKicker}
          </p>
          <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-zinc-950 dark:text-white">
            {content.trackTitle}
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
            {content.trackSubtitle}
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          onSubmit={handleSubmit}
          className="bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-7"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5">
              <label
                htmlFor="track-code"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
              >
                كود الأوردر
              </label>
              <input
                id="track-code"
                type="text"
                dir="ltr"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="MS-1042"
                className="w-full px-4 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white font-mono-num text-sm text-right focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="track-phone"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
              >
                رقم الموبايل
              </label>
              <input
                id="track-phone"
                type="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01000000000"
                className="w-full px-4 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white font-mono-num text-sm text-right focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Search className="w-4 h-4" />
                <span>{loading ? 'جاري البحث...' : 'عرض حالة الطلب'}</span>
              </button>
            </div>
          </div>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3">
            مثال للتجربة:{' '}
            <button
              type="button"
              onClick={() => {
                setCode('MS-1042');
                setPhone('01000000000');
              }}
              className="font-mono-num font-bold text-zinc-900 dark:text-zinc-100 underline decoration-red-600 underline-offset-4 hover:text-red-600 cursor-pointer"
            >
              MS-1042
            </button>{' '}
            — رقم <span className="font-mono-num">01000000000</span>
          </p>

          {error && (
            <div className="mt-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
        </motion.form>

        {/* Tracked Order Result */}
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 sm:p-8 space-y-7"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span>طلب رقم</span>
                  <span className="font-mono-num font-bold text-zinc-950 dark:text-white">
                    {result.order.code}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{result.order.customerName}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-display font-extrabold text-zinc-950 dark:text-white">
                  {ORDER_STAGES[activeStageIndex]?.label || 'جاري المراجعة'}
                </h3>
                <p className="text-sm text-red-600 dark:text-red-400 font-semibold inline-flex items-center gap-1.5">
                  <CalendarClock className="w-4 h-4 shrink-0" />
                  <span>{formatRemainingText(result.order)}</span>
                </p>
              </div>

              <div className="text-right sm:text-left space-y-1">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">إجمالي التكلفة بالشحن</p>
                <p className="text-3xl font-mono-num font-bold text-zinc-950 dark:text-white">
                  {result.order.total} ج.م
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {result.order.walletConfirmed
                    ? 'تم تأكيد تحويل المحفظة'
                    : 'في انتظار تأكيد تحويل المحفظة'}
                </p>
              </div>
            </div>

            {/* Stage Stepper */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {ORDER_STAGES.map((stage, idx) => {
                const Icon = STAGE_ICONS[stage.id];
                const isDone = idx <= activeStageIndex;
                const isCurrent = idx === activeStageIndex;
                return (
                  <div
                    key={stage.id}
                    className={`rounded-xl p-4 border transition-colors ${
                      isCurrent
                        ? 'border-red-600 bg-red-50/70 dark:bg-red-950/25'
                        : isDone
                        ? 'border-zinc-900 dark:border-zinc-200 bg-zinc-50 dark:bg-zinc-900'
                        : 'border-zinc-200 dark:border-zinc-800 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Icon
                        className={`w-5 h-5 ${
                          isCurrent
                            ? 'text-red-600 dark:text-red-500'
                            : isDone
                            ? 'text-zinc-950 dark:text-white'
                            : 'text-zinc-400'
                        }`}
                      />
                      <span className="text-xs font-mono-num text-zinc-400">0{idx + 1}</span>
                    </div>
                    <p className="text-sm font-display font-bold text-zinc-950 dark:text-white">
                      {stage.shortLabel}
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                      {stage.description}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Shipping Company & Admin Description */}
            {(result.order.shippingCompany ||
              result.order.shippingCompanyNotes ||
              result.order.prepMessage) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(result.order.shippingCompany || result.order.shippingCompanyNotes) && (
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-display font-bold text-zinc-950 dark:text-white">
                      <Truck className="w-4 h-4 text-red-600" />
                      <span>شركة الشحن: {result.order.shippingCompany || 'قيد التحديد'}</span>
                    </div>
                    {result.order.shippingCompanyNotes && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                        {result.order.shippingCompanyNotes}
                      </p>
                    )}
                  </div>
                )}

                {result.order.prepMessage && (
                  <div className="rounded-xl bg-zinc-100 dark:bg-zinc-900 p-4 space-y-1">
                    <p className="text-xs font-display font-bold text-zinc-950 dark:text-white">
                      ملاحظة ووصف من المتجر:
                    </p>
                    <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      {result.order.prepMessage}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Items & Cost Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
              <div className="space-y-3">
                <h4 className="text-sm font-display font-bold text-zinc-950 dark:text-white">
                  المنتجات المطلوبة
                </h4>
                <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border-y border-zinc-200 dark:border-zinc-800">
                  {result.order.items.map((item, i) => (
                    <div
                      key={`${item.productId}-${i}`}
                      className="py-3 flex items-center justify-between gap-4 text-sm"
                    >
                      <span className="text-zinc-800 dark:text-zinc-200">
                        {item.name}{' '}
                        <span className="text-zinc-400 font-mono-num">× {item.quantity}</span>
                      </span>
                      <span className="font-mono-num font-bold text-zinc-950 dark:text-white shrink-0">
                        {item.price * item.quantity} ج.م
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-sm font-display font-bold text-zinc-950 dark:text-white">
                  تفاصيل التكلفة والشحن
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>تكلفة الأوردر</span>
                    <span className="font-mono-num">{result.order.subtotal} ج.م</span>
                  </div>
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>تكلفة الشحن ({result.order.zoneLabel})</span>
                    <span className="font-mono-num">{result.order.shippingFee} ج.م</span>
                  </div>
                  <div className="flex justify-between font-display font-bold text-base text-zinc-950 dark:text-white pt-2 border-t border-zinc-200 dark:border-zinc-800">
                    <span>الإجمالي</span>
                    <span className="font-mono-num text-red-600 dark:text-red-500">
                      {result.order.total} ج.م
                    </span>
                  </div>
                </div>

                {!result.order.walletConfirmed && (
                  <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/20 p-3.5 flex items-center justify-between gap-3">
                    <div className="text-xs text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-red-600 shrink-0" />
                      <span>
                        تحويل محفظة على:{' '}
                        <span className="font-mono-num font-bold text-zinc-950 dark:text-white">
                          {result.walletNumber}
                        </span>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyWallet(result.walletNumber)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline shrink-0 cursor-pointer"
                    >
                      {copiedWallet ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedWallet ? 'تم' : 'نسخ'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
