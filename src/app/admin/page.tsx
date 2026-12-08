"use client";
import { useEffect, useState, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import Image from "next/image";
import {
  formatCurrency,
  formatDate,
  getOrderStatusColor,
  getOrderStatusLabel,
} from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  ShoppingBag,
  DollarSign,
  Clock,
  Pizza as PizzaIcon,
  RefreshCw,
  CheckCircle,
  CreditCard,
  Plus,
  Search,
  Edit3,
  Trash2,
  Star,
  LogOut,
  ShieldCheck,
  Eye,
  ExternalLink,
  Flame,
  TrendingUp,
  AlertCircle,
  Loader2,
  Tag,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  AdminOrder,
  AdminPayment,
  AdminPizza,
  AdminPromo,
  AdminStatsData,
  PaymentSummary,
  RevenueChartPoint,
} from "@/components/admin/types";
import { getDiscountedPrice } from "@/lib/discounts";
import { MenuItemModal } from "@/components/admin/MenuItemModal";
import { OrderDetailModal } from "@/components/admin/OrderDetailModal";

const STATUS_FLOW = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

const ORDER_FILTERS = [
  "ALL",
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

const PAYMENT_FILTERS = [
  "ALL",
  "SUCCEEDED",
  "PENDING",
  "PROCESSING",
  "FAILED",
  "REFUNDED",
];

const MENU_CATEGORIES = [
  { label: "All Items", value: "ALL" },
  { label: "Specialty", value: "SPECIALTY" },
  { label: "Vegetarian", value: "VEGETARIAN" },
  { label: "Non-Veg", value: "NON_VEG" },
  { label: "Vegan", value: "VEGAN" },
  { label: "Sides", value: "SIDES" },
  { label: "Drinks", value: "DRINKS" },
];

function getPaymentStatusColor(status: string): string {
  const colors: Record<string, string> = {
    SUCCEEDED: "#008d44",
    PENDING: "#d97706",
    PROCESSING: "#2563eb",
    FAILED: "#e31e24",
    REFUNDED: "#7c3aed",
  };
  return colors[status] || "#666666";
}

export default function AdminDashboard() {
  const { data: session, status: sessionStatus } = useSession();

  const [activeTab, setActiveTab] = useState<
    "dashboard" | "queue" | "orders" | "payments" | "menu" | "promos"
  >("dashboard");

  const [stats, setStats] = useState<AdminStatsData | null>(null);
  const [chartData, setChartData] = useState<RevenueChartPoint[]>([]);
  const [recentOrders, setRecentOrders] = useState<AdminOrder[]>([]);
  const [recentPayments, setRecentPayments] = useState<AdminPayment[]>([]);

  const [queue, setQueue] = useState<AdminOrder[]>([]);
  const [allOrders, setAllOrders] = useState<AdminOrder[]>([]);
  const [ordersSearch, setOrdersSearch] = useState("");
  const [ordersStatusFilter, setOrdersStatusFilter] = useState("ALL");

  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [paymentSummary, setPaymentSummary] = useState<PaymentSummary | null>(
    null,
  );
  const [paymentsSearch, setPaymentsSearch] = useState("");
  const [paymentsStatusFilter, setPaymentsStatusFilter] = useState("ALL");

  const [pizzas, setPizzas] = useState<AdminPizza[]>([]);
  const [menuSearch, setMenuSearch] = useState("");
  const [menuCategoryFilter, setMenuCategoryFilter] = useState("ALL");

  const [promos, setPromos] = useState<AdminPromo[]>([]);
  const [creatingPromo, setCreatingPromo] = useState(false);
  const [promoForm, setPromoForm] = useState({
    code: "",
    description: "",
    type: "PERCENT" as "PERCENT" | "FIXED" | "FREE_DELIVERY",
    value: "15",
    minOrder: "0",
    maxDiscount: "",
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);
  const [updatingPayment, setUpdatingPayment] = useState<string | null>(null);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminPizza | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  const fetchCoreData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [statsRes, queueRes, ordersRes, paymentsRes, pizzasRes, promosRes] =
        await Promise.all([
          fetch("/api/admin/stats"),
          fetch("/api/orders/queue"),
          fetch("/api/orders?limit=100"),
          fetch("/api/admin/payments?limit=100"),
          fetch("/api/pizzas?available=all"),
          fetch("/api/admin/promos"),
        ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.stats || null);
        setRecentOrders(statsData.recentOrders || []);
        setRecentPayments(statsData.recentPayments || []);
        setChartData(statsData.revenueChart || []);
      }

      if (queueRes.ok) {
        const queueData = await queueRes.json();
        setQueue(queueData.orders || []);
      }

      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        setAllOrders(ordersData.orders || []);
      }

      if (paymentsRes.ok) {
        const paymentsData = await paymentsRes.json();
        setPayments(paymentsData.payments || []);
        setPaymentSummary(paymentsData.summary || null);
      }

      if (pizzasRes.ok) {
        const pizzasData = await pizzasRes.json();
        setPizzas(pizzasData.pizzas || []);
      }

      if (promosRes.ok) {
        const promosData = await promosRes.json();
        setPromos(promosData.promos || []);
      }
    } catch {
      if (isManual) toast.error("Failed to refresh dashboard data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (sessionStatus === "authenticated") {
      fetchCoreData();
      const interval = setInterval(() => fetchCoreData(false), 15000);
      return () => clearInterval(interval);
    } else if (sessionStatus === "unauthenticated") {
      setLoading(false);
    }
  }, [sessionStatus, fetchCoreData]);

  const updateOrderStatus = async (orderId: string, status: string) => {
    setUpdatingOrder(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error || "Failed to update order");
        return;
      }
      const data = await res.json();
      toast.success(`Order updated to ${getOrderStatusLabel(status)}`);
      if (selectedOrder?.id === orderId && data.order) {
        setSelectedOrder(data.order);
      }
      await fetchCoreData();
    } catch {
      toast.error("Failed to update order");
    } finally {
      setUpdatingOrder(null);
    }
  };

  const updatePaymentStatus = async (paymentId: string, status: string) => {
    setUpdatingPayment(paymentId);
    try {
      const res = await fetch(`/api/admin/payments/${paymentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error || "Failed to update payment");
        return;
      }
      toast.success(`Payment marked as ${status}`);
      if (selectedOrder?.payment?.id === paymentId) {
        setSelectedOrder({
          ...selectedOrder,
          payment: { ...selectedOrder.payment, status: status as AdminPayment["status"] },
        });
      }
      await fetchCoreData();
    } catch {
      toast.error("Failed to update payment");
    } finally {
      setUpdatingPayment(null);
    }
  };

  const togglePizzaAvailability = async (pizza: AdminPizza) => {
    try {
      const res = await fetch(`/api/pizzas/${pizza.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ available: !pizza.available }),
      });
      if (!res.ok) {
        toast.error("Failed to update availability");
        return;
      }
      toast.success(
        `${pizza.name} is now ${!pizza.available ? "Available" : "Unavailable"}`,
      );
      await fetchCoreData();
    } catch {
      toast.error("Failed to update item");
    }
  };

  const togglePizzaFeatured = async (pizza: AdminPizza) => {
    try {
      const res = await fetch(`/api/pizzas/${pizza.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featured: !pizza.featured }),
      });
      if (!res.ok) {
        toast.error("Failed to update featured flag");
        return;
      }
      toast.success(
        !pizza.featured
          ? `${pizza.name} marked as Hot Seller`
          : `${pizza.name} removed from Hot Sellers`,
      );
      await fetchCoreData();
    } catch {
      toast.error("Failed to update item");
    }
  };

  const deletePizza = async (pizza: AdminPizza) => {
    if (
      !window.confirm(
        `Delete "${pizza.name}" from the menu? This cannot be undone.`,
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/pizzas/${pizza.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not delete item");
        return;
      }
      toast.success(`Deleted "${pizza.name}"`);
      await fetchCoreData();
    } catch {
      toast.error("Failed to delete item");
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingPromo(true);
    try {
      const res = await fetch("/api/admin/promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: promoForm.code,
          description: promoForm.description,
          type: promoForm.type,
          value: promoForm.type === "FREE_DELIVERY" ? 3.99 : Number(promoForm.value),
          minOrder: Number(promoForm.minOrder) || 0,
          maxDiscount: promoForm.maxDiscount ? Number(promoForm.maxDiscount) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create promo code");
        return;
      }
      toast.success(`Promo code ${data.promo.code} created!`);
      setPromoForm({
        code: "",
        description: "",
        type: "PERCENT",
        value: "15",
        minOrder: "0",
        maxDiscount: "",
      });
      await fetchCoreData();
    } catch {
      toast.error("Failed to create promo code");
    } finally {
      setCreatingPromo(false);
    }
  };

  const togglePromoActive = async (promo: AdminPromo) => {
    try {
      const res = await fetch(`/api/admin/promos/${promo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !promo.active }),
      });
      if (!res.ok) {
        toast.error("Failed to update promo");
        return;
      }
      toast.success(
        `${promo.code} is now ${!promo.active ? "Active" : "Paused"}`,
      );
      await fetchCoreData();
    } catch {
      toast.error("Failed to update promo");
    }
  };

  const deletePromo = async (promo: AdminPromo) => {
    if (!window.confirm(`Delete promo code "${promo.code}"?`)) return;
    try {
      const res = await fetch(`/api/admin/promos/${promo.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Failed to delete promo");
        return;
      }
      toast.success(`Deleted ${promo.code}`);
      await fetchCoreData();
    } catch {
      toast.error("Failed to delete promo");
    }
  };

  const filteredOrders = useMemo(() => {
    const q = ordersSearch.trim().toLowerCase();
    return allOrders.filter((o) => {
      const matchesStatus =
        ordersStatusFilter === "ALL" || o.status === ordersStatusFilter;
      const customer = `${o.user?.name || ""} ${o.user?.email || ""} ${o.guestName || ""} ${o.guestEmail || ""} ${o.id}`.toLowerCase();
      const matchesQuery = !q || customer.includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [allOrders, ordersSearch, ordersStatusFilter]);

  const filteredPayments = useMemo(() => {
    const q = paymentsSearch.trim().toLowerCase();
    return payments.filter((p) => {
      const matchesStatus =
        paymentsStatusFilter === "ALL" || p.status === paymentsStatusFilter;
      const haystack = `${p.id} ${p.orderId} ${p.stripePaymentIntentId || ""} ${p.order?.guestName || ""} ${p.order?.guestEmail || ""} ${p.order?.user?.name || ""} ${p.order?.user?.email || ""}`.toLowerCase();
      const matchesQuery = !q || haystack.includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [payments, paymentsSearch, paymentsStatusFilter]);

  const filteredPizzas = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return pizzas.filter((p) => {
      const matchesCategory =
        menuCategoryFilter === "ALL" || p.category === menuCategoryFilter;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [pizzas, menuSearch, menuCategoryFilter]);

  if (sessionStatus === "loading" || loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: "var(--bg-body)", paddingTop: "110px" }}
      >
        <div className="text-center space-y-3">
          <Loader2
            size={36}
            className="animate-spin mx-auto"
            style={{ color: "var(--primary)" }}
          />
          <p
            className="font-bold text-sm mb-0"
            style={{ color: "var(--text-muted)" }}
          >
            Loading Admin Control Center...
          </p>
        </div>
      </div>
    );
  }

  const isAdmin =
    (session?.user as { role?: string } | undefined)?.role === "ADMIN";

  if (!isAdmin) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: "var(--bg-body)", paddingTop: "110px" }}
      >
        <div
          className="max-w-md w-full rounded-[28px] p-8 text-center space-y-4"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
          }}
        >
          <AlertCircle
            size={44}
            className="mx-auto"
            style={{ color: "var(--primary)" }}
          />
          <h1
            className="text-2xl font-black"
            style={{ color: "var(--text-heading)" }}
          >
            Admin Access Required
          </h1>
          <p
            className="text-sm mb-0"
            style={{ color: "var(--text-muted)" }}
          >
            Please sign in with an administrator account to manage orders,
            payments, and menu items.
          </p>
          <Link href="/auth/login?callbackUrl=/admin" className="block pt-2">
            <button className="btn-primary w-full py-3.5 text-sm">
              Sign In as Admin
            </button>
          </Link>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Orders",
      value: stats?.totalOrders ?? 0,
      icon: ShoppingBag,
      color: "#e31e24",
      sub: `${stats?.todayOrders ?? 0} today · ${stats?.deliveredOrders ?? 0} delivered`,
      onClick: () => setActiveTab("orders"),
    },
    {
      label: "Total Payments",
      value: formatCurrency(stats?.totalPaymentsCollected ?? 0),
      icon: CreditCard,
      color: "#008d44",
      sub: `${stats?.succeededPaymentsCount ?? 0} paid · ${formatCurrency(stats?.totalPaymentsPending ?? 0)} pending`,
      onClick: () => setActiveTab("payments"),
    },
    {
      label: "Gross Revenue",
      value: formatCurrency(stats?.totalRevenue ?? 0),
      icon: DollarSign,
      color: "#2563eb",
      sub: `${stats?.cancelledOrders ?? 0} cancelled excluded`,
      onClick: () => setActiveTab("orders"),
    },
    {
      label: "Live Queue",
      value: stats?.pendingOrders ?? 0,
      icon: Clock,
      color: "#d97706",
      sub: "Active kitchen & delivery",
      onClick: () => setActiveTab("queue"),
    },
    {
      label: "Menu Catalog",
      value: stats?.totalPizzas ?? 0,
      icon: PizzaIcon,
      color: "#7c3aed",
      sub: `${stats?.availablePizzas ?? 0} live · ${stats?.totalUsers ?? 0} customers`,
      onClick: () => setActiveTab("menu"),
    },
  ];

  const tabs = [
    { id: "dashboard", label: "Overview" },
    { id: "queue", label: `Live Queue (${queue.length})` },
    { id: "orders", label: `All Orders (${allOrders.length})` },
    { id: "payments", label: `Payments (${payments.length})` },
    { id: "menu", label: `Menu & Items (${pizzas.length})` },
    { id: "promos", label: `Discounts & Promos (${promos.length})` },
  ] as const;

  return (
    <div
      className="min-h-screen pb-20"
      style={{ background: "var(--bg-body)", paddingTop: "110px" }}
    >
      {/* Top Control Header */}
      <div
        className="py-6 mb-6"
        style={{
          background: "var(--bg-elevated)",
          borderTop: "1px solid var(--border)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div className="page-container flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-widest text-white"
                style={{ background: "var(--primary)" }}
              >
                <ShieldCheck size={12} /> Admin Control Center
              </span>
              <span
                className="text-xs font-semibold"
                style={{ color: "var(--text-muted)" }}
              >
                {session?.user?.name || session?.user?.email}
              </span>
            </div>
            <h1
              className="text-2xl sm:text-4xl font-black"
              style={{ color: "var(--text-heading)" }}
            >
              Pizza Paradise <span className="text-gradient">Operations</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setItemModalOpen(true);
              }}
              className="btn-primary px-5 py-3 text-xs flex items-center gap-2"
            >
              <Plus size={16} /> Add Pizza / Item
            </button>

            <button
              type="button"
              onClick={() => fetchCoreData(true)}
              disabled={refreshing}
              className="px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
                color: "var(--text-heading)",
              }}
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <Link
              href="/menu"
              className="px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition-all"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
                color: "var(--text-heading)",
              }}
            >
              <ExternalLink size={14} /> Storefront
            </Link>

            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/auth/login" })}
              className="px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
              style={{
                background: "rgba(227,30,36,0.08)",
                border: "1px solid rgba(227,30,36,0.25)",
                color: "var(--primary)",
              }}
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="page-container mb-8">
        <div className="flex gap-2 flex-wrap">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="px-5 py-2.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer"
                style={
                  active
                    ? {
                        background: "var(--primary)",
                        color: "white",
                        boxShadow: "var(--shadow-btn)",
                      }
                    : {
                        background: "var(--bg-card)",
                        border: "1px solid var(--border)",
                        color: "var(--text-muted)",
                      }
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="page-container">
        {/* ═══════════════════════════════════════════
            OVERVIEW TAB
           ═══════════════════════════════════════════ */}
        {activeTab === "dashboard" && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {statCards.map((card, i) => (
                <motion.button
                  key={card.label}
                  type="button"
                  onClick={card.onClick}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={{ y: -4 }}
                  className="text-left rounded-[24px] p-5 transition-all cursor-pointer"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{
                        background: `${card.color}15`,
                        border: `1px solid ${card.color}30`,
                      }}
                    >
                      <card.icon size={18} style={{ color: card.color }} />
                    </div>
                    <TrendingUp size={14} style={{ color: card.color }} />
                  </div>
                  <p
                    className="text-2xl font-black mb-1"
                    style={{ color: "var(--text-heading)" }}
                  >
                    {card.value}
                  </p>
                  <p
                    className="text-xs font-extrabold uppercase tracking-wider mb-0.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {card.label}
                  </p>
                  <p
                    className="text-[11px] font-semibold mb-0"
                    style={{ color: card.color }}
                  >
                    {card.sub}
                  </p>
                </motion.button>
              ))}
            </div>

            {/* Chart + Payment Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div
                className="lg:col-span-2 rounded-[28px] p-6"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3
                      className="text-lg font-black"
                      style={{ color: "var(--text-heading)" }}
                    >
                      7-Day Revenue
                    </h3>
                    <p
                      className="text-xs font-medium mb-0"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Daily order volume excluding cancelled orders
                    </p>
                  </div>
                </div>
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--border)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="day"
                        tick={{ fill: "#888", fontSize: 12, fontWeight: 700 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: "#888", fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `$${v}`}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "var(--bg-card)",
                          border: "1px solid var(--border)",
                          borderRadius: 14,
                          color: "var(--text-heading)",
                          fontWeight: 700,
                        }}
                        formatter={(value: unknown) => [
                          formatCurrency(typeof value === "number" ? value : 0),
                          "Revenue",
                        ]}
                      />
                      <Bar
                        dataKey="revenue"
                        fill="var(--primary)"
                        radius={[8, 8, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div
                    className="h-56 flex items-center justify-center text-sm font-semibold"
                    style={{ color: "var(--text-muted)" }}
                  >
                    No revenue data yet
                  </div>
                )}
              </div>

              <div
                className="rounded-[28px] p-6 flex flex-col justify-between"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <div>
                  <h3
                    className="text-lg font-black mb-1"
                    style={{ color: "var(--text-heading)" }}
                  >
                    Payment Breakdown
                  </h3>
                  <p
                    className="text-xs font-medium mb-5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {stats?.totalPaymentsCount ?? 0} total payment records
                  </p>

                  <div className="space-y-3">
                    <div
                      className="p-3.5 rounded-2xl flex items-center justify-between"
                      style={{ background: "var(--bg-elevated)" }}
                    >
                      <span
                        className="text-xs font-bold"
                        style={{ color: "var(--text-body)" }}
                      >
                        Collected (Succeeded)
                      </span>
                      <span
                        className="font-black text-sm"
                        style={{ color: "#008d44" }}
                      >
                        {formatCurrency(stats?.totalPaymentsCollected ?? 0)}
                      </span>
                    </div>

                    <div
                      className="p-3.5 rounded-2xl flex items-center justify-between"
                      style={{ background: "var(--bg-elevated)" }}
                    >
                      <span
                        className="text-xs font-bold"
                        style={{ color: "var(--text-body)" }}
                      >
                        Pending / Processing ({stats?.pendingPaymentsCount ?? 0})
                      </span>
                      <span
                        className="font-black text-sm"
                        style={{ color: "#d97706" }}
                      >
                        {formatCurrency(stats?.totalPaymentsPending ?? 0)}
                      </span>
                    </div>

                    <div
                      className="p-3.5 rounded-2xl flex items-center justify-between"
                      style={{ background: "var(--bg-elevated)" }}
                    >
                      <span
                        className="text-xs font-bold"
                        style={{ color: "var(--text-body)" }}
                      >
                        Refunded
                      </span>
                      <span
                        className="font-black text-sm"
                        style={{ color: "#7c3aed" }}
                      >
                        {formatCurrency(stats?.totalPaymentsRefunded ?? 0)}
                      </span>
                    </div>

                    <div
                      className="p-3.5 rounded-2xl flex items-center justify-between"
                      style={{ background: "var(--bg-elevated)" }}
                    >
                      <span
                        className="text-xs font-bold"
                        style={{ color: "var(--text-body)" }}
                      >
                        Failed Attempts
                      </span>
                      <span
                        className="font-black text-sm"
                        style={{ color: "#e31e24" }}
                      >
                        {stats?.failedPaymentsCount ?? 0}
                      </span>
                    </div>

                    <div
                      className="p-3.5 rounded-2xl flex items-center justify-between"
                      style={{ background: "var(--bg-elevated)" }}
                    >
                      <span
                        className="text-xs font-bold"
                        style={{ color: "var(--text-body)" }}
                      >
                        Discounts Given ({stats?.activePromosCount ?? 0} active promos)
                      </span>
                      <span
                        className="font-black text-sm"
                        style={{ color: "var(--secondary)" }}
                      >
                        -{formatCurrency(stats?.totalDiscountsGiven ?? 0)}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("payments")}
                  className="mt-5 w-full py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-all"
                  style={{
                    background: "var(--bg-elevated)",
                    border: "1px solid var(--border)",
                    color: "var(--text-heading)",
                  }}
                >
                  Open Payments Center →
                </button>
              </div>
            </div>

            {/* Recent Orders & Recent Payments */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Orders */}
              <div
                className="rounded-[28px] p-6"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3
                    className="text-lg font-black"
                    style={{ color: "var(--text-heading)" }}
                  >
                    Recent Orders
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("orders")}
                    className="text-xs font-bold cursor-pointer"
                    style={{ color: "var(--primary)" }}
                  >
                    View all →
                  </button>
                </div>

                {recentOrders.length === 0 ? (
                  <p
                    className="text-sm mb-0"
                    style={{ color: "var(--text-muted)" }}
                  >
                    No orders yet
                  </p>
                ) : (
                  <div className="space-y-3">
                    {recentOrders.slice(0, 6).map((order) => (
                      <div
                        key={order.id}
                        onClick={() => setSelectedOrder(order)}
                        className="flex items-center justify-between p-3.5 rounded-2xl cursor-pointer transition-all"
                        style={{
                          background: "var(--bg-elevated)",
                          border: "1px solid var(--border)",
                        }}
                      >
                        <div>
                          <p
                            className="font-extrabold text-sm mb-0.5"
                            style={{ color: "var(--text-heading)" }}
                          >
                            #{order.id.slice(-8).toUpperCase()}
                          </p>
                          <p
                            className="text-xs mb-0"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {order.user?.name || order.guestName || "Guest"} ·{" "}
                            {formatDate(order.createdAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className="font-black text-sm"
                            style={{ color: "var(--secondary)" }}
                          >
                            {formatCurrency(order.total)}
                          </span>
                          <span
                            className="badge"
                            style={{
                              background: `${getOrderStatusColor(order.status)}18`,
                              color: getOrderStatusColor(order.status),
                              border: `1px solid ${getOrderStatusColor(order.status)}40`,
                            }}
                          >
                            {getOrderStatusLabel(order.status)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Payments */}
              <div
                className="rounded-[28px] p-6"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3
                    className="text-lg font-black"
                    style={{ color: "var(--text-heading)" }}
                  >
                    Recent Payments
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("payments")}
                    className="text-xs font-bold cursor-pointer"
                    style={{ color: "var(--primary)" }}
                  >
                    View all →
                  </button>
                </div>

                {recentPayments.length === 0 ? (
                  <p
                    className="text-sm mb-0"
                    style={{ color: "var(--text-muted)" }}
                  >
                    No payments recorded yet
                  </p>
                ) : (
                  <div className="space-y-3">
                    {recentPayments.slice(0, 6).map((payment) => {
                      const pColor = getPaymentStatusColor(payment.status);
                      return (
                        <div
                          key={payment.id}
                          className="flex items-center justify-between p-3.5 rounded-2xl"
                          style={{
                            background: "var(--bg-elevated)",
                            border: "1px solid var(--border)",
                          }}
                        >
                          <div>
                            <p
                              className="font-extrabold text-sm mb-0.5"
                              style={{ color: "var(--text-heading)" }}
                            >
                              Order #{payment.orderId.slice(-8).toUpperCase()} ·{" "}
                              <span className="uppercase text-xs">
                                {payment.method}
                              </span>
                            </p>
                            <p
                              className="text-xs mb-0"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {payment.order?.user?.name ||
                                payment.order?.guestName ||
                                "Guest"}{" "}
                              · {formatDate(payment.createdAt)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span
                              className="font-black text-sm"
                              style={{ color: "var(--text-heading)" }}
                            >
                              {formatCurrency(payment.amount)}
                            </span>
                            <span
                              className="badge"
                              style={{
                                background: `${pColor}18`,
                                color: pColor,
                                border: `1px solid ${pColor}40`,
                              }}
                            >
                              {payment.status}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══════════════════════════════════════════
            LIVE QUEUE TAB
           ═══════════════════════════════════════════ */}
        {activeTab === "queue" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
              <div>
                <h2
                  className="text-2xl font-black"
                  style={{ color: "var(--text-heading)" }}
                >
                  Live Kitchen & Delivery Queue
                </h2>
                <p
                  className="text-xs font-medium mb-0 mt-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Advance active orders step-by-step from Pending to Delivered
                </p>
              </div>
              <div
                className="flex items-center gap-2 text-xs font-bold px-3.5 py-2 rounded-xl"
                style={{
                  background: "rgba(0,141,68,0.1)",
                  color: "var(--secondary)",
                }}
              >
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                Auto-refreshes every 15s
              </div>
            </div>

            {queue.length === 0 ? (
              <div
                className="rounded-[28px] p-16 text-center"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <CheckCircle
                  size={56}
                  className="mx-auto mb-4"
                  style={{ color: "var(--secondary)" }}
                />
                <h3
                  className="text-2xl font-black mb-2"
                  style={{ color: "var(--text-heading)" }}
                >
                  All Clear!
                </h3>
                <p
                  className="text-sm mb-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  No active orders waiting in the queue
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {queue.map((order, i) => {
                  const statusColor = getOrderStatusColor(order.status);
                  const currentIdx = STATUS_FLOW.indexOf(order.status);
                  const nextStatus =
                    currentIdx >= 0 && currentIdx < STATUS_FLOW.length - 1
                      ? STATUS_FLOW[currentIdx + 1]
                      : null;

                  return (
                    <motion.div
                      key={order.id}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="rounded-[24px] p-5 sm:p-6"
                      style={{
                        background: "var(--bg-card)",
                        border: "1px solid var(--border)",
                        borderLeft: `5px solid ${statusColor}`,
                      }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <p
                              className="font-black text-base mb-0"
                              style={{ color: "var(--text-heading)" }}
                            >
                              #{order.id.slice(-8).toUpperCase()}
                            </p>
                            {order.payment && (
                              <span
                                className="badge"
                                style={{
                                  background: `${getPaymentStatusColor(order.payment.status)}15`,
                                  color: getPaymentStatusColor(
                                    order.payment.status,
                                  ),
                                }}
                              >
                                PAY: {order.payment.status}
                              </span>
                            )}
                          </div>
                          <p
                            className="text-xs mt-1 mb-0"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {order.user?.name || order.guestName || "Guest"} ·{" "}
                            {order.user?.phone || order.guestPhone || "No phone"}{" "}
                            · {formatDate(order.createdAt)}
                          </p>
                        </div>
                        <span
                          className="badge"
                          style={{
                            background: `${statusColor}18`,
                            color: statusColor,
                            border: `1px solid ${statusColor}40`,
                          }}
                        >
                          {getOrderStatusLabel(order.status)}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 mb-4">
                        {order.items?.map((item) => (
                          <span
                            key={item.id}
                            className="text-xs font-bold px-3 py-1.5 rounded-xl"
                            style={{
                              background: "var(--bg-elevated)",
                              color: "var(--text-heading)",
                              border: "1px solid var(--border)",
                            }}
                          >
                            🍕 {item.pizza?.name || "Item"} ({item.size}) ×
                            {item.quantity}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
                        <div className="flex items-center gap-3">
                          <span
                            className="font-black text-lg"
                            style={{ color: "var(--secondary)" }}
                          >
                            {formatCurrency(order.total)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="text-xs font-bold flex items-center gap-1 cursor-pointer"
                            style={{ color: "var(--text-muted)" }}
                          >
                            <Eye size={13} /> Details
                          </button>
                        </div>

                        <div className="flex gap-2 flex-wrap">
                          {nextStatus && (
                            <button
                              type="button"
                              onClick={() =>
                                updateOrderStatus(order.id, nextStatus)
                              }
                              disabled={updatingOrder === order.id}
                              className="btn-primary px-4 py-2 text-xs"
                            >
                              → {getOrderStatusLabel(nextStatus)}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              updateOrderStatus(order.id, "CANCELLED")
                            }
                            disabled={updatingOrder === order.id}
                            className="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                            style={{
                              background: "rgba(227,30,36,0.1)",
                              color: "var(--primary)",
                              border: "1px solid rgba(227,30,36,0.25)",
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* ═══════════════════════════════════════════
            ALL ORDERS TAB
           ═══════════════════════════════════════════ */}
        {activeTab === "orders" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2
                  className="text-2xl font-black"
                  style={{ color: "var(--text-heading)" }}
                >
                  All Orders ({filteredOrders.length})
                </h2>
                <p
                  className="text-xs font-medium mb-0 mt-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Search orders, inspect delivery details, and update statuses
                </p>
              </div>
              <div className="relative w-full md:w-80">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: "var(--text-muted)" }}
                />
                <input
                  type="text"
                  placeholder="Search order ID, name, email..."
                  value={ordersSearch}
                  onChange={(e) => setOrdersSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm font-semibold outline-none"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                    color: "var(--text-heading)",
                  }}
                />
              </div>
            </div>

            {/* Status Filter Pills */}
            <div className="flex gap-2 flex-wrap">
              {ORDER_FILTERS.map((status) => {
                const active = ordersStatusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrdersStatusFilter(status)}
                    className="px-3.5 py-1.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider cursor-pointer transition-all"
                    style={
                      active
                        ? { background: "var(--primary)", color: "white" }
                        : {
                            background: "var(--bg-card)",
                            border: "1px solid var(--border)",
                            color: "var(--text-muted)",
                          }
                    }
                  >
                    {status === "ALL" ? "All" : getOrderStatusLabel(status)}
                  </button>
                );
              })}
            </div>

            {filteredOrders.length === 0 ? (
              <div
                className="rounded-[28px] p-12 text-center"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <p
                  className="font-bold text-sm mb-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  No orders match your filter
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-[22px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span
                          className="font-black text-sm"
                          style={{ color: "var(--text-heading)" }}
                        >
                          #{order.id.slice(-8).toUpperCase()}
                        </span>
                        <span
                          className="badge"
                          style={{
                            background: `${getOrderStatusColor(order.status)}18`,
                            color: getOrderStatusColor(order.status),
                          }}
                        >
                          {getOrderStatusLabel(order.status)}
                        </span>
                        {order.payment && (
                          <span
                            className="badge"
                            style={{
                              background: `${getPaymentStatusColor(order.payment.status)}18`,
                              color: getPaymentStatusColor(
                                order.payment.status,
                              ),
                            }}
                          >
                            Payment: {order.payment.status}
                          </span>
                        )}
                      </div>
                      <p
                        className="text-xs font-medium mb-0"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {order.user?.name || order.guestName || "Guest"} (
                        {order.user?.email || order.guestEmail || "No email"}) ·{" "}
                        {order.items?.length || 0} item(s) ·{" "}
                        {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className="font-black text-base mr-2"
                        style={{ color: "var(--secondary)" }}
                      >
                        {formatCurrency(order.total)}
                      </span>

                      <select
                        value={order.status}
                        disabled={updatingOrder === order.id}
                        onChange={(e) =>
                          updateOrderStatus(order.id, e.target.value)
                        }
                        className="px-3 py-2 rounded-xl text-xs font-bold outline-none cursor-pointer"
                        style={{
                          background: "var(--bg-elevated)",
                          border: "1px solid var(--border)",
                          color: "var(--text-heading)",
                        }}
                      >
                        {ORDER_FILTERS.filter((s) => s !== "ALL").map((s) => (
                          <option key={s} value={s}>
                            {getOrderStatusLabel(s)}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        style={{
                          background: "var(--bg-elevated)",
                          border: "1px solid var(--border)",
                          color: "var(--text-heading)",
                        }}
                      >
                        <Eye size={14} /> Inspect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ═══════════════════════════════════════════
            PAYMENTS TAB
           ═══════════════════════════════════════════ */}
        {activeTab === "payments" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            {/* Payment Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div
                className="rounded-[24px] p-5"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <p
                  className="text-[11px] font-extrabold uppercase tracking-wider mb-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Total Collected
                </p>
                <p
                  className="text-2xl font-black mb-0.5"
                  style={{ color: "#008d44" }}
                >
                  {formatCurrency(paymentSummary?.collectedAmount ?? 0)}
                </p>
                <p
                  className="text-xs font-semibold mb-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  {paymentSummary?.collectedCount ?? 0} succeeded payments
                </p>
              </div>

              <div
                className="rounded-[24px] p-5"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <p
                  className="text-[11px] font-extrabold uppercase tracking-wider mb-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Pending Payments
                </p>
                <p
                  className="text-2xl font-black mb-0.5"
                  style={{ color: "#d97706" }}
                >
                  {formatCurrency(paymentSummary?.pendingAmount ?? 0)}
                </p>
                <p
                  className="text-xs font-semibold mb-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  {paymentSummary?.pendingCount ?? 0} awaiting confirmation
                </p>
              </div>

              <div
                className="rounded-[24px] p-5"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <p
                  className="text-[11px] font-extrabold uppercase tracking-wider mb-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Refunded Volume
                </p>
                <p
                  className="text-2xl font-black mb-0.5"
                  style={{ color: "#7c3aed" }}
                >
                  {formatCurrency(paymentSummary?.refundedAmount ?? 0)}
                </p>
                <p
                  className="text-xs font-semibold mb-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  {paymentSummary?.failedCount ?? 0} failed transactions
                </p>
              </div>

              <div
                className="rounded-[24px] p-5"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <p
                  className="text-[11px] font-extrabold uppercase tracking-wider mb-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Total Transactions
                </p>
                <p
                  className="text-2xl font-black mb-0.5"
                  style={{ color: "var(--text-heading)" }}
                >
                  {paymentSummary?.totalCount ?? payments.length}
                </p>
                <p
                  className="text-xs font-semibold mb-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  Total volume:{" "}
                  {formatCurrency(paymentSummary?.totalVolume ?? 0)}
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2
                  className="text-2xl font-black"
                  style={{ color: "var(--text-heading)" }}
                >
                  Payment Transactions ({filteredPayments.length})
                </h2>
                <p
                  className="text-xs font-medium mb-0 mt-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Verify payments, reconcile pending orders, or mark refunds
                </p>
              </div>
              <div className="relative w-full md:w-80">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: "var(--text-muted)" }}
                />
                <input
                  type="text"
                  placeholder="Search order ID, customer, intent..."
                  value={paymentsSearch}
                  onChange={(e) => setPaymentsSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm font-semibold outline-none"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                    color: "var(--text-heading)",
                  }}
                />
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              {PAYMENT_FILTERS.map((status) => {
                const active = paymentsStatusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setPaymentsStatusFilter(status)}
                    className="px-3.5 py-1.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider cursor-pointer transition-all"
                    style={
                      active
                        ? { background: "var(--secondary)", color: "white" }
                        : {
                            background: "var(--bg-card)",
                            border: "1px solid var(--border)",
                            color: "var(--text-muted)",
                          }
                    }
                  >
                    {status}
                  </button>
                );
              })}
            </div>

            {filteredPayments.length === 0 ? (
              <div
                className="rounded-[28px] p-12 text-center"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <p
                  className="font-bold text-sm mb-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  No payments match your filter
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPayments.map((payment) => {
                  const pColor = getPaymentStatusColor(payment.status);
                  return (
                    <div
                      key={payment.id}
                      className="rounded-[22px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      style={{
                        background: "var(--bg-card)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span
                            className="font-black text-sm"
                            style={{ color: "var(--text-heading)" }}
                          >
                            Payment #{payment.id.slice(-8).toUpperCase()}
                          </span>
                          <span
                            className="badge"
                            style={{
                              background: `${pColor}18`,
                              color: pColor,
                              border: `1px solid ${pColor}40`,
                            }}
                          >
                            {payment.status}
                          </span>
                          <span
                            className="badge badge-outline"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {payment.method}
                          </span>
                        </div>
                        <p
                          className="text-xs font-medium mb-0"
                          style={{ color: "var(--text-muted)" }}
                        >
                          Order #{payment.orderId.slice(-8).toUpperCase()} ·{" "}
                          {payment.order?.user?.name ||
                            payment.order?.guestName ||
                            "Guest"}{" "}
                          (
                          {payment.order?.user?.email ||
                            payment.order?.guestEmail ||
                            "No email"}
                          ) · {formatDate(payment.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className="font-black text-lg mr-2"
                          style={{ color: "var(--text-heading)" }}
                        >
                          {formatCurrency(payment.amount)}
                        </span>

                        <select
                          value={payment.status}
                          disabled={updatingPayment === payment.id}
                          onChange={(e) =>
                            updatePaymentStatus(payment.id, e.target.value)
                          }
                          className="px-3 py-2 rounded-xl text-xs font-bold outline-none cursor-pointer"
                          style={{
                            background: "var(--bg-elevated)",
                            border: "1px solid var(--border)",
                            color: "var(--text-heading)",
                          }}
                        >
                          {PAYMENT_FILTERS.filter((s) => s !== "ALL").map(
                            (s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ),
                          )}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* ═══════════════════════════════════════════
            MENU & ITEMS TAB
           ═══════════════════════════════════════════ */}
        {activeTab === "menu" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2
                  className="text-2xl font-black"
                  style={{ color: "var(--text-heading)" }}
                >
                  Menu & Catalog Management ({filteredPizzas.length})
                </h2>
                <p
                  className="text-xs font-medium mb-0 mt-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Add new pizzas, sides, drinks, or edit prices and availability
                  in real time
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--text-muted)" }}
                  />
                  <input
                    type="text"
                    placeholder="Search menu items..."
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm font-semibold outline-none"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                      color: "var(--text-heading)",
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setItemModalOpen(true);
                  }}
                  className="btn-primary px-5 py-2.5 text-xs flex items-center gap-2"
                >
                  <Plus size={16} /> Add New Item
                </button>
              </div>
            </div>

            {/* Category Filters */}
            <div className="flex gap-2 flex-wrap">
              {MENU_CATEGORIES.map((cat) => {
                const active = menuCategoryFilter === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setMenuCategoryFilter(cat.value)}
                    className="px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-all"
                    style={
                      active
                        ? { background: "var(--primary)", color: "white" }
                        : {
                            background: "var(--bg-card)",
                            border: "1px solid var(--border)",
                            color: "var(--text-muted)",
                          }
                    }
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {filteredPizzas.length === 0 ? (
              <div
                className="rounded-[28px] p-14 text-center space-y-3"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <p
                  className="font-bold text-sm mb-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  No menu items found in this category
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setItemModalOpen(true);
                  }}
                  className="btn-primary px-6 py-3 text-xs inline-flex items-center gap-2"
                >
                  <Plus size={15} /> Add First Item
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPizzas.map((pizza, i) => (
                  <motion.div
                    key={pizza.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.03, 0.3) }}
                    className="rounded-[28px] overflow-hidden flex flex-col"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                      opacity: pizza.available ? 1 : 0.72,
                    }}
                  >
                    {/* Image Header */}
                    <div className="relative h-48 w-full overflow-hidden">
                      <Image
                        src={pizza.imageUrl || "/images/pizzas/default.jpg"}
                        alt={pizza.name}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 400px"
                      />
                      <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap">
                        <span className="badge badge-green shadow">
                          {pizza.category.replace("_", "-")}
                        </span>
                        {(pizza.discountPercent ?? 0) > 0 && (
                          <span
                            className="badge shadow text-white"
                            style={{ background: "#ff6b00" }}
                          >
                            -{pizza.discountPercent}% OFF
                          </span>
                        )}
                        {pizza.featured && (
                          <span className="badge badge-red shadow">
                            HOT SELLER
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        title={
                          pizza.featured
                            ? "Remove from featured"
                            : "Mark as featured"
                        }
                        onClick={() => togglePizzaFeatured(pizza)}
                        className="absolute top-3 right-3 w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer shadow-lg transition-transform hover:scale-110"
                        style={{
                          background: pizza.featured
                            ? "var(--primary)"
                            : "rgba(0,0,0,0.55)",
                          color: "white",
                        }}
                      >
                        <Star
                          size={15}
                          fill={pizza.featured ? "currentColor" : "none"}
                        />
                      </button>
                    </div>

                    {/* Content */}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <h3
                            className="font-black text-base"
                            style={{ color: "var(--text-heading)" }}
                          >
                            {pizza.name}
                          </h3>
                          {(() => {
                            const priceInfo = getDiscountedPrice(
                              pizza.price,
                              pizza.discountPercent ?? 0,
                            );
                            return (
                              <div className="text-right shrink-0">
                                {priceInfo.hasDiscount && (
                                  <span
                                    className="text-xs font-bold line-through mr-1.5"
                                    style={{ color: "var(--text-faint)" }}
                                  >
                                    {formatCurrency(priceInfo.originalPrice)}
                                  </span>
                                )}
                                <span
                                  className="font-black text-base"
                                  style={{ color: "var(--secondary)" }}
                                >
                                  {formatCurrency(priceInfo.finalPrice)}
                                </span>
                              </div>
                            );
                          })()}
                        </div>
                        <p
                          className="text-xs line-clamp-2 mb-3"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {pizza.description}
                        </p>
                        <div
                          className="flex items-center gap-3 text-[11px] font-bold"
                          style={{ color: "var(--text-muted)" }}
                        >
                          <span className="flex items-center gap-1">
                            <Clock size={12} /> {pizza.prepTime}m
                          </span>
                          <span className="flex items-center gap-1">
                            <Flame size={12} style={{ color: "var(--primary)" }} />{" "}
                            Spice {pizza.spiceLevel}/5
                          </span>
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div
                        className="pt-3 flex items-center justify-between gap-2"
                        style={{ borderTop: "1px solid var(--border)" }}
                      >
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pizza.available}
                            onChange={() => togglePizzaAvailability(pizza)}
                            className="sr-only"
                          />
                          <div
                            className="w-11 h-6 rounded-full p-0.5 transition-all flex items-center"
                            style={{
                              background: pizza.available
                                ? "var(--secondary)"
                                : "var(--border)",
                            }}
                          >
                            <div
                              className="w-5 h-5 rounded-full bg-white shadow transition-transform"
                              style={{
                                transform: pizza.available
                                  ? "translateX(20px)"
                                  : "translateX(0px)",
                              }}
                            />
                          </div>
                          <span
                            className="text-xs font-bold"
                            style={{
                              color: pizza.available
                                ? "var(--secondary)"
                                : "var(--text-muted)",
                            }}
                          >
                            {pizza.available ? "Live" : "Hidden"}
                          </span>
                        </label>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItem(pizza);
                              setItemModalOpen(true);
                            }}
                            className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                            style={{
                              background: "var(--bg-elevated)",
                              border: "1px solid var(--border)",
                              color: "var(--text-heading)",
                            }}
                          >
                            <Edit3 size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePizza(pizza)}
                            className="p-2 rounded-xl cursor-pointer"
                            title="Delete item"
                            style={{
                              background: "rgba(227,30,36,0.08)",
                              border: "1px solid rgba(227,30,36,0.22)",
                              color: "var(--primary)",
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ═══════════════════════════════════════════
            DISCOUNTS & PROMOS TAB
           ═══════════════════════════════════════════ */}
        {activeTab === "promos" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Create Promo Form */}
              <form
                onSubmit={handleCreatePromo}
                className="rounded-[28px] p-6 space-y-4 h-fit"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <div>
                  <span
                    className="text-[10px] font-extrabold uppercase tracking-widest block mb-1"
                    style={{ color: "var(--primary)" }}
                  >
                    Promo Builder
                  </span>
                  <h3
                    className="text-xl font-black"
                    style={{ color: "var(--text-heading)" }}
                  >
                    Create Discount Code
                  </h3>
                </div>

                <div>
                  <label
                    className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Code *
                  </label>
                  <input
                    required
                    placeholder="e.g. WEEKEND25"
                    value={promoForm.code}
                    onChange={(e) =>
                      setPromoForm({
                        ...promoForm,
                        code: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm font-black uppercase outline-none"
                    style={{
                      background: "var(--bg-input)",
                      border: "1px solid var(--border)",
                      color: "var(--text-heading)",
                    }}
                  />
                </div>

                <div>
                  <label
                    className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Description *
                  </label>
                  <input
                    required
                    placeholder="25% OFF weekend pizza feast"
                    value={promoForm.description}
                    onChange={(e) =>
                      setPromoForm({
                        ...promoForm,
                        description: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold outline-none"
                    style={{
                      background: "var(--bg-input)",
                      border: "1px solid var(--border)",
                      color: "var(--text-heading)",
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Discount Type
                    </label>
                    <select
                      value={promoForm.type}
                      onChange={(e) =>
                        setPromoForm({
                          ...promoForm,
                          type: e.target.value as AdminPromo["type"],
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl text-xs font-bold outline-none"
                      style={{
                        background: "var(--bg-input)",
                        border: "1px solid var(--border)",
                        color: "var(--text-heading)",
                      }}
                    >
                      <option value="PERCENT">Percentage (%)</option>
                      <option value="FIXED">Fixed Amount ($)</option>
                      <option value="FREE_DELIVERY">Free Delivery</option>
                    </select>
                  </div>

                  {promoForm.type !== "FREE_DELIVERY" && (
                    <div>
                      <label
                        className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                        style={{ color: "var(--text-muted)" }}
                      >
                        Value ({promoForm.type === "PERCENT" ? "%" : "$"})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        max={promoForm.type === "PERCENT" ? "90" : "500"}
                        required
                        value={promoForm.value}
                        onChange={(e) =>
                          setPromoForm({ ...promoForm, value: e.target.value })
                        }
                        className="w-full px-3 py-2.5 rounded-xl text-sm font-bold outline-none"
                        style={{
                          background: "var(--bg-input)",
                          border: "1px solid var(--border)",
                          color: "var(--text-heading)",
                        }}
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Min Order ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={promoForm.minOrder}
                      onChange={(e) =>
                        setPromoForm({ ...promoForm, minOrder: e.target.value })
                      }
                      className="w-full px-3 py-2.5 rounded-xl text-sm font-bold outline-none"
                      style={{
                        background: "var(--bg-input)",
                        border: "1px solid var(--border)",
                        color: "var(--text-heading)",
                      }}
                    />
                  </div>
                  <div>
                    <label
                      className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Max Cap ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Optional"
                      value={promoForm.maxDiscount}
                      onChange={(e) =>
                        setPromoForm({
                          ...promoForm,
                          maxDiscount: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-xl text-sm font-bold outline-none"
                      style={{
                        background: "var(--bg-input)",
                        border: "1px solid var(--border)",
                        color: "var(--text-heading)",
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creatingPromo}
                  className="w-full btn-primary py-3.5 text-xs flex items-center justify-center gap-2"
                >
                  {creatingPromo ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Creating...
                    </>
                  ) : (
                    <>
                      <Plus size={15} /> Create Promo Code
                    </>
                  )}
                </button>
              </form>

              {/* Promo Codes List */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h2
                      className="text-2xl font-black"
                      style={{ color: "var(--text-heading)" }}
                    >
                      Active & Scheduled Promo Cards ({promos.length})
                    </h2>
                    <p
                      className="text-xs font-medium mb-0 mt-1"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Total customer savings issued:{" "}
                      <strong style={{ color: "var(--secondary)" }}>
                        {formatCurrency(stats?.totalDiscountsGiven ?? 0)}
                      </strong>
                    </p>
                  </div>
                </div>

                {promos.length === 0 ? (
                  <div
                    className="rounded-[28px] p-12 text-center"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <p
                      className="text-sm font-bold mb-0"
                      style={{ color: "var(--text-muted)" }}
                    >
                      No promo codes yet. Create your first discount card on the
                      left!
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {promos.map((promo) => (
                      <div
                        key={promo.id}
                        className="rounded-[24px] p-5 flex flex-col justify-between gap-4"
                        style={{
                          background: "var(--bg-card)",
                          border: promo.active
                            ? "1px dashed var(--secondary)"
                            : "1px solid var(--border)",
                          opacity: promo.active ? 1 : 0.68,
                        }}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black tracking-wider text-white"
                              style={{ background: "var(--primary)" }}
                            >
                              <Tag size={12} /> {promo.code}
                            </span>
                            <span
                              className="badge"
                              style={{
                                background: promo.active
                                  ? "rgba(0,141,68,0.12)"
                                  : "var(--bg-elevated)",
                                color: promo.active
                                  ? "var(--secondary)"
                                  : "var(--text-muted)",
                              }}
                            >
                              {promo.type === "FREE_DELIVERY"
                                ? "FREE DELIVERY"
                                : promo.type === "PERCENT"
                                  ? `${promo.value}% OFF`
                                  : `${formatCurrency(promo.value)} OFF`}
                            </span>
                          </div>
                          <p
                            className="text-sm font-bold mb-2"
                            style={{ color: "var(--text-heading)" }}
                          >
                            {promo.description}
                          </p>
                          <div
                            className="flex flex-wrap gap-3 text-[11px] font-semibold"
                            style={{ color: "var(--text-muted)" }}
                          >
                            <span>
                              Min order: {formatCurrency(promo.minOrder)}
                            </span>
                            {promo.maxDiscount && (
                              <span>
                                Cap: {formatCurrency(promo.maxDiscount)}
                              </span>
                            )}
                            <span>Used: {promo.usageCount}×</span>
                          </div>
                        </div>

                        <div
                          className="pt-3 flex items-center justify-between"
                          style={{ borderTop: "1px solid var(--border)" }}
                        >
                          <button
                            type="button"
                            onClick={() => togglePromoActive(promo)}
                            className="px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                            style={{
                              background: "var(--bg-elevated)",
                              border: "1px solid var(--border)",
                              color: promo.active
                                ? "var(--secondary)"
                                : "var(--text-muted)",
                            }}
                          >
                            {promo.active ? "Active (Pause)" : "Paused (Activate)"}
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePromo(promo)}
                            className="p-2 rounded-xl cursor-pointer"
                            style={{
                              background: "rgba(227,30,36,0.08)",
                              border: "1px solid rgba(227,30,36,0.22)",
                              color: "var(--primary)",
                            }}
                            title="Delete promo code"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Modals */}
      <MenuItemModal
        open={itemModalOpen}
        item={editingItem}
        onClose={() => {
          setItemModalOpen(false);
          setEditingItem(null);
        }}
        onSaved={() => fetchCoreData()}
      />

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onUpdateStatus={updateOrderStatus}
        onUpdatePaymentStatus={updatePaymentStatus}
      />
    </div>
  );
}
