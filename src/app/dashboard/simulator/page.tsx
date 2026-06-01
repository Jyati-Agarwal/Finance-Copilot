"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button";

export default function SimulatorPage() {
  const [savingsChange, setSavingsChange] = useState(0);
  const [expenseCut, setExpenseCut] = useState(0);
  const [incomeIncrease, setIncomeIncrease] = useState(0);
  const [years, setYears] = useState(5);

  const baseMonthlyIncome = 50000;
  const baseMonthlyExpense = 35000;
  const currentSavings = 150000;

  const generateProjection = () => {
    const data = [];
    const monthlyIncome = baseMonthlyIncome + incomeIncrease;
    const monthlyExpense = baseMonthlyExpense - expenseCut;
    const monthlySavings = (monthlyIncome - monthlyExpense) + savingsChange;

    let projectedBalance = currentSavings;

    for (let i = 0; i <= years; i++) {
      data.push({
        year: `Year ${i}`,
        balance: projectedBalance,
      });
      projectedBalance += monthlySavings * 12;
    }
    return data;
  };

  const chartData = generateProjection();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Financial Simulator</h2>
        <p className="text-muted-foreground">See how small changes affect your long-term wealth.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>What-If Scenarios</CardTitle>
              <CardDescription>Adjust the sliders to simulate the future.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex justify-between">
                  <Label>Increase Monthly Savings</Label>
                  <span className="font-medium text-primary">₹{savingsChange}</span>
                </div>
                <Slider max={20000} step={500} value={[savingsChange]} onValueChange={(val) => setSavingsChange(val[0])} />
              </div>

              <div className="space-y-4">
                <div className="flex justify-between">
                  <Label>Cut Monthly Expenses</Label>
                  <span className="font-medium text-primary">₹{expenseCut}</span>
                </div>
                <Slider max={20000} step={500} value={[expenseCut]} onValueChange={(val) => setExpenseCut(val[0])} />
              </div>

              <div className="space-y-4">
                <div className="flex justify-between">
                  <Label>Salary Increase</Label>
                  <span className="font-medium text-primary">₹{incomeIncrease}</span>
                </div>
                <Slider max={50000} step={1000} value={[incomeIncrease]} onValueChange={(val) => setIncomeIncrease(val[0])} />
              </div>
              
              <div className="space-y-4">
                <div className="flex justify-between">
                  <Label>Projection Timeline</Label>
                  <span className="font-medium text-primary">{years} Years</span>
                </div>
                <Slider max={20} min={1} step={1} value={[years]} onValueChange={(val) => setYears(val[0])} />
              </div>

              <Button className="w-full" onClick={() => { setSavingsChange(0); setExpenseCut(0); setIncomeIncrease(0); setYears(5); }} variant="outline">
                Reset Scenarios
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-8">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Wealth Projection</CardTitle>
              <CardDescription>Estimated balance over {years} years.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis tickFormatter={(val) => `₹${(val/1000).toFixed(0)}k`} />
                    <Tooltip formatter={(value) => [`₹${value}`, "Balance"]} />
                    <Legend />
                    <Line type="monotone" dataKey="balance" stroke="#2563eb" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
