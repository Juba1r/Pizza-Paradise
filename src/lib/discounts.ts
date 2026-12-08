export type PromoType = "PERCENT" | "FIXED" | "FREE_DELIVERY";

export interface AppliedPromo {
  id?: string;
  code: string;
  description: string;
  type: PromoType;
  value: number;
  minOrder: number;
  maxDiscount?: number | null;
}

export interface DiscountedPriceInfo {
  originalPrice: number;
  finalPrice: number;
  savings: number;
  discountPercent: number;
  hasDiscount: boolean;
}

export function getDiscountedPrice(
  basePrice: number,
  discountPercent = 0,
): DiscountedPriceInfo {
  const pct = Math.min(90, Math.max(0, Number(discountPercent) || 0));
  if (pct <= 0) {
    return {
      originalPrice: +basePrice.toFixed(2),
      finalPrice: +basePrice.toFixed(2),
      savings: 0,
      discountPercent: 0,
      hasDiscount: false,
    };
  }
  const finalPrice = +(basePrice * (1 - pct / 100)).toFixed(2);
  const savings = +Math.max(0, basePrice - finalPrice).toFixed(2);
  return {
    originalPrice: +basePrice.toFixed(2),
    finalPrice,
    savings,
    discountPercent: pct,
    hasDiscount: true,
  };
}

export function calculatePromoDiscount(
  subtotal: number,
  promo: AppliedPromo | null | undefined,
  baseDeliveryFee = 3.99,
) {
  if (!promo) {
    return {
      promoDiscount: 0,
      effectiveDeliveryFee: baseDeliveryFee,
      deliverySavings: 0,
      freeDelivery: false,
      qualifies: false,
      amountToUnlock: 0,
    };
  }

  const qualifies = subtotal >= promo.minOrder;
  const amountToUnlock = qualifies
    ? 0
    : +Math.max(0, promo.minOrder - subtotal).toFixed(2);

  if (!qualifies) {
    return {
      promoDiscount: 0,
      effectiveDeliveryFee: baseDeliveryFee,
      deliverySavings: 0,
      freeDelivery: false,
      qualifies: false,
      amountToUnlock,
    };
  }

  if (promo.type === "FREE_DELIVERY") {
    return {
      promoDiscount: 0,
      effectiveDeliveryFee: 0,
      deliverySavings: baseDeliveryFee,
      freeDelivery: true,
      qualifies: true,
      amountToUnlock: 0,
    };
  }

  let rawDiscount =
    promo.type === "PERCENT" ? subtotal * (promo.value / 100) : promo.value;

  if (promo.maxDiscount && promo.maxDiscount > 0) {
    rawDiscount = Math.min(rawDiscount, promo.maxDiscount);
  }

  const promoDiscount = +Math.min(subtotal, Math.max(0, rawDiscount)).toFixed(
    2,
  );

  return {
    promoDiscount,
    effectiveDeliveryFee: baseDeliveryFee,
    deliverySavings: 0,
    freeDelivery: false,
    qualifies: true,
    amountToUnlock: 0,
  };
}

export interface EstimatableCartItem {
  price: number;
  originalPrice?: number;
  quantity: number;
}

export function estimateOrderTotals({
  items,
  promo,
  availablePromos = [],
  baseDeliveryFee = 3.99,
}: {
  items: EstimatableCartItem[];
  promo?: AppliedPromo | null;
  availablePromos?: AppliedPromo[];
  baseDeliveryFee?: number;
}) {
  const subtotal = +items
    .reduce((sum, item) => sum + item.price * item.quantity, 0)
    .toFixed(2);

  const originalItemsTotal = +items
    .reduce(
      (sum, item) => sum + (item.originalPrice ?? item.price) * item.quantity,
      0,
    )
    .toFixed(2);

  const itemDiscountSavings = +Math.max(
    0,
    originalItemsTotal - subtotal,
  ).toFixed(2);

  const promoCalc = calculatePromoDiscount(subtotal, promo, baseDeliveryFee);
  const taxableAmount = Math.max(0, subtotal - promoCalc.promoDiscount);
  const tax = +(taxableAmount * 0.08).toFixed(2);
  const total = +Math.max(
    0,
    taxableAmount + promoCalc.effectiveDeliveryFee + tax,
  ).toFixed(2);

  const totalSavings = +(
    itemDiscountSavings +
    promoCalc.promoDiscount +
    promoCalc.deliverySavings
  ).toFixed(2);

  const baselineTotal = originalItemsTotal + baseDeliveryFee + +(originalItemsTotal * 0.08).toFixed(2);
  const savingsPercent =
    baselineTotal > 0 ? Math.min(95, Math.round((totalSavings / baselineTotal) * 100)) : 0;

  // Estimate next unlockable promo tip
  let estimationTip: string | null = null;
  if (subtotal > 0) {
    const lockedPromos = availablePromos
      .filter((p) => p.minOrder > subtotal)
      .sort((a, b) => a.minOrder - b.minOrder);

    if (lockedPromos.length > 0) {
      const next = lockedPromos[0];
      const gap = +(next.minOrder - subtotal).toFixed(2);
      const rewardLabel =
        next.type === "FREE_DELIVERY"
          ? "Free Delivery"
          : next.type === "PERCENT"
            ? `${next.value}% OFF`
            : `$${next.value.toFixed(2)} OFF`;
      estimationTip = `Add $${gap.toFixed(2)} more to unlock ${next.code} (${rewardLabel})`;
    } else if (!promo && availablePromos.length > 0) {
      const eligible = availablePromos.filter((p) => subtotal >= p.minOrder);
      if (eligible.length > 0) {
        const best = eligible.reduce((prev, curr) => {
          const prevAmt =
            calculatePromoDiscount(subtotal, prev, baseDeliveryFee).promoDiscount +
            calculatePromoDiscount(subtotal, prev, baseDeliveryFee).deliverySavings;
          const currAmt =
            calculatePromoDiscount(subtotal, curr, baseDeliveryFee).promoDiscount +
            calculatePromoDiscount(subtotal, curr, baseDeliveryFee).deliverySavings;
          return currAmt > prevAmt ? curr : prev;
        });
        const bestCalc = calculatePromoDiscount(subtotal, best, baseDeliveryFee);
        const estSave = +(bestCalc.promoDiscount + bestCalc.deliverySavings).toFixed(2);
        if (estSave > 0) {
          estimationTip = `Apply code ${best.code} to save an extra $${estSave.toFixed(2)}!`;
        }
      }
    }
  }

  return {
    originalItemsTotal,
    subtotal,
    itemDiscountSavings,
    promoDiscount: promoCalc.promoDiscount,
    deliveryFee: promoCalc.effectiveDeliveryFee,
    deliverySavings: promoCalc.deliverySavings,
    freeDelivery: promoCalc.freeDelivery,
    promoQualifies: promoCalc.qualifies,
    amountToUnlockPromo: promoCalc.amountToUnlock,
    tax,
    total,
    totalSavings,
    savingsPercent,
    estimationTip,
  };
}

