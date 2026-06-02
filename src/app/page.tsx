import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight, BarChart3, Brain, Shield } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background gradient orbs */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-primary/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-[oklch(0.65_0.18_250)]/10 rounded-full blur-[120px]" />

      <div className="max-w-3xl text-center space-y-8 relative z-10">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-[oklch(0.65_0.18_250)] flex items-center justify-center shadow-lg shadow-primary/20">
            <Sparkles className="w-8 h-8 text-primary-foreground" />
          </div>
        </div>

        <div className="space-y-4">
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight">
            Your money,{" "}
            <span className="gradient-text">intelligently managed.</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            FinanceOS is an AI-powered personal finance copilot. Track income, manage budgets, set savings goals, and get intelligent insights — all in one premium dashboard.
          </p>
        </div>

        <div className="flex justify-center gap-3 pt-2">
          <Link href="/register">
            <Button size="lg" className="gap-2 px-6 h-11 text-sm font-semibold">
              Get Started <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="secondary" className="px-6 h-11 text-sm font-semibold">
              Sign In
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-6 pt-12 max-w-lg mx-auto">
          {[
            { icon: BarChart3, label: "Smart Analytics" },
            { icon: Brain, label: "AI Coach" },
            { icon: Shield, label: "Secure" },
          ].map((f) => (
            <div key={f.label} className="flex flex-col items-center gap-2 text-muted-foreground">
              <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                <f.icon className="w-5 h-5" />
              </div>
              <span className="text-xs font-medium">{f.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
