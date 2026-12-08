import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { calculatePromoDiscount, AppliedPromo } from "@/lib/discounts";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const body = await request.json();
    const {
      userId,
      guestEmail,
      guestName,
      guestPhone,
      items,
      deliveryAddress,
      notes,
      paymentConfirmed,
      paymentMethod,
      promoCode,
      itemDiscountSavings,
    } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "No items in order" }, { status: 400 });
    }

    // Calculate totals
    const subtotal = +items
      .reduce(
        (sum: number, item: { price: number; quantity: number }) =>
          sum + item.price * item.quantity,
        0,
      )
      .toFixed(2);

    const baseDeliveryFee = 3.99;
    let appliedPromoCode: string | null = null;
    let promoDiscount = 0;
    let deliveryFee = baseDeliveryFee;
    let deliverySavings = 0;

    if (typeof promoCode === "string" && promoCode.trim()) {
      const normalizedCode = promoCode.trim().toUpperCase();
      const promo = await prisma.promoCode.findUnique({
        where: { code: normalizedCode },
      });
      if (promo && promo.active) {
        const applied: AppliedPromo = {
          id: promo.id,
          code: promo.code,
          description: promo.description,
          type: promo.type,
          value: promo.value,
          minOrder: promo.minOrder,
          maxDiscount: promo.maxDiscount,
        };
        const calc = calculatePromoDiscount(subtotal, applied, baseDeliveryFee);
        if (calc.qualifies) {
          appliedPromoCode = promo.code;
          promoDiscount = calc.promoDiscount;
          deliveryFee = calc.effectiveDeliveryFee;
          deliverySavings = calc.deliverySavings;

          await prisma.promoCode.update({
            where: { id: promo.id },
            data: { usageCount: { increment: 1 } },
          });
        }
      }
    }

    const taxableAmount = Math.max(0, subtotal - promoDiscount);
    const tax = +(taxableAmount * 0.08).toFixed(2);
    const total = +Math.max(0, taxableAmount + deliveryFee + tax).toFixed(2);
    const itemSavingsNum = Math.max(0, Number(itemDiscountSavings) || 0);
    const totalDiscount = +(
      itemSavingsNum +
      promoDiscount +
      deliverySavings
    ).toFixed(2);

    const resolvedUserId =
      userId || (session?.user as { id?: string } | undefined)?.id || null;

    const order = await prisma.order.create({
      data: {
        userId: resolvedUserId,
        guestEmail: guestEmail || session?.user?.email || null,
        guestName: guestName || session?.user?.name || null,
        guestPhone: guestPhone || null,
        deliveryAddress: deliveryAddress
          ? JSON.stringify(deliveryAddress)
          : null,
        notes: notes || null,
        subtotal,
        deliveryFee,
        tax,
        discount: totalDiscount,
        promoCode: appliedPromoCode,
        total,
        status: paymentConfirmed ? "CONFIRMED" : "PENDING",
        items: {
          create: items.map(
            (item: {
              pizzaId: string;
              quantity: number;
              price: number;
              size: string;
              toppings?: string[];
            }) => ({
              pizzaId: item.pizzaId,
              quantity: item.quantity,
              price: item.price,
              size: item.size || "MEDIUM",
              toppings: item.toppings ? JSON.stringify(item.toppings) : null,
            }),
          ),
        },
        payment: {
          create: {
            amount: total,
            status: paymentConfirmed ? "SUCCEEDED" : "PENDING",
            method: paymentMethod || "card",
          },
        },
      },
      include: {
        items: { include: { pizza: true } },
        payment: true,
      },
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error creating order:", error);
    return NextResponse.json(
      { error: "Failed to create order", details: message },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get("userId");
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);
    const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);

    const where: Record<string, unknown> = {};
    if (userId) where.userId = userId;
    if (status && status !== "ALL") where.status = status;
    if (search) {
      where.OR = [
        { id: { contains: search } },
        { guestName: { contains: search } },
        { guestEmail: { contains: search } },
        { user: { name: { contains: search } } },
        { user: { email: { contains: search } } },
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          items: { include: { pizza: true } },
          payment: true,
          user: { select: { name: true, email: true, phone: true } },
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: (page - 1) * limit,
      }),
      prisma.order.count({ where }),
    ]);

    return NextResponse.json({
      orders,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching orders:", error);
    return NextResponse.json(
      {
        orders: [],
        total: 0,
        page: 1,
        totalPages: 0,
        error: "Failed to fetch orders",
        details: message,
      },
      { status: 500 },
    );
  }
}
