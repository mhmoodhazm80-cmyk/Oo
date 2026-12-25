export type CategoryId =
  | 'pranks'
  | 'magic-pranks'
  | 'squishy-slime'
  | 'cars-boxed'
  | 'dolls-kitchens'
  | 'cards'
  | 'accessories';

export type OrderStage =
  | 'pending'
  | 'preparing'
  | 'with_courier'
  | 'delivered';

export type ShippingZoneId = 'faisal_giza' | 'cairo' | 'governorates';

export interface Category {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  image?: string;
  visualType: 'photo' | 'cards-svg' | 'accessories-svg';
  accentTag: string;
}

export interface Product {
  id: string;
  name: string;
  categoryId: CategoryId;
  price: number;
  oldPrice?: number;
  stock: number;
  featured: boolean;
  isNew?: boolean;
  description: string;
  image?: string;
  visualType: 'photo' | 'cards-svg' | 'accessories-svg';
  badge?: string;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  categoryId: CategoryId;
}

export interface Order {
  code: string;
  customerName: string;
  phone: string;
  address: string;
  zoneId: ShippingZoneId;
  zoneLabel: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  stage: OrderStage;
  estimatedPrepMinutes: number;
  prepMessage: string;
  walletConfirmed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  announcement: string;
  walletNumber: string;
  whatsappNumber: string;
  shippingFees: Record<ShippingZoneId, number>;
  defaultPrepMinutes: number;
}

export interface AdminAuthRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

export interface StoreDatabase {
  version: number;
  updatedAt: string;
  settings: StoreSettings;
  products: Product[];
  orders: Order[];
  adminAuth?: AdminAuthRecord | null;
}

export interface PublicSyncStatus {
  mode: 'github' | 'local';
  configured: boolean;
  repoDisplay: string | null;
  branch: string;
  dbPath: string;
  lastSyncedAt: string | null;
  lastError: string | null;
}
