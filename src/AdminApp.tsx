import {
  Check,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  FolderPlus,
  ImagePlus,
  LogOut,
  MessageCircle,
  Moon,
  PackagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Trash2,
  Truck,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  DEFAULT_SITE_CONTENT,
  ORDER_STAGES,
  SHIPPING_ZONES,
} from './shared/constants.ts';
import type {
  Category,
  Order,
  OrderStage,
  Product,
  PublicSyncStatus,
  ShippingZoneId,
  SiteContent,
  StoreSettings,
} from './shared/types.ts';
import {
  createAdminCategory,
  createAdminProduct,
  createManualAdminOrder,
  deleteAdminCategory,
  deleteAdminOrder,
  deleteAdminProduct,
  fetchAdminAuthState,
  fetchAdminDashboard,
  loginAdmin,
  logoutAdmin,
  setupAdminPassword,
  triggerClearCache,
  triggerManualGitHubSync,
  updateAdminCategory,
  updateAdminOrder,
  updateAdminProduct,
  updateAdminSettings,
  uploadCompressedImage,
} from './lib/api.ts';
import { compressImageFile, formatBytes } from './lib/imageCompressor.ts';
import { CategoryVisual } from './components/CategoryVisual.tsx';

type AdminTab = 'orders' | 'categories' | 'products' | 'texts' | 'settings';

const THEME_KEY = 'mostafa_magic_theme';

const CONTENT_FIELD_GROUPS: {
  title: string;
  fields: { key: keyof SiteContent; label: string; multiline?: boolean; ltr?: boolean }[];
}[] = [
  {
    title: 'الهوية والهيدر',
    fields: [
      { key: 'brandFirst', label: 'الجزء الأول من اسم المتجر', ltr: true },
      { key: 'brandSecond', label: 'الجزء الثاني من الاسم (بالأحمر)', ltr: true },
      { key: 'locationBar', label: 'نص الموقع أعلى الهيرو' },
    ],
  },
  {
    title: 'الواجهة الرئيسية (Hero)',
    fields: [
      { key: 'heroKicker', label: 'السطر الصغير فوق العنوان' },
      { key: 'heroTitle', label: 'العنوان الرئيسي الكبير' },
      { key: 'heroDescription', label: 'الوصف أسفل العنوان', multiline: true },
      { key: 'heroPrimaryBtn', label: 'نص الزر الأول' },
      { key: 'heroSecondaryBtn', label: 'نص الزر الثاني' },
      { key: 'heroBannerSub', label: 'السطر الصغير فوق صورة العرض' },
      { key: 'heroBannerTitle', label: 'عنوان صورة العرض' },
      { key: 'heroBannerBtn', label: 'زر صورة العرض' },
    ],
  },
  {
    title: 'عناوين الأقسام والمنتجات والبحث',
    fields: [
      { key: 'categoriesKicker', label: 'كلمة فوق عنوان الأقسام' },
      { key: 'categoriesTitle', label: 'عنوان قسم الأقسام' },
      { key: 'categoriesSubtitle', label: 'وصف قسم الأقسام', multiline: true },
      { key: 'productsKicker', label: 'كلمة فوق عنوان المنتجات' },
      { key: 'productsTitle', label: 'عنوان قسم المنتجات' },
      { key: 'searchPlaceholder', label: 'نص داخل مربع البحث' },
    ],
  },
  {
    title: 'قسم مراجعة طلب الأوردر',
    fields: [
      { key: 'trackKicker', label: 'كلمة فوق العنوان' },
      { key: 'trackTitle', label: 'عنوان مراجعة الطلب' },
      { key: 'trackSubtitle', label: 'وصف مراجعة الطلب', multiline: true },
    ],
  },
  {
    title: 'التواصل والروابط والمحفظة',
    fields: [
      { key: 'contactKicker', label: 'كلمة فوق عنوان التواصل' },
      { key: 'contactTitle', label: 'عنوان قسم التواصل' },
      { key: 'address', label: 'العنوان الكامل' },
      { key: 'mapsUrl', label: 'رابط خرائط جوجل', ltr: true },
      { key: 'whatsappCatalog', label: 'رابط كتالوج واتساب', ltr: true },
      { key: 'instagramUrl', label: 'رابط إنستجرام', ltr: true },
      { key: 'tiktokUrl', label: 'رابط تيك توك', ltr: true },
      { key: 'facebookUrl', label: 'رابط فيسبوك', ltr: true },
      { key: 'walletKicker', label: 'كلمة فوق كارت المحفظة' },
      { key: 'walletTitle', label: 'عنوان كارت المحفظة' },
      { key: 'walletDescription', label: 'نص تعليمات المحفظة', multiline: true },
    ],
  },
  {
    title: 'رسالة تأكيد الأوردر والفوتر',
    fields: [
      { key: 'orderMsgHeader', label: 'أول سطر في رسالة الواتساب' },
      { key: 'orderMsgFooter', label: 'سطر المحفظة في آخر رسالة الواتساب' },
      { key: 'footerCopyright', label: 'نص الحقوق في آخر الصفحة' },
    ],
  },
];

interface OrderDraft {
  stage: OrderStage;
  estimatedPrepMinutes: number;
  estimatedDays: number;
  estimatedDeliveryDate: string;
  shippingCompany: string;
  shippingCompanyNotes: string;
  shippingFee: number;
  prepMessage: string;
  walletConfirmed: boolean;
}

function toOrderDraft(o: Order): OrderDraft {
  return {
    stage: o.stage,
    estimatedPrepMinutes: o.estimatedPrepMinutes ?? 30,
    estimatedDays: o.estimatedDays ?? 1,
    estimatedDeliveryDate: o.estimatedDeliveryDate || '',
    shippingCompany: o.shippingCompany || '',
    shippingCompanyNotes: o.shippingCompanyNotes || '',
    shippingFee: o.shippingFee ?? 0,
    prepMessage: o.prepMessage || '',
    walletConfirmed: Boolean(o.walletConfirmed),
  };
}

export default function AdminApp() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Auth state (Bearer token kept strictly in JS memory)
  const [token, setToken] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('orders');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderDrafts, setOrderDrafts] = useState<Record<string, OrderDraft>>({});
  const [orderFilter, setOrderFilter] = useState<OrderStage | 'all'>('all');
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [sync, setSync] = useState<PublicSyncStatus | null>(null);

  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Manual Order Form (لناس اللي كلمتني)
  const [showManualOrder, setShowManualOrder] = useState(false);
  const [mName, setMName] = useState('');
  const [mPhone, setMPhone] = useState('');
  const [mAddress, setMAddress] = useState('');
  const [mZone, setMZone] = useState<ShippingZoneId>('faisal_giza');
  const [mItemsText, setMItemsText] = useState('');
  const [mSubtotal, setMSubtotal] = useState('');
  const [mShippingFee, setMShippingFee] = useState('35');
  const [mDays, setMDays] = useState('1');
  const [mDate, setMDate] = useState('');
  const [mCompany, setMCompany] = useState('');
  const [mCompanyNotes, setMCompanyNotes] = useState('');
  const [mNote, setMNote] = useState('');
  const [mWallet, setMWallet] = useState(true);

  // Category editor
  const [editCatId, setEditCatId] = useState<string | null>(null);
  const [cName, setCName] = useState('');
  const [cShort, setCShort] = useState('');
  const [cTag, setCTag] = useState('جديد');
  const [cDesc, setCDesc] = useState('');
  const [cImage, setCImage] = useState('');
  const [cUploadInfo, setCUploadInfo] = useState<string | null>(null);

  // Product editor
  const [editProdId, setEditProdId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pCat, setPCat] = useState('');
  const [pPrice, setPPrice] = useState('');
  const [pOldPrice, setPOldPrice] = useState('');
  const [pStock, setPStock] = useState('15');
  const [pBadge, setPBadge] = useState('');
  const [pImage, setPImage] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pFeatured, setPFeatured] = useState(true);
  const [pUploadInfo, setPUploadInfo] = useState<string | null>(null);
  const [prodFilter, setProdFilter] = useState<string>('all');

  const notify = (msg: string) => {
    setToast(msg);
    setErrorMsg(null);
    setTimeout(() => setToast(null), 2800);
  };

  const applyDashboard = useCallback((data: {
    categories: Category[];
    products: Product[];
    orders: Order[];
    settings: StoreSettings;
    sync: PublicSyncStatus;
  }) => {
    setCategories(data.categories);
    setProducts(data.products);
    setOrders(data.orders);
    const drafts: Record<string, OrderDraft> = {};
    for (const o of data.orders) {
      drafts[o.code] = toOrderDraft(o);
    }
    setOrderDrafts(drafts);
    setSettings({
      ...data.settings,
      content: { ...DEFAULT_SITE_CONTENT, ...(data.settings.content || {}) },
    });
    setSync(data.sync);
    setPCat((prev) => prev || data.categories[0]?.id || '');
  }, []);

  const reloadDashboard = useCallback(
    async (sessionToken: string) => {
      const data = await fetchAdminDashboard(sessionToken);
      applyDashboard(data);
    },
    [applyDashboard]
  );

  useEffect(() => {
    fetchAdminAuthState()
      .then((s) => {
        setNeedsSetup(s.needsFirstRunSetup);
        setEnvConfigured(s.envConfigured);
      })
      .catch((err) => {
        setAuthError(err instanceof Error ? err.message : 'تعذر الاتصال بالسيرفر.');
      });
  }, []);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      let issued: string;
      if (needsSetup) {
        if (password.length < 6) throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
        if (password !== confirmPassword) throw new Error('كلمتا المرور غير متطابقتين.');
        const res = await setupAdminPassword(password);
        issued = res.token;
        setNeedsSetup(false);
        setConfirmPassword('');
      } else {
        const res = await loginAdmin(password);
        issued = res.token;
      }
      setToken(issued);
      setPassword('');
      await reloadDashboard(issued);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin(token);
    setToken(null);
  };

  const handleUploadImage = async (
    file: File | undefined,
    target: 'product' | 'category'
  ) => {
    if (!file || !token) return;
    setErrorMsg(null);
    const setInfo = target === 'product' ? setPUploadInfo : setCUploadInfo;
    const setUrl = target === 'product' ? setPImage : setCImage;
    setInfo('جاري ضغط الصورة...');
    setBusy('جاري ضغط ورفع الصورة...');
    try {
      const compressed = await compressImageFile(file, target === 'product' ? 760 : 840, 0.72);
      setInfo(
        `تم الضغط: ${formatBytes(compressed.originalBytes)} ← ${formatBytes(
          compressed.compressedBytes
        )} · جاري الرفع...`
      );
      const uploaded = await uploadCompressedImage(token, compressed.dataUrl);
      setUrl(uploaded.url);
      setInfo(
        `جاهزة! ${formatBytes(compressed.originalBytes)} ← ${formatBytes(
          uploaded.bytes
        )} (رابط قصير: ${uploaded.url})`
      );
      notify('تم ضغط الصورة ورفعها بنجاح.');
    } catch (err) {
      setInfo(null);
      setErrorMsg(err instanceof Error ? err.message : 'تعذر رفع الصورة.');
    } finally {
      setBusy(null);
    }
  };

  // Manual Order Handler
  const handleCreateManualOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy('جاري تسجيل طلب العميل...');
    try {
      const res = await createManualAdminOrder(token, {
        customerName: mName.trim(),
        phone: mPhone.trim(),
        address: mAddress.trim(),
        zoneId: mZone,
        itemsText: mItemsText.trim(),
        subtotal: Number(mSubtotal) || 0,
        shippingFee: Number(mShippingFee) || 0,
        stage: 'preparing',
        estimatedPrepMinutes: 60,
        estimatedDays: Number(mDays) || 1,
        estimatedDeliveryDate: mDate.trim(),
        shippingCompany: mCompany.trim(),
        shippingCompanyNotes: mCompanyNotes.trim(),
        prepMessage: mNote.trim(),
        walletConfirmed: mWallet,
      });
      await reloadDashboard(token);
      setShowManualOrder(false);
      setMName('');
      setMPhone('');
      setMAddress('');
      setMItemsText('');
      setMSubtotal('');
      setMDate('');
      setMCompany('');
      setMCompanyNotes('');
      setMNote('');
      notify(`تم تسجيل الأوردر بكود ${res.order.code}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تسجيل الأوردر.');
    } finally {
      setBusy(null);
    }
  };

  const updateDraft = (code: string, patch: Partial<OrderDraft>) => {
    setOrderDrafts((prev) => ({
      ...prev,
      [code]: { ...(prev[code] || toOrderDraft(orders.find((o) => o.code === code)!)), ...patch },
    }));
  };

  const handleSaveOrder = async (code: string, override?: Partial<OrderDraft>) => {
    if (!token) return;
    const draft = { ...(orderDrafts[code] || {}), ...(override || {}) };
    setBusy(`جاري حفظ الأوردر ${code}...`);
    try {
      const res = await updateAdminOrder(token, code, draft);
      setOrders((prev) => prev.map((o) => (o.code === code ? res.order : o)));
      setOrderDrafts((prev) => ({ ...prev, [code]: toOrderDraft(res.order) }));
      setSync(res.sync);
      notify(
        override?.stage === 'delivered'
          ? `تم تأكيد استلام الأوردر ${code}!`
          : `تم حفظ تحديثات الأوردر ${code}`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تحديث الأوردر.');
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteOrder = async (code: string) => {
    if (!token) return;
    setBusy(`جاري حذف الأوردر ${code}...`);
    try {
      await deleteAdminOrder(token, code);
      setOrders((prev) => prev.filter((o) => o.code !== code));
      notify(`تم حذف الأوردر ${code}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حذف الأوردر.');
    } finally {
      setBusy(null);
    }
  };

  // Categories CRUD
  const resetCatForm = () => {
    setEditCatId(null);
    setCName('');
    setCShort('');
    setCTag('جديد');
    setCDesc('');
    setCImage('');
    setCUploadInfo(null);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(editCatId ? 'جاري تعديل القسم...' : 'جاري إضافة القسم...');
    try {
      const payload = {
        name: cName.trim(),
        shortName: cShort.trim() || cName.trim(),
        accentTag: cTag.trim() || 'جديد',
        description: cDesc.trim(),
        image: cImage.trim() || undefined,
      };
      if (editCatId) {
        await updateAdminCategory(token, editCatId, payload);
        notify('تم تعديل القسم وتحديث الكاش.');
      } else {
        await createAdminCategory(token, payload);
        notify('تمت إضافة القسم الجديد.');
      }
      resetCatForm();
      await reloadDashboard(token);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حفظ القسم.');
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!token) return;
    setBusy('جاري حذف القسم...');
    try {
      await deleteAdminCategory(token, id);
      await reloadDashboard(token);
      notify('تم حذف القسم ومسح الكاش.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حذف القسم.');
    } finally {
      setBusy(null);
    }
  };

  // Products CRUD
  const resetProdForm = () => {
    setEditProdId(null);
    setPName('');
    setPCat(categories[0]?.id || '');
    setPPrice('');
    setPOldPrice('');
    setPStock('15');
    setPBadge('');
    setPImage('');
    setPDesc('');
    setPFeatured(true);
    setPUploadInfo(null);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(editProdId ? 'جاري تعديل المنتج...' : 'جاري إضافة المنتج...');
    try {
      const payload = {
        name: pName.trim(),
        categoryId: pCat || categories[0]?.id || 'general',
        price: Number(pPrice),
        oldPrice: pOldPrice ? Number(pOldPrice) : undefined,
        stock: Number(pStock),
        badge: pBadge.trim() || undefined,
        image: pImage.trim() || undefined,
        description: pDesc.trim(),
        featured: pFeatured,
      };
      if (editProdId) {
        await updateAdminProduct(token, editProdId, payload);
        notify('تم تحديث المنتج وتفريغ الكاش.');
      } else {
        await createAdminProduct(token, payload);
        notify('تمت إضافة المنتج الجديد.');
      }
      resetProdForm();
      await reloadDashboard(token);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حفظ المنتج.');
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!token) return;
    setBusy('جاري حذف المنتج ومزامنة GitHub...');
    try {
      await deleteAdminProduct(token, id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      await reloadDashboard(token);
      notify('تم حذف المنتج وتحديث قاعدة البيانات والموقع فوراً.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حذف المنتج.');
    } finally {
      setBusy(null);
    }
  };

  // Settings & Site Texts
  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !settings) return;
    setBusy('جاري حفظ نصوص وإعدادات الموقع...');
    try {
      const res = await updateAdminSettings(token, settings);
      setSettings(res.settings);
      setSync(res.sync);
      notify('تم حفظ كل النصوص والإعدادات ومزامنتها على الموقع.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.');
    } finally {
      setBusy(null);
    }
  };

  const handleClearCache = async () => {
    if (!token) return;
    setBusy('جاري مسح الكاش وإعادة المزامنة...');
    try {
      const res = await triggerClearCache(token);
      setSync(res.sync);
      await reloadDashboard(token);
      notify('تم مسح الكاش وجلب أحدث نسخة من قاعدة البيانات.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر مسح الكاش.');
    } finally {
      setBusy(null);
    }
  };

  const handleManualSync = async () => {
    if (!token) return;
    setBusy('جاري المزامنة المباشرة مع GitHub...');
    try {
      const res = await triggerManualGitHubSync(token);
      setSync(res.sync);
      await reloadDashboard(token);
      notify('تمت المزامنة بنجاح!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'فشلت المزامنة.');
    } finally {
      setBusy(null);
    }
  };

  const filteredOrders =
    orderFilter === 'all' ? orders : orders.filter((o) => o.stage === orderFilter);
  const filteredProducts =
    prodFilter === 'all' ? products : products.filter((p) => p.categoryId === prodFilter);

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-white">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-7 sm:p-8 shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-6 h-6 text-red-600" />
              <span className="font-display font-black text-xl">
                mustafa <span className="text-red-600">story</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="w-9 h-9 rounded-lg border border-zinc-200 dark:border-zinc-700 flex items-center justify-center cursor-pointer"
              aria-label="تبديل المظهر"
            >
              {isDark ? <Sun className="w-4 h-4 text-red-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-display font-extrabold">
              {needsSetup ? 'إعداد كلمة مرور لوحة الإدارة' : 'دخول لوحة تحكم الإدارة'}
            </h1>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {needsSetup
                ? 'أول تشغيل للوحة التحكم — اختر كلمة مرور قوية لإدارة المتجر.'
                : envConfigured
                ? 'أدخل كلمة المرور المضبوطة في ADMIN_PASSWORD على السيرفر.'
                : 'أدخل كلمة مرور الإدارة للمتابعة.'}
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                كلمة المرور
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            {needsSetup && (
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  تأكيد كلمة المرور
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
            )}

            {authError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-sm transition-colors cursor-pointer"
            >
              {authLoading ? 'جاري التحقق...' : needsSetup ? 'حفظ والدخول' : 'دخول لوحة التحكم'}
            </button>
          </form>

          <a
            href="/"
            className="block text-center text-xs text-zinc-500 hover:text-red-600 transition-colors"
          >
            ← العودة إلى صفحة المتجر الرئيسية
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <ShieldCheck className="w-5 h-5 text-red-600 shrink-0" />
            <div className="min-w-0">
              <h1 className="font-display font-black text-base sm:text-lg leading-none truncate">
                لوحة إدارة <span className="text-red-600">mustafa story</span>
              </h1>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-1">
                {sync?.mode === 'github'
                  ? `متصل بـ GitHub (${sync.repoDisplay})`
                  : 'وضع الحفظ المحلي المؤقت'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleClearCache}
              disabled={Boolean(busy)}
              className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-medium hover:border-red-600 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">مسح الكاش ومزامنة</span>
            </button>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-display font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">المتجر</span>
            </a>
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="w-9 h-9 rounded-lg border border-zinc-200 dark:border-zinc-700 flex items-center justify-center cursor-pointer"
              aria-label="تبديل المظهر"
            >
              {isDark ? <Sun className="w-4 h-4 text-red-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              aria-label="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Tabs */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-x-auto">
            {(
              [
                { id: 'orders', label: `الأوردرات (${orders.length})`, icon: ShoppingBag },
                { id: 'categories', label: `الأقسام (${categories.length})`, icon: FolderPlus },
                { id: 'products', label: `المنتجات (${products.length})`, icon: PackagePlus },
                { id: 'texts', label: 'نصوص الموقع', icon: FileText },
                { id: 'settings', label: 'الإعدادات و GitHub', icon: Settings2 },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-display font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  tab === id
                    ? 'bg-red-600 text-white'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {toast && (
            <div className="text-xs font-bold text-zinc-900 dark:text-white inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-zinc-900 border border-red-200 dark:border-red-900">
              <Check className="w-4 h-4 text-red-600" />
              <span>{toast}</span>
            </div>
          )}
          {busy && !toast && (
            <span className="text-xs text-zinc-500">{busy}</span>
          )}
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        {/* TAB 1: ORDERS & MANUAL CUSTOMERS */}
        {tab === 'orders' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setOrderFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                    orderFilter === 'all'
                      ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                      : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  الكل ({orders.length})
                </button>
                {ORDER_STAGES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setOrderFilter(st.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                      orderFilter === st.id
                        ? 'bg-red-600 text-white'
                        : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {st.shortLabel} ({orders.filter((o) => o.stage === st.id).length})
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowManualOrder((v) => !v)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>تسجيل أوردر لعميل كلمني</span>
              </button>
            </div>

            {showManualOrder && (
              <form
                onSubmit={handleCreateManualOrder}
                className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-zinc-900 p-5 space-y-4"
              >
                <h3 className="font-display font-bold text-sm">
                  إضافة طلب جديد (واتساب / تليفون) — يولّد كود مراجعة للعميل فوراً
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    value={mName}
                    onChange={(e) => setMName(e.target.value)}
                    placeholder="اسم العميل *"
                    className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  />
                  <input
                    required
                    dir="ltr"
                    value={mPhone}
                    onChange={(e) => setMPhone(e.target.value)}
                    placeholder="رقم الموبايل *"
                    className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-right font-mono-num"
                  />
                  <select
                    value={mZone}
                    onChange={(e) => setMZone(e.target.value as ShippingZoneId)}
                    className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  >
                    {(Object.keys(SHIPPING_ZONES) as ShippingZoneId[]).map((k) => (
                      <option key={k} value={k}>
                        {SHIPPING_ZONES[k].label}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={mAddress}
                    onChange={(e) => setMAddress(e.target.value)}
                    placeholder="عنوان العميل بالتفصيل *"
                    className="sm:col-span-2 px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  />
                  <input
                    required
                    value={mItemsText}
                    onChange={(e) => setMItemsText(e.target.value)}
                    placeholder="تفاصيل المنتجات المطلوبة *"
                    className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  />
                  <input
                    required
                    type="number"
                    min={0}
                    value={mSubtotal}
                    onChange={(e) => setMSubtotal(e.target.value)}
                    placeholder="سعر المنتجات (ج.م)"
                    className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                  />
                  <input
                    type="number"
                    min={0}
                    value={mShippingFee}
                    onChange={(e) => setMShippingFee(e.target.value)}
                    placeholder="تكلفة الشحن"
                    className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                  />
                  <input
                    type="number"
                    min={0}
                    value={mDays}
                    onChange={(e) => setMDays(e.target.value)}
                    placeholder="خلال كام يوم"
                    className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                  />
                  <input
                    value={mDate}
                    onChange={(e) => setMDate(e.target.value)}
                    placeholder="موعد التسليم (مثال: يوم الأحد مساءً)"
                    className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  />
                  <input
                    value={mCompany}
                    onChange={(e) => setMCompany(e.target.value)}
                    placeholder="شركة الشحن (مثال: بوسطة / مندوب)"
                    className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  />
                  <input
                    value={mCompanyNotes}
                    onChange={(e) => setMCompanyNotes(e.target.value)}
                    placeholder="ملاحظات شركة الشحن (عاوزة إيه)"
                    className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  />
                  <input
                    value={mNote}
                    onChange={(e) => setMNote(e.target.value)}
                    placeholder="وصف يظهر للعميل في صفحة المراجعة"
                    className="sm:col-span-2 px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  />
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mWallet}
                      onChange={(e) => setMWallet(e.target.checked)}
                      className="accent-red-600 w-4 h-4"
                    />
                    <span>تم تأكيد التحويل</span>
                  </label>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-display font-bold cursor-pointer"
                  >
                    حفظ الأوردر وتوليد الكود
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowManualOrder(false)}
                    className="px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {filteredOrders.length === 0 ? (
                <div className="py-16 text-center rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 text-sm text-zinc-500">
                  لا توجد أوردرات في هذا القسم حالياً.
                </div>
              ) : (
                filteredOrders.map((order) => {
                  const d = orderDrafts[order.code] || toOrderDraft(order);
                  const cleanPhone = order.phone.startsWith('0')
                    ? `2${order.phone}`
                    : order.phone;
                  return (
                    <div
                      key={order.code}
                      className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                            <span className="font-mono-num font-bold text-red-600 dark:text-red-400">
                              {order.code}
                            </span>
                            <span>·</span>
                            <span>{order.zoneLabel}</span>
                            <span>·</span>
                            <span className="font-mono-num">{order.phone}</span>
                            {order.source === 'manual' && (
                              <>
                                <span>·</span>
                                <span className="text-zinc-900 dark:text-zinc-100 font-semibold">
                                  طلب يدوي
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="font-display font-bold text-lg">{order.customerName}</h3>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400">{order.address}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {order.stage !== 'delivered' && (
                            <button
                              type="button"
                              onClick={() => handleSaveOrder(order.code, { stage: 'delivered' })}
                              className="px-3.5 py-2 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-red-600 dark:hover:bg-red-600 dark:hover:text-white text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>العميل استلم</span>
                            </button>
                          )}
                          <a
                            href={`https://wa.me/${cleanPhone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:border-red-600 text-zinc-700 dark:text-zinc-200"
                            aria-label="محادثة واتساب"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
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

                      <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3 text-xs space-y-1">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span>
                              {item.name} × {item.quantity}
                            </span>
                            <span className="font-mono-num">{item.price * item.quantity} ج.م</span>
                          </div>
                        ))}
                        <div className="pt-1.5 mt-1 border-t border-zinc-200 dark:border-zinc-800 flex justify-between font-bold">
                          <span>الإجمالي بالشحن</span>
                          <span className="font-mono-num text-red-600 dark:text-red-400">
                            {order.subtotal + (Number(d.shippingFee) || 0)} ج.م
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-[11px] text-zinc-500 mb-1">مرحلة الأوردر</label>
                          <select
                            value={d.stage}
                            onChange={(e) =>
                              updateDraft(order.code, { stage: e.target.value as OrderStage })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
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
                            هيتعمل خلال كام يوم
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={d.estimatedDays}
                            onChange={(e) =>
                              updateDraft(order.code, { estimatedDays: Number(e.target.value) })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-mono-num"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-zinc-500 mb-1">
                            موعد التسليم (امتى)
                          </label>
                          <input
                            value={d.estimatedDeliveryDate}
                            onChange={(e) =>
                              updateDraft(order.code, { estimatedDeliveryDate: e.target.value })
                            }
                            placeholder="مثال: بكرة الساعة 5 مساءً"
                            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-zinc-500 mb-1">
                            تكلفة الشحن (ج.م)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={d.shippingFee}
                            onChange={(e) =>
                              updateDraft(order.code, { shippingFee: Number(e.target.value) })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-mono-num"
                          />
                        </div>

                        <div>
                          <label className="flex items-center gap-1 text-[11px] text-zinc-500 mb-1">
                            <Truck className="w-3 h-3" />
                            <span>شركة الشحن</span>
                          </label>
                          <input
                            value={d.shippingCompany}
                            onChange={(e) =>
                              updateDraft(order.code, { shippingCompany: e.target.value })
                            }
                            placeholder="مثال: بوسطة / مندوب خاص"
                            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-zinc-500 mb-1">
                            شركة الشحن عاوزة إيه
                          </label>
                          <input
                            value={d.shippingCompanyNotes}
                            onChange={(e) =>
                              updateDraft(order.code, { shippingCompanyNotes: e.target.value })
                            }
                            placeholder="مثال: رقم بديل أو تأكيد العنوان"
                            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] text-zinc-500 mb-1">
                            وصف يظهر للعميل عند مراجعة طلبه
                          </label>
                          <input
                            value={d.prepMessage}
                            onChange={(e) =>
                              updateDraft(order.code, { prepMessage: e.target.value })
                            }
                            placeholder="مثال: جاري تغليف الهدية وهنسلمها لشركة الشحن النهاردة"
                            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                        <label className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={d.walletConfirmed}
                            onChange={(e) =>
                              updateDraft(order.code, { walletConfirmed: e.target.checked })
                            }
                            className="accent-red-600 w-4 h-4"
                          />
                          <span>تم تأكيد تحويل المحفظة</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => handleSaveOrder(order.code)}
                          className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-display font-bold cursor-pointer"
                        >
                          حفظ تحديث الأوردر
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 2: CATEGORIES FULL CONTROL */}
        {tab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveCategory}
              className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3.5 h-fit"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base">
                  {editCatId ? 'تعديل القسم' : 'إضافة قسم جديد'}
                </h2>
                {editCatId && (
                  <button
                    type="button"
                    onClick={resetCatForm}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    إلغاء التعديل
                  </button>
                )}
              </div>

              <input
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="اسم القسم الكامل"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={cShort}
                  onChange={(e) => setCShort(e.target.value)}
                  placeholder="اسم مختصر للفلتر"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                />
                <input
                  value={cTag}
                  onChange={(e) => setCTag(e.target.value)}
                  placeholder="وصف قصير (مثال: حصري)"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                />
              </div>
              <textarea
                rows={2}
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                placeholder="وصف القسم"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm resize-none"
              />

              {/* Image Upload with auto compression */}
              <div className="space-y-2">
                <label className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-dashed border-zinc-400 dark:border-zinc-600 hover:border-red-600 text-xs font-display font-bold cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-red-600" />
                  <span>رفع صورة للقسم (تُضغط وتُختصر تلقائياً)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      handleUploadImage(e.target.files?.[0], 'category')
                    }
                  />
                </label>
                {cUploadInfo && (
                  <p className="text-[11px] text-red-600 dark:text-red-400 font-medium">
                    {cUploadInfo}
                  </p>
                )}
                {cImage && (
                  <div className="w-full h-32 rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                    <CategoryVisual src={cImage} alt={cName || 'قسم'} visualType="photo" />
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-sm cursor-pointer"
              >
                {editCatId ? 'حفظ تعديلات القسم' : 'إضافة القسم للموقع'}
              </button>
            </form>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/9] bg-zinc-100 dark:bg-zinc-950">
                    <CategoryVisual
                      src={cat.image}
                      alt={cat.name}
                      visualType={cat.visualType}
                      categoryId={cat.id}
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-red-600 font-semibold">{cat.accentTag}</p>
                      <h3 className="font-display font-bold text-sm">{cat.name}</h3>
                      <p className="text-xs text-zinc-500 line-clamp-2 mt-1">{cat.description}</p>
                    </div>
                    <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={() => {
                          setEditCatId(cat.id);
                          setCName(cat.name);
                          setCShort(cat.shortName);
                          setCTag(cat.accentTag);
                          setCDesc(cat.description);
                          setCImage(cat.image || '');
                          setCUploadInfo(null);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs border border-zinc-300 dark:border-zinc-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        تعديل
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="px-3 py-1.5 rounded-lg text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        حذف
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: PRODUCTS WITH COMPRESSED IMAGE UPLOAD */}
        {tab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveProduct}
              className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3 h-fit"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base">
                  {editProdId ? 'تعديل المنتج' : 'إضافة منتج جديد'}
                </h2>
                {editProdId && (
                  <button
                    type="button"
                    onClick={resetProdForm}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    إلغاء
                  </button>
                )}
              </div>

              <input
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="اسم المنتج"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              />

              <select
                value={pCat}
                onChange={(e) => setPCat(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              >
                {categories.map((c) => (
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
                  className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                />
                <input
                  type="number"
                  min={0}
                  value={pOldPrice}
                  onChange={(e) => setPOldPrice(e.target.value)}
                  placeholder="قبل الخصم"
                  className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                />
                <input
                  type="number"
                  min={0}
                  value={pStock}
                  onChange={(e) => setPStock(e.target.value)}
                  placeholder="الكمية"
                  className="px-3 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                />
              </div>

              <input
                value={pBadge}
                onChange={(e) => setPBadge(e.target.value)}
                placeholder="وسم قصير (مثال: الأكثر مبيعاً)"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              />

              {/* Direct compressed image upload */}
              <div className="space-y-2">
                <label className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-dashed border-zinc-400 dark:border-zinc-600 hover:border-red-600 text-xs font-display font-bold cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-red-600" />
                  <span>رفع صورة المنتج (ضغط تلقائي + رابط قصير)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      handleUploadImage(e.target.files?.[0], 'product')
                    }
                  />
                </label>
                {pUploadInfo && (
                  <p className="text-[11px] text-red-600 dark:text-red-400 font-medium break-all">
                    {pUploadInfo}
                  </p>
                )}
                {pImage && (
                  <div className="w-full h-36 rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                    <CategoryVisual src={pImage} alt={pName || 'منتج'} visualType="photo" />
                  </div>
                )}
              </div>

              <textarea
                rows={2}
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                placeholder="وصف المنتج"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm resize-none"
              />

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={pFeatured}
                  onChange={(e) => setPFeatured(e.target.checked)}
                  className="accent-red-600 w-4 h-4"
                />
                <span>عرض كمميز في الصفحة الرئيسية</span>
              </label>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-sm cursor-pointer"
              >
                {editProdId ? 'حفظ التعديلات' : 'إضافة المنتج'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setProdFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                    prodFilter === 'all'
                      ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                      : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  الكل ({products.length})
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setProdFilter(c.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                      prodFilter === c.id
                        ? 'bg-red-600 text-white'
                        : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {c.shortName}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {filteredProducts.map((product) => {
                  const cat = categories.find((c) => c.id === product.categoryId);
                  return (
                    <div
                      key={product.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                    >
                      <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-zinc-100 dark:bg-zinc-950">
                        <CategoryVisual
                          src={product.image}
                          alt={product.name}
                          visualType={product.visualType}
                          categoryId={product.categoryId}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-display font-bold text-sm truncate">{product.name}</p>
                        <p className="text-xs text-zinc-500">
                          {cat?.shortName || product.categoryId} ·{' '}
                          <span className="font-mono-num text-red-600 font-bold">
                            {product.price} ج.م
                          </span>{' '}
                          · متاح {product.stock}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditProdId(product.id);
                            setPName(product.name);
                            setPCat(product.categoryId);
                            setPPrice(String(product.price));
                            setPOldPrice(product.oldPrice ? String(product.oldPrice) : '');
                            setPStock(String(product.stock));
                            setPBadge(product.badge || '');
                            setPImage(product.image || '');
                            setPDesc(product.description);
                            setPFeatured(product.featured);
                            setPUploadInfo(null);
                          }}
                          className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                          aria-label="تعديل"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product.id)}
                          className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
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
          </div>
        )}

        {/* TAB 4: FULL SITE TEXTS & COPY EDITOR */}
        {tab === 'texts' && settings && (
          <form onSubmit={handleSaveSettings} className="space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="font-display font-extrabold text-xl">
                  تحكم كامل في كل جملة في الموقع
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  غيّر أي عنوان أو وصف أو زر أو رابط ثم اضغط حفظ لتظهر التعديلات فوراً على الصفحة الرئيسية.
                </p>
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-sm cursor-pointer"
              >
                حفظ جميع الجمل والمزامنة
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {CONTENT_FIELD_GROUPS.map((group) => (
                <div
                  key={group.title}
                  className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3.5"
                >
                  <h3 className="font-display font-bold text-sm text-red-600 dark:text-red-400">
                    {group.title}
                  </h3>
                  {group.fields.map((field) => (
                    <div key={field.key}>
                      <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                        {field.label}
                      </label>
                      {field.multiline ? (
                        <textarea
                          rows={2}
                          value={settings.content[field.key]}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              content: { ...settings.content, [field.key]: e.target.value },
                            })
                          }
                          className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm resize-none"
                        />
                      ) : (
                        <input
                          dir={field.ltr ? 'ltr' : 'rtl'}
                          value={settings.content[field.key]}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              content: { ...settings.content, [field.key]: e.target.value },
                            })
                          }
                          className={`w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm ${
                            field.ltr ? 'text-right font-mono-num' : ''
                          }`}
                        />
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </form>
        )}

        {/* TAB 5: SETTINGS & GITHUB CACHE */}
        {tab === 'settings' && settings && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4"
            >
              <h2 className="font-display font-bold text-base">إعدادات المتجر والشحن</h2>

              <div>
                <label className="block text-xs text-zinc-500 mb-1">اسم المتجر</label>
                <input
                  value={settings.storeName}
                  onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-1">
                  الشريط الإعلاني أعلى الموقع
                </label>
                <input
                  value={settings.announcement}
                  onChange={(e) => setSettings({ ...settings, announcement: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">رقم المحفظة</label>
                  <input
                    dir="ltr"
                    value={settings.walletNumber}
                    onChange={(e) => setSettings({ ...settings, walletNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num text-right"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">رقم الواتساب (دولي)</label>
                  <input
                    dir="ltr"
                    value={settings.whatsappNumber}
                    onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num text-right"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">وقت التحضير (دقيقة)</label>
                  <input
                    type="number"
                    min={5}
                    value={settings.defaultPrepMinutes}
                    onChange={(e) =>
                      setSettings({ ...settings, defaultPrepMinutes: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">شحن فيصل / الجيزة</label>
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
                    className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">شحن القاهرة</label>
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
                    className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">شحن المحافظات</label>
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
                    className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-sm cursor-pointer"
              >
                حفظ الإعدادات
              </button>
            </form>

            <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
              <div className="flex items-center gap-2 font-display font-bold text-base">
                <Database className="w-5 h-5 text-red-600" />
                <span>المزامنة والكاش و GitHub</span>
              </div>

              <div className="text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-zinc-500">الحالة:</span>
                  <span className="font-bold">
                    {sync?.mode === 'github' ? 'متصل بـ GitHub مباشرة' : 'حفظ محلي مؤقت'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">المستودع:</span>
                  <span className="font-mono-num">{sync?.repoDisplay || 'غير مضبوط'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">ملف القاعدة:</span>
                  <span className="font-mono-num">{sync?.dbPath}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">رقم نسخة الكاش:</span>
                  <span className="font-mono-num">{sync?.cacheVersion || '—'}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleManualSync}
                  className="py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-display font-bold cursor-pointer"
                >
                  مزامنة الآن
                </button>
                <button
                  type="button"
                  onClick={handleClearCache}
                  className="py-2.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-display font-bold cursor-pointer"
                >
                  مسح الكاش وتحديث الكل
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
