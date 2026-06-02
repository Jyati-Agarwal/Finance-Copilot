"use client";

import { useEffect, useState, useRef } from "react";
import { format } from "date-fns";
import { Plus, Trash2, Upload, Loader2, Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const INCOME_CATS = ["Salary","Freelancing","Investments","Business","Rental Income","Bonus","Interest","Gift","Other"];
const EXPENSE_CATS = ["Food","Groceries","Restaurants","Transport","Fuel","Shopping","Entertainment","Subscriptions","Healthcare","Education","Rent","Utilities","Internet","Travel","Insurance","Investments","Miscellaneous"];

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [type, setType] = useState("EXPENSE");
  const [uploading, setUploading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("ALL");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [txRes, catRes] = await Promise.all([fetch("/api/transactions"), fetch("/api/categories")]);
      setTransactions(Array.isArray(await txRes.json().then(r => r)) ? await (await fetch("/api/transactions")).json() : []);
      const cats = await catRes.json();
      setCategories(Array.isArray(cats) ? cats : []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  // Re-fetch cleanly
  const refreshData = async () => {
    const [txRes, catRes] = await Promise.all([fetch("/api/transactions"), fetch("/api/categories")]);
    const txs = await txRes.json();
    const cats = await catRes.json();
    setTransactions(Array.isArray(txs) ? txs : []);
    setCategories(Array.isArray(cats) ? cats : []);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this transaction?")) return;
    await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    refreshData();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormLoading(true);
    const fd = new FormData(e.currentTarget);
    const catName = fd.get("categoryName") as string;
    let catId = "";
    const existing = categories.find(c => c.name === catName && c.type === type);
    if (existing) { catId = existing.id; }
    else {
      const res = await fetch("/api/categories", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ name: catName, type }) });
      catId = (await res.json()).id;
    }
    await fetch("/api/transactions", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ amount: fd.get("amount"), description: fd.get("description"), date: fd.get("date") || new Date().toISOString(), type, categoryId: catId }),
    });
    setFormLoading(false);
    setIsDialogOpen(false);
    refreshData();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    const formData = new FormData(); formData.append("file", file);
    try {
      const res = await fetch("/api/upload/statement", { method: "POST", body: formData });
      if (res.ok) { alert("Statement processed!"); refreshData(); }
      else alert("Failed to process statement.");
    } catch { alert("Error uploading."); }
    finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = ""; }
  };

  const handleExportCSV = () => {
    const headers = ["Date,Description,Category,Type,Amount"];
    const csv = transactions.map(tx => `${format(new Date(tx.date),"yyyy-MM-dd")},"${tx.description}",${tx.category?.name||""},${tx.type},${tx.amount}`);
    const blob = new Blob([headers.concat(csv).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `transactions_${format(new Date(),"yyyy-MM-dd")}.csv`; a.click();
  };

  const filtered = transactions.filter(tx => {
    if (filterType !== "ALL" && tx.type !== filterType) return false;
    if (search && !tx.description.toLowerCase().includes(search.toLowerCase()) && !tx.category?.name?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
          <p className="text-muted-foreground text-sm">Manage your income and expenses.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportCSV}><Download className="mr-1.5 h-3.5 w-3.5" /> Export</Button>
          <Input type="file" accept=".csv,.txt" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
          <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-1.5 h-3.5 w-3.5" />} Import CSV
          </Button>
          <Button size="sm" onClick={() => setIsDialogOpen(true)} className="gap-1.5"><Plus className="h-3.5 w-3.5" /> Add Transaction</Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search transactions..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={filterType} onValueChange={(val) => setFilterType(val || "ALL")}>
          <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Types</SelectItem>
            <SelectItem value="INCOME">Income</SelectItem>
            <SelectItem value="EXPENSE">Expense</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="glass-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5">
                <TableHead className="text-xs">Date</TableHead>
                <TableHead className="text-xs">Description</TableHead>
                <TableHead className="text-xs">Category</TableHead>
                <TableHead className="text-xs">Type</TableHead>
                <TableHead className="text-xs text-right">Amount</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-12"><Loader2 className="h-5 w-5 animate-spin mx-auto text-primary" /></TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-12">{search || filterType !== "ALL" ? "No matching transactions." : "No transactions yet. Add one above!"}</TableCell></TableRow>
              ) : filtered.map(tx => (
                <TableRow key={tx.id} className="border-white/5 hover:bg-white/[0.02] transition-colors">
                  <TableCell className="text-xs text-muted-foreground">{format(new Date(tx.date), "MMM d, yyyy")}</TableCell>
                  <TableCell className="text-sm font-medium">{tx.description}</TableCell>
                  <TableCell><span className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-muted-foreground">{tx.category?.name || "—"}</span></TableCell>
                  <TableCell><span className={`text-xs font-medium ${tx.type === "INCOME" ? "text-income" : "text-expense"}`}>{tx.type}</span></TableCell>
                  <TableCell className={`text-right text-sm font-semibold ${tx.type === "INCOME" ? "text-income" : "text-expense"}`}>{tx.type === "INCOME" ? "+" : "-"}₹{tx.amount.toLocaleString("en-IN")}</TableCell>
                  <TableCell><button onClick={() => handleDelete(tx.id)} className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-colors"><Trash2 className="h-3.5 w-3.5" /></button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialog — no nested buttons, no asChild */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Transaction</DialogTitle>
            <DialogDescription>Record income or expense.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2"><Label>Type</Label>
              <div className="flex gap-2">
                {(["EXPENSE","INCOME"] as const).map(t => (
                  <button key={t} type="button" onClick={() => setType(t)}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${type === t ? (t === "INCOME" ? "bg-income text-income ring-1 ring-[#34d399]" : "bg-expense text-expense ring-1 ring-[#f87171]") : "bg-white/5 text-muted-foreground hover:bg-white/10"}`}>
                    {t === "INCOME" ? "Income" : "Expense"}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2"><Label>Category</Label>
              <Select name="categoryName" required><SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>{(type === "INCOME" ? INCOME_CATS : EXPENSE_CATS).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label>Amount (₹)</Label><Input name="amount" type="number" step="0.01" required /></div>
            <div className="space-y-2"><Label>Description</Label><Input name="description" required /></div>
            <div className="space-y-2"><Label>Date</Label><Input name="date" type="date" required defaultValue={new Date().toISOString().split("T")[0]} /></div>
            <Button type="submit" className="w-full" disabled={formLoading}>{formLoading ? "Saving..." : "Save Transaction"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
