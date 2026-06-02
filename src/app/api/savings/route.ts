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

    const goals = await prisma.savingsGoal.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    const enriched = goals.map((goal) => {
      const progress = goal.targetAmount > 0
        ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
        : 0;
      const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
      const daysLeft = Math.max(0, Math.ceil((new Date(goal.targetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
      const monthlyNeeded = daysLeft > 0 ? remaining / (daysLeft / 30) : 0;

      return {
        ...goal,
        progress,
        remaining,
        daysLeft,
        monthlyNeeded: Math.round(monthlyNeeded),
      };
    });

    return NextResponse.json(enriched);
  } catch (error) {
    console.error("Savings GET Error:", error);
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
    const { name, targetAmount, currentAmount, targetDate } = body;

    if (!name || !targetAmount || !targetDate) {
      return NextResponse.json({ message: "Missing fields" }, { status: 400 });
    }

    const goal = await prisma.savingsGoal.create({
      data: {
        name,
        targetAmount: parseFloat(targetAmount),
        currentAmount: parseFloat(currentAmount || "0"),
        targetDate: new Date(targetDate),
        userId: user.id,
      },
    });

    return NextResponse.json(goal, { status: 201 });
  } catch (error) {
    console.error("Savings POST Error:", error);
    return NextResponse.json({ message: "Internal Error" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    const body = await req.json();
    const { id, addAmount } = body;

    if (!id || !addAmount) {
      return NextResponse.json({ message: "Missing fields" }, { status: 400 });
    }

    const goal = await prisma.savingsGoal.update({
      where: { id, userId: user.id },
      data: {
        currentAmount: { increment: parseFloat(addAmount) },
      },
    });

    return NextResponse.json(goal);
  } catch (error) {
    console.error("Savings PUT Error:", error);
    return NextResponse.json({ message: "Internal Error" }, { status: 500 });
  }
}
