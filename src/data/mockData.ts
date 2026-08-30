import { Product, Shipment, StockMovement, Expense } from '../types';

export const DEFAULT_CATEGORIES = [
  'ยาลดน้ำหนัก',
  'อาหารเสริม',
  'เซ็ตโปรโมชั่น',
  'ทั่วไป',
];

export const DEFAULT_CARRIERS = [
  'Flash Express',
  'Kerry Express',
  'J&T Express',
  'ไปรษณีย์ไทย (EMS)',
  'ไปรษณีย์ไทย (ลงทะเบียน)',
  'Shopee Xpress',
  'Ninja Van',
  'DHL Express',
  'Lalamove / Grab (ส่งด่วน)',
  'นัดรับด้วยตัวเอง',
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-001',
    sku: 'YALOD-01',
    name: 'ยาลด (สูตรสมุนไพรลดน้ำหนัก คุมหิว)',
    category: 'ยาลดน้ำหนัก',
    stockQuantity: 150,
    minStockThreshold: 20,
    unit: 'กล่อง',
    costPrice: 150,
    sellingPrice: 350,
    description: 'ยาลดสูตรพิเศษ ช่วยคุมความอยากอาหาร เร่งการเผาผลาญไขมัน ลดบวมกระชับสัดส่วน',
    lastUpdated: new Date().toISOString(),
  },
];

const today = new Date();
const formatDate = (date: Date) => date.toISOString().split('T')[0];

const yesterday = new Date(today);
yesterday.setDate(today.getDate() - 1);

const tomorrow = new Date(today);
tomorrow.setDate(today.getDate() + 1);

export const INITIAL_SHIPMENTS: Shipment[] = [
  {
    id: 'ship-101',
    shipmentNumber: 'SH-2026-0001',
    orderNumber: 'ORD-YALOD-001',
    customerName: 'คุณพิมพิไล วงศ์สว่าง',
    customerPhone: '081-234-5678',
    shippingAddress: '123/45 ถ.สุขุมวิท แขวงคลองเตย เขตคลองเตย กทม. 10110',
    shippingDate: formatDate(today),
    carrier: 'Flash Express',
    trackingNumber: 'TH0123456789A',
    status: 'shipped',
    isStockDeducted: true,
    notes: 'จัดส่งยาลด 2 กล่อง รอบเช้าเรียบร้อย',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    totalQuantity: 2,
    totalAmount: 700,
    items: [
      {
        productId: 'prod-001',
        sku: 'YALOD-01',
        productName: 'ยาลด (สูตรสมุนไพรลดน้ำหนัก คุมหิว)',
        quantity: 2,
        unit: 'กล่อง',
        unitPrice: 350,
      },
    ],
  },
  {
    id: 'ship-102',
    shipmentNumber: 'SH-2026-0002',
    orderNumber: 'ORD-YALOD-002',
    customerName: 'คุณกานต์สุดา เจริญสุข',
    customerPhone: '089-987-6543',
    shippingAddress: '88/2 หมู่ 5 ต.สุเทพ อ.เมือง จ.เชียงใหม่ 50200',
    shippingDate: formatDate(today),
    carrier: 'Kerry Express',
    trackingNumber: 'KER0987654321',
    status: 'preparing',
    isStockDeducted: true,
    notes: 'แพ็คยาลด 3 กล่องแล้ว รอขนส่ง Kerry เข้ารับช่วงบ่าย',
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    totalQuantity: 3,
    totalAmount: 1050,
    items: [
      {
        productId: 'prod-001',
        sku: 'YALOD-01',
        productName: 'ยาลด (สูตรสมุนไพรลดน้ำหนัก คุมหิว)',
        quantity: 3,
        unit: 'กล่อง',
        unitPrice: 350,
      },
    ],
  },
  {
    id: 'ship-103',
    shipmentNumber: 'SH-2026-0003',
    orderNumber: 'ORD-YALOD-003',
    customerName: 'คุณณัฐวุฒิ มีทรัพย์',
    customerPhone: '084-555-1122',
    shippingAddress: '45/99 ซอยอารีย์ ถ.พหลโยธิน พญาไท กทม. 10400',
    shippingDate: formatDate(tomorrow),
    carrier: 'J&T Express',
    trackingNumber: '',
    status: 'pending',
    isStockDeducted: false,
    notes: 'ออเดอร์ยาลด 1 กล่อง จัดส่งรอบพรุ่งนี้',
    createdAt: new Date(Date.now() - 3600000 * 1).toISOString(),
    totalQuantity: 1,
    totalAmount: 350,
    items: [
      {
        productId: 'prod-001',
        sku: 'YALOD-01',
        productName: 'ยาลด (สูตรสมุนไพรลดน้ำหนัก คุมหิว)',
        quantity: 1,
        unit: 'กล่อง',
        unitPrice: 350,
      },
    ],
  },
];

export const INITIAL_MOVEMENTS: StockMovement[] = [
  {
    id: 'mov-001',
    date: new Date(Date.now() - 86400000 * 3).toISOString(),
    type: 'in',
    productId: 'prod-001',
    sku: 'YALOD-01',
    productName: 'ยาลด (สูตรสมุนไพรลดน้ำหนัก คุมหิว)',
    quantityChange: 200,
    stockAfter: 200,
    reason: 'รับสินค้าล็อตผลิตใหม่ ยาลด 200 กล่อง',
    recordedBy: 'ผู้จัดการคลัง',
  },
  {
    id: 'mov-002',
    date: new Date(Date.now() - 86400000 * 1).toISOString(),
    type: 'shipment',
    productId: 'prod-001',
    sku: 'YALOD-01',
    productName: 'ยาลด (สูตรสมุนไพรลดน้ำหนัก คุมหิว)',
    quantityChange: -2,
    stockAfter: 198,
    reason: 'ตัดสต็อกอัตโนมัติจากใบส่งของ SH-2026-0001 (คุณพิมพิไล วงศ์สว่าง)',
    referenceId: 'ship-101',
    recordedBy: 'ระบบอัตโนมัติ',
  },
  {
    id: 'mov-003',
    date: new Date(Date.now() - 3600000 * 5).toISOString(),
    type: 'shipment',
    productId: 'prod-001',
    sku: 'YALOD-01',
    productName: 'ยาลด (สูตรสมุนไพรลดน้ำหนัก คุมหิว)',
    quantityChange: -3,
    stockAfter: 195,
    reason: 'ตัดสต็อกอัตโนมัติจากใบส่งของ SH-2026-0002 (คุณกานต์สุดา เจริญสุข)',
    referenceId: 'ship-102',
    recordedBy: 'ระบบอัตโนมัติ',
  },
];

export const INITIAL_EXPENSES: Expense[] = [
  {
    id: 'exp-001',
    date: formatDate(today),
    category: 'marketing',
    title: 'ยิงแอด TikTok Ads - แคมเปญกระตุ้นยอดขายยาลดผอมไว',
    amount: 500,
    adPlatform: 'tiktok',
    adCampaign: 'TikTok_Slim_Fast_Conversion_Q3',
    notes: 'เน้นกลุ่มเป้าหมายผู้หญิง 22-45 ปี',
    recordedBy: 'ฝ่ายการตลาด',
  },
  {
    id: 'exp-002',
    date: formatDate(today),
    category: 'marketing',
    title: 'ยิงแอด Facebook / IG Ads - แคมเปญยาลดสูตรสมุนไพรพรีเมียม',
    amount: 350,
    adPlatform: 'facebook',
    adCampaign: 'FB_Detox_Reels_Feed',
    notes: 'ยิงวิดีโอรีวิวลูกค้า รีทาร์เก็ตติ้ง',
    recordedBy: 'ฝ่ายการตลาด',
  },
  {
    id: 'exp-003',
    date: formatDate(today),
    category: 'packaging',
    title: 'กล่องพัสดุ เบอร์ 00 และบับเบิ้ลกันกระแทก 100 ชุด',
    amount: 350,
    notes: 'สั่งซื้อกล่องแพ็คของล่วงหน้าสำหรับออเดอร์ยาลด',
    recordedBy: 'ผู้จัดการคลัง',
  },
  {
    id: 'exp-004',
    date: formatDate(today),
    category: 'shipping',
    title: 'ค่าบริการขนส่ง Flash Express (ออเดอร์ SH-2026-0001)',
    amount: 50,
    notes: 'ค่าส่งพัสดุปลายทาง กทม.',
    recordedBy: 'ฝ่ายจัดส่ง',
    referenceId: 'ship-101',
  },
  {
    id: 'exp-005',
    date: formatDate(today),
    category: 'shipping',
    title: 'ค่าบริการขนส่ง Kerry Express (ออเดอร์ SH-2026-0002)',
    amount: 70,
    notes: 'ค่าส่งพัสดุปลายทาง เชียงใหม่',
    recordedBy: 'ฝ่ายจัดส่ง',
    referenceId: 'ship-102',
  },
  {
    id: 'exp-006',
    date: formatDate(yesterday),
    category: 'marketing',
    title: 'ยิงแอด Line OA & Line Ads บรอดแคสต์โปรยาลด',
    amount: 300,
    adPlatform: 'line',
    adCampaign: 'Line_Broadcast_FlashSale',
    notes: 'ส่งข้อความบรอดแคสต์ลูกค้าเก่า',
    recordedBy: 'ฝ่ายการตลาด',
  },
];


