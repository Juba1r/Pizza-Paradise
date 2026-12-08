"use client";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  FileText,
} from "lucide-react";
import {
  formatCurrency,
  formatDate,
  getOrderStatusColor,
  getOrderStatusLabel,
} from "@/lib/utils";
import { AdminOrder } from "./types";

interface OrderDetailModalProps {
  order: AdminOrder | null;
  onClose: () => void;
  onUpdateStatus: (orderId: string, status: string) => void;
  onUpdatePaymentStatus: (paymentId: string, status: string) => void;
}

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

const PAYMENT_STATUSES = [
  "PENDING",
  "PROCESSING",
  "SUCCEEDED",
  "FAILED",
  "REFUNDED",
];

export function OrderDetailModal({
  order,
  onClose,
  onUpdateStatus,
  onUpdatePaymentStatus,
}: OrderDetailModalProps) {
  const parsedAddress = (() => {
    if (!order?.deliveryAddress) return null;
    try {
      return JSON.parse(order.deliveryAddress);
    } catch {
      return null;
    }
  })();

  return (
    <AnimatePresence>
      {order && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 overflow-y-auto"
          style={{
            background: "rgba(0,0,0,0.65)",
            backdropFilter: "blur(8px)",
          }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-[28px] p-6 sm:p-8 shadow-2xl my-8 max-h-[90vh] overflow-y-auto"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
            }}
          >
            <div className="flex items-start justify-between mb-6 gap-4">
              <div>
                <span
                  className="text-[10px] font-extrabold uppercase tracking-widest block mb-1"
                  style={{ color: "var(--primary)" }}
                >
                  Order Inspector
                </span>
                <h2
                  className="text-xl sm:text-2xl font-black"
                  style={{ color: "var(--text-heading)" }}
                >
                  Order #{order.id.slice(-8).toUpperCase()}
                </h2>
                <p
                  className="text-xs font-medium mt-1 mb-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  Placed {formatDate(order.createdAt)} · Est. {order.estimatedTime} mins
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
                style={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                  color: "var(--text-heading)",
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Status & Payment Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div
                className="p-4 rounded-2xl"
                style={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                }}
              >
                <label
                  className="text-[10px] font-extrabold uppercase tracking-widest block mb-2"
                  style={{ color: "var(--text-muted)" }}
                >
                  Order Status
                </label>
                <select
                  value={order.status}
                  onChange={(e) => onUpdateStatus(order.id, e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-xs font-extrabold outline-none cursor-pointer"
                  style={{
                    background: "var(--bg-card)",
                    border: `1px solid ${getOrderStatusColor(order.status)}60`,
                    color: "var(--text-heading)",
                  }}
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {getOrderStatusLabel(s)}
                    </option>
                  ))}
                </select>
              </div>

              <div
                className="p-4 rounded-2xl"
                style={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                }}
              >
                <label
                  className="text-[10px] font-extrabold uppercase tracking-widest block mb-2 flex items-center gap-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  <CreditCard size={11} /> Payment Status (
                  {order.payment?.method || "card"})
                </label>
                {order.payment ? (
                  <select
                    value={order.payment.status}
                    onChange={(e) =>
                      onUpdatePaymentStatus(order.payment!.id, e.target.value)
                    }
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-extrabold outline-none cursor-pointer"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                      color: "var(--text-heading)",
                    }}
                  >
                    {PAYMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p
                    className="text-xs font-bold mb-0"
                    style={{ color: "var(--text-muted)" }}
                  >
                    No payment record
                  </p>
                )}
              </div>
            </div>

            {/* Customer & Delivery */}
            <div
              className="p-4 rounded-2xl mb-6 space-y-2"
              style={{
                background: "var(--bg-elevated)",
                border: "1px solid var(--border)",
              }}
            >
              <p
                className="text-[10px] font-extrabold uppercase tracking-widest mb-2"
                style={{ color: "var(--text-muted)" }}
              >
                Customer & Delivery
              </p>
              <p
                className="font-bold text-sm mb-0"
                style={{ color: "var(--text-heading)" }}
              >
                {order.user?.name || order.guestName || "Guest Customer"}
              </p>
              <div
                className="flex flex-wrap gap-4 text-xs"
                style={{ color: "var(--text-body)" }}
              >
                {(order.user?.email || order.guestEmail) && (
                  <span className="flex items-center gap-1.5">
                    <Mail size={13} style={{ color: "var(--primary)" }} />
                    {order.user?.email || order.guestEmail}
                  </span>
                )}
                {(order.user?.phone || order.guestPhone) && (
                  <span className="flex items-center gap-1.5">
                    <Phone size={13} style={{ color: "var(--secondary)" }} />
                    {order.user?.phone || order.guestPhone}
                  </span>
                )}
              </div>
              {parsedAddress && (
                <p
                  className="text-xs flex items-start gap-1.5 pt-1 mb-0"
                  style={{ color: "var(--text-body)" }}
                >
                  <MapPin
                    size={13}
                    className="mt-0.5 shrink-0"
                    style={{ color: "var(--primary)" }}
                  />
                  <span>
                    {parsedAddress.street}, {parsedAddress.city}
                    {parsedAddress.state ? `, ${parsedAddress.state}` : ""}{" "}
                    {parsedAddress.zip || ""}
                  </span>
                </p>
              )}
              {order.notes && (
                <p
                  className="text-xs flex items-start gap-1.5 pt-1 mb-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  <FileText size={13} className="mt-0.5 shrink-0" />
                  <span>Note: {order.notes}</span>
                </p>
              )}
            </div>

            {/* Order Items */}
            <div className="mb-6">
              <p
                className="text-[10px] font-extrabold uppercase tracking-widest mb-3"
                style={{ color: "var(--text-muted)" }}
              >
                Items ({order.items.length})
              </p>
              <div className="space-y-2.5">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3.5 rounded-2xl"
                    style={{
                      background: "var(--bg-elevated)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div>
                      <p
                        className="font-bold text-sm mb-0"
                        style={{ color: "var(--text-heading)" }}
                      >
                        {item.pizza?.name || "Menu Item"}
                      </p>
                      <p
                        className="text-xs mb-0"
                        style={{ color: "var(--text-muted)" }}
                      >
                        Size: {item.size} · Qty: {item.quantity} ·{" "}
                        {formatCurrency(item.price)} each
                      </p>
                    </div>
                    <span
                      className="font-black text-sm"
                      style={{ color: "var(--secondary)" }}
                    >
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div
              className="p-4 rounded-2xl space-y-2 text-sm"
              style={{
                background: "var(--bg-elevated)",
                border: "1px solid var(--border)",
              }}
            >
              <div
                className="flex justify-between"
                style={{ color: "var(--text-muted)" }}
              >
                <span>Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div
                className="flex justify-between"
                style={{ color: "var(--text-muted)" }}
              >
                <span>Delivery Fee</span>
                <span>{formatCurrency(order.deliveryFee)}</span>
              </div>
              <div
                className="flex justify-between"
                style={{ color: "var(--text-muted)" }}
              >
                <span>Tax</span>
                <span>{formatCurrency(order.tax)}</span>
              </div>
              {(order.discount ?? 0) > 0 && (
                <div
                  className="flex justify-between font-bold"
                  style={{ color: "var(--secondary)" }}
                >
                  <span>
                    Discount Saved
                    {order.promoCode ? ` (${order.promoCode})` : ""}
                  </span>
                  <span>-{formatCurrency(order.discount ?? 0)}</span>
                </div>
              )}
              <div
                className="flex justify-between pt-2 font-black text-base"
                style={{
                  borderTop: "1px solid var(--border)",
                  color: "var(--text-heading)",
                }}
              >
                <span>Total</span>
                <span style={{ color: "var(--primary)" }}>
                  {formatCurrency(order.total)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="btn-primary px-8 py-3 text-xs"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

