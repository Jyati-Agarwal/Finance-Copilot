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

    // Agentic Context Gathering
    const transactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      include: { category: true },
      orderBy: { date: 'desc' },
      take: 50 // limit to recent for context size
    });

    const totalIncome = transactions.filter(t => t.type === 'INCOME').reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = transactions.filter(t => t.type === 'EXPENSE').reduce((sum, t) => sum + t.amount, 0);
    const balance = totalIncome - totalExpense;

    const financialContext = `
      User Financial Context:
      - Total Balance: ₹${balance}
      - Total Income: ₹${totalIncome}
      - Total Expenses: ₹${totalExpense}
      - Recent Transactions: ${JSON.stringify(transactions.map(t => ({ 
        amount: t.amount, 
        type: t.type, 
        category: t.category?.name, 
        date: t.date 
      })))}
      
      You are an expert AI Financial Advisor integrated into the user's personal finance dashboard.
      Analyze the user's data and answer their question accurately. Provide actionable insights, budget recommendations, and future predictions if applicable.
      Be concise, professional, and empathetic.
    `;

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
    const result = await model.generateContent([
      financialContext,
      `User Question: ${prompt}`
    ]);

    const response = await result.response;
    const text = response.text();

    return NextResponse.json({ reply: text });
  } catch (error) {
    console.error("AI Error:", error);
    return NextResponse.json({ message: "Failed to generate insights" }, { status: 500 });
  }
}
