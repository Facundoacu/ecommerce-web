// Tipos que describen lo que devuelve la API.
// Son el "contrato" entre el frontend y el backend: si la API cambia, TypeScript te avisa acá.
// Los precios llegan como TEXTO ("25000.50") porque son Decimal en la base.

export interface ProductImage {
  id: string;
  url: string;
  alt: string | null;
  position: number;
}

export interface ProductVariantSummary {
  id: string;
  name: string;
  price: string;
  compareAtPrice: string | null;
  stock: number;
}

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
}

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  brand: string | null;
  isFeatured: boolean;
  category: CategorySummary | null;
  images: ProductImage[];
  variants: ProductVariantSummary[];
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface StoreSettings {
  name: string;
  description: string | null;
  logoUrl: string | null;
  currency: string;
  shippingCost: string;
  freeShippingThreshold: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  position: number;
  isActive: boolean;
  children: Category[];
}

export type Role = 'CUSTOMER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  user: User;
}

export interface ProductDetail extends Omit<ProductListItem, 'variants'> {
  isActive: boolean;
  attributes: Record<string, unknown> | null;
  variants: (ProductVariantSummary & { sku: string; isActive: boolean })[];
}

// ---------- Carrito (GET /cart) ----------
export interface CartItem {
  id: string;
  quantity: number;
  subtotal: string;
  available: boolean; // false si se quedó sin stock o se desactivó después de agregarlo
  variant: {
    id: string;
    sku: string;
    name: string;
    price: string;
    compareAtPrice: string | null;
    stock: number;
    isActive: boolean;
    product: {
      id: string;
      name: string;
      slug: string;
      isActive: boolean;
      images: { url: string; alt: string | null }[];
    };
  };
}

export interface Cart {
  id: string;
  items: CartItem[];
  itemCount: number;
  total: string;
}

// ---------- Órdenes ----------
export type OrderStatus = 'PENDING' | 'PAID' | 'PREPARING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface OrderItem {
  id: string;
  variantId: string | null; // null si la variante se borró después de la compra
  productName: string;
  variantName: string;
  sku: string;
  unitPrice: string;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  subtotal: string;
  shippingCost: string;
  total: string;
  createdAt: string;
  payBefore?: string | null; // solo en órdenes pendientes: hasta cuándo se puede pagar
  items: OrderItem[];
}

export interface CheckoutResponse {
  orderId: string;
  orderNumber: number;
  total: string;
  preferenceId: string;
  checkoutUrl: string;
  expiresAt: string;
}

export interface ShippingAddress {
  street: string;
  number: string;
  apartment?: string;
  city: string;
  province: string;
  postalCode: string;
  notes?: string;
}

// Orden vista por el admin: incluye quién compró y el último intento de pago
export interface AdminOrder extends Order {
  shippingAddress: ShippingAddress;
  notes: string | null;
  user: { id: string; email: string; firstName: string; lastName: string; phone: string | null };
  payments: { status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REFUNDED' | 'CANCELLED'; provider: string; createdAt: string }[];
}
