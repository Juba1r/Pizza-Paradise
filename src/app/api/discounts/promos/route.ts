import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const promos = await prisma.promoCode.findMany({
      where: { active: true },
      orderBy: [{ minOrder: "asc" }, { value: "desc" }],
    });
    return NextResponse.json({ promos });
  } catch (error) {
    console.error("Error fetching active promos:", error);
    return NextResponse.json({ promos: [] }, { status: 200 });
  }
}

