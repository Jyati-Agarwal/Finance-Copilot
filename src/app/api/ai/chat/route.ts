import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    const { prompt } = await req.json();

    if (!prompt) {
      return NextResponse.json({ message: "Prompt is required" }, { status: 400 });
    }

    // === Agentic Context: Gather ALL user financial data ===
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [transactions, budgets, savingsGoals, subscriptions] = await Promise.all([
      prisma.transaction.findMany({
        where: { userId: user.id },
        include: { category: true },
        orderBy: { date: "desc" },
        take: 100,
      }),
      prisma.budget.findMany({
        where: { userId: user.id },
        include: { category: true },
      }),
      prisma.savingsGoal.findMany({
        where: { userId: user.id },
      }),
      prisma.subscription.findMany({
        where: { userId: user.id, isActive: true },
      }),
    ]);

    const totalIncome = transactions.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0);
    const totalExpense = transactions.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);
    const balance = totalIncome - totalExpense;

    const thisMonthTx = transactions.filter((t) => new Date(t.date) >= startOfMonth);
    const monthIncome = thisMonthTx.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0);
    const monthExpense = thisMonthTx.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);

    // Expense breakdown by category this month
    const categoryBreakdown: Record<string, number> = {};
    thisMonthTx
      .filter((t) => t.type === "EXPENSE")
      .forEach((t) => {
        const cat = t.category?.name || "Uncategorized";
        categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + t.amount;
      });

    // Budget status
    const budgetStatus = await Promise.all(
      budgets.map(async (b) => {
        const spent = await prisma.transaction.aggregate({
          where: {
            userId: user.id,
            categoryId: b.categoryId,
            type: "EXPENSE",
            date: { gte: startOfMonth },
          },
          _sum: { amount: true },
        });
        return {
          category: b.category.name,
          budgeted: b.amount,
          spent: spent._sum.amount || 0,
          remaining: b.amount - (spent._sum.amount || 0),
        };
      })
    );

    const monthlySubCost = subscriptions.reduce(
      (s, sub) => s + (sub.billingCycle === "yearly" ? sub.cost / 12 : sub.cost),
      0
    );

    const financialContext = `
You are FinanceOS AI Coach — an expert personal finance advisor integrated into the user's dashboard.
You have FULL access to their real financial data. Use it to provide specific, actionable advice with actual numbers.

=== USER FINANCIAL DATA ===
Balance: ₹${balance.toFixed(0)}
Total Income (all-time): ₹${totalIncome.toFixed(0)}
Total Expenses (all-time): ₹${totalExpense.toFixed(0)}

This Month Income: ₹${monthIncome.toFixed(0)}
This Month Expenses: ₹${monthExpense.toFixed(0)}
This Month Savings: ₹${(monthIncome - monthExpense).toFixed(0)}
Savings Rate: ${monthIncome > 0 ? ((monthIncome - monthExpense) / monthIncome * 100).toFixed(1) : 0}%

Category Spending This Month:
${Object.entries(categoryBreakdown).map(([cat, amt]) => `  - ${cat}: ₹${amt.toFixed(0)}`).join("\n") || "  No expenses yet"}

Budget Status:
${budgetStatus.map((b) => `  - ${b.category}: ₹${b.spent.toFixed(0)} / ₹${b.budgeted.toFixed(0)} (${b.remaining > 0 ? `₹${b.remaining.toFixed(0)} left` : `₹${Math.abs(b.remaining).toFixed(0)} OVER`})`).join("\n") || "  No budgets set"}

Savings Goals:
${savingsGoals.map((g) => `  - ${g.name}: ₹${g.currentAmount.toFixed(0)} / ₹${g.targetAmount.toFixed(0)} (${((g.currentAmount / g.targetAmount) * 100).toFixed(0)}%)`).join("\n") || "  No goals set"}

Active Subscriptions (₹${monthlySubCost.toFixed(0)}/month):
${subscriptions.map((s) => `  - ${s.name}: ₹${s.cost}/${s.billingCycle}`).join("\n") || "  None tracked"}

Recent Transactions:
${transactions.slice(0, 15).map((t) => `  ${t.type === "INCOME" ? "+" : "-"}₹${t.amount} | ${t.category?.name || "?"} | ${t.description} | ${new Date(t.date).toLocaleDateString()}`).join("\n")}

=== INSTRUCTIONS ===
- Always use the ACTUAL data above in your responses. Show real numbers.
- Provide calculations when the user asks affordability questions.
- Be concise but thorough. Use bullet points and bold for emphasis.
- If the user asks "Can I afford X?", calculate based on their savings rate and timeline.
- Suggest specific, actionable steps they can take TODAY.
- Format responses in markdown for readability.
`;

    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const result = await model.generateContent([
      financialContext,
      `User Question: ${prompt}`,
    ]);

    const response = await result.response;
    const text = response.text();

    return NextResponse.json({ reply: text });
  } catch (error) {
    console.error("AI Error:", error);
    return NextResponse.json({ message: "Failed to generate insights" }, { status: 500 });
  }
}
