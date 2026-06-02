"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, CreditCard, Trash2 } from "lucide-react";
import { motion } from "framer-motion";

export default function SubscriptionsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try { const res = await fetch("/api/subscriptions"); setData(await res.json()); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormLoading(true);
    const fd = new FormData(e.currentTarget);
    await fetch("/api/subscriptions", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ name: fd.get("name"), cost: fd.get("cost"), billingCycle: fd.get("billingCycle") || "monthly" }),
    });
    setFormLoading(false);
    setDialogOpen(false);
    fetchData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remove this subscription?")) return;
    await fetch(`/api/subscriptions?id=${id}`, { method: "DELETE" });
    fetchData();
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  const subs = data?.subscriptions || [];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Subscriptions</h1>
          <p className="text-muted-foreground text-sm">Track recurring payments and subscriptions.</p>
        </div>
        <Button size="sm" onClick={() => setDialogOpen(true)} className="gap-1.5"><Plus className="w-3.5 h-3.5" /> Add Subscription</Button>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
        <Card className="glass-card"><CardContent className="pt-5 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Monthly Cost</p>
          <p className="text-xl font-bold text-expense">₹{(data?.monthlyCost || 0).toLocaleString("en-IN")}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="pt-5 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Annual Cost</p>
          <p className="text-xl font-bold text-expense">₹{(data?.annualCost || 0).toLocaleString("en-IN")}</p>
        </CardContent></Card>
      </div>

      {subs.length === 0 ? (
        <Card className="glass-card"><CardContent className="py-16 text-center">
          <CreditCard className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">No subscriptions tracked. Add Netflix, Spotify, etc.</p>
        </CardContent></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subs.map((sub: any, i: number) => (
            <motion.div key={sub.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className="glass-card glass-card-hover">
                <CardContent className="pt-5 pb-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">{sub.name}</h3>
                    <p className="text-sm text-muted-foreground">₹{sub.cost.toLocaleString("en-IN")} / {sub.billingCycle}</p>
                  </div>
                  <button onClick={() => handleDelete(sub.id)} className="p-2 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Subscription</DialogTitle><DialogDescription>Track a recurring payment.</DialogDescription></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2"><Label>Name</Label><Input name="name" required placeholder="Netflix, Spotify, etc." /></div>
            <div className="space-y-2"><Label>Cost (₹)</Label><Input name="cost" type="number" step="1" required placeholder="199" /></div>
            <div className="space-y-2"><Label>Billing Cycle</Label>
              <Select name="billingCycle" defaultValue="monthly"><SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="monthly">Monthly</SelectItem><SelectItem value="yearly">Yearly</SelectItem></SelectContent></Select></div>
            <Button type="submit" className="w-full" disabled={formLoading}>{formLoading ? "Adding..." : "Add Subscription"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
