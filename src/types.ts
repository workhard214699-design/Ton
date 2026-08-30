export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  stockQuantity: number;
  minStockThreshold: number;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  description?: string;
  lastUpdated: string;
  imageUrl?: string;
}

export interface ShipmentItem {
  productId: string;
  sku: string;
  productName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export type ShipmentStatus = 'pending' | 'preparing' | 'shipped' | 'delivered' | 'cancelled';

export interface Shipment {
  id: string;
  shipmentNumber: string;
  orderNumber?: string;
  customerName: string;
  customerPhone?: string;
  shippingAddress?: string;
  items: ShipmentItem[];
  totalQuantity: number;
  totalAmount: number;
  shippingDate: string; // YYYY-MM-DD
  carrier: string; // e.g. Flash Express, Kerry, J&T, Thailand Post
  trackingNumber?: string;
  status: ShipmentStatus;
  notes?: string;
  createdAt: string;
  isStockDeducted: boolean;
}

export type MovementType = 'in' | 'out' | 'adjust' | 'shipment';

export type ExpenseCategory = 'marketing' | 'shipping' | 'packaging' | 'operational' | 'other';

export type AdPlatform = 'tiktok' | 'facebook' | 'google' | 'line' | 'shopee' | 'lazada' | 'other';

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  title: string;
  amount: number;
  adPlatform?: AdPlatform;
  adCampaign?: string;
  notes?: string;
  recordedBy: string;
  referenceId?: string; // e.g. shipmentId or receipt
  createdAt?: string;
}

export interface StockMovement {
  id: string;
  date: string;
  type: MovementType;
  productId: string;
  productName: string;
  sku: string;
  quantityChange: number; // positive for in, negative for out/shipment
  stockAfter: number;
  reason: string;
  referenceId?: string; // e.g. shipmentId or PO
  recordedBy: string;
}

export interface GoogleUser {
  email: string;
  name: string;
  picture?: string;
  sub: string;
  accessToken?: string;
  expiresAt?: number;
}

export type SyncState = 'idle' | 'syncing' | 'synced' | 'error' | 'not_connected';

export interface SyncInfo {
  status: SyncState;
  lastSyncedAt?: string;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
  errorMessage?: string;
}
