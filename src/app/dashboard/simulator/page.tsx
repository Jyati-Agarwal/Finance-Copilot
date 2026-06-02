"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";
import { Button } from "@/components/ui/button";
import { Loader2, TrendingUp, Target, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export default function SimulatorPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [savingsChange, setSavingsChange] = useState(0);
  const [expenseCut, setExpenseCut] = useState(0);
  const [incomeIncrease, setIncomeIncrease] = useState(0);
  const [years, setYears] = useState(5);

  useEffect(() => {
    fetch("/api/analytics").then(r => r.json()).then(d => { setAnalytics(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  const s = analytics?.summary || {};
  const baseIncome = s.thisMonthIncome || 50000;
  const baseExpense = s.thisMonthExpense || 35000;
  const currentBalance = s.currentBalance || 0;

  const monthlyIncome = baseIncome + incomeIncrease;
  const monthlyExpense = Math.max(0, baseExpense - expenseCut);
  const monthlySavings = (monthlyIncome - monthlyExpense) + savingsChange;

  const baselineSavings = baseIncome - baseExpense;
  const additionalSavings = monthlySavings - baselineSavings;

  const generateProjection = () => {
    const data = [];
    let current = currentBalance;
    let baseline = currentBalance;
    for (let i = 0; i <= years; i++) {
      data.push({ year: `Year ${i}`, projected: Math.round(current), baseline: Math.round(baseline) });
      current += monthlySavings * 12;
      baseline += baselineSavings * 12;
    }
    return data;
  };

  const chartData = generateProjection();
  const projectedNetWorth = chartData[chartData.length - 1]?.projected || 0;
  const baselineNetWorth = chartData[chartData.length - 1]?.baseline || 0;
  const improvement = projectedNetWorth - baselineNetWorth;

  const newHealthScore = Math.min(100, Math.round((s.healthScore || 50) + (additionalSavings > 0 ? Math.min(20, additionalSavings / 1000) : Math.max(-20, additionalSavings / 500))));

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Financial Simulator</h1>
        <p className="text-muted-foreground text-sm">See how small changes affect your long-term wealth. Uses your real data.</p>
      </div>

      {/* Impact Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card className="glass-card"><CardContent className="pt-5 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Monthly Savings</p>
          <p className={`text-lg font-bold ${monthlySavings >= 0 ? "text-income" : "text-expense"}`}>₹{monthlySavings.toLocaleString("en-IN")}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="pt-5 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{years}Y Net Worth</p>
          <p className="text-lg font-bold text-income">₹{projectedNetWorth.toLocaleString("en-IN")}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="pt-5 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Improvement</p>
          <p className={`text-lg font-bold ${improvement >= 0 ? "text-income" : "text-expense"}`}>{improvement >= 0 ? "+" : ""}₹{improvement.toLocaleString("en-IN")}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="pt-5 pb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Health Score</p>
          <p className={`text-lg font-bold ${newHealthScore >= 70 ? "text-income" : newHealthScore >= 40 ? "text-[#fbbf24]" : "text-expense"}`}>{newHealthScore}/100</p>
        </CardContent></Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="glass-card">
            <CardHeader className="pb-2"><CardTitle className="text-sm">What-If Scenarios</CardTitle><CardDescription className="text-xs">Adjust sliders to simulate changes.</CardDescription></CardHeader>
            <CardContent className="space-y-6">
              {[
                { label: "Extra Monthly Savings", value: savingsChange, set: setSavingsChange, max: 20000, step: 500, fmt: (v: number) => `+₹${v}` },
                { label: "Monthly Expense Cuts", value: expenseCut, set: setExpenseCut, max: 20000, step: 500, fmt: (v: number) => `-₹${v}` },
                { label: "Salary Increase", value: incomeIncrease, set: setIncomeIncrease, max: 50000, step: 1000, fmt: (v: number) => `+₹${v}` },
                { label: "Projection Years", value: years, set: setYears, max: 20, step: 1, min: 1, fmt: (v: number) => `${v} years` },
              ].map((s) => (
                <div key={s.label} className="space-y-3">
                  <div className="flex justify-between"><Label className="text-xs">{s.label}</Label><span className="text-xs font-medium text-primary">{s.fmt(s.value)}</span></div>
                  <Slider min={s.min || 0} max={s.max} step={s.step} value={[s.value]} onValueChange={(v) => s.set(Array.isArray(v) ? v[0] : v)} />
                </div>
              ))}
              <Button className="w-full" variant="secondary" size="sm" onClick={() => { setSavingsChange(0); setExpenseCut(0); setIncomeIncrease(0); setYears(5); }}>Reset</Button>
            </CardContent>
          </Card>
        </div>

        {/* Chart */}
        <div className="lg:col-span-8">
          <Card className="glass-card h-full">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Wealth Projection</CardTitle></CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="projGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#34d399" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="year" stroke="#666" fontSize={12} />
                    <YAxis stroke="#666" fontSize={12} tickFormatter={(v: any) => `₹${(Number(v) / 100000).toFixed(1)}L`} />
                    <Tooltip contentStyle={{ background: "rgba(30,30,40,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }} formatter={(v: any) => [`₹${Number(v).toLocaleString("en-IN")}`, ""]} />
                    <Area type="monotone" dataKey="baseline" stroke="#555" strokeWidth={1} strokeDasharray="5 5" fill="none" name="Current Path" />
                    <Area type="monotone" dataKey="projected" stroke="#34d399" strokeWidth={2.5} fill="url(#projGrad)" name="Projected" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
