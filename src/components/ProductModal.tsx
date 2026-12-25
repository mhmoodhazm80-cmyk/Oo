import { AnimatePresence, motion } from 'framer-motion';
import { Check, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES } from '../shared/constants.ts';
import type { Product } from '../shared/types.ts';
import { CategoryVisual } from './CategoryVisual.tsx';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const category = product ? CATEGORIES.find((c) => c.id === product.categoryId) : null;

  const handleAdd = () => {
    if (!product) return;
    onAddToCart(product, qty);
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      setQty(1);
      onClose();
    }, 550);
  };

  return (
    <AnimatePresence>
      {product && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-3xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="absolute top-3 left-3 z-10 w-10 h-10 rounded-full bg-white/90 dark:bg-zinc-900/90 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="aspect-[4/3] md:aspect-auto md:h-full bg-zinc-100 dark:bg-zinc-900">
              <CategoryVisual
                src={product.image}
                alt={product.name}
                visualType={product.visualType}
                categoryId={product.categoryId}
              />
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span>{category?.shortName || 'منتج مميز'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{product.stock > 0 ? `متوفر (${product.stock})` : 'نفذت الكمية'}</span>
                  {product.badge && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-red-600 dark:text-red-500 font-semibold">
                        {product.badge}
                      </span>
                    </>
                  )}
                </div>

                <h3 className="text-2xl font-display font-bold text-zinc-950 dark:text-white leading-snug">
                  {product.name}
                </h3>

                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-bold font-mono-num text-red-600 dark:text-red-500">
                    {product.price} ج.م
                  </span>
                  {product.oldPrice && (
                    <span className="text-sm font-mono-num line-through text-zinc-400">
                      {product.oldPrice} ج.م
                    </span>
                  )}
                </div>

                <p className="text-sm sm:text-base leading-relaxed text-zinc-600 dark:text-zinc-300 pt-1">
                  {product.description}
                </p>
              </div>

              <div className="space-y-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    الكمية المطلوبة
                  </span>
                  <div className="flex items-center border border-zinc-200 dark:border-zinc-700 rounded-lg overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="w-10 h-10 flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      aria-label="تقليل الكمية"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-12 text-center font-mono-num font-bold text-zinc-950 dark:text-white">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(20, q + 1))}
                      className="w-10 h-10 flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      aria-label="زيادة الكمية"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={handleAdd}
                  className="w-full py-3.5 px-6 rounded-xl font-display font-bold text-sm bg-red-600 hover:bg-red-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {added ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>تمت الإضافة إلى السلة</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>
                        أضف للسلة — <span className="font-mono-num">{product.price * qty}</span> ج.م
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
