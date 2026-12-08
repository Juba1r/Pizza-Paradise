export interface AdminStatsData {
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalPizzas: number;
  availablePizzas: number;
  totalUsers: number;
  todayOrders: number;
  totalPaymentsCount: number;
  totalPaymentsCollected: number;
  totalPaymentsPending: number;
  totalPaymentsRefunded: number;
  succeededPaymentsCount: number;
  pendingPaymentsCount: number;
  failedPaymentsCount: number;
  totalDiscountsGiven?: number;
  activePromosCount?: number;
}

export interface RevenueChartPoint {
  day: string;
  date: string;
  revenue: number;
  orders: number;
}

export interface AdminPizza {
  id: string;
  name: string;
  description: string;
  price: number;
  discountPercent?: number;
  category:
    | "VEGETARIAN"
    | "NON_VEG"
    | "SPECIALTY"
    | "VEGAN"
    | "SIDES"
    | "DRINKS";
  imageUrl: string;
  available: boolean;
  featured: boolean;
  rating: number;
  reviewCount: number;
  toppings: string;
  tags: string;
  spiceLevel: number;
  prepTime: number;
  createdAt: string;
  _count?: { orderItems: number };
}

export interface AdminPayment {
  id: string;
  orderId: string;
  stripePaymentIntentId?: string | null;
  amount: number;
  status: "PENDING" | "PROCESSING" | "SUCCEEDED" | "FAILED" | "REFUNDED";
  method: string;
  createdAt: string;
  order?: {
    id: string;
    guestName?: string | null;
    guestEmail?: string | null;
    status: string;
    user?: { name?: string | null; email?: string | null } | null;
    items?: Array<{ pizza?: { name: string } | null }>;
  };
}

export interface AdminOrder {
  id: string;
  userId?: string | null;
  guestName?: string | null;
  guestEmail?: string | null;
  guestPhone?: string | null;
  deliveryAddress?: string | null;
  status:
    | "PENDING"
    | "CONFIRMED"
    | "PREPARING"
    | "READY"
    | "OUT_FOR_DELIVERY"
    | "DELIVERED"
    | "CANCELLED";
  total: number;
  subtotal: number;
  deliveryFee: number;
  tax: number;
  discount?: number;
  promoCode?: string | null;
  notes?: string | null;
  estimatedTime: number;
  createdAt: string;
  user?: { name?: string | null; email?: string | null; phone?: string | null } | null;
  payment?: AdminPayment | null;
  items: Array<{
    id: string;
    quantity: number;
    size: string;
    price: number;
    pizza?: { name: string; imageUrl?: string } | null;
  }>;
}

export interface PaymentSummary {
  totalCount: number;
  totalVolume: number;
  collectedAmount: number;
  collectedCount: number;
  pendingAmount: number;
  pendingCount: number;
  refundedAmount: number;
  failedCount: number;
}

export interface AdminPromo {
  id: string;
  code: string;
  description: string;
  type: "PERCENT" | "FIXED" | "FREE_DELIVERY";
  value: number;
  minOrder: number;
  maxDiscount?: number | null;
  active: boolean;
  usageCount: number;
  createdAt: string;
}

