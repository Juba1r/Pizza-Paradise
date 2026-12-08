"use client";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import {
  Sparkles,
  Tag,
  Plus,
  ArrowRight,
  Percent,
  CheckCircle2,
  Flame,
  Calculator,
} from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { addItem, applyPromo } from "@/store/slices/cartSlice";
import { MenuPizza } from "@/store/slices/menuSlice";
import {
  AppliedPromo,
  calculatePromoDiscount,
  getDiscountedPrice,
} from "@/lib/discounts";
import { formatCurrency } from "@/lib/utils";
import toast from "react-hot-toast";

export default function HomepageDealsSection() {
  const dispatch = useAppDispatch();
  const [deals, setDeals] = useState<MenuPizza[]>([]);
  const [promos, setPromos] = useState<AppliedPromo[]>([]);
  const [loading, setLoading] = useState(true);

  // Interactive Savings Estimator state
  const [orderBudget, setOrderBudget] = useState(32);
  const [includePizzaDeal, setIncludePizzaDeal] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/pizzas?discounted=true").then((r) => r.json()),
      fetch("/api/discounts/promos").then((r) => r.json()),
    ])
      .then(([pizzaRes, promoRes]) => {
        setDeals((pizzaRes.pizzas || []).slice(0, 4));
        setPromos(promoRes.promos || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const estimator = useMemo(() => {
    const dealRate = includePizzaDeal ? 0.15 : 0;
    const afterDealSubtotal = +(orderBudget * (1 - dealRate)).toFixed(2);
    const pizzaSavings = +(orderBudget - afterDealSubtotal).toFixed(2);

    let bestPromo: AppliedPromo | null = null;
    let bestPromoSaving = 0;
    let bestDeliveryFree = false;

    for (const p of promos) {
      const calc = calculatePromoDiscount(afterDealSubtotal, p, 3.99);
      const totalPromoGain = calc.promoDiscount + calc.deliverySavings;
      if (calc.qualifies && totalPromoGain > bestPromoSaving) {
        bestPromoSaving = totalPromoGain;
        bestPromo = p;
        bestDeliveryFree = calc.freeDelivery;
      }
    }

    const totalSaved = +(pizzaSavings + bestPromoSaving).toFixed(2);
    const baseline = orderBudget + 3.99;
    const estimatedPay = +Math.max(
      0,
      afterDealSubtotal + (bestDeliveryFree ? 0 : 3.99) - (bestDeliveryFree ? 0 : bestPromoSaving),
    ).toFixed(2);
    const percentSaved =
      baseline > 0 ? Math.min(75, Math.round((totalSaved / baseline) * 100)) : 0;

    return {
      afterDealSubtotal,
      pizzaSavings,
      bestPromo,
      bestPromoSaving: +bestPromoSaving.toFixed(2),
      bestDeliveryFree,
      totalSaved,
      estimatedPay,
      percentSaved,
    };
  }, [orderBudget, includePizzaDeal, promos]);

  const quickAddDeal = (pizza: MenuPizza) => {
    const info = getDiscountedPrice(pizza.price, pizza.discountPercent ?? 0);
    dispatch(
      addItem({
        id: `${pizza.id}-MEDIUM`,
        pizzaId: pizza.id,
        name: pizza.name,
        price: info.finalPrice,
        originalPrice: info.originalPrice,
        discountPercent: info.discountPercent,
        basePrice: pizza.price,
        size: "MEDIUM",
        quantity: 1,
        imageUrl: pizza.imageUrl,
        toppings: [],
      }),
    );
    toast.success(
      `Added ${pizza.name} (${info.discountPercent}% OFF · Save ${formatCurrency(info.savings)})!`,
    );
  };

  return (
    <section
      className="section-padding relative overflow-hidden"
      style={{ background: "var(--bg-body)" }}
    >
      {/* Animated Ambient Graphic Blobs */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.08, 0.14, 0.08] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-24 -left-24 w-[460px] h-[460px] rounded-full blur-[120px] pointer-events-none"
        style={{ background: "var(--primary)" }}
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.08, 0.14, 0.08] }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1.5,
        }}
        className="absolute -bottom-24 -right-24 w-[460px] h-[460px] rounded-full blur-[120px] pointer-events-none"
        style={{ background: "var(--secondary)" }}
      />

      <div className="page-container relative z-10 space-y-16">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="section-tag mb-4 inline-flex items-center gap-2"
            >
              <Flame size={14} /> LIVE DEALS & SAVINGS
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-4xl sm:text-5xl lg:text-6xl font-[950] tracking-tighter uppercase italic leading-[0.95]"
              style={{ color: "var(--text-heading)" }}
            >
              SLICE THE <span className="text-primary NOT-italic">PRICE.</span>
            </motion.h2>
          </div>
          <Link
            href="/menu"
            className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] px-6 py-3.5 rounded-2xl transition-all hover:scale-105 w-fit"
            style={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              color: "var(--text-heading)",
            }}
          >
            View All Deals on Menu <ArrowRight size={15} className="text-primary" />
          </Link>
        </div>

        {/* Discounted Pizza Cards Grid */}
        {!loading && deals.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {deals.map((pizza, i) => {
              const info = getDiscountedPrice(
                pizza.price,
                pizza.discountPercent ?? 0,
              );
              return (
                <motion.div
                  key={pizza.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  whileHover={{ y: -8 }}
                  className="rounded-[28px] overflow-hidden flex flex-col justify-between group"
                  style={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <div>
                    <div className="relative h-52 w-full overflow-hidden">
                      <Image
                        src={pizza.imageUrl || "/images/pizzas/default.jpg"}
                        alt={pizza.name}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-110"
                        sizes="(max-width: 768px) 100vw, 320px"
                      />
                      <motion.div
                        animate={{ scale: [1, 1.05, 1] }}
                        transition={{ duration: 2.2, repeat: Infinity }}
                        className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider text-white shadow-xl flex items-center gap-1"
                        style={{
                          background:
                            "linear-gradient(135deg, #e31e24, #ff6b00)",
                        }}
                      >
                        <Percent size={12} /> {info.discountPercent}% OFF
                      </motion.div>
                      <span
                        className="absolute bottom-3 left-3.5 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-md"
                        style={{ background: "rgba(0, 141, 68, 0.9)" }}
                      >
                        Save {formatCurrency(info.savings)}
                      </span>
                    </div>

                    <div className="p-5 space-y-2">
                      <span
                        className="text-[10px] font-extrabold uppercase tracking-widest block"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {pizza.category.replace("_", "-")}
                      </span>
                      <h3
                        className="text-lg font-black leading-tight group-hover:text-primary transition-colors"
                        style={{ color: "var(--text-heading)" }}
                      >
                        {pizza.name}
                      </h3>
                      <p
                        className="text-xs line-clamp-2 opacity-75"
                        style={{ color: "var(--text-body)" }}
                      >
                        {pizza.description}
                      </p>
                    </div>
                  </div>

                  <div
                    className="px-5 py-4 flex items-center justify-between gap-2"
                    style={{ borderTop: "1px solid var(--border)" }}
                  >
                    <div>
                      <span
                        className="text-xs font-bold line-through block"
                        style={{ color: "var(--text-faint)" }}
                      >
                        {formatCurrency(info.originalPrice)}
                      </span>
                      <span
                        className="text-xl font-black"
                        style={{ color: "var(--primary)" }}
                      >
                        {formatCurrency(info.finalPrice)}
                      </span>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={() => quickAddDeal(pizza)}
                      className="px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5 cursor-pointer shadow-md"
                      style={{ background: "var(--primary)" }}
                    >
                      <Plus size={14} /> Add Deal
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Interactive Savings Estimator Graphic + Promo Ticket Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Interactive Animated Savings Estimator (7 cols) */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-7 rounded-[32px] p-6 sm:p-10 relative overflow-hidden flex flex-col justify-between gap-6"
            style={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              boxShadow: "var(--shadow-md)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span
                  className="text-[10px] font-black uppercase tracking-[0.25em] flex items-center gap-1.5 mb-2"
                  style={{ color: "var(--secondary)" }}
                >
                  <Calculator size={13} /> Interactive Discount Estimator
                </span>
                <h3
                  className="text-2xl sm:text-3xl font-black"
                  style={{ color: "var(--text-heading)" }}
                >
                  Estimate Your Stackable Savings
                </h3>
              </div>
              <motion.div
                key={estimator.percentSaved}
                initial={{ scale: 0.85 }}
                animate={{ scale: 1 }}
                className="px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-wider text-white shadow-lg"
                style={{
                  background: "linear-gradient(135deg, #008d44, #00b355)",
                }}
              >
                Up to {estimator.percentSaved}% Saved
              </motion.div>
            </div>

            {/* Order Amount Slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider">
                <span style={{ color: "var(--text-muted)" }}>
                  Planned Order Value
                </span>
                <span
                  className="text-lg font-black"
                  style={{ color: "var(--text-heading)" }}
                >
                  {formatCurrency(orderBudget)}
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={80}
                step={2}
                value={orderBudget}
                onChange={(e) => setOrderBudget(Number(e.target.value))}
                className="w-full accent-[#e31e24] cursor-pointer"
              />
              {/* Milestone Unlock Bar */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                {[
                  { min: 15, label: "$15+ Free Delivery" },
                  { min: 20, label: "$20+ 20% Off" },
                  { min: 30, label: "$30+ $5 Bonus" },
                ].map((m) => {
                  const unlocked = estimator.afterDealSubtotal >= m.min;
                  return (
                    <div
                      key={m.min}
                      className="px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all"
                      style={{
                        background: unlocked
                          ? "rgba(0,141,68,0.12)"
                          : "var(--bg-card)",
                        border: unlocked
                          ? "1px solid var(--secondary)"
                          : "1px solid var(--border)",
                        color: unlocked
                          ? "var(--secondary)"
                          : "var(--text-muted)",
                      }}
                    >
                      <CheckCircle2 size={13} className="shrink-0" />
                      <span className="truncate">{m.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Deal Toggle + Animated Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div
                className="p-4 rounded-2xl"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <span
                  className="text-[10px] font-extrabold uppercase tracking-wider block mb-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Pizza Deal (15%)
                </span>
                <span
                  className="text-xl font-black"
                  style={{ color: "var(--secondary)" }}
                >
                  -{formatCurrency(estimator.pizzaSavings)}
                </span>
                <button
                  type="button"
                  onClick={() => setIncludePizzaDeal(!includePizzaDeal)}
                  className="block mt-1 text-[10px] font-extrabold uppercase underline cursor-pointer"
                  style={{ color: "var(--primary)" }}
                >
                  {includePizzaDeal ? "Disable Deal" : "Enable Deal"}
                </button>
              </div>

              <div
                className="p-4 rounded-2xl"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <span
                  className="text-[10px] font-extrabold uppercase tracking-wider block mb-1"
                  style={{ color: "var(--text-muted)" }}
                >
                  Best Promo (
                  {estimator.bestPromo ? estimator.bestPromo.code : "None"})
                </span>
                <span
                  className="text-xl font-black"
                  style={{ color: "var(--secondary)" }}
                >
                  -{formatCurrency(estimator.bestPromoSaving)}
                </span>
                <span
                  className="block mt-1 text-[10px] font-semibold"
                  style={{ color: "var(--text-muted)" }}
                >
                  {estimator.bestDeliveryFree
                    ? "Free delivery applied"
                    : "Auto-matched"}
                </span>
              </div>

              <div
                className="p-4 rounded-2xl"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--primary)",
                }}
              >
                <span
                  className="text-[10px] font-extrabold uppercase tracking-wider block mb-1"
                  style={{ color: "var(--primary)" }}
                >
                  Estimated Savings
                </span>
                <span
                  className="text-2xl font-black"
                  style={{ color: "var(--primary)" }}
                >
                  {formatCurrency(estimator.totalSaved)}
                </span>
                <span
                  className="block mt-1 text-[10px] font-bold"
                  style={{ color: "var(--text-heading)" }}
                >
                  Pay ~{formatCurrency(estimator.estimatedPay)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <p
                className="text-xs font-medium mb-0"
                style={{ color: "var(--text-muted)" }}
              >
                Stack per-pizza discounts with promo codes automatically in your
                cart.
              </p>
              <Link href="/menu">
                <button className="btn-primary px-7 py-3.5 text-xs flex items-center gap-2">
                  Claim Deals Now <ArrowRight size={15} />
                </button>
              </Link>
            </div>
          </motion.div>

          {/* Right: Animated Promo Ticket Cards (5 cols) */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-center justify-between px-1">
              <span
                className="text-xs font-black uppercase tracking-[0.2em] flex items-center gap-2"
                style={{ color: "var(--primary)" }}
              >
                <Sparkles size={15} /> Promo Tickets (Tap to Apply)
              </span>
            </div>

            <div className="space-y-3.5 flex-1 flex flex-col justify-between">
              {(promos.length > 0
                ? promos.slice(0, 4)
                : [
                    {
                      code: "PARADISE20",
                      description: "20% OFF orders over $20 (up to $15 off)",
                      type: "PERCENT" as const,
                      value: 20,
                      minOrder: 20,
                    },
                    {
                      code: "SLICE10",
                      description: "10% OFF any order — no minimum required",
                      type: "PERCENT" as const,
                      value: 10,
                      minOrder: 0,
                    },
                  ]
              ).map((promo, idx) => (
                <motion.button
                  key={promo.code}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.08 }}
                  whileHover={{ scale: 1.02, x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    dispatch(applyPromo(promo));
                    navigator.clipboard?.writeText(promo.code).catch(() => {});
                    toast.success(
                      `${promo.code} saved to your cart & copied to clipboard!`,
                    );
                  }}
                  className="w-full text-left p-5 rounded-[24px] relative overflow-hidden cursor-pointer flex items-center justify-between gap-4 transition-all"
                  style={{
                    background: "var(--bg-card)",
                    border: "1.5px dashed var(--primary)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  {/* Ticket Notch Graphics */}
                  <div
                    className="w-4 h-4 rounded-full absolute -left-2 top-1/2 -translate-y-1/2"
                    style={{
                      background: "var(--bg-body)",
                      border: "1px solid var(--border)",
                    }}
                  />
                  <div
                    className="w-4 h-4 rounded-full absolute -right-2 top-1/2 -translate-y-1/2"
                    style={{
                      background: "var(--bg-body)",
                      border: "1px solid var(--border)",
                    }}
                  />

                  <div className="pl-2">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black tracking-wider text-white"
                        style={{ background: "var(--primary)" }}
                      >
                        <Tag size={11} /> {promo.code}
                      </span>
                      <span
                        className="text-[10px] font-extrabold uppercase tracking-wider"
                        style={{ color: "var(--secondary)" }}
                      >
                        {promo.minOrder > 0
                          ? `Min $${promo.minOrder.toFixed(0)}`
                          : "No Min"}
                      </span>
                    </div>
                    <p
                      className="text-xs font-bold mb-0"
                      style={{ color: "var(--text-heading)" }}
                    >
                      {promo.description}
                    </p>
                  </div>

                  <div
                    className="shrink-0 px-3 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider"
                    style={{
                      background: "rgba(0,141,68,0.12)",
                      color: "var(--secondary)",
                    }}
                  >
                    {promo.type === "FREE_DELIVERY"
                      ? "FREE DEL"
                      : promo.type === "PERCENT"
                        ? `${promo.value}% OFF`
                        : `$${promo.value} OFF`}
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

