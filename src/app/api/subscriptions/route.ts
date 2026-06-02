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

    const subscriptions = await prisma.subscription.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    const monthlyCost = subscriptions
      .filter((s) => s.isActive)
      .reduce((sum, s) => sum + (s.billingCycle === "yearly" ? s.cost / 12 : s.cost), 0);

    const annualCost = monthlyCost * 12;

    return NextResponse.json({
      subscriptions,
      monthlyCost: Math.round(monthlyCost),
      annualCost: Math.round(annualCost),
    });
  } catch (error) {
    console.error("Subscriptions GET Error:", error);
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
    const { name, cost, billingCycle, nextBillingDate } = body;

    if (!name || !cost) {
      return NextResponse.json({ message: "Missing fields" }, { status: 400 });
    }

    const subscription = await prisma.subscription.create({
      data: {
        name,
        cost: parseFloat(cost),
        billingCycle: billingCycle || "monthly",
        nextBillingDate: nextBillingDate ? new Date(nextBillingDate) : null,
        userId: user.id,
      },
    });

    return NextResponse.json(subscription, { status: 201 });
  } catch (error) {
    console.error("Subscriptions POST Error:", error);
    return NextResponse.json({ message: "Internal Error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ message: "Missing id" }, { status: 400 });
    }

    await prisma.subscription.delete({
      where: { id, userId: user.id },
    });

    return NextResponse.json({ message: "Deleted" });
  } catch (error) {
    console.error("Subscriptions DELETE Error:", error);
    return NextResponse.json({ message: "Internal Error" }, { status: 500 });
  }
}
