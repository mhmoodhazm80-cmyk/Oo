import type {
  Category,
  Order,
  OrderStage,
  Product,
  PublicSyncStatus,
  ShippingZoneId,
  StoreSettings,
} from '../shared/types.ts';

export interface StorefrontPayload {
  categories: Category[];
  products: Product[];
  settings: StoreSettings;
  cacheVersion?: string;
  updatedAt?: string;
  sync: PublicSyncStatus;
}

export interface CreateOrderInput {
  customerName: string;
  phone: string;
  address: string;
  zoneId: ShippingZoneId;
  notes?: string;
  items: { productId: string; quantity: number }[];
}

export interface CreateOrderResponse {
  order: Order;
  walletNumber: string;
  whatsappNumber: string;
  confirmationMessage: string;
  sync: PublicSyncStatus;
}

export interface TrackOrderResponse {
  order: Order;
  walletNumber: string;
}

export interface AdminAuthState {
  envConfigured: boolean;
  hasSetupPassword: boolean;
  needsFirstRunSetup: boolean;
}

export interface AdminDashboardPayload {
  categories: Category[];
  products: Product[];
  orders: Order[];
  settings: StoreSettings;
  cacheVersion?: string;
  sync: PublicSyncStatus;
}

export interface UploadImageResponse {
  filename: string;
  url: string;
  bytes: number;
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `حدث خطأ أثناء الاتصال بالسيرفر (HTTP ${res.status}).`);
  }
  return data;
}

function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchStorefront(): Promise<StorefrontPayload> {
  const res = await fetch(`/api/storefront?t=${Date.now()}`, {
    cache: 'no-store',
  });
  return parseJson<StorefrontPayload>(res);
}

export async function submitOrder(input: CreateOrderInput): Promise<CreateOrderResponse> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return parseJson<CreateOrderResponse>(res);
}

export async function trackOrder(code: string, phone: string): Promise<TrackOrderResponse> {
  const res = await fetch(`/api/orders/track?t=${Date.now()}`, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, phone }),
  });
  return parseJson<TrackOrderResponse>(res);
}

export async function fetchAdminAuthState(): Promise<AdminAuthState> {
  const res = await fetch(`/api/admin/auth-state?t=${Date.now()}`, {
    cache: 'no-store',
  });
  return parseJson<AdminAuthState>(res);
}

export async function setupAdminPassword(password: string): Promise<{ token: string }> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return parseJson<{ token: string }>(res);
}

export async function loginAdmin(password: string): Promise<{ token: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return parseJson<{ token: string }>(res);
}

export async function logoutAdmin(token: string | null): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: authHeaders(token),
  }).catch(() => {});
}

export async function fetchAdminDashboard(token: string): Promise<AdminDashboardPayload> {
  const res = await fetch(`/api/admin/dashboard?t=${Date.now()}`, {
    cache: 'no-store',
    headers: authHeaders(token),
  });
  return parseJson<AdminDashboardPayload>(res);
}

export async function uploadCompressedImage(
  token: string,
  dataUrl: string
): Promise<UploadImageResponse> {
  const res = await fetch('/api/admin/upload-image', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ dataUrl }),
  });
  return parseJson<UploadImageResponse>(res);
}

export async function createAdminCategory(
  token: string,
  payload: Partial<Category>
): Promise<{ category: Category; sync: PublicSyncStatus }> {
  const res = await fetch('/api/admin/categories', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function updateAdminCategory(
  token: string,
  id: string,
  payload: Partial<Category>
): Promise<{ category: Category; sync: PublicSyncStatus }> {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function deleteAdminCategory(
  token: string,
  id: string
): Promise<{ ok: boolean; sync: PublicSyncStatus }> {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return parseJson(res);
}

export async function createAdminProduct(
  token: string,
  payload: Partial<Product>
): Promise<{ product: Product; sync: PublicSyncStatus }> {
  const res = await fetch('/api/admin/products', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function updateAdminProduct(
  token: string,
  id: string,
  payload: Partial<Product>
): Promise<{ product: Product; sync: PublicSyncStatus }> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function deleteAdminProduct(
  token: string,
  id: string
): Promise<{ ok: boolean; sync: PublicSyncStatus }> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return parseJson(res);
}

export async function createManualAdminOrder(
  token: string,
  payload: {
    customerName: string;
    phone: string;
    address: string;
    zoneId: ShippingZoneId;
    itemsText: string;
    subtotal: number;
    shippingFee: number;
    stage: OrderStage;
    estimatedPrepMinutes: number;
    estimatedDays: number;
    estimatedDeliveryDate: string;
    shippingCompany: string;
    shippingCompanyNotes: string;
    prepMessage: string;
    walletConfirmed: boolean;
  }
): Promise<{ order: Order; sync: PublicSyncStatus }> {
  const res = await fetch('/api/admin/orders', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function updateAdminOrder(
  token: string,
  code: string,
  payload: {
    stage?: OrderStage;
    estimatedPrepMinutes?: number;
    estimatedDays?: number;
    estimatedDeliveryDate?: string;
    shippingCompany?: string;
    shippingCompanyNotes?: string;
    shippingFee?: number;
    prepMessage?: string;
    walletConfirmed?: boolean;
  }
): Promise<{ order: Order; sync: PublicSyncStatus }> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(code)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function deleteAdminOrder(
  token: string,
  code: string
): Promise<{ ok: boolean; sync: PublicSyncStatus }> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(code)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return parseJson(res);
}

export async function updateAdminSettings(
  token: string,
  payload: Partial<StoreSettings>
): Promise<{ settings: StoreSettings; sync: PublicSyncStatus }> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function triggerManualGitHubSync(
  token: string
): Promise<{
  sync: PublicSyncStatus;
  categoriesCount: number;
  productsCount: number;
  ordersCount: number;
}> {
  const res = await fetch('/api/admin/sync', {
    method: 'POST',
    headers: authHeaders(token),
  });
  return parseJson(res);
}

export async function triggerClearCache(
  token: string
): Promise<{ ok: boolean; sync: PublicSyncStatus }> {
  const res = await fetch('/api/admin/clear-cache', {
    method: 'POST',
    headers: authHeaders(token),
  });
  return parseJson(res);
}
