import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/adminAuth";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();

    const data: Record<string, unknown> = {};
    if (typeof body.active === "boolean") data.active = body.active;
    if (typeof body.description === "string" && body.description.trim()) {
      data.description = body.description.trim();
    }
    if (body.value !== undefined) {
      const val = parseFloat(String(body.value));
      if (!Number.isNaN(val) && val > 0) data.value = +val.toFixed(2);
    }
    if (body.minOrder !== undefined) {
      const min = parseFloat(String(body.minOrder));
      if (!Number.isNaN(min) && min >= 0) data.minOrder = +min.toFixed(2);
    }

    const promo = await prisma.promoCode.update({
      where: { id },
      data,
    });
    return NextResponse.json({ promo });
  } catch (error) {
    console.error("Error updating promo:", error);
    return NextResponse.json(
      { error: "Failed to update promo code" },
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
    await prisma.promoCode.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting promo:", error);
    return NextResponse.json(
      { error: "Failed to delete promo code" },
      { status: 500 },
    );
  }
}

