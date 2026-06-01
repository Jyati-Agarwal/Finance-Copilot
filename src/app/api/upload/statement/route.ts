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

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ message: "No file uploaded" }, { status: 400 });
    }

    const text = await file.text();

    const prompt = `
      You are an AI financial assistant. I am providing you with the raw text of a bank statement (could be CSV or text).
      Extract the transactions and categorize them automatically.
      
      Return ONLY a valid JSON array of objects, with no markdown formatting or backticks.
      Each object must have:
      - "date": string (YYYY-MM-DD)
      - "description": string (Cleaned up vendor name, e.g., "AMZN" -> "Amazon")
      - "amount": number (positive number)
      - "type": "INCOME" or "EXPENSE"
      - "categoryName": string (e.g., "Food", "Transport", "Shopping", "Salary")
      
      Raw Statement Data:
      ${text}
    `;

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
    const result = await model.generateContent(prompt);
    let aiResponse = await result.response.text();
    
    // Clean up potential markdown formatting
    aiResponse = aiResponse.replace(/```json/g, "").replace(/```/g, "").trim();
    
    const transactions = JSON.parse(aiResponse);

    // Save to database
    const savedTransactions = [];
    for (const tx of transactions) {
      // Find or create category
      let category = await prisma.category.findFirst({
        where: { name: tx.categoryName, userId: user.id }
      });

      if (!category) {
        category = await prisma.category.create({
          data: { name: tx.categoryName, type: tx.type, userId: user.id }
        });
      }

      const savedTx = await prisma.transaction.create({
        data: {
          date: new Date(tx.date),
          description: tx.description,
          amount: tx.amount,
          type: tx.type,
          categoryId: category.id,
          userId: user.id
        }
      });
      savedTransactions.push(savedTx);
    }

    return NextResponse.json({ message: "Success", count: savedTransactions.length, transactions: savedTransactions });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ message: "Failed to process statement" }, { status: 500 });
  }
}
