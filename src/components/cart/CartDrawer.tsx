"use client";
import { useEffect, useState } from "react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import {
  selectCartItems,
  selectAppliedPromo,
  removeItem,
  updateQuantity,
  removePromo,
  closeCart,
} from "@/store/slices/cartSlice";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Tag,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { AppliedPromo, estimateOrderTotals } from "@/lib/discounts";
import Image from "next/image";

export default function CartDrawer() {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((s) => s.cart.isOpen);
  const items = useAppSelector(selectCartItems);
  const appliedPromo = useAppSelector(selectAppliedPromo);
  const [availablePromos, setAvailablePromos] = useState<AppliedPromo[]>([]);

  useEffect(() => {
    if (isOpen && availablePromos.length === 0) {
      fetch("/api/discounts/promos")
        .then((r) => r.json())
        .then((d) => setAvailablePromos(d.promos || []))
        .catch(() => {});
    }
  }, [isOpen, availablePromos.length]);

  const totals = estimateOrderTotals({
    items,
    promo: appliedPromo,
    availablePromos,
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => dispatch(closeCart())}
            className="fixed inset-0 z-[200] bg-black/40 backdrop-blur-sm"
          />

          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed right-0 top-0 h-full z-[201] flex flex-col"
            style={{
              width: "100%",
              maxWidth: "480px",
              background: "var(--bg-body)",
              borderLeft: "1px solid var(--border)",
              boxShadow: "-20px 0 60px rgba(0,0,0,0.08)",
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between p-8 pb-6"
              style={{
                borderBottom: "1px solid var(--border)",
                paddingTop: "110px",
              }}
            >
              <div className="flex items-center gap-4">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-lg"
                  style={{ background: "var(--primary)" }}
                >
                  🍕
                </div>
                <div>
                  <h2
                    className="text-xl font-black leading-none mb-1"
                    style={{ color: "var(--text-heading)" }}
                  >
                    YOUR ORDER
                  </h2>
                  <p
                    className="text-[10px] font-extrabold uppercase tracking-[0.2em] mb-0"
                    style={{ color: "var(--text-faint)" }}
                  >
                    {items.length} items
                  </p>
                </div>
              </div>
              <button
                onClick={() => dispatch(closeCart())}
                className="w-11 h-11 rounded-2xl flex items-center justify-center transition-all cursor-pointer"
                style={{
                  background: "var(--bg-elevated)",
                  color: "var(--text-muted)",
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <AnimatePresence mode="popLayout">
                {items.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center h-full gap-6 text-center"
                  >
                    <div
                      className="w-28 h-28 rounded-full flex items-center justify-center"
                      style={{ background: "var(--bg-elevated)" }}
                    >
                      <ShoppingBag
                        size={52}
                        style={{ color: "var(--text-faint)" }}
                      />
                    </div>
                    <div>
                      <h3
                        className="text-xl font-black mb-2"
                        style={{ color: "var(--text-heading)" }}
                      >
                        CART IS EMPTY
                      </h3>
                      <p
                        className="font-medium text-sm"
                        style={{ color: "var(--text-muted)" }}
                      >
                        Add something delicious!
                      </p>
                    </div>
                    <Link
                      href="/menu"
                      onClick={() => dispatch(closeCart())}
                      className="w-full max-w-[240px]"
                    >
                      <button className="btn-primary w-full">
                        START ORDERING
                      </button>
                    </Link>
                  </motion.div>
                ) : (
                  items.map((item) => {
                    const hasItemDiscount =
                      (item.originalPrice ?? item.price) > item.price;
                    return (
                      <motion.div
                        key={item.id}
                        layout
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="group flex gap-5 p-4 rounded-3xl transition-all"
                        style={{
                          background: "var(--bg-card)",
                          border: "1px solid var(--border)",
                        }}
                      >
                        <div
                          className="w-20 h-20 rounded-2xl overflow-hidden flex-shrink-0 relative"
                          style={{ border: "1px solid var(--border)" }}
                        >
                          <Image
                            src={item.imageUrl || "/images/pizzas/default.jpg"}
                            alt={item.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                          <div>
                            <div className="flex justify-between items-start mb-1">
                              <h4
                                className="font-black text-base mb-1 pr-2 uppercase tracking-tight"
                                style={{ color: "var(--text-heading)" }}
                              >
                                {item.name}
                              </h4>
                              <button
                                onClick={() => dispatch(removeItem(item.id))}
                                className="p-1.5 rounded-lg transition-colors cursor-pointer"
                                style={{ color: "var(--primary)" }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <p
                                className="text-[10px] font-extrabold tracking-widest uppercase mb-0"
                                style={{ color: "var(--text-faint)" }}
                              >
                                Size: {item.size}
                              </p>
                              {hasItemDiscount && (
                                <span
                                  className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full"
                                  style={{
                                    background: "rgba(0,141,68,0.12)",
                                    color: "var(--secondary)",
                                  }}
                                >
                                  {item.discountPercent}% OFF
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-3">
                            <div
                              className="flex items-center gap-3 px-3 py-1 rounded-xl"
                              style={{
                                background: "var(--bg-elevated)",
                                border: "1px solid var(--border)",
                              }}
                            >
                              <button
                                onClick={() =>
                                  dispatch(
                                    updateQuantity({
                                      id: item.id,
                                      quantity: item.quantity - 1,
                                    }),
                                  )
                                }
                                className="cursor-pointer"
                                style={{ color: "var(--text-muted)" }}
                              >
                                <Minus size={14} />
                              </button>
                              <span
                                className="font-black text-sm w-4 text-center"
                                style={{ color: "var(--text-heading)" }}
                              >
                                {item.quantity}
                              </span>
                              <button
                                onClick={() =>
                                  dispatch(
                                    updateQuantity({
                                      id: item.id,
                                      quantity: item.quantity + 1,
                                    }),
                                  )
                                }
                                className="cursor-pointer"
                                style={{ color: "var(--text-muted)" }}
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                            <div className="text-right">
                              {hasItemDiscount && (
                                <span
                                  className="text-xs font-bold line-through block"
                                  style={{ color: "var(--text-faint)" }}
                                >
                                  {formatCurrency(
                                    (item.originalPrice ?? item.price) *
                                      item.quantity,
                                  )}
                                </span>
                              )}
                              <span
                                className="font-black text-base"
                                style={{ color: "var(--text-heading)" }}
                              >
                                {formatCurrency(item.price * item.quantity)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </AnimatePresence>
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div
                className="p-6 space-y-4"
                style={{
                  borderTop: "1px solid var(--border)",
                  background: "var(--bg-elevated)",
                }}
              >
                {/* Live Discount Estimation Box */}
                {(totals.totalSavings > 0 || totals.estimationTip) && (
                  <div
                    className="p-3.5 rounded-2xl text-xs space-y-1.5"
                    style={{
                      background: "rgba(0,141,68,0.1)",
                      border: "1px solid rgba(0,141,68,0.25)",
                    }}
                  >
                    {totals.totalSavings > 0 && (
                      <div
                        className="flex items-center justify-between font-black"
                        style={{ color: "var(--secondary)" }}
                      >
                        <span className="flex items-center gap-1.5">
                          <Sparkles size={13} /> Estimated Savings (
                          {totals.savingsPercent}% off)
                        </span>
                        <span>-{formatCurrency(totals.totalSavings)}</span>
                      </div>
                    )}
                    {totals.estimationTip && (
                      <p
                        className="text-[11px] font-bold mb-0"
                        style={{ color: "var(--text-heading)" }}
                      >
                        💡 {totals.estimationTip}
                      </p>
                    )}
                  </div>
                )}

                {appliedPromo && (
                  <div
                    className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-bold"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <span
                      className="flex items-center gap-1.5"
                      style={{ color: "var(--primary)" }}
                    >
                      <Tag size={12} /> {appliedPromo.code}
                      {!totals.promoQualifies &&
                        ` (Add ${formatCurrency(totals.amountToUnlockPromo)} more)`}
                    </span>
                    <button
                      type="button"
                      onClick={() => dispatch(removePromo())}
                      className="text-[11px] font-extrabold cursor-pointer"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  <div
                    className="flex justify-between text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <span>Subtotal</span>
                    <span style={{ color: "var(--text-heading)" }}>
                      {formatCurrency(totals.subtotal)}
                    </span>
                  </div>
                  {totals.promoDiscount > 0 && (
                    <div
                      className="flex justify-between text-[11px] font-extrabold uppercase tracking-wider"
                      style={{ color: "var(--secondary)" }}
                    >
                      <span>Promo ({appliedPromo?.code})</span>
                      <span>-{formatCurrency(totals.promoDiscount)}</span>
                    </div>
                  )}
                  <div
                    className="flex justify-between text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <span>Delivery</span>
                    <span
                      style={{
                        color: totals.freeDelivery
                          ? "var(--secondary)"
                          : "var(--text-heading)",
                      }}
                    >
                      {totals.freeDelivery
                        ? "FREE"
                        : formatCurrency(totals.deliveryFee)}
                    </span>
                  </div>
                  <div
                    className="flex justify-between text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <span>Tax (8%)</span>
                    <span style={{ color: "var(--text-heading)" }}>
                      {formatCurrency(totals.tax)}
                    </span>
                  </div>
                  <div
                    className="h-px my-2"
                    style={{ background: "var(--border)" }}
                  />
                  <div className="flex justify-between items-end">
                    <span
                      className="text-xs font-extrabold uppercase tracking-[0.15em]"
                      style={{ color: "var(--text-heading)" }}
                    >
                      Estimated Total
                    </span>
                    <span
                      className="text-3xl font-black"
                      style={{ color: "var(--primary)" }}
                    >
                      {formatCurrency(totals.total)}
                    </span>
                  </div>
                </div>
                <Link
                  href="/checkout"
                  onClick={() => dispatch(closeCart())}
                  className="block"
                >
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full btn-primary py-4 text-base"
                  >
                    CHECKOUT <ArrowRight size={18} strokeWidth={3} />
                  </motion.button>
                </Link>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
