import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  CATEGORIES,
  SHIPPING_ZONES,
  formatOrderWhatsAppMessage,
  normalizeEgyptianPhone,
} from '../src/shared/constants.ts';
import type {
  CategoryId,
  Order,
  OrderStage,
  Product,
  ShippingZoneId,
} from '../src/shared/types.ts';
import {
  forceSyncWithGitHub,
  getPublicSyncStatus,
  mutateDatabase,
  readDatabase,
} from './store.ts';

// Stateless HMAC-signed admin session token so Vercel serverless invocations
// verify sessions reliably without shared in-memory state.
const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32);
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const revokedTokens = new Set<string>();

function getSessionSecret(): Buffer {
  const envSecret = (process.env.SESSION_SECRET || '').trim();
  if (envSecret.length >= 16) {
    return Buffer.from(envSecret, 'utf8');
  }
  const derivedSeed = (process.env.ADMIN_PASSWORD || '').trim();
  if (derivedSeed) {
    return crypto.createHash('sha256').update(`mostafa-magic:${derivedSeed}`).digest();
  }
  return EPHEMERAL_FALLBACK_KEY;
}

function createSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ exp: Date.now() + SESSION_TTL_MS, nonce: crypto.randomBytes(12).toString('hex') }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function isValidSessionToken(token: string | undefined): boolean {
  if (!token || revokedTokens.has(token)) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      exp?: number;
    };
    return typeof decoded.exp === 'number' && Date.now() < decoded.exp;
  } catch {
    return false;
  }
}

function extractBearerToken(req: Request): string | undefined {
  const auth = req.header('authorization') || '';
  if (!auth.toLowerCase().startsWith('bearer ')) return undefined;
  return auth.slice(7).trim() || undefined;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!isValidSessionToken(token)) {
    res.status(401).json({ error: 'غير مصرح. يرجى تسجيل الدخول للوحة التحكم.' });
    return;
  }
  next();
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isSafeImageUrl(url: string | undefined): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/') || url.startsWith('/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const VALID_CATEGORY_IDS = new Set<CategoryId>(CATEGORIES.map((c) => c.id));
const VALID_ZONES = new Set<ShippingZoneId>(['faisal_giza', 'cairo', 'governorates']);
const VALID_STAGES = new Set<OrderStage>(['pending', 'preparing', 'with_courier', 'delivered']);

function generateOrderCode(existingCodes: Set<string>): string {
  for (let i = 0; i < 40; i++) {
    const num = crypto.randomInt(1000, 9999);
    const code = `MS-${num}`;
    if (!existingCodes.has(code)) return code;
  }
  return `MS-${Date.now().toString().slice(-6)}`;
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Health Check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      envPasswordConfigured: Boolean((process.env.ADMIN_PASSWORD || '').trim()),
      sync: getPublicSyncStatus(),
    });
  });

  // Public Storefront Endpoints
  app.get('/api/storefront', async (_req: Request, res: Response) => {
    try {
      const db = await readDatabase();
      res.json({
        categories: CATEGORIES,
        products: db.products,
        settings: db.settings,
        sync: getPublicSyncStatus(),
      });
    } catch {
      res.status(500).json({ error: 'تعذر تحميل بيانات المتجر حالياً.' });
    }
  });

  app.get('/api/github-status', (_req: Request, res: Response) => {
    res.json(getPublicSyncStatus());
  });

  app.post('/api/orders', async (req: Request, res: Response) => {
    try {
      const customerName = String(req.body?.customerName || '').trim();
      const rawPhone = String(req.body?.phone || '').trim();
      const phone = normalizeEgyptianPhone(rawPhone);
      const address = String(req.body?.address || '').trim();
      const zoneId = String(req.body?.zoneId || 'faisal_giza') as ShippingZoneId;
      const notes = String(req.body?.notes || '').trim().slice(0, 400);
      const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

      if (customerName.length < 2 || customerName.length > 100) {
        res.status(400).json({ error: 'من فضلك اكتب اسم العميل بشكل صحيح.' });
        return;
      }
      if (!/^01[0125]\d{8}$/.test(phone) && (phone.length < 8 || phone.length > 15)) {
        res.status(400).json({ error: 'من فضلك اكتب رقم موبايل صحيح.' });
        return;
      }
      if (address.length < 5 || address.length > 300) {
        res.status(400).json({ error: 'من فضلك اكتب العنوان بالتفصيل.' });
        return;
      }
      if (!VALID_ZONES.has(zoneId)) {
        res.status(400).json({ error: 'منطقة الشحن غير صحيحة.' });
        return;
      }
      if (rawItems.length === 0 || rawItems.length > 50) {
        res.status(400).json({ error: 'السلة فارغة. أضف منتجاً واحداً على الأقل.' });
        return;
      }

      const result = await mutateDatabase((db) => {
        const productMap = new Map(db.products.map((p) => [p.id, p]));
        const validatedItems: Order['items'] = [];

        for (const entry of rawItems) {
          const pid = String(entry?.productId || '');
          const qty = Number(entry?.quantity || 0);
          if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
            throw Object.assign(new Error('كمية غير صالحة لأحد المنتجات.'), { status: 400 });
          }
          const product = productMap.get(pid);
          if (!product) {
            throw Object.assign(new Error('أحد المنتجات لم يعد متوفراً في المتجر.'), { status: 400 });
          }
          validatedItems.push({
            productId: product.id,
            name: product.name,
            price: product.price,
            quantity: qty,
            categoryId: product.categoryId,
          });
        }

        const subtotal = validatedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const shippingFee = db.settings.shippingFees[zoneId] ?? 50;
        const total = subtotal + shippingFee;
        const existingCodes = new Set(db.orders.map((o) => o.code.toUpperCase()));
        const code = generateOrderCode(existingCodes);
        const now = new Date().toISOString();

        const newOrder: Order = {
          code,
          customerName,
          phone,
          address,
          zoneId,
          zoneLabel: SHIPPING_ZONES[zoneId].label,
          notes: notes || undefined,
          items: validatedItems,
          subtotal,
          shippingFee,
          total,
          stage: 'pending',
          estimatedPrepMinutes: db.settings.defaultPrepMinutes || 30,
          prepMessage: 'في انتظار تأكيد تحويل المحفظة لبدء تحضير الأوردر فوراً.',
          walletConfirmed: false,
          createdAt: now,
          updatedAt: now,
        };

        db.orders.unshift(newOrder);
        return {
          order: newOrder,
          walletNumber: db.settings.walletNumber,
          whatsappNumber: db.settings.whatsappNumber,
        };
      }, 'New customer order');

      const confirmationMessage = formatOrderWhatsAppMessage({
        ...result.order,
        walletNumber: result.walletNumber,
      });

      res.status(201).json({
        order: result.order,
        walletNumber: result.walletNumber,
        whatsappNumber: result.whatsappNumber,
        confirmationMessage,
        sync: getPublicSyncStatus(),
      });
    } catch (err) {
      const status = (err as { status?: number })?.status || 500;
      const message =
        status === 400 && err instanceof Error
          ? err.message
          : 'حدث خطأ أثناء تسجيل الطلب. يرجى المحاولة مرة أخرى.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/orders/track', async (req: Request, res: Response) => {
    try {
      const code = String(req.body?.code || '').trim().toUpperCase();
      const phone = normalizeEgyptianPhone(String(req.body?.phone || '').trim());

      if (!code || !phone) {
        res.status(400).json({ error: 'من فضلك اكتب كود الطلب ورقم الموبايل.' });
        return;
      }

      const db = await readDatabase(true);
      const match = db.orders.find(
        (order) =>
          order.code.toUpperCase() === code && normalizeEgyptianPhone(order.phone) === phone
      );

      if (!match) {
        res.status(404).json({
          error: 'لم يتم العثور على طلب مطابق. تأكد من كود الأوردر ورقم الموبايل.',
        });
        return;
      }

      res.json({
        order: match,
        walletNumber: db.settings.walletNumber,
      });
    } catch {
      res.status(500).json({ error: 'تعذر مراجعة حالة الطلب حالياً.' });
    }
  });

  // Admin Auth Endpoints
  app.get('/api/admin/auth-state', async (_req: Request, res: Response) => {
    try {
      const db = await readDatabase();
      const envConfigured = Boolean((process.env.ADMIN_PASSWORD || '').trim());
      const hasSetupPassword = Boolean(db.adminAuth?.hash && db.adminAuth?.salt);
      res.json({
        envConfigured,
        hasSetupPassword,
        needsFirstRunSetup: !envConfigured && !hasSetupPassword,
      });
    } catch {
      res.status(500).json({ error: 'تعذر التحقق من حالة الدخول.' });
    }
  });

  app.post('/api/admin/setup', async (req: Request, res: Response) => {
    try {
      const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
      if (envPassword) {
        res.status(403).json({
          error: 'كلمة مرور الأدمن مضبوطة بالفعل من إعدادات السيرفر.',
        });
        return;
      }

      const password = String(req.body?.password || '');
      if (password.length < 6 || password.length > 100) {
        res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' });
        return;
      }

      await mutateDatabase((db) => {
        if (db.adminAuth?.hash && db.adminAuth?.salt) {
          throw Object.assign(new Error('تم إعداد كلمة مرور الأدمن مسبقاً.'), { status: 409 });
        }
        const { salt, hash } = hashPassword(password);
        db.adminAuth = {
          salt,
          hash,
          createdAt: new Date().toISOString(),
        };
      }, 'Claim initial admin password');

      res.status(201).json({ token: createSessionToken() });
    } catch (err) {
      const status = (err as { status?: number })?.status || 500;
      const message =
        status === 409 && err instanceof Error
          ? err.message
          : 'تعذر حفظ كلمة المرور حالياً.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    try {
      const password = String(req.body?.password || '');
      if (!password) {
        res.status(400).json({ error: 'يرجى إدخال كلمة المرور.' });
        return;
      }

      const envPassword = (process.env.ADMIN_PASSWORD || '').trim();
      if (envPassword) {
        if (!safeEqualString(password, envPassword)) {
          res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
          return;
        }
        res.json({ token: createSessionToken() });
        return;
      }

      const db = await readDatabase();
      if (!db.adminAuth?.hash || !db.adminAuth?.salt) {
        res.status(409).json({
          error: 'لم يتم تعيين كلمة مرور الأدمن بعد. قم بإعدادها أولاً.',
          needsFirstRunSetup: true,
        });
        return;
      }

      const attempt = hashPassword(password, db.adminAuth.salt);
      if (!safeEqualString(attempt.hash, db.adminAuth.hash)) {
        res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
        return;
      }

      res.json({ token: createSessionToken() });
    } catch {
      res.status(500).json({ error: 'تعذر تسجيل الدخول حالياً.' });
    }
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) revokedTokens.add(token);
    res.json({ ok: true });
  });

  // Protected Admin Endpoints
  app.get('/api/admin/dashboard', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const db = await readDatabase(true);
      res.json({
        products: db.products,
        orders: db.orders,
        settings: db.settings,
        sync: getPublicSyncStatus(),
      });
    } catch {
      res.status(500).json({ error: 'تعذر تحميل لوحة التحكم.' });
    }
  });

  app.post('/api/admin/products', requireAdmin, async (req: Request, res: Response) => {
    try {
      const name = String(req.body?.name || '').trim();
      const categoryId = String(req.body?.categoryId || '') as CategoryId;
      const price = Number(req.body?.price);
      const oldPrice = req.body?.oldPrice ? Number(req.body.oldPrice) : undefined;
      const stock = Number(req.body?.stock ?? 0);
      const description = String(req.body?.description || '').trim();
      const badge = String(req.body?.badge || '').trim().slice(0, 32) || undefined;
      const featured = Boolean(req.body?.featured);
      const isNew = Boolean(req.body?.isNew);
      const image = String(req.body?.image || '').trim() || undefined;

      if (name.length < 2 || name.length > 120) {
        res.status(400).json({ error: 'اسم المنتج غير صالح.' });
        return;
      }
      if (!VALID_CATEGORY_IDS.has(categoryId)) {
        res.status(400).json({ error: 'القسم غير صالح.' });
        return;
      }
      if (!Number.isFinite(price) || price <= 0) {
        res.status(400).json({ error: 'السعر يجب أن يكون رقماً أكبر من صفر.' });
        return;
      }
      if (!isSafeImageUrl(image)) {
        res.status(400).json({ error: 'رابط الصورة غير صالح.' });
        return;
      }

      const cat = CATEGORIES.find((c) => c.id === categoryId)!;
      const product: Product = {
        id: `prod-${crypto.randomBytes(4).toString('hex')}`,
        name,
        categoryId,
        price: Math.round(price),
        oldPrice: oldPrice && Number.isFinite(oldPrice) && oldPrice > price ? Math.round(oldPrice) : undefined,
        stock: Number.isFinite(stock) && stock >= 0 ? Math.round(stock) : 0,
        featured,
        isNew,
        description: description || cat.description,
        image: image || cat.image,
        visualType: image ? 'photo' : cat.visualType,
        badge,
        createdAt: new Date().toISOString(),
      };

      await mutateDatabase((db) => {
        db.products.unshift(product);
      }, `Add product: ${product.name}`);

      res.status(201).json({ product, sync: getPublicSyncStatus() });
    } catch {
      res.status(500).json({ error: 'تعذر إضافة المنتج.' });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '');
      const updated = await mutateDatabase((db) => {
        const idx = db.products.findIndex((p) => p.id === id);
        if (idx === -1) return null;
        const existing = db.products[idx];

        const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
        const categoryId = (req.body?.categoryId !== undefined
          ? String(req.body.categoryId)
          : existing.categoryId) as CategoryId;
        const price = req.body?.price !== undefined ? Number(req.body.price) : existing.price;
        const oldPriceRaw = req.body?.oldPrice;
        const stock = req.body?.stock !== undefined ? Number(req.body.stock) : existing.stock;
        const description =
          req.body?.description !== undefined
            ? String(req.body.description).trim()
            : existing.description;
        const badge =
          req.body?.badge !== undefined
            ? String(req.body.badge).trim().slice(0, 32) || undefined
            : existing.badge;
        const image =
          req.body?.image !== undefined
            ? String(req.body.image).trim() || undefined
            : existing.image;

        if (!name || !VALID_CATEGORY_IDS.has(categoryId) || !Number.isFinite(price) || price <= 0) {
          throw Object.assign(new Error('بيانات المنتج غير مكتملة.'), { status: 400 });
        }
        if (!isSafeImageUrl(image)) {
          throw Object.assign(new Error('رابط الصورة غير صالح.'), { status: 400 });
        }

        const cat = CATEGORIES.find((c) => c.id === categoryId)!;
        const next: Product = {
          ...existing,
          name,
          categoryId,
          price: Math.round(price),
          oldPrice:
            oldPriceRaw === '' || oldPriceRaw === null || oldPriceRaw === undefined
              ? undefined
              : Number(oldPriceRaw) > price
              ? Math.round(Number(oldPriceRaw))
              : undefined,
          stock: Number.isFinite(stock) && stock >= 0 ? Math.round(stock) : existing.stock,
          featured: req.body?.featured !== undefined ? Boolean(req.body.featured) : existing.featured,
          isNew: req.body?.isNew !== undefined ? Boolean(req.body.isNew) : existing.isNew,
          description,
          badge,
          image: image || cat.image,
          visualType: image ? 'photo' : cat.visualType,
        };

        db.products[idx] = next;
        return next;
      }, `Update product ${id}`);

      if (!updated) {
        res.status(404).json({ error: 'المنتج غير موجود.' });
        return;
      }

      res.json({ product: updated, sync: getPublicSyncStatus() });
    } catch (err) {
      const status = (err as { status?: number })?.status || 500;
      res.status(status).json({ error: err instanceof Error ? err.message : 'تعذر تعديل المنتج.' });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '');
      const removed = await mutateDatabase((db) => {
        const before = db.products.length;
        db.products = db.products.filter((p) => p.id !== id);
        return db.products.length < before;
      }, `Delete product ${id}`);

      if (!removed) {
        res.status(404).json({ error: 'المنتج غير موجود.' });
        return;
      }

      res.json({ ok: true, sync: getPublicSyncStatus() });
    } catch {
      res.status(500).json({ error: 'تعذر حذف المنتج.' });
    }
  });

  app.put('/api/admin/orders/:code', requireAdmin, async (req: Request, res: Response) => {
    try {
      const code = String(req.params.code || '').toUpperCase();
      const updated = await mutateDatabase((db) => {
        const idx = db.orders.findIndex((o) => o.code.toUpperCase() === code);
        if (idx === -1) return null;
        const existing = db.orders[idx];

        const stage = (req.body?.stage !== undefined
          ? String(req.body.stage)
          : existing.stage) as OrderStage;
        if (!VALID_STAGES.has(stage)) {
          throw Object.assign(new Error('حالة الطلب غير صالحة.'), { status: 400 });
        }

        const estimatedPrepMinutes =
          req.body?.estimatedPrepMinutes !== undefined
            ? Math.max(0, Math.min(7200, Math.round(Number(req.body.estimatedPrepMinutes) || 0)))
            : existing.estimatedPrepMinutes;

        const shippingFee =
          req.body?.shippingFee !== undefined
            ? Math.max(0, Math.round(Number(req.body.shippingFee) || 0))
            : existing.shippingFee;

        const prepMessage =
          req.body?.prepMessage !== undefined
            ? String(req.body.prepMessage).trim().slice(0, 300)
            : existing.prepMessage;

        const walletConfirmed =
          req.body?.walletConfirmed !== undefined
            ? Boolean(req.body.walletConfirmed)
            : existing.walletConfirmed;

        const next: Order = {
          ...existing,
          stage,
          estimatedPrepMinutes,
          shippingFee,
          total: existing.subtotal + shippingFee,
          prepMessage,
          walletConfirmed,
          updatedAt: new Date().toISOString(),
        };

        db.orders[idx] = next;
        return next;
      }, `Update order ${code}`);

      if (!updated) {
        res.status(404).json({ error: 'الأوردر غير موجود.' });
        return;
      }

      res.json({ order: updated, sync: getPublicSyncStatus() });
    } catch (err) {
      const status = (err as { status?: number })?.status || 500;
      res.status(status).json({ error: err instanceof Error ? err.message : 'تعذر تحديث الأوردر.' });
    }
  });

  app.delete('/api/admin/orders/:code', requireAdmin, async (req: Request, res: Response) => {
    try {
      const code = String(req.params.code || '').toUpperCase();
      const removed = await mutateDatabase((db) => {
        const before = db.orders.length;
        db.orders = db.orders.filter((o) => o.code.toUpperCase() !== code);
        return db.orders.length < before;
      }, `Delete order ${code}`);

      if (!removed) {
        res.status(404).json({ error: 'الأوردر غير موجود.' });
        return;
      }

      res.json({ ok: true, sync: getPublicSyncStatus() });
    } catch {
      res.status(500).json({ error: 'تعذر حذف الأوردر.' });
    }
  });

  app.put('/api/admin/settings', requireAdmin, async (req: Request, res: Response) => {
    try {
      const updated = await mutateDatabase((db) => {
        const fees = req.body?.shippingFees || {};
        db.settings = {
          ...db.settings,
          announcement:
            req.body?.announcement !== undefined
              ? String(req.body.announcement).trim().slice(0, 220)
              : db.settings.announcement,
          walletNumber:
            req.body?.walletNumber !== undefined
              ? String(req.body.walletNumber).trim().slice(0, 25) || db.settings.walletNumber
              : db.settings.walletNumber,
          defaultPrepMinutes:
            req.body?.defaultPrepMinutes !== undefined
              ? Math.max(5, Math.min(1440, Math.round(Number(req.body.defaultPrepMinutes) || 30)))
              : db.settings.defaultPrepMinutes,
          shippingFees: {
            faisal_giza:
              fees.faisal_giza !== undefined
                ? Math.max(0, Math.round(Number(fees.faisal_giza) || 0))
                : db.settings.shippingFees.faisal_giza,
            cairo:
              fees.cairo !== undefined
                ? Math.max(0, Math.round(Number(fees.cairo) || 0))
                : db.settings.shippingFees.cairo,
            governorates:
              fees.governorates !== undefined
                ? Math.max(0, Math.round(Number(fees.governorates) || 0))
                : db.settings.shippingFees.governorates,
          },
        };
        return db.settings;
      }, 'Update store settings');

      res.json({ settings: updated, sync: getPublicSyncStatus() });
    } catch {
      res.status(500).json({ error: 'تعذر حفظ الإعدادات.' });
    }
  });

  app.post('/api/admin/sync', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const sync = await forceSyncWithGitHub();
      const db = await readDatabase();
      res.json({ sync, productsCount: db.products.length, ordersCount: db.orders.length });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'تعذرت المزامنة مع GitHub.',
        sync: getPublicSyncStatus(),
      });
    }
  });

  return app;
}
