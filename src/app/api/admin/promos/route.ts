import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/adminAuth";

const VALID_TYPES = ["PERCENT", "FIXED", "FREE_DELIVERY"] as const;

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const promos = await prisma.promoCode.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ promos });
  } catch (error) {
    console.error("Error fetching admin promos:", error);
    return NextResponse.json(
      { error: "Failed to fetch promos" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const code =
      typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const type = String(body.type || "PERCENT").toUpperCase();
    const value =
      type === "FREE_DELIVERY" ? 3.99 : parseFloat(String(body.value));
    const minOrder = Math.max(0, parseFloat(String(body.minOrder ?? 0)) || 0);
    const maxDiscount =
      body.maxDiscount !== undefined &&
      body.maxDiscount !== null &&
      String(body.maxDiscount).trim() !== ""
        ? parseFloat(String(body.maxDiscount))
        : null;

    if (!code || !description || Number.isNaN(value) || value <= 0) {
      return NextResponse.json(
        { error: "Code, description, and a positive discount value are required" },
        { status: 400 },
      );
    }

    if (!VALID_TYPES.includes(type as (typeof VALID_TYPES)[number])) {
      return NextResponse.json({ error: "Invalid promo type" }, { status: 400 });
    }

    if (type === "PERCENT" && value > 90) {
      return NextResponse.json(
        { error: "Percentage discount cannot exceed 90%" },
        { status: 400 },
      );
    }

    const existing = await prisma.promoCode.findUnique({ where: { code } });
    if (existing) {
      return NextResponse.json(
        { error: `Promo code "${code}" already exists` },
        { status: 409 },
      );
    }

    const promo = await prisma.promoCode.create({
      data: {
        code,
        description,
        type: type as (typeof VALID_TYPES)[number],
        value: +value.toFixed(2),
        minOrder: +minOrder.toFixed(2),
        maxDiscount:
          maxDiscount !== null && !Number.isNaN(maxDiscount)
            ? +maxDiscount.toFixed(2)
            : null,
        active: body.active ?? true,
      },
    });

    return NextResponse.json({ promo }, { status: 201 });
  } catch (error) {
    console.error("Error creating promo:", error);
    return NextResponse.json(
      { error: "Failed to create promo code" },
      { status: 500 },
    );
  }
}

