import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { SHIPPING_ZONES } from '../shared/constants.ts';
import type { Product, ShippingZoneId, StoreSettings } from '../shared/types.ts';
import { submitOrder, type CreateOrderResponse } from '../lib/api.ts';
import { CategoryVisual } from './CategoryVisual.tsx';

export interface CartEntry {
  product: Product;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  items: CartEntry[];
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onOrderCreated: (code: string, phone: string) => void;
}

export function CartDrawer({
  open,
  items,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [zoneId, setZoneId] = useState<ShippingZoneId>('faisal_giza');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<CreateOrderResponse | null>(null);
  const [copiedField, setCopiedField] = useState<'msg' | 'wallet' | 'code' | null>(null);

  const subtotal = items.reduce((sum, entry) => sum + entry.product.price * entry.quantity, 0);
  const shippingFee = items.length > 0 ? settings.shippingFees[zoneId] ?? 50 : 0;
  const total = subtotal + shippingFee;

  const handleCopy = async (text: string, field: 'msg' | 'wallet' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // ignore clipboard errors gracefully
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (items.length === 0) {
      setError('السلة فارغة.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        zoneId,
        notes: notes.trim() || undefined,
        items: items.map((entry) => ({
          productId: entry.product.id,
          quantity: entry.quantity,
        })),
      });
      setConfirmation(response);
      onClearCart();
      onOrderCreated(response.order.code, response.order.phone);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء تأكيد الطلب.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    onClose();
  };

  const startNewOrder = () => {
    setConfirmation(null);
    setCustomerName('');
    setPhone('');
    setAddress('');
    setNotes('');
    setError(null);
    onClose();
  };

  const whatsappHref = confirmation
    ? `https://wa.me/${confirmation.whatsappNumber}?text=${encodeURIComponent(
        confirmation.confirmationMessage
      )}`
    : '#';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="سلة المشتريات"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/55 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="relative w-full max-w-md h-full bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-red-600" />
                <h2 className="text-lg font-display font-bold text-zinc-950 dark:text-white">
                  {confirmation ? 'تم تسجيل طلبك بنجاح' : 'سلة الطلبات'}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="إغلاق السلة"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {confirmation ? (
                <div className="space-y-5">
                  <div className="rounded-xl bg-zinc-950 text-white p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-zinc-400">كود مراجعة ومتابعة الأوردر</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(confirmation.order.code, 'code')}
                        className="inline-flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        {copiedField === 'code' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedField === 'code' ? 'تم النسخ' : 'نسخ الكود'}</span>
                      </button>
                    </div>
                    <p className="text-3xl font-mono-num font-bold tracking-wider text-red-500">
                      {confirmation.order.code}
                    </p>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      احتفظ بالكود مع رقم موبايلك لمراجعة حالة الأوردر وتكلفة الشحن والوقت المتبقي للتحضير في أي لحظة.
                    </p>
                  </div>

                  {/* Wallet box */}
                  <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/25 p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-red-700 dark:text-red-400 font-display font-bold text-sm">
                      <Wallet className="w-4 h-4" />
                      <span>لتأكيد الأوردر وسرعة التحضير حول محفظة على:</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xl font-mono-num font-bold text-zinc-950 dark:text-white tracking-wider">
                        {confirmation.walletNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(confirmation.walletNumber, 'wallet')}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-zinc-900 border border-red-200 dark:border-red-800 text-zinc-900 dark:text-white hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {copiedField === 'wallet' ? 'تم النسخ' : 'نسخ الرقم'}
                      </button>
                    </div>
                  </div>

                  {/* Exact Formatted Order Message */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        رسالة تأكيد الأوردر الجاهزة
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(confirmation.confirmationMessage, 'msg')}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                      >
                        {copiedField === 'msg' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedField === 'msg' ? 'تم نسخ الرسالة' : 'نسخ الرسالة'}</span>
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap text-xs leading-relaxed p-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 font-sans">
                      {confirmation.confirmationMessage}
                    </pre>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 pt-1">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3.5 px-5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-display font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-600 dark:hover:bg-red-600 dark:hover:text-white transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>إرسال الأوردر الآن عبر واتساب</span>
                    </a>
                    <a
                      href="#track-order"
                      onClick={handleClose}
                      className="w-full py-3 px-5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white font-display font-semibold text-sm text-center hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                    >
                      مراجعة ومتابعة حالة الأوردر
                    </a>
                    <button
                      type="button"
                      onClick={startNewOrder}
                      className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white pt-1 cursor-pointer"
                    >
                      العودة للتسوق
                    </button>
                  </div>
                </div>
              ) : items.length === 0 ? (
                <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center gap-3 text-zinc-500 dark:text-zinc-400">
                  <ShoppingBag className="w-12 h-12 opacity-30" />
                  <p className="font-display font-bold text-base text-zinc-800 dark:text-zinc-200">
                    سلتك فارغة حالياً
                  </p>
                  <p className="text-sm max-w-[240px]">
                    تصفح أقسام مصطفى ساحر وأضف ألعاب المقالب والسحر والهدايا التي تعجبك.
                  </p>
                </div>
              ) : (
                <>
                  {/* Items List */}
                  <div className="space-y-3">
                    {items.map(({ product, quantity }) => (
                      <div
                        key={product.id}
                        className="flex gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50"
                      >
                        <div className="w-18 h-18 rounded-lg overflow-hidden shrink-0 bg-zinc-200 dark:bg-zinc-800">
                          <CategoryVisual
                            src={product.image}
                            alt={product.name}
                            visualType={product.visualType}
                            categoryId={product.categoryId}
                          />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-display font-bold text-zinc-950 dark:text-white leading-snug line-clamp-2">
                              {product.name}
                            </h4>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(product.id)}
                              aria-label="حذف المنتج"
                              className="text-zinc-400 hover:text-red-600 transition-colors shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <div className="inline-flex items-center border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-950">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(product.id, quantity - 1)}
                                className="w-7 h-7 flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                                aria-label="إنقاص"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-7 text-center text-xs font-mono-num font-bold">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(product.id, quantity + 1)}
                                className="w-7 h-7 flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                                aria-label="زيادة"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <span className="text-sm font-mono-num font-bold text-red-600 dark:text-red-500">
                              {product.price * quantity} ج.م
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Checkout Form */}
                  <form id="checkout-form" onSubmit={handleSubmit} className="space-y-4 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                    <h3 className="text-sm font-display font-bold text-zinc-950 dark:text-white">
                      لتأكيد الأوردر برجاء إدخال البيانات:
                    </h3>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                          اسم العميل *
                        </label>
                        <input
                          required
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="مثال: محمد أحمد"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                          رقم الموبايل *
                        </label>
                        <input
                          required
                          type="tel"
                          dir="ltr"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="01XXXXXXXXX"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-right font-mono-num text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                          منطقة الشحن *
                        </label>
                        <select
                          value={zoneId}
                          onChange={(e) => setZoneId(e.target.value as ShippingZoneId)}
                          className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
                        >
                          {(Object.keys(SHIPPING_ZONES) as ShippingZoneId[]).map((key) => (
                            <option key={key} value={key}>
                              {SHIPPING_ZONES[key].label} — {settings.shippingFees[key]} ج.م ({SHIPPING_ZONES[key].eta})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                          العنوان بالتفصيل *
                        </label>
                        <textarea
                          required
                          rows={2}
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="المحافظة، المنطقة، الشارع، رقم العمارة والشقة..."
                          className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600 resize-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                          ملاحظات إضافية (اختياري)
                        </label>
                        <input
                          type="text"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="مثال: لون معين أو تغليف هدية"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl bg-zinc-100 dark:bg-zinc-900 p-3.5 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      لتأكيد الأوردر وسرعة التحضير حول محفظة على رقم{' '}
                      <span className="font-mono-num font-bold text-red-600 dark:text-red-400">
                        {settings.walletNumber}
                      </span>{' '}
                      وسيتم توليد كود متابعة فوري لك بعد تسجيل الطلب.
                    </div>

                    {error && (
                      <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                        {error}
                      </div>
                    )}
                  </form>
                </>
              )}
            </div>

            {/* Footer Totals */}
            {!confirmation && items.length > 0 && (
              <div className="px-5 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 space-y-3">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>تكلفة المنتجات</span>
                    <span className="font-mono-num">{subtotal} ج.م</span>
                  </div>
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>تكلفة الشحن</span>
                    <span className="font-mono-num">{shippingFee} ج.م</span>
                  </div>
                  <div className="flex justify-between font-display font-bold text-base text-zinc-950 dark:text-white pt-1.5 border-t border-zinc-200 dark:border-zinc-700">
                    <span>الإجمالي النهائي</span>
                    <span className="font-mono-num text-red-600 dark:text-red-500">
                      {total} ج.م
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-display font-bold text-sm transition-colors cursor-pointer"
                >
                  {submitting ? 'جاري تسجيل الطلب وتوليد الكود...' : 'تأكيد الأوردر وتوليد كود المتابعة'}
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
