import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    const transactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      include: { category: true }
    });

    let totalIncome = 0;
    let totalExpense = 0;
    const expenseByCategory: Record<string, number> = {};
    const monthlyData: Record<string, { income: number, expense: number }> = {};

    transactions.forEach(tx => {
      const month = tx.date.toISOString().slice(0, 7); // YYYY-MM
      
      if (!monthlyData[month]) {
        monthlyData[month] = { income: 0, expense: 0 };
      }

      if (tx.type === 'INCOME') {
        totalIncome += tx.amount;
        monthlyData[month].income += tx.amount;
      } else {
        totalExpense += tx.amount;
        monthlyData[month].expense += tx.amount;
        
        const catName = tx.category?.name || "Uncategorized";
        expenseByCategory[catName] = (expenseByCategory[catName] || 0) + tx.amount;
      }
    });

    const currentBalance = totalIncome - totalExpense;

    // Format for Recharts
    const categoryChartData = Object.keys(expenseByCategory).map(key => ({
      name: key,
      value: expenseByCategory[key]
    }));

    const trendChartData = Object.keys(monthlyData).sort().map(month => ({
      month,
      income: monthlyData[month].income,
      expense: monthlyData[month].expense
    }));

    return NextResponse.json({
      summary: {
        totalIncome,
        totalExpense,
        currentBalance
      },
      charts: {
        expenseByCategory: categoryChartData,
        trend: trendChartData
      }
    });
  } catch (error) {
    return NextResponse.json({ message: "Internal Error" }, { status: 500 });
  }
}
