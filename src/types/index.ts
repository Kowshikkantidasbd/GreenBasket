export type UserRole = 'admin' | 'manager' | 'customer';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Ready for Delivery'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'Paid' | 'Unpaid' | 'Failed' | 'Cancelled';

export type PaymentMethod = 'COD' | 'Stripe';

export interface UserRecord {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  photoUrl: string;
  coverPhotoUrl?: string;
  role: UserRole;
  storeId?: string;
  storeName?: string;
  isActive: boolean;
  phone?: string;
  address?: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface PublicUser {
  _id: string;
  name: string;
  email: string;
  photoUrl: string;
  coverPhotoUrl?: string;
  role: UserRole;
  storeId?: string;
  storeName?: string;
  isActive: boolean;
  phone?: string;
  address?: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface StoreRecord {
  _id: string;
  name: string;
  slug: string;
  neighborhood: string;
  description: string;
  deliveryEta: string;
  rating: number;
  managerId?: string;
  coverPhotoUrl?: string;
  logoUrl?: string;
  isActive: boolean;
}

export interface ProductRecord {
  _id: string;
  sku?: string;
  name: string;
  category: string;
  description: string;
  unit: string;
  regularPrice: number;
  discountedPrice: number | null;
  stock: number;
  storeId: string;
  storeName: string;
  imageUrl: string;
  isFeatured: boolean;
  origin?: string;
  shelfLife?: string;
  storageTip?: string;
  nutritionHighlights?: string[];
  createdAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  imageUrl: string;
  storeId: string;
  storeName: string;
  unit: string;
  unitPrice: number;
  regularPrice: number;
  quantity: number;
  stock: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  imageUrl: string;
  unit: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface DeliveryInfo {
  customerName: string;
  contactNumber: string;
  deliveryAddress: string;
  notes?: string;
}

export interface OrderRecord {
  _id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  storeId: string;
  storeName: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  transactionId: string;
  deliveryInfo: DeliveryInfo;
  paidAt?: string;
  gatewaySessionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionRecord {
  _id: string;
  transactionId: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  storeId: string;
  storeName: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paidAt?: string;
  gatewaySessionId?: string;
  createdAt: string;
}

export interface CouponRecord {
  _id: string;
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
  createdAt: string;
}

export interface ReviewRecord {
  _id: string;
  productId: string;
  userId: string;
  userName: string;
  userPhoto: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface WishlistItem {
  userId: string;
  productId: string;
  createdAt: string;
}
