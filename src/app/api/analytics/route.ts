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

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const allTransactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      include: { category: true },
      orderBy: { date: "desc" },
    });

    const thisMonthTx = allTransactions.filter(
      (t) => new Date(t.date) >= startOfMonth && new Date(t.date) <= endOfMonth
    );
    const lastMonthTx = allTransactions.filter(
      (t) => new Date(t.date) >= startOfLastMonth && new Date(t.date) <= endOfLastMonth
    );

    const totalIncome = allTransactions.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0);
    const totalExpense = allTransactions.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);
    const currentBalance = totalIncome - totalExpense;

    const thisMonthIncome = thisMonthTx.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0);
    const thisMonthExpense = thisMonthTx.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);
    const lastMonthIncome = lastMonthTx.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0);
    const lastMonthExpense = lastMonthTx.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);

    const savingsRate = thisMonthIncome > 0 ? Math.round(((thisMonthIncome - thisMonthExpense) / thisMonthIncome) * 100) : 0;

    // Expense by category for pie chart
    const expenseByCategory: Record<string, number> = {};
    thisMonthTx
      .filter((t) => t.type === "EXPENSE")
      .forEach((t) => {
        const cat = t.category?.name || "Uncategorized";
        expenseByCategory[cat] = (expenseByCategory[cat] || 0) + t.amount;
      });
    const categoryChartData = Object.entries(expenseByCategory)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    // Monthly trend (last 6 months)
    const monthlyData: Record<string, { income: number; expense: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toISOString().slice(0, 7);
      monthlyData[key] = { income: 0, expense: 0 };
    }
    allTransactions.forEach((tx) => {
      const key = new Date(tx.date).toISOString().slice(0, 7);
      if (monthlyData[key]) {
        if (tx.type === "INCOME") monthlyData[key].income += tx.amount;
        else monthlyData[key].expense += tx.amount;
      }
    });
    const trendChartData = Object.entries(monthlyData)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month: new Date(month + "-01").toLocaleDateString("en-US", { month: "short" }),
        income: Math.round(data.income),
        expense: Math.round(data.expense),
      }));

    // Financial Health Score (0-100)
    const savingsScore = Math.min(30, Math.max(0, savingsRate * 0.3)); // max 30
    const spendingDiscipline = lastMonthExpense > 0
      ? Math.min(25, Math.max(0, (1 - (thisMonthExpense - lastMonthExpense) / lastMonthExpense) * 25))
      : 20;
    const balanceScore = currentBalance > 0 ? Math.min(25, (currentBalance / (totalIncome || 1)) * 25) : 0;
    const consistencyScore = allTransactions.length > 10 ? 20 : allTransactions.length * 2;
    const healthScore = Math.round(Math.min(100, savingsScore + spendingDiscipline + balanceScore + consistencyScore));

    const radarData = [
      { subject: "Savings Rate", value: Math.min(100, Math.max(0, savingsRate)) },
      { subject: "Spending Discipline", value: Math.round(Math.min(100, spendingDiscipline * 4)) },
      { subject: "Balance Health", value: Math.round(Math.min(100, balanceScore * 4)) },
      { subject: "Consistency", value: Math.round(Math.min(100, consistencyScore * 5)) },
      { subject: "Goal Progress", value: 50 }, // Will be enriched with savings goals later
    ];

    // Savings goals summary
    const savingsGoals = await prisma.savingsGoal.findMany({ where: { userId: user.id } });
    const totalSavingsTarget = savingsGoals.reduce((s, g) => s + g.targetAmount, 0);
    const totalSavingsCurrent = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
    if (totalSavingsTarget > 0) {
      radarData[4].value = Math.round((totalSavingsCurrent / totalSavingsTarget) * 100);
    }

    // Subscriptions summary
    const subscriptions = await prisma.subscription.findMany({ where: { userId: user.id, isActive: true } });
    const monthlySubCost = subscriptions.reduce(
      (s, sub) => s + (sub.billingCycle === "yearly" ? sub.cost / 12 : sub.cost),
      0
    );

    // Recent transactions
    const recentTransactions = allTransactions.slice(0, 5).map((t) => ({
      id: t.id,
      description: t.description,
      amount: t.amount,
      type: t.type,
      category: t.category?.name || "Uncategorized",
      date: t.date,
    }));

    // Has data check for onboarding
    const hasData = allTransactions.length > 0;

    return NextResponse.json({
      hasData,
      summary: {
        totalIncome,
        totalExpense,
        currentBalance,
        thisMonthIncome,
        thisMonthExpense,
        lastMonthIncome,
        lastMonthExpense,
        savingsRate,
        healthScore,
        monthlySubCost: Math.round(monthlySubCost),
        totalSavingsCurrent: Math.round(totalSavingsCurrent),
        totalSavingsTarget: Math.round(totalSavingsTarget),
        savingsGoalCount: savingsGoals.length,
        subscriptionCount: subscriptions.length,
        transactionCount: allTransactions.length,
      },
      charts: {
        expenseByCategory: categoryChartData,
        trend: trendChartData,
        radar: radarData,
      },
      recentTransactions,
    });
  } catch (error) {
    console.error("Analytics Error:", error);
    return NextResponse.json({ message: "Internal Error" }, { status: 500 });
  }
}
