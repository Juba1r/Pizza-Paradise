import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculatePromoDiscount, AppliedPromo } from "@/lib/discounts";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const code =
      typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const subtotal = Number(body.subtotal) || 0;

    if (!code) {
      return NextResponse.json(
        { valid: false, message: "Please enter a promo code" },
        { status: 400 },
      );
    }

    const promo = await prisma.promoCode.findUnique({ where: { code } });
    if (!promo || !promo.active) {
      return NextResponse.json(
        { valid: false, message: `Promo code "${code}" is invalid or expired` },
        { status: 404 },
      );
    }

    const applied: AppliedPromo = {
      id: promo.id,
      code: promo.code,
      description: promo.description,
      type: promo.type,
      value: promo.value,
      minOrder: promo.minOrder,
      maxDiscount: promo.maxDiscount,
    };

    const calc = calculatePromoDiscount(subtotal, applied);
    if (!calc.qualifies) {
      return NextResponse.json(
        {
          valid: false,
          promo: applied,
          amountToUnlock: calc.amountToUnlock,
          message: `Add $${calc.amountToUnlock.toFixed(2)} more to unlock ${promo.code} (min order $${promo.minOrder.toFixed(2)})`,
        },
        { status: 400 },
      );
    }

    return NextResponse.json({
      valid: true,
      promo: applied,
      discountAmount: calc.promoDiscount,
      deliverySavings: calc.deliverySavings,
      freeDelivery: calc.freeDelivery,
      message: calc.freeDelivery
        ? `${promo.code} applied — Free delivery unlocked!`
        : `${promo.code} applied — You save $${calc.promoDiscount.toFixed(2)}!`,
    });
  } catch (error) {
    console.error("Error validating promo:", error);
    return NextResponse.json(
      { valid: false, message: "Failed to validate promo code" },
      { status: 500 },
    );
  }
}

