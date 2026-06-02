import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    const budgets = await prisma.budget.findMany({
      where: { userId: user.id },
      include: { category: true },
      orderBy: { createdAt: "desc" },
    });

    // For each budget, calculate how much has been spent in the current month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const enrichedBudgets = await Promise.all(
      budgets.map(async (budget) => {
        const spent = await prisma.transaction.aggregate({
          where: {
            userId: user.id,
            categoryId: budget.categoryId,
            type: "EXPENSE",
            date: { gte: startOfMonth, lte: endOfMonth },
          },
          _sum: { amount: true },
        });
        return {
          ...budget,
          spent: spent._sum.amount || 0,
          remaining: budget.amount - (spent._sum.amount || 0),
          percentUsed: budget.amount > 0 ? Math.round(((spent._sum.amount || 0) / budget.amount) * 100) : 0,
        };
      })
    );

    return NextResponse.json(enrichedBudgets);
  } catch (error) {
    console.error("Budget GET Error:", error);
    return NextResponse.json({ message: "Internal Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    const body = await req.json();
    const { amount, period, categoryId } = body;

    if (!amount || !categoryId) {
      return NextResponse.json({ message: "Missing fields" }, { status: 400 });
    }

    const budget = await prisma.budget.upsert({
      where: {
        userId_categoryId_period: {
          userId: user.id,
          categoryId,
          period: period || "monthly",
        },
      },
      update: { amount: parseFloat(amount) },
      create: {
        amount: parseFloat(amount),
        period: period || "monthly",
        categoryId,
        userId: user.id,
      },
      include: { category: true },
    });

    return NextResponse.json(budget, { status: 201 });
  } catch (error) {
    console.error("Budget POST Error:", error);
    return NextResponse.json({ message: "Internal Error" }, { status: 500 });
  }
}
