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

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const category = searchParams.get("category");
  const featured = searchParams.get("featured");
  const search = searchParams.get("search")?.trim();
  const available = searchParams.get("available");

  try {
    const where: Record<string, unknown> = {};

    if (category && category !== "ALL") {
      where.category = category;
    }
    if (featured === "true") {
      where.featured = true;
    }
    if (searchParams.get("discounted") === "true") {
      where.discountPercent = { gt: 0 };
    }
    if (available === "all") {
      // Admin view: return both available and unavailable items
    } else if (available === "false") {
      where.available = false;
    } else {
      where.available = true;
    }
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const pizzas = await prisma.pizza.findMany({
      where,
      include: {
        _count: { select: { orderItems: true } },
      },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ pizzas, total: pizzas.length });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching pizzas:", error);
    return NextResponse.json(
      { error: "Failed to fetch menu items", details: message },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const parsedPrice = parseFloat(String(body.price));
    const category = String(body.category || "SPECIALTY").toUpperCase();

    if (!name || !description || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      return NextResponse.json(
        { error: "Name, description, and a valid positive price are required" },
        { status: 400 },
      );
    }

    if (!VALID_CATEGORIES.includes(category as (typeof VALID_CATEGORIES)[number])) {
      return NextResponse.json(
        { error: "Invalid category" },
        { status: 400 },
      );
    }

    const spiceLevel = Math.min(
      5,
      Math.max(1, parseInt(String(body.spiceLevel ?? 1), 10) || 1),
    );
    const prepTime = Math.max(
      1,
      parseInt(String(body.prepTime ?? 15), 10) || 15,
    );
    const discountPercent = Math.min(
      90,
      Math.max(0, parseFloat(String(body.discountPercent ?? 0)) || 0),
    );

    const pizza = await prisma.pizza.create({
      data: {
        name,
        description,
        price: +parsedPrice.toFixed(2),
        discountPercent: +discountPercent.toFixed(1),
        category: category as (typeof VALID_CATEGORIES)[number],
        imageUrl:
          typeof body.imageUrl === "string" && body.imageUrl.trim()
            ? body.imageUrl.trim()
            : "/images/pizzas/default.jpg",
        available: body.available ?? true,
        featured: body.featured ?? false,
        toppings: toJsonStringArray(body.toppings),
        tags: toJsonStringArray(body.tags),
        spiceLevel,
        prepTime,
      },
    });

    return NextResponse.json({ pizza }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error creating pizza:", error);
    return NextResponse.json(
      { error: "Failed to create menu item", details: message },
      { status: 500 },
    );
  }
}
