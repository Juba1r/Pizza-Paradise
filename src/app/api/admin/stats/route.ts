import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/adminAuth";

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [
      totalOrders,
      totalRevenueAgg,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      totalPizzas,
      availablePizzas,
      totalUsers,
      todayOrders,
      recentOrders,
      allPayments,
      recentPayments,
      lastSevenDaysOrders,
      totalDiscountsAgg,
      activePromosCount,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.aggregate({
        _sum: { total: true },
        where: { status: { not: "CANCELLED" } },
      }),
      prisma.order.count({
        where: {
          status: {
            in: [
              "PENDING",
              "CONFIRMED",
              "PREPARING",
              "READY",
              "OUT_FOR_DELIVERY",
            ],
          },
        },
      }),
      prisma.order.count({ where: { status: "DELIVERED" } }),
      prisma.order.count({ where: { status: "CANCELLED" } }),
      prisma.pizza.count(),
      prisma.pizza.count({ where: { available: true } }),
      prisma.user.count({ where: { role: "USER" } }),
      prisma.order.count({
        where: {
          createdAt: { gte: startOfToday },
        },
      }),
      prisma.order.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          items: { include: { pizza: true } },
          user: { select: { name: true, email: true } },
          payment: true,
        },
      }),
      prisma.payment.findMany({
        select: { amount: true, status: true },
      }),
      prisma.payment.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        include: {
          order: {
            select: {
              id: true,
              guestName: true,
              guestEmail: true,
              status: true,
              user: { select: { name: true, email: true } },
            },
          },
        },
      }),
      prisma.order.findMany({
        where: {
          createdAt: { gte: sevenDaysAgo },
          status: { not: "CANCELLED" },
        },
        select: { createdAt: true, total: true },
      }),
      prisma.order.aggregate({
        _sum: { discount: true },
        where: { status: { not: "CANCELLED" } },
      }),
      prisma.promoCode.count({ where: { active: true } }),
    ]);

    // Aggregate payments by status
    let totalPaymentsCollected = 0;
    let totalPaymentsPending = 0;
    let totalPaymentsRefunded = 0;
    let succeededPaymentsCount = 0;
    let pendingPaymentsCount = 0;
    let failedPaymentsCount = 0;

    for (const p of allPayments) {
      if (p.status === "SUCCEEDED") {
        totalPaymentsCollected += p.amount;
        succeededPaymentsCount += 1;
      } else if (p.status === "PENDING" || p.status === "PROCESSING") {
        totalPaymentsPending += p.amount;
        pendingPaymentsCount += 1;
      } else if (p.status === "REFUNDED") {
        totalPaymentsRefunded += p.amount;
      } else if (p.status === "FAILED") {
        failedPaymentsCount += 1;
      }
    }

    // Build ordered 7-day series
    const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const chartMap = new Map<
      string,
      { day: string; date: string; revenue: number; orders: number }
    >();

    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(sevenDaysAgo.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      chartMap.set(key, {
        day: dayLabels[d.getDay()],
        date: key,
        revenue: 0,
        orders: 0,
      });
    }

    for (const o of lastSevenDaysOrders) {
      const key = new Date(o.createdAt).toISOString().slice(0, 10);
      const entry = chartMap.get(key);
      if (entry) {
        entry.revenue = +(entry.revenue + o.total).toFixed(2);
        entry.orders += 1;
      }
    }

    return NextResponse.json({
      stats: {
        totalOrders,
        totalRevenue: totalRevenueAgg._sum.total || 0,
        pendingOrders,
        deliveredOrders,
        cancelledOrders,
        totalPizzas,
        availablePizzas,
        totalUsers,
        todayOrders,
        totalPaymentsCount: allPayments.length,
        totalPaymentsCollected,
        totalPaymentsPending,
        totalPaymentsRefunded,
        succeededPaymentsCount,
        pendingPaymentsCount,
        failedPaymentsCount,
        totalDiscountsGiven: totalDiscountsAgg._sum.discount || 0,
        activePromosCount,
      },
      recentOrders,
      recentPayments,
      revenueChart: Array.from(chartMap.values()),
    });
  } catch (error) {
    console.error("Error fetching admin stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 },
    );
  }
}
