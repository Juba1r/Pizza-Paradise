import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/adminAuth";

const VALID_CATEGORIES = [
  "VEGETARIAN",
  "NON_VEG",
  "SPECIALTY",
  "VEGAN",
  "SIDES",
  "DRINKS",
] as const;

function toJsonStringArray(value: unknown): string {
  if (Array.isArray(value)) {
    return JSON.stringify(
      value.map((v) => String(v).trim()).filter(Boolean),
    );
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return JSON.stringify([]);
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return JSON.stringify(parsed);
    } catch {
      // treat as comma-separated
    }
    return JSON.stringify(
      trimmed
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean),
    );
  }
  return JSON.stringify([]);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const pizza = await prisma.pizza.findUnique({ where: { id } });
    if (!pizza) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    return NextResponse.json({ pizza });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to fetch item" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();

    const data: Record<string, unknown> = {};

    if (typeof body.name === "string" && body.name.trim()) {
      data.name = body.name.trim();
    }
    if (typeof body.description === "string" && body.description.trim()) {
      data.description = body.description.trim();
    }
    if (body.price !== undefined) {
      const parsedPrice = parseFloat(String(body.price));
      if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
        return NextResponse.json(
          { error: "Price must be a positive number" },
          { status: 400 },
        );
      }
      data.price = +parsedPrice.toFixed(2);
    }
    if (body.discountPercent !== undefined) {
      const parsedDiscount = parseFloat(String(body.discountPercent));
      if (Number.isNaN(parsedDiscount) || parsedDiscount < 0 || parsedDiscount > 90) {
        return NextResponse.json(
          { error: "Discount must be between 0% and 90%" },
          { status: 400 },
        );
      }
      data.discountPercent = +parsedDiscount.toFixed(1);
    }
    if (body.category !== undefined) {
      const category = String(body.category).toUpperCase();
      if (!VALID_CATEGORIES.includes(category as (typeof VALID_CATEGORIES)[number])) {
        return NextResponse.json(
          { error: "Invalid category" },
          { status: 400 },
        );
      }
      data.category = category;
    }
    if (typeof body.imageUrl === "string") {
      data.imageUrl = body.imageUrl.trim() || "/images/pizzas/default.jpg";
    }
    if (typeof body.available === "boolean") {
      data.available = body.available;
    }
    if (typeof body.featured === "boolean") {
      data.featured = body.featured;
    }
    if (body.spiceLevel !== undefined) {
      data.spiceLevel = Math.min(
        5,
        Math.max(1, parseInt(String(body.spiceLevel), 10) || 1),
      );
    }
    if (body.prepTime !== undefined) {
      data.prepTime = Math.max(1, parseInt(String(body.prepTime), 10) || 15);
    }
    if (body.toppings !== undefined) {
      data.toppings = toJsonStringArray(body.toppings);
    }
    if (body.tags !== undefined) {
      data.tags = toJsonStringArray(body.tags);
    }

    const pizza = await prisma.pizza.update({
      where: { id },
      data,
    });
    return NextResponse.json({ pizza });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to update item" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const item = await prisma.pizza.findUnique({
      where: { id },
      include: { _count: { select: { orderItems: true } } },
    });

    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    if (item._count.orderItems > 0) {
      return NextResponse.json(
        {
          error:
            "This item is part of past orders and cannot be permanently deleted. Toggle its availability off instead.",
        },
        { status: 409 },
      );
    }

    await prisma.pizza.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to delete item" },
      { status: 500 },
    );
  }
}
