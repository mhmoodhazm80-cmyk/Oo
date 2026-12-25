import type {
  Category,
  Order,
  OrderStage,
  Product,
  ShippingZoneId,
  SiteContent,
  StoreDatabase,
  StoreSettings,
} from './types.ts';

export const STORE_LINKS = {
  address: 'الجيزة - شارع فيصل - محطة الطالبية - داخل فرست مول',
  mapsUrl: 'https://maps.app.goo.gl/Ni9AF6VPbpEfbjyc6?g_st=ic',
  whatsappCatalog: 'https://wa.me/c/201550350200',
  whatsappPhone: '201550350200',
  walletNumber: '01555503088',
  instagram: 'https://www.instagram.com/reel/DR2fjIajOQ0/?avpt=NnV3Y3J4OWJtd2Z6',
  tiktok: 'https://www.tiktok.com/@mostafa.magic3?_r=1&_t=ZS-9CLa1aaVblK',
  facebook: 'https://www.facebook.com/share/1NSs9CVbo6/?mibextid=wwXIfr',
} as const;

export const HERO_IMAGE = '/src/assets/images/hero_magic_showcase_1798236703083.jpg';

export const CATEGORY_IMAGES = {
  pranks: '/src/assets/images/cat_pranks_box_1798236704408.jpg',
  'magic-pranks': '/src/assets/images/cat_magic_tricks_1798236704049.jpg',
  'squishy-slime': '/src/assets/images/cat_squishy_slime_1798236705615.jpg',
  'cars-boxed': '/src/assets/images/cat_boxed_cars_1798236705760.jpg',
  'dolls-kitchens': '/src/assets/images/cat_dolls_kitchen_1798236706143.jpg',
} as const;

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brandFirst: 'mustafa',
  brandSecond: 'story',
  locationBar: 'فرست مول · محطة الطالبية · شارع فيصل',
  heroKicker: 'mustafa story · فرست مول فيصل',
  heroTitle: 'أقوى ألعاب السحر والمقالب والهدايا في مكان واحد',
  heroDescription:
    'اكتشف أقسامنا الكاملة من المقالب، الخدع السحرية، الاسكوشي والسلايم، العربيات والألعاب الكبيرة في علب، العرايس والمطابخ، الكروت، والرفايع مع شحن سريع لجميع المحافظات.',
  heroPrimaryBtn: 'تصفح المنتجات الآن',
  heroSecondaryBtn: 'مراجعة طلبك',
  heroBannerSub: 'متاح الآن في فرست مول فيصل وأونلاين',
  heroBannerTitle: 'ألعاب سحر · مقالب · هدايا كبيرة',
  heroBannerBtn: 'قسم المقالب السحرية',
  categoriesKicker: 'أقسام mustafa story',
  categoriesTitle: 'تصفح الأقسام',
  categoriesSubtitle:
    'اختر القسم المناسب لك لمشاهدة جميع المنتجات المتاحة والأسعار وطلب الأوردر فوراً.',
  productsKicker: 'المتجر الإلكتروني',
  productsTitle: 'أحدث المنتجات والعروض',
  searchPlaceholder: 'ابحث عن لعبة أو مقلب...',
  trackKicker: 'متابعة فورية لطلبك',
  trackTitle: 'مراجعة طلب الأوردر',
  trackSubtitle:
    'اكتب كود الطلب الذي ظهر لك بعد الشراء مع رقم موبايلك لتشاهد منتجاتك، التكلفة، شركة الشحن، الوصف، وموعد التجهيز والتسليم.',
  contactKicker: 'تواصل معنا',
  contactTitle: 'زورنا في فرست مول — الطالبية فيصل',
  address: STORE_LINKS.address,
  mapsUrl: STORE_LINKS.mapsUrl,
  whatsappCatalog: STORE_LINKS.whatsappCatalog,
  instagramUrl: STORE_LINKS.instagram,
  tiktokUrl: STORE_LINKS.tiktok,
  facebookUrl: STORE_LINKS.facebook,
  walletKicker: 'تأكيد الأوردر وسرعة التحضير',
  walletTitle: 'تحويل المحفظة الإلكترونية',
  walletDescription:
    'لتأكيد الأوردر برجاء إرسال اسم العميل ورقم الموبايل والعنوان والأوردر، وللسرعة في التحضير قم بالتحويل على رقم المحفظة:',
  orderMsgHeader: 'لتأكيد الاوردر برجاء ارسال ⬇️',
  orderMsgFooter: 'لتاكيد الاوردر وسرعة التحضير حول محفظه علي رقم ده',
  footerCopyright: 'جميع الحقوق محفوظة لمتجر mustafa story',
};

export const CATEGORIES: Category[] = [
  {
    id: 'pranks',
    name: 'مقالب',
    shortName: 'مقالب',
    description: 'أقوى ألعاب المقالب المضحكة والصناديق المفاجئة للصحبة والهدايا.',
    image: CATEGORY_IMAGES.pranks,
    visualType: 'photo',
    accentTag: 'الأكثر طلباً',
    order: 1,
  },
  {
    id: 'magic-pranks',
    name: 'مقالب سحرية',
    shortName: 'مقالب سحرية',
    description: 'أدوات خفة اليد والخدع السحرية الاحترافية للمبتدئين والمحترفين.',
    image: CATEGORY_IMAGES['magic-pranks'],
    visualType: 'photo',
    accentTag: 'حصري',
    order: 2,
  },
  {
    id: 'squishy-slime',
    name: 'جميع أشكال الاسكوشي والسلايم',
    shortName: 'اسكوشي وسلايم',
    description: 'سلايم لامع ومقرمش بجميع الألوان مع تشكيلة اسكوشي ناعمة مميزة.',
    image: CATEGORY_IMAGES['squishy-slime'],
    visualType: 'photo',
    accentTag: 'تريند',
    order: 3,
  },
  {
    id: 'cars-boxed',
    name: 'جميع أشكال عربيات وألعاب كبيرة (علب)',
    shortName: 'عربيات وألعاب (علب)',
    description: 'عربيات ريموت كنترول ومعدنية وألعاب بوكس كبيرة جاهزة للهدايا.',
    image: CATEGORY_IMAGES['cars-boxed'],
    visualType: 'photo',
    accentTag: 'بوكسات هدايا',
    order: 4,
  },
  {
    id: 'dolls-kitchens',
    name: 'جميع أشكال عرايس ومطابخ كبيرة',
    shortName: 'عرايس ومطابخ',
    description: 'عرايس أنيقة بعلب عرض فاخرة وأطقم مطابخ أطفال كبيرة متكاملة.',
    image: CATEGORY_IMAGES['dolls-kitchens'],
    visualType: 'photo',
    accentTag: 'تشكيلة كبيرة',
    order: 5,
  },
  {
    id: 'cards',
    name: 'جميع كروت ولادي وبناتي',
    shortName: 'كروت ولادي وبناتي',
    description: 'كروت تجميع وكوتشينة وألعاب جماعية للأولاد والبنات بجودة ممتازة.',
    visualType: 'cards-svg',
    accentTag: 'ولادي وبناتي',
    order: 6,
  },
  {
    id: 'accessories',
    name: 'رفيع',
    shortName: 'رفيع',
    description: 'ميداليات، ألعاب جيب، هدايا سريعة ورفايع متنوعة بأسعار مميزة.',
    visualType: 'accessories-svg',
    accentTag: 'أسعار مميزة',
    order: 7,
  },
];

export const SHIPPING_ZONES: Record<ShippingZoneId, { label: string; eta: string }> = {
  faisal_giza: { label: 'فيصل / الطالبية / الجيزة', eta: 'خلال نفس اليوم' },
  cairo: { label: 'القاهرة الكبرى', eta: 'خلال 24 ساعة' },
  governorates: { label: 'باقي المحافظات', eta: 'خلال 2 إلى 4 أيام' },
};

export const ORDER_STAGES: {
  id: OrderStage;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'pending',
    label: 'لسه مجهزش (تم استلام الطلب)',
    shortLabel: 'لسه مجهزش',
    description: 'تم تسجيل الأوردر وبانتظار تأكيد التحويل لبدء التحضير.',
  },
  {
    id: 'preparing',
    label: 'بيجهز دلوقتي',
    shortLabel: 'بيجهز',
    description: 'فريق mustafa story يجهز ويغلف منتجاتك داخل فرست مول.',
  },
  {
    id: 'with_courier',
    label: 'مع مندوب الشحن',
    shortLabel: 'مع المندوب',
    description: 'الأوردر خرج بالفعل مع شركة الشحن وفي طريقه لعنوانك.',
  },
  {
    id: 'delivered',
    label: 'تم التسليم',
    shortLabel: 'تم التسليم',
    description: 'تم استلام طلبك بنجاح! شكراً لثقتك في متجر mustafa story.',
  },
];

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'mustafa story',
  tagline: 'عالم الألعاب السحرية والمقالب — فرست مول فيصل',
  announcement:
    'لتأكيد الأوردر وسرعة التحضير حول محفظة على 01555503088 · توصيل سريع لجميع المحافظات',
  walletNumber: STORE_LINKS.walletNumber,
  whatsappNumber: STORE_LINKS.whatsappPhone,
  shippingFees: {
    faisal_giza: 35,
    cairo: 50,
    governorates: 75,
  },
  defaultPrepMinutes: 30,
  content: { ...DEFAULT_SITE_CONTENT },
};

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-prank-box',
    name: 'صندوق المفاجأة الكلاسيكي للمقالب',
    categoryId: 'pranks',
    price: 165,
    oldPrice: 210,
    stock: 24,
    featured: true,
    isNew: true,
    description: 'صندوق خشبي فاخر بتصميم أنيق يخفي مفاجأة مضحكة لحظة الفتح، مثالي للمقالب مع الأصدقاء.',
    image: CATEGORY_IMAGES.pranks,
    visualType: 'photo',
    badge: 'الأكثر مبيعاً',
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'prod-prank-gum-buzzer',
    name: 'باكدج مقلب اللبان + جرس اليد السحري',
    categoryId: 'pranks',
    price: 95,
    stock: 40,
    featured: true,
    description: 'طقم مقالب عملي يضم عبوات لبان الخدعة مع جرس اليد المعدني الكلاسيكي لضحك مضمون.',
    image: CATEGORY_IMAGES.pranks,
    visualType: 'photo',
    createdAt: '2026-12-02T10:00:00.000Z',
  },
  {
    id: 'prod-magic-kit-pro',
    name: 'حقيبة مصطفى ساحر الاحترافية',
    categoryId: 'magic-pranks',
    price: 380,
    oldPrice: 460,
    stock: 15,
    featured: true,
    isNew: true,
    description: 'مجموعة متكاملة تضم العصا السحرية، منديل الحرير الأحمر، حلقات الوصل المعدنية، وكوتشينة خدع فاخرة.',
    image: CATEGORY_IMAGES['magic-pranks'],
    visualType: 'photo',
    badge: 'حصري',
    createdAt: '2026-12-03T10:00:00.000Z',
  },
  {
    id: 'prod-magic-rings',
    name: 'حلقات الوصل المعدنية السحرية (4 حلقات)',
    categoryId: 'magic-pranks',
    price: 220,
    stock: 18,
    featured: false,
    description: 'حلقات ستانلس لامعة متوازنة لأداء أشهر خدعة سحرية أمام الجمهور بسلاسة تامة.',
    image: CATEGORY_IMAGES['magic-pranks'],
    visualType: 'photo',
    createdAt: '2026-12-04T10:00:00.000Z',
  },
  {
    id: 'prod-slime-royal-set',
    name: 'مجموعة السلايم اللامع الفاخر (4 برطمانات)',
    categoryId: 'squishy-slime',
    price: 185,
    oldPrice: 230,
    stock: 32,
    featured: true,
    description: 'أربعة برطمانات سلايم آمن وملمسه ناعم بألوان الأحمر اللؤلؤي والأبيض اللامع مع إكسسوارات اسكوشي لطيفة.',
    image: CATEGORY_IMAGES['squishy-slime'],
    visualType: 'photo',
    badge: 'تريند',
    createdAt: '2026-12-05T10:00:00.000Z',
  },
  {
    id: 'prod-squishy-pack',
    name: 'مجموعة الاسكوشي الناعم المتنوع',
    categoryId: 'squishy-slime',
    price: 120,
    stock: 50,
    featured: false,
    description: 'تشكيلة مجسمات اسكوشي بطيئة الارتداد ومريحة لليد بأشكال محبوبة للأطفال والكبار.',
    image: CATEGORY_IMAGES['squishy-slime'],
    visualType: 'photo',
    createdAt: '2026-12-06T10:00:00.000Z',
  },
  {
    id: 'prod-rc-sports-car',
    name: 'عربية سباق ريموت كنترول حمراء (علبة كبيرة)',
    categoryId: 'cars-boxed',
    price: 490,
    oldPrice: 590,
    stock: 12,
    featured: true,
    isNew: true,
    description: 'سيارة سباق مقاس 1:12 بسرعة عالية وتحكم لاسلكي دقيق داخل علبة عرض أنيقة جاهزة للإهداء.',
    image: CATEGORY_IMAGES['cars-boxed'],
    visualType: 'photo',
    badge: 'بوكس كبير',
    createdAt: '2026-12-07T10:00:00.000Z',
  },
  {
    id: 'prod-diecast-suv',
    name: 'سيارة دفع رباعي معدنية مطفية (مقاس 1:18)',
    categoryId: 'cars-boxed',
    price: 360,
    stock: 20,
    featured: false,
    description: 'مجسم سيارة دفع رباعي أسود مطفي بتفاصيل دقيقة وأبواب تفتح داخل علبة تجميع فاخرة.',
    image: CATEGORY_IMAGES['cars-boxed'],
    visualType: 'photo',
    createdAt: '2026-12-08T10:00:00.000Z',
  },
  {
    id: 'prod-kitchen-deluxe',
    name: 'مطبخ الأطفال الكبير المودرن (طقم متكامل)',
    categoryId: 'dolls-kitchens',
    price: 890,
    oldPrice: 1050,
    stock: 8,
    featured: true,
    description: 'مطبخ ألعاب كبير باللون الأبيض والأسود مع أواني حمراء وفرن وحوض عملي لساعات من اللعب الممتع.',
    image: CATEGORY_IMAGES['dolls-kitchens'],
    visualType: 'photo',
    badge: 'حجم جامبو',
    createdAt: '2026-12-09T10:00:00.000Z',
  },
  {
    id: 'prod-doll-collector',
    name: 'عروسة أميرة فاخرة بعلبة عرض كبيرة',
    categoryId: 'dolls-kitchens',
    price: 340,
    stock: 19,
    featured: false,
    description: 'عروسة بتفاصيل مميزة وفستان كلاسيكي أنيق داخل علبة هدايا شفافة فخمة.',
    image: CATEGORY_IMAGES['dolls-kitchens'],
    visualType: 'photo',
    createdAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'prod-cards-boys',
    name: 'باكدج كروت ولادي سوبر (تشكيلة مميزة)',
    categoryId: 'cards',
    price: 75,
    stock: 60,
    featured: true,
    isNew: true,
    description: 'مجموعة كروت تجميع وتحدي للأولاد بطباعة لامعة واضحة وجودة ورق متينة ضد التقطع.',
    visualType: 'cards-svg',
    badge: 'ولادي',
    createdAt: '2026-12-11T10:00:00.000Z',
  },
  {
    id: 'prod-cards-girls',
    name: 'باكدج كروت بناتي لامعة (إصدار خاص)',
    categoryId: 'cards',
    price: 75,
    stock: 55,
    featured: false,
    description: 'كروت لعب وتجميع بناتي بتصاميم جذابة وألوان زاهية مثالية للهدايا والتبادل بين الصديقات.',
    visualType: 'cards-svg',
    badge: 'بناتي',
    createdAt: '2026-12-12T10:00:00.000Z',
  },
  {
    id: 'prod-acc-pocket-pack',
    name: 'بوكس رفايع وألعاب جيب مشكل (6 قطع)',
    categoryId: 'accessories',
    price: 110,
    stock: 45,
    featured: true,
    description: 'تشكيلة مختارة من الرفايع، الميداليات التفاعلية، وألعاب الجيب السريعة بسعر اقتصادي.',
    visualType: 'accessories-svg',
    badge: 'عرض توفير',
    createdAt: '2026-12-13T10:00:00.000Z',
  },
  {
    id: 'prod-acc-spinner',
    name: 'ميدالية وسبينر معدني فاخر',
    categoryId: 'accessories',
    price: 55,
    stock: 70,
    featured: false,
    description: 'رفيعة أنيقة وسلسة الدوران باللون الأسود والأحمر، مناسبة للجيب والمفاتيح.',
    visualType: 'accessories-svg',
    createdAt: '2026-12-14T10:00:00.000Z',
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    code: 'MS-1042',
    customerName: 'أحمد محمود (طلب تجريبي)',
    phone: '01000000000',
    address: 'فيصل - شارع العشرين بجوار فرست مول',
    zoneId: 'faisal_giza',
    zoneLabel: SHIPPING_ZONES.faisal_giza.label,
    items: [
      {
        productId: 'prod-magic-kit-pro',
        name: 'حقيبة مصطفى ساحر الاحترافية',
        price: 380,
        quantity: 1,
        categoryId: 'magic-pranks',
      },
      {
        productId: 'prod-prank-gum-buzzer',
        name: 'باكدج مقلب اللبان + جرس اليد السحري',
        price: 95,
        quantity: 1,
        categoryId: 'pranks',
      },
    ],
    subtotal: 475,
    shippingFee: 35,
    total: 510,
    stage: 'preparing',
    estimatedPrepMinutes: 25,
    estimatedDays: 1,
    estimatedDeliveryDate: 'غداً إن شاء الله',
    shippingCompany: 'مندوب mustafa story السريع',
    shippingCompanyNotes: 'الدفع مؤكد، المندوب يتصل قبل الوصول بربع ساعة.',
    prepMessage: 'جاري تغليف حقيبة الساحر وفحص القطع قبل تسليمها للمندوب.',
    walletConfirmed: true,
    source: 'website',
    createdAt: '2026-12-25T11:30:00.000Z',
    updatedAt: '2026-12-25T12:00:00.000Z',
  },
];

export function createInitialDatabase(): StoreDatabase {
  return {
    version: 2,
    cacheVersion: String(Date.now()),
    updatedAt: new Date().toISOString(),
    settings: {
      ...DEFAULT_SETTINGS,
      shippingFees: { ...DEFAULT_SETTINGS.shippingFees },
      content: { ...DEFAULT_SITE_CONTENT },
    },
    categories: CATEGORIES.map((c) => ({ ...c })),
    products: INITIAL_PRODUCTS.map((p) => ({ ...p })),
    orders: INITIAL_ORDERS.map((o) => ({ ...o, items: [...o.items] })),
    adminAuth: null,
  };
}

export function normalizeEgyptianPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('20') && digits.length === 12) {
    return '0' + digits.slice(2);
  }
  return digits;
}

export function formatOrderWhatsAppMessage(order: {
  code: string;
  customerName: string;
  phone: string;
  address: string;
  items: { name: string; quantity: number; price: number }[];
  subtotal: number;
  shippingFee: number;
  total: number;
  walletNumber: string;
  header?: string;
  footer?: string;
}): string {
  const orderLines = order.items
    .map((item) => `• ${item.name} × ${item.quantity} (${item.price * item.quantity} ج.م)`)
    .join('\n');

  const header = order.header || DEFAULT_SITE_CONTENT.orderMsgHeader;
  const footer = order.footer || DEFAULT_SITE_CONTENT.orderMsgFooter;

  return [
    header,
    `كود الطلب : ${order.code}`,
    `اسم العميل : ${order.customerName}`,
    `رقم الموبايل : ${order.phone}`,
    `العنوان : ${order.address}`,
    'الاوردر :',
    orderLines,
    `تكلفة المنتجات : ${order.subtotal} ج.م`,
    `تكلفة الشحن : ${order.shippingFee} ج.م`,
    `الإجمالي : ${order.total} ج.م`,
    `${footer} ${order.walletNumber}`,
  ].join('\n');
}
