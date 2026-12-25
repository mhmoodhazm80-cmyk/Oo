import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  DEFAULT_SITE_CONTENT,
  SHIPPING_ZONES,
  formatOrderWhatsAppMessage,
  normalizeEgyptianPhone,
} from '../src/shared/constants.ts';
import type {
  Category,
  Order,
  OrderStage,
  Product,
  ShippingZoneId,
  SiteContent,
} from '../src/shared/types.ts';
import {
  forceSyncWithGitHub,
  getPublicSyncStatus,
  mutateDatabase,
  readDatabase,
  readMediaImage,
  saveMediaImage,
} from './store.ts';

// Stateless HMAC-signed admin session token for Vercel serverless reliability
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
    return crypto.createHash('sha256').update(`mustafa-story:${derivedSeed}`).digest();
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

function isSafeUrl(url: string | undefined): boolean {
  if (!url) return true;
  if (
    url.startsWith('/src/assets/') ||
    url.startsWith('/assets/') ||
    url.startsWith('/api/media/')
  ) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function detectImageExt(buf: Buffer): 'webp' | 'jpg' | 'png' | null {
  if (buf.length < 12) return null;
  // WEBP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'webp';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'png';
  }
  return null;
}

function noCache(res: Response): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
}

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

function slugifyCategoryId(name: string): string {
  const ascii = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  const rand = crypto.randomBytes(3).toString('hex');
  return ascii ? `cat-${ascii}-${rand}` : `cat-${rand}`;
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Force no-store caching on all JSON API endpoints except immutable uploaded media
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/media/')) {
      noCache(res);
    }
    next();
  });

  // Health Check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      envPasswordConfigured: Boolean((process.env.ADMIN_PASSWORD || '').trim()),
      sync: getPublicSyncStatus(),
    });
  });

  // Serve Short-URL Compressed Uploaded Images
  app.get('/api/media/:filename', async (req: Request, res: Response) => {
    try {
      const filename = String(req.params.filename || '').trim();
      const media = await readMediaImage(filename);
      if (!media) {
        res.status(404).send('Image not found');
        return;
      }
      res.setHeader('Content-Type', media.mime);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(media.buffer);
    } catch {
      res.status(500).send('Media read error');
    }
  });

  // Public Storefront Endpoint (ALWAYS reads live database so deletes/edits reflect immediately)
  app.get('/api/storefront', async (_req: Request, res: Response) => {
    try {
      const db = await readDatabase(true);
      res.json({
        categories: db.categories,
        products: db.products,
        settings: db.settings,
        cacheVersion: db.cacheVersion,
        updatedAt: db.updatedAt,
        sync: getPublicSyncStatus(),
      });
    } catch {
      res.status(500).json({ error: 'تعذر تحميل بيانات المتجر حالياً.' });
    }
  });

  app.get('/api/github-status', (_req: Request, res: Response) => {
    res.json(getPublicSyncStatus());
  });

  // Public Customer Order Creation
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
          estimatedDays: zoneId === 'faisal_giza' ? 1 : zoneId === 'cairo' ? 2 : 3,
          estimatedDeliveryDate: SHIPPING_ZONES[zoneId].eta,
          shippingCompany: '',
          shippingCompanyNotes: '',
          prepMessage: 'في انتظار تأكيد تحويل المحفظة لبدء تحضير الأوردر فوراً.',
          walletConfirmed: false,
          source: 'website',
          createdAt: now,
          updatedAt: now,
        };

        db.orders.unshift(newOrder);
        return {
          order: newOrder,
          walletNumber: db.settings.walletNumber,
          whatsappNumber: db.settings.whatsappNumber,
          header: db.settings.content?.orderMsgHeader,
          footer: db.settings.content?.orderMsgFooter,
        };
      }, 'New customer order');

      const confirmationMessage = formatOrderWhatsAppMessage({
        ...result.order,
        walletNumber: result.walletNumber,
        header: result.header,
        footer: result.footer,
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

  // Public Order Tracker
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
      const db = await readDatabase(true);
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

      const db = await readDatabase(true);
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
        categories: db.categories,
        products: db.products,
        orders: db.orders,
        settings: db.settings,
        cacheVersion: db.cacheVersion,
        sync: getPublicSyncStatus(),
      });
    } catch {
      res.status(500).json({ error: 'تعذر تحميل لوحة التحكم.' });
    }
  });

  // Upload Compressed Image -> Short URL /api/media/m-xxxx.webp
  app.post('/api/admin/upload-image', requireAdmin, async (req: Request, res: Response) => {
    try {
      const dataUrl = String(req.body?.dataUrl || '');
      if (!dataUrl.startsWith('data:image/')) {
        res.status(400).json({ error: 'صيغة الصورة غير صالحة.' });
        return;
      }

      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) {
        res.status(400).json({ error: 'بيانات الصورة غير مكتملة.' });
        return;
      }

      const base64 = dataUrl.slice(commaIdx + 1);
      const buffer = Buffer.from(base64, 'base64');

      // Hard limit 450KB after client compression
      if (buffer.length === 0 || buffer.length > 450 * 1024) {
        res.status(400).json({
          error: 'حجم الصورة بعد الضغط كبير جداً (الحد الأقصى 450KB). اختر صورة أصغر.',
        });
        return;
      }

      const ext = detectImageExt(buffer);
      if (!ext) {
        res.status(400).json({ error: 'نوع ملف الصورة غير مدعوم. استخدم WebP أو JPG أو PNG.' });
        return;
      }

      const saved = await saveMediaImage(buffer, ext);
      res.status(201).json(saved);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'تعذر رفع الصورة.',
      });
    }
  });

  // Categories CRUD
  app.post('/api/admin/categories', requireAdmin, async (req: Request, res: Response) => {
    try {
      const name = String(req.body?.name || '').trim();
      const shortName = String(req.body?.shortName || name).trim();
      const description = String(req.body?.description || '').trim();
      const accentTag = String(req.body?.accentTag || 'جديد').trim().slice(0, 30);
      const image = String(req.body?.image || '').trim() || undefined;

      if (name.length < 2 || name.length > 90) {
        res.status(400).json({ error: 'اسم القسم غير صالح.' });
        return;
      }
      if (!isSafeUrl(image)) {
        res.status(400).json({ error: 'رابط صورة القسم غير صالح.' });
        return;
      }

      const category: Category = {
        id: slugifyCategoryId(name),
        name,
        shortName: shortName || name,
        description: description || `تشكيلة مميزة من ${name}.`,
        accentTag,
        image,
        visualType: image ? 'photo' : 'accessories-svg',
        order: Date.now(),
      };

      await mutateDatabase((db) => {
        category.order = db.categories.length + 1;
        db.categories.push(category);
      }, `Add category: ${category.name}`);

      res.status(201).json({ category, sync: getPublicSyncStatus() });
    } catch {
      res.status(500).json({ error: 'تعذر إضافة القسم.' });
    }
  });

  app.put('/api/admin/categories/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '');
      const updated = await mutateDatabase((db) => {
        const idx = db.categories.findIndex((c) => c.id === id);
        if (idx === -1) return null;
        const existing = db.categories[idx];

        const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
        const shortName =
          req.body?.shortName !== undefined
            ? String(req.body.shortName).trim() || name
            : existing.shortName;
        const description =
          req.body?.description !== undefined
            ? String(req.body.description).trim()
            : existing.description;
        const accentTag =
          req.body?.accentTag !== undefined
            ? String(req.body.accentTag).trim().slice(0, 30)
            : existing.accentTag;
        const image =
          req.body?.image !== undefined
            ? String(req.body.image).trim() || undefined
            : existing.image;

        if (!name || !isSafeUrl(image)) {
          throw Object.assign(new Error('بيانات القسم أو رابط الصورة غير صالح.'), { status: 400 });
        }

        const next: Category = {
          ...existing,
          name,
          shortName,
          description,
          accentTag,
          image,
          visualType: image ? 'photo' : existing.visualType === 'photo' ? 'accessories-svg' : existing.visualType,
        };
        db.categories[idx] = next;
        return next;
      }, `Update category ${id}`);

      if (!updated) {
        res.status(404).json({ error: 'القسم غير موجود.' });
        return;
      }

      res.json({ category: updated, sync: getPublicSyncStatus() });
    } catch (err) {
      const status = (err as { status?: number })?.status || 500;
      res.status(status).json({ error: err instanceof Error ? err.message : 'تعذر تعديل القسم.' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '');
      const removed = await mutateDatabase((db) => {
        const before = db.categories.length;
        db.categories = db.categories.filter((c) => c.id !== id);
        return db.categories.length < before;
      }, `Delete category ${id}`);

      if (!removed) {
        res.status(404).json({ error: 'القسم غير موجود.' });
        return;
      }

      res.json({ ok: true, sync: getPublicSyncStatus() });
    } catch {
      res.status(500).json({ error: 'تعذر حذف القسم.' });
    }
  });

  // Products CRUD
  app.post('/api/admin/products', requireAdmin, async (req: Request, res: Response) => {
    try {
      const name = String(req.body?.name || '').trim();
      const categoryId = String(req.body?.categoryId || '').trim();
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
      if (!Number.isFinite(price) || price <= 0) {
        res.status(400).json({ error: 'السعر يجب أن يكون رقماً أكبر من صفر.' });
        return;
      }
      if (!isSafeUrl(image)) {
        res.status(400).json({ error: 'رابط الصورة غير صالح.' });
        return;
      }

      const product = await mutateDatabase((db) => {
        const cat = db.categories.find((c) => c.id === categoryId) || db.categories[0];
        const next: Product = {
          id: `prod-${crypto.randomBytes(4).toString('hex')}`,
          name,
          categoryId: cat ? cat.id : categoryId || 'general',
          price: Math.round(price),
          oldPrice:
            oldPrice && Number.isFinite(oldPrice) && oldPrice > price
              ? Math.round(oldPrice)
              : undefined,
          stock: Number.isFinite(stock) && stock >= 0 ? Math.round(stock) : 0,
          featured,
          isNew,
          description: description || cat?.description || name,
          image: image || cat?.image,
          visualType: image ? 'photo' : cat?.visualType || 'accessories-svg',
          badge,
          createdAt: new Date().toISOString(),
        };
        db.products.unshift(next);
        return next;
      }, `Add product: ${name}`);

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
        const categoryId =
          req.body?.categoryId !== undefined
            ? String(req.body.categoryId).trim()
            : existing.categoryId;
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

        if (!name || !Number.isFinite(price) || price <= 0) {
          throw Object.assign(new Error('بيانات المنتج غير مكتملة.'), { status: 400 });
        }
        if (!isSafeUrl(image)) {
          throw Object.assign(new Error('رابط الصورة غير صالح.'), { status: 400 });
        }

        const cat = db.categories.find((c) => c.id === categoryId);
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
          featured:
            req.body?.featured !== undefined ? Boolean(req.body.featured) : existing.featured,
          isNew: req.body?.isNew !== undefined ? Boolean(req.body.isNew) : existing.isNew,
          description,
          badge,
          image: image || cat?.image,
          visualType: image ? 'photo' : cat?.visualType || existing.visualType,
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

  // Manual Order Creation (for customers who contacted via WhatsApp / phone)
  app.post('/api/admin/orders', requireAdmin, async (req: Request, res: Response) => {
    try {
      const customerName = String(req.body?.customerName || '').trim();
      const phone = normalizeEgyptianPhone(String(req.body?.phone || '').trim());
      const address = String(req.body?.address || '').trim();
      const zoneId = (VALID_ZONES.has(req.body?.zoneId)
        ? req.body.zoneId
        : 'faisal_giza') as ShippingZoneId;
      const itemsText = String(req.body?.itemsText || '').trim();
      const subtotal = Math.max(0, Math.round(Number(req.body?.subtotal) || 0));
      const shippingFee = Math.max(0, Math.round(Number(req.body?.shippingFee) || 0));
      const stage = (VALID_STAGES.has(req.body?.stage) ? req.body.stage : 'preparing') as OrderStage;
      const estimatedPrepMinutes = Math.max(0, Math.round(Number(req.body?.estimatedPrepMinutes) || 30));
      const estimatedDays = Math.max(0, Math.round(Number(req.body?.estimatedDays) || 1));
      const estimatedDeliveryDate = String(req.body?.estimatedDeliveryDate || '').trim().slice(0, 80);
      const shippingCompany = String(req.body?.shippingCompany || '').trim().slice(0, 100);
      const shippingCompanyNotes = String(req.body?.shippingCompanyNotes || '').trim().slice(0, 250);
      const prepMessage = String(req.body?.prepMessage || '').trim().slice(0, 300);
      const walletConfirmed = Boolean(req.body?.walletConfirmed);

      if (!customerName || !phone || !address) {
        res.status(400).json({ error: 'يرجى إدخال اسم العميل ورقم الموبايل والعنوان.' });
        return;
      }

      const order = await mutateDatabase((db) => {
        const existingCodes = new Set(db.orders.map((o) => o.code.toUpperCase()));
        const code = generateOrderCode(existingCodes);
        const now = new Date().toISOString();
        const items: Order['items'] = [
          {
            productId: 'manual-item',
            name: itemsText || 'طلب مخصص من التواصل المباشر',
            price: subtotal,
            quantity: 1,
            categoryId: 'manual',
          },
        ];

        const next: Order = {
          code,
          customerName,
          phone,
          address,
          zoneId,
          zoneLabel: SHIPPING_ZONES[zoneId].label,
          items,
          subtotal,
          shippingFee,
          total: subtotal + shippingFee,
          stage,
          estimatedPrepMinutes,
          estimatedDays,
          estimatedDeliveryDate: estimatedDeliveryDate || undefined,
          shippingCompany: shippingCompany || undefined,
          shippingCompanyNotes: shippingCompanyNotes || undefined,
          prepMessage,
          walletConfirmed,
          source: 'manual',
          createdAt: now,
          updatedAt: now,
        };

        db.orders.unshift(next);
        return next;
      }, `Create manual order for ${customerName}`);

      res.status(201).json({ order, sync: getPublicSyncStatus() });
    } catch {
      res.status(500).json({ error: 'تعذر إنشاء الطلب اليدوي.' });
    }
  });

  // Update Order (stage, ETA days/date, shipping company, customer note, wallet)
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
            ? Math.max(0, Math.min(10080, Math.round(Number(req.body.estimatedPrepMinutes) || 0)))
            : existing.estimatedPrepMinutes;

        const estimatedDays =
          req.body?.estimatedDays !== undefined
            ? Math.max(0, Math.min(90, Math.round(Number(req.body.estimatedDays) || 0)))
            : existing.estimatedDays;

        const estimatedDeliveryDate =
          req.body?.estimatedDeliveryDate !== undefined
            ? String(req.body.estimatedDeliveryDate).trim().slice(0, 80)
            : existing.estimatedDeliveryDate;

        const shippingCompany =
          req.body?.shippingCompany !== undefined
            ? String(req.body.shippingCompany).trim().slice(0, 100)
            : existing.shippingCompany;

        const shippingCompanyNotes =
          req.body?.shippingCompanyNotes !== undefined
            ? String(req.body.shippingCompanyNotes).trim().slice(0, 250)
            : existing.shippingCompanyNotes;

        const shippingFee =
          req.body?.shippingFee !== undefined
            ? Math.max(0, Math.round(Number(req.body.shippingFee) || 0))
            : existing.shippingFee;

        const prepMessage =
          req.body?.prepMessage !== undefined
            ? String(req.body.prepMessage).trim().slice(0, 350)
            : existing.prepMessage;

        const walletConfirmed =
          req.body?.walletConfirmed !== undefined
            ? Boolean(req.body.walletConfirmed)
            : existing.walletConfirmed;

        const next: Order = {
          ...existing,
          stage,
          estimatedPrepMinutes,
          estimatedDays,
          estimatedDeliveryDate,
          shippingCompany,
          shippingCompanyNotes,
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

  // Store Settings & Full Site Content Texts
  app.put('/api/admin/settings', requireAdmin, async (req: Request, res: Response) => {
    try {
      const updated = await mutateDatabase((db) => {
        const fees = req.body?.shippingFees || {};
        const incomingContent = (req.body?.content || {}) as Partial<SiteContent>;
        const mergedContent: SiteContent = {
          ...DEFAULT_SITE_CONTENT,
          ...(db.settings.content || {}),
        };

        for (const key of Object.keys(DEFAULT_SITE_CONTENT) as (keyof SiteContent)[]) {
          if (incomingContent[key] !== undefined) {
            const val = String(incomingContent[key]).trim().slice(0, 500);
            if (
              key === 'mapsUrl' ||
              key === 'whatsappCatalog' ||
              key === 'instagramUrl' ||
              key === 'tiktokUrl' ||
              key === 'facebookUrl'
            ) {
              if (!val || isSafeUrl(val)) {
                mergedContent[key] = val;
              }
            } else {
              mergedContent[key] = val;
            }
          }
        }

        db.settings = {
          ...db.settings,
          storeName:
            req.body?.storeName !== undefined
              ? String(req.body.storeName).trim().slice(0, 80) || db.settings.storeName
              : db.settings.storeName,
          announcement:
            req.body?.announcement !== undefined
              ? String(req.body.announcement).trim().slice(0, 260)
              : db.settings.announcement,
          walletNumber:
            req.body?.walletNumber !== undefined
              ? String(req.body.walletNumber).trim().slice(0, 25) || db.settings.walletNumber
              : db.settings.walletNumber,
          whatsappNumber:
            req.body?.whatsappNumber !== undefined
              ? String(req.body.whatsappNumber).replace(/[^\d]/g, '').slice(0, 20) ||
                db.settings.whatsappNumber
              : db.settings.whatsappNumber,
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
          content: mergedContent,
        };
        return db.settings;
      }, 'Update store settings and site texts');

      res.json({ settings: updated, sync: getPublicSyncStatus() });
    } catch {
      res.status(500).json({ error: 'تعذر حفظ الإعدادات.' });
    }
  });

  // Force Sync & Clear Cache
  app.post('/api/admin/sync', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const sync = await forceSyncWithGitHub(false);
      const db = await readDatabase(true);
      res.json({
        sync,
        categoriesCount: db.categories.length,
        productsCount: db.products.length,
        ordersCount: db.orders.length,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'تعذرت المزامنة مع GitHub.',
        sync: getPublicSyncStatus(),
      });
    }
  });

  app.post('/api/admin/clear-cache', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const sync = await forceSyncWithGitHub(true);
      res.json({ ok: true, sync });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'تعذر مسح الكاش.',
        sync: getPublicSyncStatus(),
      });
    }
  });

  return app;
}
