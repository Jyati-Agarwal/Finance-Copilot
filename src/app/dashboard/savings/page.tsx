"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Plus, Target, PiggyBank, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

export default function SavingsPage() {
  const [goals, setGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [contributeOpen, setContributeOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<any>(null);
  const [formLoading, setFormLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/savings");
      const data = await res.json();
      setGoals(Array.isArray(data) ? data : []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormLoading(true);
    const fd = new FormData(e.currentTarget);
    await fetch("/api/savings", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ name: fd.get("name"), targetAmount: fd.get("targetAmount"), currentAmount: fd.get("currentAmount") || "0", targetDate: fd.get("targetDate") }),
    });
    setFormLoading(false);
    setCreateOpen(false);
    fetchData();
  };

  const handleContribute = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormLoading(true);
    const fd = new FormData(e.currentTarget);
    await fetch("/api/savings", {
      method: "PUT", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ id: selectedGoal.id, addAmount: fd.get("addAmount") }),
    });
    setFormLoading(false);
    setContributeOpen(false);
    fetchData();
  };

  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Savings Goals</h1>
          <p className="text-muted-foreground text-sm">Track progress toward your financial goals.</p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5"><Plus className="w-3.5 h-3.5" /> New Goal</Button>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card className="glass-card"><CardContent className="pt-5 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total Saved</p>
          <p className="text-xl font-bold text-income">₹{totalSaved.toLocaleString("en-IN")}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="pt-5 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total Target</p>
          <p className="text-xl font-bold">₹{totalTarget.toLocaleString("en-IN")}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="pt-5 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Active Goals</p>
          <p className="text-xl font-bold">{goals.length}</p>
        </CardContent></Card>
      </div>

      {goals.length === 0 ? (
        <Card className="glass-card"><CardContent className="py-16 text-center">
          <Target className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">No savings goals yet. Create one to start saving!</p>
        </CardContent></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((g, i) => (
            <motion.div key={g.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="glass-card glass-card-hover">
                <CardContent className="pt-5 pb-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">{g.name}</h3>
                    <span className="text-xs text-muted-foreground">{g.daysLeft}d left</span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>₹{g.currentAmount.toLocaleString("en-IN")}</span>
                    <span>₹{g.targetAmount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-white/5 overflow-hidden">
                    <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${g.progress}%` }} />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-primary font-medium">{g.progress}% complete</span>
                    <span className="text-xs text-muted-foreground">₹{g.monthlyNeeded.toLocaleString("en-IN")}/mo needed</span>
                  </div>
                  <Button size="sm" variant="secondary" className="w-full mt-2" onClick={() => { setSelectedGoal(g); setContributeOpen(true); }}>
                    <PiggyBank className="w-3.5 h-3.5 mr-1.5" /> Add Contribution
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Savings Goal</DialogTitle><DialogDescription>Set a target and start saving.</DialogDescription></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2"><Label>Goal Name</Label><Input name="name" required placeholder="e.g. Emergency Fund, Vacation" /></div>
            <div className="space-y-2"><Label>Target Amount (₹)</Label><Input name="targetAmount" type="number" step="100" required placeholder="100000" /></div>
            <div className="space-y-2"><Label>Current Savings (₹)</Label><Input name="currentAmount" type="number" step="100" defaultValue="0" /></div>
            <div className="space-y-2"><Label>Target Date</Label><Input name="targetDate" type="date" required /></div>
            <Button type="submit" className="w-full" disabled={formLoading}>{formLoading ? "Creating..." : "Create Goal"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={contributeOpen} onOpenChange={setContributeOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Contribution</DialogTitle><DialogDescription>Add savings to "{selectedGoal?.name}"</DialogDescription></DialogHeader>
          <form onSubmit={handleContribute} className="space-y-4">
            <div className="space-y-2"><Label>Amount (₹)</Label><Input name="addAmount" type="number" step="100" required placeholder="5000" /></div>
            <Button type="submit" className="w-full" disabled={formLoading}>{formLoading ? "Saving..." : "Add Contribution"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
