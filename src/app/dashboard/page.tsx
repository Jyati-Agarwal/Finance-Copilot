"use client";

import { useEffect, useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";
import { Loader2, Plus, TrendingUp, TrendingDown, Wallet, Target, CreditCard, ArrowUpRight, ArrowDownRight, Sparkles, DollarSign, PiggyBank } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";

const COLORS = ['#34d399', '#60a5fa', '#f472b6', '#fbbf24', '#a78bfa', '#fb923c'];

const INCOME_CATEGORIES = ["Salary", "Freelancing", "Investments", "Business", "Rental Income", "Bonus", "Interest", "Gift", "Other"];
const EXPENSE_CATEGORIES = ["Food", "Groceries", "Restaurants", "Transport", "Fuel", "Shopping", "Entertainment", "Subscriptions", "Healthcare", "Education", "Rent", "Utilities", "Internet", "Travel", "Insurance", "Investments", "Miscellaneous"];

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<any[]>([]);
  const [showIncomeDialog, setShowIncomeDialog] = useState(false);
  const [showExpenseDialog, setShowExpenseDialog] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  const fetchAll = async () => {
    try {
      const [anaRes, catRes] = await Promise.all([
        fetch("/api/analytics"),
        fetch("/api/categories"),
      ]);
      setData(await anaRes.json());
      const cats = await catRes.json();
      setCategories(Array.isArray(cats) ? cats : []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const ensureCategoryAndSubmit = async (type: "INCOME" | "EXPENSE", form: HTMLFormElement) => {
    setFormLoading(true);
    const fd = new FormData(form);
    const catName = fd.get("categoryName") as string;
    let catId = "";

    const existing = categories.find(c => c.name === catName && c.type === type);
    if (existing) { catId = existing.id; }
    else {
      const res = await fetch("/api/categories", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: catName, type }),
      });
      const newCat = await res.json();
      catId = newCat.id;
    }

    await fetch("/api/transactions", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: fd.get("amount"),
        description: fd.get("description"),
        date: fd.get("date") || new Date().toISOString(),
        type,
        categoryId: catId,
      }),
    });
    setFormLoading(false);
    setShowIncomeDialog(false);
    setShowExpenseDialog(false);
    fetchAll();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!data) return <div className="text-center text-muted-foreground py-20">Failed to load data.</div>;

  // Onboarding for empty state
  if (!data.hasData) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl mx-auto py-12 space-y-8">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-[oklch(0.65_0.18_250)] flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome to FinanceOS</h1>
          <p className="text-muted-foreground text-lg">Let's set up your finances in a few quick steps.</p>
        </div>
        <div className="space-y-4">
          {[
            { step: 1, title: "Add your monthly salary", action: () => setShowIncomeDialog(true), icon: DollarSign },
            { step: 2, title: "Record your first expense", action: () => setShowExpenseDialog(true), icon: CreditCard },
            { step: 3, title: "Set a savings goal", href: "/dashboard/savings", icon: Target },
            { step: 4, title: "Create a budget", href: "/dashboard/budgets", icon: Wallet },
            { step: 5, title: "Talk to AI Coach", href: "/dashboard/ai-coach", icon: Sparkles },
          ].map((item) => (
            <Card key={item.step} className="glass-card glass-card-hover cursor-pointer" onClick={() => item.action ? item.action() : window.location.href = item.href!}>
              <CardContent className="flex items-center gap-4 py-4">
                <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center text-primary font-bold">{item.step}</div>
                <div className="flex-1">
                  <p className="font-medium">{item.title}</p>
                </div>
                <item.icon className="w-5 h-5 text-muted-foreground" />
              </CardContent>
            </Card>
          ))}
        </div>
        {renderTransactionDialogs()}
      </motion.div>
    );
  }

  const s = data.summary;

  function renderTransactionDialogs() {
    return (
      <>
        <Dialog open={showIncomeDialog} onOpenChange={setShowIncomeDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Income</DialogTitle>
              <DialogDescription>Record salary, freelance, or other income.</DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); ensureCategoryAndSubmit("INCOME", e.currentTarget); }} className="space-y-4">
              <div className="space-y-2"><Label>Category</Label>
                <Select name="categoryName" required><SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>{INCOME_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-2"><Label>Amount (₹)</Label><Input name="amount" type="number" step="0.01" required placeholder="50000" /></div>
              <div className="space-y-2"><Label>Description</Label><Input name="description" required placeholder="June salary" /></div>
              <div className="space-y-2"><Label>Date</Label><Input name="date" type="date" required defaultValue={new Date().toISOString().split("T")[0]} /></div>
              <Button type="submit" className="w-full" disabled={formLoading}>{formLoading ? "Saving..." : "Add Income"}</Button>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={showExpenseDialog} onOpenChange={setShowExpenseDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Expense</DialogTitle>
              <DialogDescription>Record a purchase or payment.</DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); ensureCategoryAndSubmit("EXPENSE", e.currentTarget); }} className="space-y-4">
              <div className="space-y-2"><Label>Category</Label>
                <Select name="categoryName" required><SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>{EXPENSE_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-2"><Label>Amount (₹)</Label><Input name="amount" type="number" step="0.01" required placeholder="500" /></div>
              <div className="space-y-2"><Label>Description</Label><Input name="description" required placeholder="Grocery shopping" /></div>
              <div className="space-y-2"><Label>Date</Label><Input name="date" type="date" required defaultValue={new Date().toISOString().split("T")[0]} /></div>
              <Button type="submit" className="w-full" disabled={formLoading}>{formLoading ? "Saving..." : "Add Expense"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground text-sm">Your financial overview at a glance.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => setShowIncomeDialog(true)} className="gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Add Income
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setShowExpenseDialog(true)} className="gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Add Expense
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Balance", value: `₹${s.currentBalance.toLocaleString("en-IN")}`, icon: Wallet, color: s.currentBalance >= 0 ? "text-income" : "text-expense" },
          { label: "This Month Income", value: `₹${s.thisMonthIncome.toLocaleString("en-IN")}`, icon: ArrowUpRight, color: "text-income", sub: `vs ₹${s.lastMonthIncome.toLocaleString("en-IN")} last month` },
          { label: "This Month Expenses", value: `₹${s.thisMonthExpense.toLocaleString("en-IN")}`, icon: ArrowDownRight, color: "text-expense", sub: `vs ₹${s.lastMonthExpense.toLocaleString("en-IN")} last month` },
          { label: "Health Score", value: `${s.healthScore}/100`, icon: Sparkles, color: s.healthScore >= 70 ? "text-income" : s.healthScore >= 40 ? "text-[#fbbf24]" : "text-expense" },
        ].map((kpi, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="glass-card glass-card-hover">
              <CardContent className="pt-5 pb-4 px-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{kpi.label}</span>
                  <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
                <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
                {kpi.sub && <p className="text-xs text-muted-foreground mt-1">{kpi.sub}</p>}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-7">
        <Card className="glass-card lg:col-span-4">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Monthly Trend</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.charts.trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="month" stroke="#666" fontSize={12} />
                <YAxis stroke="#666" fontSize={12} tickFormatter={(v: any) => `₹${(Number(v)/1000).toFixed(0)}k`} />
                <Tooltip contentStyle={{ background: "rgba(30,30,40,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }} />
                <Bar dataKey="income" fill="#34d399" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" fill="#f87171" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-card lg:col-span-3">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Spending by Category</CardTitle></CardHeader>
          <CardContent>
            {data.charts.expenseByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={data.charts.expenseByCategory} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={4} dataKey="value" label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {data.charts.expenseByCategory.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "rgba(30,30,40,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">No expenses this month</div>}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Radar + Recent */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Financial Health Radar</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={data.charts.radar}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis dataKey="subject" stroke="#888" fontSize={11} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#555" fontSize={10} />
                <Radar name="Score" dataKey="value" stroke="#34d399" fill="#34d399" fillOpacity={0.25} />
                <Tooltip contentStyle={{ background: "rgba(30,30,40,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
            <a href="/dashboard/transactions" className="text-xs text-primary hover:underline">View all →</a>
          </CardHeader>
          <CardContent>
            {data.recentTransactions.length > 0 ? (
              <div className="space-y-3">
                {data.recentTransactions.map((tx: any) => (
                  <div key={tx.id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${tx.type === "INCOME" ? "bg-income text-income" : "bg-expense text-expense"}`}>
                        {tx.type === "INCOME" ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{tx.description}</p>
                        <p className="text-xs text-muted-foreground">{tx.category} · {new Date(tx.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
                      </div>
                    </div>
                    <span className={`text-sm font-semibold whitespace-nowrap ${tx.type === "INCOME" ? "text-income" : "text-expense"}`}>
                      {tx.type === "INCOME" ? "+" : "-"}₹{tx.amount.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            ) : <div className="h-40 flex items-center justify-center text-sm text-muted-foreground">No transactions yet</div>}
          </CardContent>
        </Card>
      </div>

      {renderTransactionDialogs()}
    </motion.div>
  );
}
