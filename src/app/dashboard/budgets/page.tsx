"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Wallet, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";

const BUDGET_CATEGORIES = ["Food","Groceries","Restaurants","Transport","Fuel","Shopping","Entertainment","Subscriptions","Healthcare","Education","Rent","Utilities","Internet","Travel","Insurance","Investments","Miscellaneous"];

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [bRes, cRes] = await Promise.all([fetch("/api/budgets"), fetch("/api/categories")]);
      const b = await bRes.json();
      const c = await cRes.json();
      setBudgets(Array.isArray(b) ? b : []);
      setCategories(Array.isArray(c) ? c : []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormLoading(true);
    const fd = new FormData(e.currentTarget);
    const catName = fd.get("categoryName") as string;
    let catId = "";
    const existing = categories.find(c => c.name === catName && c.type === "EXPENSE");
    if (existing) { catId = existing.id; }
    else {
      const res = await fetch("/api/categories", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ name: catName, type: "EXPENSE" }) });
      catId = (await res.json()).id;
    }
    await fetch("/api/budgets", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ amount: fd.get("amount"), categoryId: catId, period: "monthly" }),
    });
    setFormLoading(false);
    setDialogOpen(false);
    fetchData();
  };

  const totalBudget = budgets.reduce((s, b) => s + b.amount, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const overallPercent = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Budgets</h1>
          <p className="text-muted-foreground text-sm">Track monthly spending limits by category.</p>
        </div>
        <Button size="sm" onClick={() => setDialogOpen(true)} className="gap-1.5"><Plus className="w-3.5 h-3.5" /> Create Budget</Button>
      </div>

      {/* Summary */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card className="glass-card"><CardContent className="pt-5 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total Budget</p>
          <p className="text-xl font-bold">₹{totalBudget.toLocaleString("en-IN")}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="pt-5 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total Spent</p>
          <p className={`text-xl font-bold ${totalSpent > totalBudget ? "text-expense" : "text-income"}`}>₹{totalSpent.toLocaleString("en-IN")}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="pt-5 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Budget Health</p>
          <p className={`text-xl font-bold ${overallPercent > 100 ? "text-expense" : overallPercent > 80 ? "text-[#fbbf24]" : "text-income"}`}>{overallPercent}% used</p>
        </CardContent></Card>
      </div>

      {/* Budget Cards */}
      {budgets.length === 0 ? (
        <Card className="glass-card"><CardContent className="py-16 text-center">
          <Wallet className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">No budgets yet. Create one to start tracking spending limits.</p>
        </CardContent></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {budgets.map((b, i) => {
            const pct = b.percentUsed;
            const color = pct > 100 ? "#f87171" : pct > 80 ? "#fbbf24" : "#34d399";
            return (
              <motion.div key={b.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="glass-card glass-card-hover">
                  <CardContent className="pt-5 pb-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium text-sm">{b.category?.name || "Budget"}</h3>
                      {pct >= 100 && <AlertTriangle className="w-4 h-4 text-expense" />}
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>₹{b.spent.toLocaleString("en-IN")} spent</span>
                      <span>₹{b.amount.toLocaleString("en-IN")} budget</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, pct)}%`, backgroundColor: color }} />
                    </div>
                    <div className="flex justify-between text-xs">
                      <span style={{ color }}>{pct}% used</span>
                      <span className="text-muted-foreground">₹{Math.max(0, b.remaining).toLocaleString("en-IN")} left</span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Budget</DialogTitle><DialogDescription>Set a monthly spending limit for a category.</DialogDescription></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2"><Label>Category</Label>
              <Select name="categoryName" required><SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>{BUDGET_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label>Monthly Limit (₹)</Label><Input name="amount" type="number" step="100" required placeholder="5000" /></div>
            <Button type="submit" className="w-full" disabled={formLoading}>{formLoading ? "Saving..." : "Create Budget"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
