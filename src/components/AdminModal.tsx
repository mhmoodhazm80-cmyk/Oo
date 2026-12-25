import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Database,
  LogOut,
  PackagePlus,
  Pencil,
  RefreshCw,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CATEGORIES, ORDER_STAGES } from '../shared/constants.ts';
import type {
  CategoryId,
  Order,
  OrderStage,
  Product,
  PublicSyncStatus,
  StoreSettings,
} from '../shared/types.ts';
import {
  createAdminProduct,
  deleteAdminOrder,
  deleteAdminProduct,
  fetchAdminAuthState,
  fetchAdminDashboard,
  loginAdmin,
  logoutAdmin,
  setupAdminPassword,
  triggerManualGitHubSync,
  updateAdminOrder,
  updateAdminProduct,
  updateAdminSettings,
} from '../lib/api.ts';

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  onStoreChanged: () => void;
}

type AdminTab = 'orders' | 'products' | 'settings';

export function AdminModal({ open, onClose, onStoreChanged }: AdminModalProps) {
  // In-memory session token ONLY (never persisted in localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [sync, setSync] = useState<PublicSyncStatus | null>(null);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);

  // Product editor state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pCat, setPCat] = useState<CategoryId>('pranks');
  const [pPrice, setPPrice] = useState('');
  const [pOldPrice, setPOldPrice] = useState('');
  const [pStock, setPStock] = useState('15');
  const [pBadge, setPBadge] = useState('');
  const [pImage, setPImage] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pFeatured, setPFeatured] = useState(true);

  const flashFeedback = (msg: string) => {
    setFeedback(msg);
    setPanelError(null);
    setTimeout(() => setFeedback(null), 2600);
  };

  const loadDashboard = useCallback(async (sessionToken: string) => {
    const data = await fetchAdminDashboard(sessionToken);
    setOrders(data.orders);
    setProducts(data.products);
    setSettings(data.settings);
    setSync(data.sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    setAuthError(null);
    fetchAdminAuthState()
      .then((state) => {
        setNeedsSetup(state.needsFirstRunSetup);
        setEnvConfigured(state.envConfigured);
      })
      .catch(() => {});

    if (token) {
      loadDashboard(token).catch(() => {
        setToken(null);
      });
    }
  }, [open, token, loadDashboard]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (needsSetup) {
        if (password.length < 6) {
          throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
        }
        if (password !== confirmPassword) {
          throw new Error('كلمتا المرور غير متطابقتين.');
        }
        const { token: newToken } = await setupAdminPassword(password);
        setToken(newToken);
        setNeedsSetup(false);
        setPassword('');
        setConfirmPassword('');
        await loadDashboard(newToken);
      } else {
        const { token: newToken } = await loginAdmin(password);
        setToken(newToken);
        setPassword('');
        await loadDashboard(newToken);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin(token);
    setToken(null);
    setPassword('');
    setPanelError(null);
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setPName('');
    setPCat('pranks');
    setPPrice('');
    setPOldPrice('');
    setPStock('15');
    setPBadge('');
    setPImage('');
    setPDesc('');
    setPFeatured(true);
  };

  const startEditProduct = (product: Product) => {
    setEditingProductId(product.id);
    setPName(product.name);
    setPCat(product.categoryId);
    setPPrice(String(product.price));
    setPOldPrice(product.oldPrice ? String(product.oldPrice) : '');
    setPStock(String(product.stock));
    setPBadge(product.badge || '');
    setPImage(product.image || '');
    setPDesc(product.description || '');
    setPFeatured(product.featured);
  };

  const handleProductSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPanelError(null);
    setBusyMessage(editingProductId ? 'جاري تعديل المنتج...' : 'جاري إضافة المنتج...');
    try {
      const payload = {
        name: pName.trim(),
        categoryId: pCat,
        price: Number(pPrice),
        oldPrice: pOldPrice ? Number(pOldPrice) : undefined,
        stock: Number(pStock),
        badge: pBadge.trim() || undefined,
        image: pImage.trim() || undefined,
        description: pDesc.trim(),
        featured: pFeatured,
      };
      if (editingProductId) {
        const res = await updateAdminProduct(token, editingProductId, payload);
        setSync(res.sync);
        flashFeedback('تم تحديث المنتج ومزامنته بنجاح.');
      } else {
        const res = await createAdminProduct(token, payload);
        setSync(res.sync);
        flashFeedback('تمت إضافة المنتج الجديد بنجاح.');
      }
      resetProductForm();
      await loadDashboard(token);
      onStoreChanged();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'تعذر حفظ المنتج.');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!token) return;
    setBusyMessage('جاري حذف المنتج...');
    try {
      const res = await deleteAdminProduct(token, id);
      setSync(res.sync);
      await loadDashboard(token);
      onStoreChanged();
      flashFeedback('تم حذف المنتج.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'تعذر حذف المنتج.');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleOrderUpdate = async (
    code: string,
    patch: {
      stage?: OrderStage;
      estimatedPrepMinutes?: number;
      shippingFee?: number;
      prepMessage?: string;
      walletConfirmed?: boolean;
    }
  ) => {
    if (!token) return;
    setBusyMessage(`جاري تحديث الأوردر ${code}...`);
    try {
      const res = await updateAdminOrder(token, code, patch);
      setOrders((prev) => prev.map((o) => (o.code === code ? res.order : o)));
      setSync(res.sync);
      flashFeedback(`تم حفظ حالة الأوردر ${code}.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'تعذر تحديث الأوردر.');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDeleteOrder = async (code: string) => {
    if (!token) return;
    setBusyMessage(`جاري حذف الأوردر ${code}...`);
    try {
      const res = await deleteAdminOrder(token, code);
      setOrders((prev) => prev.filter((o) => o.code !== code));
      setSync(res.sync);
      flashFeedback('تم حذف الأوردر.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'تعذر حذف الأوردر.');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !settings) return;
    setBusyMessage('جاري حفظ الإعدادات...');
    try {
      const res = await updateAdminSettings(token, settings);
      setSettings(res.settings);
      setSync(res.sync);
      onStoreChanged();
      flashFeedback('تم حفظ إعدادات المتجر والشحن.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleManualSync = async () => {
    if (!token) return;
    setBusyMessage('جاري المزامنة مع GitHub...');
    setPanelError(null);
    try {
      const res = await triggerManualGitHubSync(token);
      setSync(res.sync);
      await loadDashboard(token);
      onStoreChanged();
      flashFeedback(
        res.sync.mode === 'github'
          ? 'تمت المزامنة المباشرة مع مستودع GitHub بنجاح.'
          : 'تم تحديث قاعدة البيانات المحلية بنجاح.'
      );
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'فشلت المزامنة مع GitHub.');
    } finally {
      setBusyMessage(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="لوحة تحكم الإدارة"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-5xl max-h-[90vh] bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-red-600" />
                <div>
                  <h2 className="text-base sm:text-lg font-display font-bold text-zinc-950 dark:text-white">
                    لوحة تحكم مصطفى ساحر
                  </h2>
                  {sync && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {sync.mode === 'github'
                        ? `مزامنة GitHub مفعّلة (${sync.repoDisplay})`
                        : 'وضع الحفظ المحلي (أضف GITHUB_TOKEN و GITHUB_REPO في Vercel للتزامن السحابي)'}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {token && (
                  <>
                    <button
                      type="button"
                      onClick={handleManualSync}
                      disabled={Boolean(busyMessage)}
                      className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${busyMessage ? 'animate-spin' : ''}`} />
                      <span>مزامنة</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>خروج</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="إغلاق لوحة التحكم"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {!token ? (
              <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
                <form
                  onSubmit={handleAuthSubmit}
                  className="w-full max-w-sm space-y-5 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6"
                >
                  <div className="space-y-1.5 text-center">
                    <h3 className="text-xl font-display font-bold text-zinc-950 dark:text-white">
                      {needsSetup ? 'تعيين كلمة مرور الإدارة لأول مرة' : 'تسجيل دخول الأدمن'}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {needsSetup
                        ? 'اختر كلمة مرور خاصة بك لإدارة المنتجات والأوردرات والمزامنة مع GitHub. يمكنك أيضاً ضبط ADMIN_PASSWORD في Vercel لاحقاً.'
                        : envConfigured
                        ? 'أدخل كلمة المرور المضبوطة في إعدادات السيرفر.'
                        : 'أدخل كلمة مرور الإدارة للمتابعة.'}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        كلمة المرور
                      </label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
                      />
                    </div>

                    {needsSetup && (
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                          تأكيد كلمة المرور
                        </label>
                        <input
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
                        />
                      </div>
                    )}
                  </div>

                  {authError && (
                    <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                      {authError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-sm transition-colors cursor-pointer"
                  >
                    {authLoading
                      ? 'جاري التحقق...'
                      : needsSetup
                      ? 'حفظ كلمة المرور والدخول'
                      : 'دخول للوحة التحكم'}
                  </button>
                </form>
              </div>
            ) : (
              <>
                {/* Tabs */}
                <div className="flex items-center justify-between gap-4 px-5 sm:px-6 pt-4 pb-3 border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                  <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-xl shrink-0">
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-display font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        tab === 'orders'
                          ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>الأوردرات ({orders.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('products')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-display font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        tab === 'products'
                          ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      <PackagePlus className="w-3.5 h-3.5" />
                      <span>المنتجات ({products.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('settings')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-display font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        tab === 'settings'
                          ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      <span>الإعدادات و GitHub</span>
                    </button>
                  </div>

                  {feedback && (
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5 shrink-0">
                      <Check className="w-3.5 h-3.5 text-red-600" />
                      {feedback}
                    </span>
                  )}
                  {busyMessage && !feedback && (
                    <span className="text-xs text-zinc-500 shrink-0">{busyMessage}</span>
                  )}
                </div>

                {panelError && (
                  <div className="mx-6 mt-3 p-3 rounded-lg bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                    {panelError}
                  </div>
                )}

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                  {tab === 'orders' && (
                    <div className="space-y-4">
                      {orders.length === 0 ? (
                        <p className="text-center text-sm text-zinc-500 py-12">
                          لا توجد أوردرات مسجلة حتى الآن.
                        </p>
                      ) : (
                        orders.map((order) => (
                          <div
                            key={order.code}
                            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-4 sm:p-5 space-y-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                                  <span className="font-mono-num font-bold text-red-600 dark:text-red-400">
                                    {order.code}
                                  </span>
                                  <span>·</span>
                                  <span>{order.zoneLabel}</span>
                                  <span>·</span>
                                  <span className="font-mono-num">{order.phone}</span>
                                </div>
                                <h4 className="font-display font-bold text-zinc-950 dark:text-white">
                                  {order.customerName}
                                </h4>
                                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                  {order.address}
                                </p>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="text-left">
                                  <p className="text-sm font-mono-num font-bold text-zinc-950 dark:text-white">
                                    {order.total} ج.م
                                  </p>
                                  <p className="text-[11px] text-zinc-500">
                                    شامل شحن {order.shippingFee} ج.م
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteOrder(order.code)}
                                  className="p-2 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                                  aria-label="حذف الأوردر"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <div className="text-xs text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-950 rounded-lg p-3 border border-zinc-200 dark:border-zinc-800 space-y-1">
                              {order.items.map((item, idx) => (
                                <div key={idx} className="flex justify-between">
                                  <span>
                                    {item.name} × {item.quantity}
                                  </span>
                                  <span className="font-mono-num">{item.price * item.quantity} ج.م</span>
                                </div>
                              ))}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                              <div>
                                <label className="block text-[11px] text-zinc-500 mb-1">
                                  مرحلة الأوردر
                                </label>
                                <select
                                  value={order.stage}
                                  onChange={(e) =>
                                    handleOrderUpdate(order.code, {
                                      stage: e.target.value as OrderStage,
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                                >
                                  {ORDER_STAGES.map((st) => (
                                    <option key={st.id} value={st.id}>
                                      {st.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] text-zinc-500 mb-1">
                                  فاضل كام دقيقة للتحضير
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  defaultValue={order.estimatedPrepMinutes}
                                  onBlur={(e) =>
                                    handleOrderUpdate(order.code, {
                                      estimatedPrepMinutes: Number(e.target.value),
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono-num text-zinc-950 dark:text-white"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] text-zinc-500 mb-1">
                                  تكلفة الشحن (ج.م)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  defaultValue={order.shippingFee}
                                  onBlur={(e) =>
                                    handleOrderUpdate(order.code, {
                                      shippingFee: Number(e.target.value),
                                    })
                                  }
                                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono-num text-zinc-950 dark:text-white"
                                />
                              </div>

                              <label className="flex items-center gap-2 text-xs text-zinc-800 dark:text-zinc-200 h-9 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={order.walletConfirmed}
                                  onChange={(e) =>
                                    handleOrderUpdate(order.code, {
                                      walletConfirmed: e.target.checked,
                                    })
                                  }
                                  className="accent-red-600 w-4 h-4"
                                />
                                <span>تأكيد تحويل المحفظة</span>
                              </label>
                            </div>

                            <div>
                              <label className="block text-[11px] text-zinc-500 mb-1">
                                رسالة تظهر للعميل في صفحة المراجعة
                              </label>
                              <input
                                type="text"
                                defaultValue={order.prepMessage}
                                onBlur={(e) =>
                                  handleOrderUpdate(order.code, { prepMessage: e.target.value })
                                }
                                placeholder="مثال: جاري تغليف الأوردر وسيتحرك المندوب خلال 15 دقيقة"
                                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                              />
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {tab === 'products' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      <form
                        onSubmit={handleProductSubmit}
                        className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-4 space-y-3 h-fit"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="font-display font-bold text-sm text-zinc-950 dark:text-white">
                            {editingProductId ? 'تعديل المنتج' : 'إضافة منتج جديد'}
                          </h3>
                          {editingProductId && (
                            <button
                              type="button"
                              onClick={resetProductForm}
                              className="text-xs text-red-600 hover:underline cursor-pointer"
                            >
                              إلغاء التعديل
                            </button>
                          )}
                        </div>

                        <input
                          required
                          value={pName}
                          onChange={(e) => setPName(e.target.value)}
                          placeholder="اسم المنتج"
                          className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-white"
                        />

                        <select
                          value={pCat}
                          onChange={(e) => setPCat(e.target.value as CategoryId)}
                          className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-white"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>

                        <div className="grid grid-cols-3 gap-2">
                          <input
                            required
                            type="number"
                            min={1}
                            value={pPrice}
                            onChange={(e) => setPPrice(e.target.value)}
                            placeholder="السعر"
                            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm font-mono-num text-zinc-950 dark:text-white"
                          />
                          <input
                            type="number"
                            min={0}
                            value={pOldPrice}
                            onChange={(e) => setPOldPrice(e.target.value)}
                            placeholder="قبل الخصم"
                            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm font-mono-num text-zinc-950 dark:text-white"
                          />
                          <input
                            type="number"
                            min={0}
                            value={pStock}
                            onChange={(e) => setPStock(e.target.value)}
                            placeholder="الكمية"
                            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm font-mono-num text-zinc-950 dark:text-white"
                          />
                        </div>

                        <input
                          value={pBadge}
                          onChange={(e) => setPBadge(e.target.value)}
                          placeholder="وصف قصير (مثال: الأكثر مبيعاً / حصري)"
                          className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-white"
                        />

                        <input
                          value={pImage}
                          onChange={(e) => setPImage(e.target.value)}
                          dir="ltr"
                          placeholder="رابط صورة المنتج (اختياري)"
                          className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-right text-zinc-950 dark:text-white"
                        />

                        <textarea
                          rows={2}
                          value={pDesc}
                          onChange={(e) => setPDesc(e.target.value)}
                          placeholder="وصف المنتج"
                          className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-white resize-none"
                        />

                        <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pFeatured}
                            onChange={(e) => setPFeatured(e.target.checked)}
                            className="accent-red-600"
                          />
                          <span>عرض ضمن المنتجات المميزة بالصفحة الرئيسية</span>
                        </label>

                        <button
                          type="submit"
                          className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-sm cursor-pointer"
                        >
                          {editingProductId ? 'حفظ التعديلات' : 'إضافة المنتج للمتجر'}
                        </button>
                      </form>

                      <div className="lg:col-span-7 space-y-2.5">
                        {products.map((product) => {
                          const cat = CATEGORIES.find((c) => c.id === product.categoryId);
                          return (
                            <div
                              key={product.id}
                              className="flex items-center justify-between gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
                            >
                              <div className="min-w-0">
                                <p className="font-display font-bold text-sm text-zinc-950 dark:text-white truncate">
                                  {product.name}
                                </p>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                  {cat?.shortName} ·{' '}
                                  <span className="font-mono-num text-red-600 dark:text-red-400 font-bold">
                                    {product.price} ج.م
                                  </span>{' '}
                                  · متاح {product.stock}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEditProduct(product)}
                                  className="p-2 rounded-lg text-zinc-500 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                                  aria-label="تعديل"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProduct(product.id)}
                                  className="p-2 rounded-lg text-zinc-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                                  aria-label="حذف"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {tab === 'settings' && settings && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      <form onSubmit={handleSaveSettings} className="lg:col-span-7 space-y-4">
                        <h3 className="font-display font-bold text-base text-zinc-950 dark:text-white">
                          إعدادات المتجر والشحن
                        </h3>

                        <div>
                          <label className="block text-xs text-zinc-500 mb-1">
                            الشريط الإعلاني أعلى الموقع
                          </label>
                          <input
                            value={settings.announcement}
                            onChange={(e) =>
                              setSettings({ ...settings, announcement: e.target.value })
                            }
                            className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-white"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs text-zinc-500 mb-1">
                              رقم المحفظة لتحويل التأكيد
                            </label>
                            <input
                              dir="ltr"
                              value={settings.walletNumber}
                              onChange={(e) =>
                                setSettings({ ...settings, walletNumber: e.target.value })
                              }
                              className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm font-mono-num text-right text-zinc-950 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-zinc-500 mb-1">
                              وقت التحضير الافتراضي (دقيقة)
                            </label>
                            <input
                              type="number"
                              min={5}
                              value={settings.defaultPrepMinutes}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  defaultPrepMinutes: Number(e.target.value),
                                })
                              }
                              className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm font-mono-num text-zinc-950 dark:text-white"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs text-zinc-500 mb-1">
                              شحن فيصل / الجيزة
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={settings.shippingFees.faisal_giza}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  shippingFees: {
                                    ...settings.shippingFees,
                                    faisal_giza: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm font-mono-num text-zinc-950 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-zinc-500 mb-1">
                              شحن القاهرة الكبرى
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={settings.shippingFees.cairo}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  shippingFees: {
                                    ...settings.shippingFees,
                                    cairo: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm font-mono-num text-zinc-950 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-zinc-500 mb-1">
                              شحن المحافظات
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={settings.shippingFees.governorates}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  shippingFees: {
                                    ...settings.shippingFees,
                                    governorates: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm font-mono-num text-zinc-950 dark:text-white"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-sm cursor-pointer"
                        >
                          حفظ الإعدادات ومزامنتها
                        </button>
                      </form>

                      <div className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-5 space-y-4">
                        <div className="flex items-center gap-2 font-display font-bold text-sm text-zinc-950 dark:text-white">
                          <Database className="w-4 h-4 text-red-600" />
                          <span>ربط قاعدة البيانات مع GitHub و Vercel</span>
                        </div>

                        <div className="text-xs space-y-2 text-zinc-700 dark:text-zinc-300">
                          <div className="flex justify-between">
                            <span className="text-zinc-500">الوضع الحالي:</span>
                            <span className="font-bold">
                              {sync?.mode === 'github' ? 'متصل بـ GitHub' : 'حفظ محلي مؤقت'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-zinc-500">المستودع:</span>
                            <span className="font-mono-num">{sync?.repoDisplay || 'غير مضبوط'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-zinc-500">مسار الملف:</span>
                            <span className="font-mono-num">{sync?.dbPath}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-zinc-500">الفرع:</span>
                            <span className="font-mono-num">{sync?.branch}</span>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                          <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                            المتغيرات المطلوبة في Vercel Environment Variables:
                          </p>
                          <pre
                            dir="ltr"
                            className="text-[11px] font-mono-num p-3 rounded-lg bg-zinc-950 text-zinc-100 overflow-x-auto leading-relaxed"
                          >{`GITHUB_TOKEN=ghp_...
GITHUB_REPO=username/repo
GITHUB_BRANCH=main
GITHUB_DB_PATH=data/store-db.json
ADMIN_PASSWORD=your_strong_password`}</pre>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                            التوكن يعمل بالكامل من السيرفر فقط ولا يظهر أبداً في المتصفح لحماية حسابك على GitHub.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
