export type CategoryId = string;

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
  order?: number;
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
  estimatedDays?: number;
  estimatedDeliveryDate?: string;
  shippingCompany?: string;
  shippingCompanyNotes?: string;
  prepMessage: string;
  walletConfirmed: boolean;
  source?: 'website' | 'manual';
  createdAt: string;
  updatedAt: string;
}

export interface SiteContent {
  brandFirst: string;
  brandSecond: string;
  locationBar: string;
  heroKicker: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryBtn: string;
  heroSecondaryBtn: string;
  heroBannerSub: string;
  heroBannerTitle: string;
  heroBannerBtn: string;
  categoriesKicker: string;
  categoriesTitle: string;
  categoriesSubtitle: string;
  productsKicker: string;
  productsTitle: string;
  searchPlaceholder: string;
  trackKicker: string;
  trackTitle: string;
  trackSubtitle: string;
  contactKicker: string;
  contactTitle: string;
  address: string;
  mapsUrl: string;
  whatsappCatalog: string;
  instagramUrl: string;
  tiktokUrl: string;
  facebookUrl: string;
  walletKicker: string;
  walletTitle: string;
  walletDescription: string;
  orderMsgHeader: string;
  orderMsgFooter: string;
  footerCopyright: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  announcement: string;
  walletNumber: string;
  whatsappNumber: string;
  shippingFees: Record<ShippingZoneId, number>;
  defaultPrepMinutes: number;
  content: SiteContent;
}

export interface AdminAuthRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

export interface StoreDatabase {
  version: number;
  cacheVersion: string;
  updatedAt: string;
  settings: StoreSettings;
  categories: Category[];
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
  cacheVersion?: string;
}
