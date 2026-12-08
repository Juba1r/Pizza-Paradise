import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/adminAuth";

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);
    const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);

    const where: Record<string, unknown> = {};
    if (status && status !== "ALL") {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { id: { contains: search } },
        { orderId: { contains: search } },
        { stripePaymentIntentId: { contains: search } },
        { order: { guestName: { contains: search } } },
        { order: { guestEmail: { contains: search } } },
        { order: { user: { name: { contains: search } } } },
        { order: { user: { email: { contains: search } } } },
      ];
    }

    const [payments, filteredCount, allPayments] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          order: {
            include: {
              user: { select: { name: true, email: true } },
              items: { include: { pizza: { select: { name: true } } } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: (page - 1) * limit,
      }),
      prisma.payment.count({ where }),
      prisma.payment.findMany({
        select: { amount: true, status: true },
      }),
    ]);

    const summary = {
      totalCount: allPayments.length,
      totalVolume: allPayments.reduce((s, p) => s + p.amount, 0),
      collectedAmount: allPayments
        .filter((p) => p.status === "SUCCEEDED")
        .reduce((s, p) => s + p.amount, 0),
      collectedCount: allPayments.filter((p) => p.status === "SUCCEEDED")
        .length,
      pendingAmount: allPayments
        .filter((p) => p.status === "PENDING" || p.status === "PROCESSING")
        .reduce((s, p) => s + p.amount, 0),
      pendingCount: allPayments.filter(
        (p) => p.status === "PENDING" || p.status === "PROCESSING",
      ).length,
      refundedAmount: allPayments
        .filter((p) => p.status === "REFUNDED")
        .reduce((s, p) => s + p.amount, 0),
      failedCount: allPayments.filter((p) => p.status === "FAILED").length,
    };

    return NextResponse.json({
      payments,
      total: filteredCount,
      page,
      totalPages: Math.ceil(filteredCount / limit),
      summary,
    });
  } catch (error) {
    console.error("Error fetching admin payments:", error);
    return NextResponse.json(
      { error: "Failed to fetch payments" },
      { status: 500 },
    );
  }
}

