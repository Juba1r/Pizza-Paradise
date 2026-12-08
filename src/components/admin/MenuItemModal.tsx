"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2, Flame, Clock, Sparkles, Check, Tag } from "lucide-react";
import Image from "next/image";
import toast from "react-hot-toast";
import { AdminPizza } from "./types";
import { getDiscountedPrice } from "@/lib/discounts";
import { formatCurrency } from "@/lib/utils";

const CATEGORIES = [
  { label: "Specialty Pizza", value: "SPECIALTY" },
  { label: "Vegetarian", value: "VEGETARIAN" },
  { label: "Non-Veg", value: "NON_VEG" },
  { label: "Vegan", value: "VEGAN" },
  { label: "Sides & Starters", value: "SIDES" },
  { label: "Drinks & Desserts", value: "DRINKS" },
] as const;

const PRESET_IMAGES = [
  { label: "Margherita", url: "/images/pizzas/margherita.jpg" },
  { label: "Pepperoni", url: "/images/pizzas/pepperoni.jpg" },
  { label: "BBQ Inferno", url: "/images/pizzas/bbq-inferno.jpg" },
  { label: "Truffle Mushroom", url: "/images/pizzas/truffle-mushroom.jpg" },
  { label: "Veggie Fiesta", url: "/images/pizzas/veggie-fiesta.jpg" },
  { label: "Meat Lovers", url: "/images/pizzas/meat-lovers.jpg" },
  { label: "Thai Chicken", url: "/images/pizzas/thai-chicken.jpg" },
  { label: "Vegan Paradise", url: "/images/pizzas/vegan-paradise.jpg" },
  { label: "Buffalo Ranch", url: "/images/pizzas/buffalo-ranch.jpg" },
  { label: "Mediterranean", url: "/images/pizzas/mediterranean.jpg" },
  { label: "Hawaiian", url: "/images/pizzas/hawaiian.jpg" },
  { label: "Quattro Formaggi", url: "/images/pizzas/quattro-formaggi.jpg" },
  { label: "Artisan Prep", url: "/images/pizzas/fresh-prep.jpg" },
  { label: "Default", url: "/images/pizzas/default.jpg" },
];

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: "14px",
  background: "var(--bg-input)",
  border: "1px solid var(--border)",
  color: "var(--text-heading)",
  fontWeight: 600,
  fontSize: "0.875rem",
  outline: "none",
};

function parseJsonList(raw?: string): string {
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.join(", ") : "";
  } catch {
    return raw;
  }
}

interface MenuItemModalProps {
  open: boolean;
  item: AdminPizza | null;
  onClose: () => void;
  onSaved: () => void;
}

export function MenuItemModal({
  open,
  item,
  onClose,
  onSaved,
}: MenuItemModalProps) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    discountPercent: "0",
    category: "SPECIALTY",
    imageUrl: "/images/pizzas/default.jpg",
    prepTime: "15",
    spiceLevel: 1,
    toppings: "",
    tags: "",
    available: true,
    featured: false,
  });

  useEffect(() => {
    if (item) {
      setForm({
        name: item.name,
        description: item.description,
        price: String(item.price),
        discountPercent: String(item.discountPercent ?? 0),
        category: item.category,
        imageUrl: item.imageUrl || "/images/pizzas/default.jpg",
        prepTime: String(item.prepTime || 15),
        spiceLevel: item.spiceLevel || 1,
        toppings: parseJsonList(item.toppings),
        tags: parseJsonList(item.tags),
        available: item.available,
        featured: item.featured,
      });
    } else {
      setForm({
        name: "",
        description: "",
        price: "",
        discountPercent: "0",
        category: "SPECIALTY",
        imageUrl: "/images/pizzas/default.jpg",
        prepTime: "15",
        spiceLevel: 1,
        toppings: "",
        tags: "",
        available: true,
        featured: false,
      });
    }
  }, [item, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = parseFloat(form.price);
    if (!form.name.trim() || !form.description.trim() || Number.isNaN(numericPrice) || numericPrice <= 0) {
      toast.error("Please enter a valid name, description, and price");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: numericPrice,
        discountPercent: Math.min(
          90,
          Math.max(0, parseFloat(form.discountPercent) || 0),
        ),
        category: form.category,
        imageUrl: form.imageUrl.trim() || "/images/pizzas/default.jpg",
        prepTime: parseInt(form.prepTime, 10) || 15,
        spiceLevel: form.spiceLevel,
        toppings: form.toppings
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        tags: form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        available: form.available,
        featured: form.featured,
      };

      const url = item ? `/api/pizzas/${item.id}` : "/api/pizzas";
      const method = item ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save item");
        return;
      }

      toast.success(item ? "Menu item updated!" : "New item added to menu!");
      onSaved();
      onClose();
    } catch {
      toast.error("Network error saving item");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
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
            transition={{ type: "spring", stiffness: 220, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-[28px] p-6 sm:p-8 shadow-2xl my-8 max-h-[90vh] overflow-y-auto"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
            }}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <span
                  className="text-[10px] font-extrabold uppercase tracking-widest block mb-1"
                  style={{ color: "var(--primary)" }}
                >
                  Menu Builder
                </span>
                <h2
                  className="text-xl sm:text-2xl font-black"
                  style={{ color: "var(--text-heading)" }}
                >
                  {item ? `Edit "${item.name}"` : "Add New Pizza / Menu Item"}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
                style={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                  color: "var(--text-heading)",
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label
                    className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Item Name *
                  </label>
                  <input
                    required
                    style={inputStyle}
                    placeholder="e.g., Smoked Burrata Margherita or Garlic Knots"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label
                    className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Base Price ($) *
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.5"
                    style={inputStyle}
                    placeholder="15.99"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                </div>
              </div>

              {/* Item Discount & Live Estimation Preview */}
              <div
                className="p-4 rounded-2xl space-y-3"
                style={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <label
                      className="text-[10px] font-extrabold uppercase tracking-widest flex items-center gap-1.5 mb-1"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <Tag size={11} style={{ color: "var(--primary)" }} /> Item
                      Discount (%)
                    </label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[0, 10, 15, 20, 25].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() =>
                            setForm({ ...form, discountPercent: String(pct) })
                          }
                          className="px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer"
                          style={
                            Number(form.discountPercent) === pct
                              ? { background: "var(--primary)", color: "white" }
                              : {
                                  background: "var(--bg-card)",
                                  border: "1px solid var(--border)",
                                  color: "var(--text-heading)",
                                }
                          }
                        >
                          {pct === 0 ? "None" : `${pct}%`}
                        </button>
                      ))}
                      <input
                        type="number"
                        min="0"
                        max="90"
                        step="1"
                        style={{
                          ...inputStyle,
                          width: "80px",
                          padding: "6px 10px",
                        }}
                        value={form.discountPercent}
                        onChange={(e) =>
                          setForm({ ...form, discountPercent: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  {(() => {
                    const p = parseFloat(form.price) || 0;
                    const d = parseFloat(form.discountPercent) || 0;
                    const info = getDiscountedPrice(p, d);
                    return (
                      <div className="text-right">
                        <span
                          className="text-[10px] font-extrabold uppercase tracking-widest block"
                          style={{ color: "var(--text-muted)" }}
                        >
                          Estimated Sale Price
                        </span>
                        {info.hasDiscount ? (
                          <div className="flex items-baseline gap-2 justify-end">
                            <span
                              className="text-xs font-bold line-through"
                              style={{ color: "var(--text-faint)" }}
                            >
                              {formatCurrency(info.originalPrice)}
                            </span>
                            <span
                              className="text-lg font-black"
                              style={{ color: "var(--secondary)" }}
                            >
                              {formatCurrency(info.finalPrice)}
                            </span>
                          </div>
                        ) : (
                          <span
                            className="text-lg font-black"
                            style={{ color: "var(--text-heading)" }}
                          >
                            {formatCurrency(p)}
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Category *
                  </label>
                  <select
                    style={inputStyle}
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5 flex items-center gap-1"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <Clock size={11} /> Prep Time (mins)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    style={inputStyle}
                    value={form.prepTime}
                    onChange={(e) =>
                      setForm({ ...form, prepTime: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label
                    className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5 flex items-center gap-1"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <Flame size={11} /> Spice Level ({form.spiceLevel}/5)
                  </label>
                  <div
                    className="flex items-center justify-between px-3 py-2.5 rounded-[14px]"
                    style={{
                      background: "var(--bg-input)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setForm({ ...form, spiceLevel: lvl })}
                        className="w-7 h-7 rounded-lg text-xs font-black transition-all cursor-pointer"
                        style={
                          form.spiceLevel >= lvl
                            ? { background: "var(--primary)", color: "white" }
                            : {
                                background: "var(--bg-elevated)",
                                color: "var(--text-muted)",
                              }
                        }
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label
                  className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  style={{ ...inputStyle, resize: "vertical" }}
                  placeholder="Describe ingredients, crust, sauce, or flavor profile..."
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Toppings / Ingredients (comma-separated)
                  </label>
                  <input
                    style={inputStyle}
                    placeholder="Mozzarella, Basil, Olive Oil"
                    value={form.toppings}
                    onChange={(e) =>
                      setForm({ ...form, toppings: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label
                    className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Tags (comma-separated)
                  </label>
                  <input
                    style={inputStyle}
                    placeholder="bestseller, spicy, artisan"
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  />
                </div>
              </div>

              {/* Image URL + Gallery Picker */}
              <div>
                <label
                  className="text-[10px] font-extrabold uppercase tracking-widest block mb-1.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  Image URL or Choose Preset
                </label>
                <div className="flex gap-3 items-center mb-3">
                  <div
                    className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0"
                    style={{ border: "1px solid var(--border)" }}
                  >
                    <Image
                      src={form.imageUrl || "/images/pizzas/default.jpg"}
                      alt="Preview"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <input
                    style={inputStyle}
                    placeholder="/images/pizzas/margherita.jpg or https://..."
                    value={form.imageUrl}
                    onChange={(e) =>
                      setForm({ ...form, imageUrl: e.target.value })
                    }
                  />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {PRESET_IMAGES.map((preset) => {
                    const selected = form.imageUrl === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() =>
                          setForm({ ...form, imageUrl: preset.url })
                        }
                        className="shrink-0 flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all cursor-pointer"
                        style={{
                          background: selected
                            ? "rgba(227,30,36,0.1)"
                            : "var(--bg-elevated)",
                          border: selected
                            ? "2px solid var(--primary)"
                            : "1px solid var(--border)",
                        }}
                      >
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden">
                          <Image
                            src={preset.url}
                            alt={preset.label}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <span
                          className="text-[9px] font-bold max-w-[56px] truncate"
                          style={{ color: "var(--text-heading)" }}
                        >
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, available: !form.available })
                  }
                  className="flex items-center justify-between p-3.5 rounded-2xl cursor-pointer transition-all"
                  style={{
                    background: "var(--bg-elevated)",
                    border: form.available
                      ? "1px solid var(--secondary)"
                      : "1px solid var(--border)",
                  }}
                >
                  <div className="text-left">
                    <span
                      className="text-xs font-extrabold block"
                      style={{ color: "var(--text-heading)" }}
                    >
                      Available on Menu
                    </span>
                    <span
                      className="text-[11px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Customers can order this item
                    </span>
                  </div>
                  <div
                    className="w-6 h-6 rounded-lg flex items-center justify-center"
                    style={{
                      background: form.available
                        ? "var(--secondary)"
                        : "var(--border)",
                      color: "white",
                    }}
                  >
                    {form.available && <Check size={14} />}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setForm({ ...form, featured: !form.featured })}
                  className="flex items-center justify-between p-3.5 rounded-2xl cursor-pointer transition-all"
                  style={{
                    background: "var(--bg-elevated)",
                    border: form.featured
                      ? "1px solid var(--primary)"
                      : "1px solid var(--border)",
                  }}
                >
                  <div className="text-left">
                    <span
                      className="text-xs font-extrabold flex items-center gap-1"
                      style={{ color: "var(--text-heading)" }}
                    >
                      <Sparkles size={12} style={{ color: "var(--primary)" }} />{" "}
                      Featured / Hot Seller
                    </span>
                    <span
                      className="text-[11px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Highlights on home & top of menu
                    </span>
                  </div>
                  <div
                    className="w-6 h-6 rounded-lg flex items-center justify-center"
                    style={{
                      background: form.featured
                        ? "var(--primary)"
                        : "var(--border)",
                      color: "white",
                    }}
                  >
                    {form.featured && <Check size={14} />}
                  </div>
                </button>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3.5 rounded-2xl font-bold text-sm cursor-pointer"
                  style={{
                    background: "var(--bg-elevated)",
                    border: "1px solid var(--border)",
                    color: "var(--text-heading)",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 btn-primary py-3.5 text-sm flex items-center justify-center gap-2"
                >
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Saving...
                    </>
                  ) : item ? (
                    "Save Changes"
                  ) : (
                    "Add to Menu"
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

