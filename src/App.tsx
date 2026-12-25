/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Instagram,
  MapPin,
  MessageCircle,
  Moon,
  Plus,
  Search,
  Share2,
  ShoppingBag,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatedBackground } from './components/AnimatedBackground.tsx';
import { CartDrawer, type CartEntry } from './components/CartDrawer.tsx';
import { CategoryVisual } from './components/CategoryVisual.tsx';
import { OrderTracker } from './components/OrderTracker.tsx';
import { ProductModal } from './components/ProductModal.tsx';
import { fetchStorefront } from './lib/api.ts';
import {
  CATEGORIES,
  DEFAULT_SETTINGS,
  DEFAULT_SITE_CONTENT,
  HERO_IMAGE,
  INITIAL_PRODUCTS,
} from './shared/constants.ts';
import type { Category, CategoryId, Product, SiteContent, StoreSettings } from './shared/types.ts';

const CART_STORAGE_KEY = 'mustafa_story_cart_v1';
const THEME_STORAGE_KEY = 'mostafa_magic_theme';

function loadInitialCart(): CartEntry[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [loadingStore, setLoadingStore] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [announcementOpen, setAnnouncementOpen] = useState(true);

  const [cart, setCart] = useState<CartEntry[]>(loadInitialCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [prefillTrack, setPrefillTrack] = useState<{ code: string; phone: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedWallet, setCopiedWallet] = useState(false);

  const content: SiteContent = useMemo(
    () => ({ ...DEFAULT_SITE_CONTENT, ...(settings.content || {}) }),
    [settings.content]
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  // Always replace live data from server (never keep deleted items cached!)
  const loadStore = useCallback(async () => {
    try {
      const data = await fetchStorefront();
      if (Array.isArray(data.categories)) {
        setCategories(data.categories);
      }
      if (Array.isArray(data.products)) {
        setProducts(data.products);
        // Clean out deleted products from the user's cart automatically
        const validIds = new Set(data.products.map((p) => p.id));
        setCart((prev) => prev.filter((entry) => validIds.has(entry.product.id)));
      }
      if (data.settings) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...data.settings,
          content: { ...DEFAULT_SITE_CONTENT, ...(data.settings.content || {}) },
        });
      }
    } catch {
      // Keep current state only if network request completely fails
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    loadStore();
    const handleFocus = () => {
      loadStore();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loadStore]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const handleAddToCart = (product: Product, quantity = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((item) => item.product.id === product.id);
      if (idx === -1) {
        return [...prev, { product, quantity }];
      }
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        quantity: Math.min(25, next[idx].quantity + quantity),
      };
      return next;
    });
    showToast(`تمت إضافة "${product.name}" للسلة`);
  };

  const handleUpdateQty = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((entry) => entry.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((entry) =>
        entry.product.id === productId
          ? { ...entry, quantity: Math.min(25, quantity) }
          : entry
      )
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((entry) => entry.product.id !== productId));
  };

  const totalCartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = selectedCategory === 'all' || p.categoryId === selectedCategory;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [products, selectedCategory, searchQuery]);

  const copyWallet = async () => {
    try {
      await navigator.clipboard.writeText(settings.walletNumber);
      setCopiedWallet(true);
      setTimeout(() => setCopiedWallet(false), 1800);
    } catch {
      // ignore
    }
  };

  const handlePickCategory = (catId: CategoryId | 'all') => {
    setSelectedCategory(catId);
    const el = document.getElementById('products-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const marqueeItems = categories.length > 0 ? [...categories, ...categories, ...categories] : [];

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-white text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50 transition-colors duration-300">
        <AnimatedBackground />

        {/* Slim Dismissible Announcement Bar */}
        <AnimatePresence>
          {announcementOpen && settings.announcement && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-zinc-950 text-white dark:bg-red-600 overflow-hidden"
            >
              <div className="max-w-7xl mx-auto px-4 h-9 flex items-center justify-between gap-3 text-xs">
                <p className="truncate font-medium">{settings.announcement}</p>
                <button
                  type="button"
                  onClick={() => setAnnouncementOpen(false)}
                  aria-label="إخفاء الشريط"
                  className="text-white/75 hover:text-white shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Bar Contract: 3 Clean Zones */}
        <header className="sticky top-0 z-40 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
            <a
              href="#top"
              className="font-display font-black text-xl tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0"
              dir="ltr"
            >
              {content.brandFirst}{' '}
              <span className="text-red-600 dark:text-red-500">{content.brandSecond}</span>
            </a>

            <nav className="hidden md:flex items-center gap-7 text-sm font-display font-semibold text-zinc-600 dark:text-zinc-300">
              <a
                href="#categories-section"
                className="hover:text-red-600 dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0"
              >
                الأقسام
              </a>
              <a
                href="#products-section"
                className="hover:text-red-600 dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0"
              >
                المنتجات
              </a>
              <a
                href="#track-order"
                className="hover:text-red-600 dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0"
              >
                مراجعة طلبك
              </a>
              <a
                href="#contact-section"
                className="hover:text-red-600 dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0"
              >
                تواصل معنا
              </a>
            </nav>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-display font-bold text-xs inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>السلة</span>
              <span className="font-mono-num bg-white/20 px-1.5 py-0.5 rounded text-[11px]">
                {totalCartCount}
              </span>
            </button>
          </div>
        </header>

        <main id="top">
          {/* Hero Section */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 sm:pt-10 sm:pb-16">
            <div className="flex items-center justify-between gap-4 mb-6 text-xs text-zinc-500 dark:text-zinc-400">
              <div className="flex items-center gap-2 truncate">
                <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span className="truncate">{content.locationBar}</span>
              </div>

              <button
                type="button"
                onClick={() => setIsDark((d) => !d)}
                aria-label="تبديل المظهر الفاتح والداكن"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 hover:border-red-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isDark ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-red-400" />
                    <span className="font-medium">وضع أبيض</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-red-600" />
                    <span className="font-medium">وضع دارك</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5 flex flex-col justify-center gap-6"
              >
                <p className="text-sm font-display font-bold text-red-600 dark:text-red-500">
                  {content.heroKicker}
                </p>

                <h1 className="text-4xl sm:text-5xl xl:text-[3.4rem] font-display font-black leading-[1.16] text-zinc-950 dark:text-white">
                  {content.heroTitle}
                </h1>

                <p className="text-base sm:text-lg leading-relaxed text-zinc-600 dark:text-zinc-300 max-w-xl">
                  {content.heroDescription}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePickCategory('all')}
                    className="px-6 py-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{content.heroPrimaryBtn}</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <a
                    href="#track-order"
                    className="px-6 py-3.5 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:border-zinc-950 dark:hover:border-white text-zinc-950 dark:text-white font-display font-bold text-sm transition-colors whitespace-nowrap"
                  >
                    {content.heroSecondaryBtn}
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7 relative rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-200 dark:border-zinc-800 aspect-[16/10] lg:aspect-auto lg:min-h-[430px]"
              >
                <img
                  src={HERO_IMAGE}
                  alt={content.heroBannerTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-5 sm:p-7 flex flex-wrap items-end justify-between gap-4 text-white">
                  <div>
                    <p className="text-xs text-zinc-300">{content.heroBannerSub}</p>
                    <p className="text-lg sm:text-xl font-display font-extrabold mt-0.5">
                      {content.heroBannerTitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handlePickCategory(categories[1]?.id || categories[0]?.id || 'all')
                    }
                    className="px-4 py-2 rounded-lg bg-white text-zinc-950 hover:bg-red-600 hover:text-white font-display font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {content.heroBannerBtn}
                  </button>
                </div>
              </motion.div>
            </div>
          </section>

          {/* Animated Category Marquee */}
          {marqueeItems.length > 0 && (
            <div className="overflow-hidden border-y border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-white py-3.5">
              <div className="animate-marquee-rtl flex items-center gap-10 font-display font-bold text-sm">
                {marqueeItems.map((cat, idx) => (
                  <button
                    key={`${cat.id}-${idx}`}
                    type="button"
                    onClick={() => handlePickCategory(cat.id)}
                    className="inline-flex items-center gap-3 whitespace-nowrap hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <span className="text-red-500">♦</span>
                    <span>{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Dynamic Categories Showcase */}
          <section
            id="categories-section"
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20"
          >
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5 }}
              className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10"
            >
              <div>
                <p className="text-xs font-semibold text-red-600 dark:text-red-500 mb-1.5">
                  {content.categoriesKicker}
                </p>
                <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-zinc-950 dark:text-white">
                  {content.categoriesTitle}
                </h2>
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md">
                {content.categoriesSubtitle}
              </p>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {categories.map((cat, idx) => (
                <motion.button
                  key={cat.id}
                  type="button"
                  onClick={() => handlePickCategory(cat.id)}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: Math.min(idx, 6) * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -4 }}
                  className={`group text-right rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-red-600 transition-colors flex flex-col cursor-pointer ${
                    idx === 0 && categories.length >= 4 ? 'lg:col-span-2' : ''
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900">
                    <CategoryVisual
                      src={cat.image}
                      alt={cat.name}
                      visualType={cat.visualType}
                      categoryId={cat.id}
                      imgClassName="group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                        {String(idx + 1).padStart(2, '0')} · {cat.accentTag}
                      </p>
                      <h3 className="text-base sm:text-lg font-display font-bold text-zinc-950 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                        {cat.name}
                      </h3>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </motion.button>
              ))}
            </div>
          </section>

          {/* Filterable Product Catalog */}
          <section
            id="products-section"
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 border-t border-zinc-200 dark:border-zinc-800"
          >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div>
                <p className="text-xs font-semibold text-red-600 dark:text-red-500 mb-1.5">
                  {content.productsKicker}
                </p>
                <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-zinc-950 dark:text-white">
                  {content.productsTitle}
                </h2>
              </div>

              <div className="relative w-full lg:w-80">
                <Search className="w-4 h-4 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={content.searchPlaceholder}
                  className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-zinc-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-2 rounded-lg text-xs font-display font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800'
                }`}
              >
                الكل ({products.length})
              </button>
              {categories.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-4 py-2 rounded-lg text-xs font-display font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-red-600 text-white'
                        : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {cat.shortName}
                  </button>
                );
              })}
            </div>

            {loadingStore && products.length === 0 ? (
              <div className="py-16 text-center text-sm text-zinc-500">جاري تحميل المنتجات...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-16 text-center space-y-3 border border-dashed border-zinc-300 dark:border-zinc-700 rounded-2xl">
                <p className="font-display font-bold text-zinc-900 dark:text-white">
                  لا توجد منتجات مطابقة لبحثك
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                >
                  عرض جميع المنتجات
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                {filteredProducts.map((product) => {
                  const category = categories.find((c) => c.id === product.categoryId);
                  return (
                    <motion.article
                      key={product.id}
                      layout
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.12 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="group rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveProduct(product)}
                        className="aspect-[4/3] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900 block cursor-pointer"
                      >
                        <CategoryVisual
                          src={product.image}
                          alt={product.name}
                          visualType={product.visualType}
                          categoryId={product.categoryId}
                          imgClassName="group-hover:scale-105"
                        />
                      </button>

                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                            <span>{category?.shortName || product.categoryId}</span>
                            {product.badge && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-red-600 dark:text-red-400 font-semibold">
                                  {product.badge}
                                </span>
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setActiveProduct(product)}
                            className="text-right block w-full cursor-pointer"
                          >
                            <h3 className="text-base font-display font-bold text-zinc-950 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors leading-snug">
                              {product.name}
                            </h3>
                          </button>

                          <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                            {product.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-mono-num font-bold text-zinc-950 dark:text-white">
                              {product.price} ج.م
                            </span>
                            {product.oldPrice && (
                              <span className="text-xs font-mono-num line-through text-zinc-400">
                                {product.oldPrice}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={product.stock === 0}
                            onClick={() => handleAddToCart(product, 1)}
                            className="px-4 py-2 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-red-600 dark:hover:bg-red-600 dark:hover:text-white disabled:opacity-40 font-display font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{product.stock === 0 ? 'نفذت الكمية' : 'أضف للسلة'}</span>
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Order Tracking Section */}
          <OrderTracker prefill={prefillTrack} content={content} />

          {/* Contact, Payment & Store Location Section */}
          <section
            id="contact-section"
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 border-t border-zinc-200 dark:border-zinc-800"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 p-6 sm:p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-red-600 dark:text-red-500">
                    {content.contactKicker}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-zinc-950 dark:text-white">
                    {content.contactTitle}
                  </h2>
                  <p className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 flex items-start gap-2.5">
                    <MapPin className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <span>{content.address}</span>
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a
                    href={content.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-3 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-red-600 dark:hover:bg-red-600 dark:hover:text-white font-display font-bold text-sm flex items-center justify-between transition-colors"
                  >
                    <span>فتح الموقع على الخريطة</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <a
                    href={content.whatsappCatalog}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-sm flex items-center justify-between transition-colors"
                  >
                    <span>كتالوج الواتساب</span>
                    <MessageCircle className="w-4 h-4" />
                  </a>
                </div>

                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center gap-6 text-sm font-display font-semibold text-zinc-700 dark:text-zinc-300">
                  <a
                    href={content.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                    <span>إنستجرام</span>
                  </a>
                  <a
                    href={content.tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>تيك توك</span>
                  </a>
                  <a
                    href={content.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>فيسبوك</span>
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: 0.08 }}
                className="lg:col-span-5 rounded-2xl bg-zinc-950 text-white p-6 sm:p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 text-red-400 text-xs font-display font-bold">
                    <Wallet className="w-4 h-4" />
                    <span>{content.walletKicker}</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-display font-extrabold">
                    {content.walletTitle}
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    {content.walletDescription}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="rounded-xl bg-white/10 border border-white/15 p-4 flex items-center justify-between gap-3">
                    <span className="text-2xl font-mono-num font-bold tracking-wider">
                      {settings.walletNumber}
                    </span>
                    <button
                      type="button"
                      onClick={copyWallet}
                      className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-display font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      {copiedWallet ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedWallet ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                  </div>

                  <p className="text-xs text-zinc-400">
                    متاح الشحن السريع لفيصل والجيزة (
                    <span className="font-mono-num">{settings.shippingFees.faisal_giza} ج.م</span>) ·
                    القاهرة (<span className="font-mono-num">{settings.shippingFees.cairo} ج.م</span>) ·
                    المحافظات (
                    <span className="font-mono-num">{settings.shippingFees.governorates} ج.م</span>).
                  </p>
                </div>
              </motion.div>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-600 dark:text-zinc-400">
            <div className="flex items-center gap-3">
              <span
                className="font-display font-black text-base text-zinc-950 dark:text-white"
                dir="ltr"
              >
                {content.brandFirst}{' '}
                <span className="text-red-600">{content.brandSecond}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {content.footerCopyright} © {new Date().getFullYear()}
              </span>
            </div>

            <div className="flex items-center gap-5">
              <a href="#track-order" className="hover:text-red-600 transition-colors">
                مراجعة طلبك
              </a>
              <button
                type="button"
                onClick={() => setIsDark((d) => !d)}
                className="hover:text-red-600 transition-colors cursor-pointer"
              >
                {isDark ? 'المظهر الأبيض' : 'المظهر الدارك'}
              </button>
              <a
                href="/admin.html"
                className="font-semibold text-zinc-900 dark:text-zinc-200 hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                إدارة المتجر
              </a>
            </div>
          </div>
        </footer>

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 shadow-xl text-xs font-display font-bold flex items-center gap-2"
            >
              <Check className="w-4 h-4 text-red-500" />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <ProductModal
          product={activeProduct}
          categories={categories}
          onClose={() => setActiveProduct(null)}
          onAddToCart={handleAddToCart}
        />

        <CartDrawer
          open={cartOpen}
          items={cart}
          settings={settings}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClearCart={() => setCart([])}
          onOrderCreated={(code, phone) => {
            setPrefillTrack({ code, phone });
          }}
        />
      </div>
    </MotionConfig>
  );
}
