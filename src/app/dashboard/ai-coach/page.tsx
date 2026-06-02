"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import ReactMarkdown from "react-markdown";
import { motion } from "framer-motion";

type Message = { role: "user" | "ai"; content: string };

const SUGGESTIONS = [
  "What am I overspending on?",
  "How can I save ₹5000 more?",
  "Can I afford a laptop?",
  "Analyze my spending habits",
  "How is my financial health?",
  "When will I reach my savings goal?",
];

export default function AICoachPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "ai", content: "Hello! I'm your **AI Financial Coach**. I have full access to your income, expenses, budgets, savings goals, and subscriptions.\n\nAsk me anything — I'll give you personalized advice with real numbers. Try the suggestions below!" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (text?: string) => {
    const msg = text || input.trim();
    if (!msg) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: msg }]);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: msg }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "ai", content: data.reply || "Sorry, I couldn't generate a response." }]);
    } catch {
      setMessages((prev) => [...prev, { role: "ai", content: "Error communicating with the AI service." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="h-[calc(100vh-140px)] lg:h-[calc(100vh-80px)] flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Financial Coach</h1>
        <p className="text-muted-foreground text-sm">Get personalized advice powered by your real financial data.</p>
      </div>

      <Card className="glass-card flex-1 flex flex-col overflow-hidden">
        <CardHeader className="border-b border-white/5 py-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-primary to-[oklch(0.65_0.18_250)] flex items-center justify-center">
              <Sparkles className="w-3 h-3 text-primary-foreground" />
            </div>
            FinanceOS AI Coach
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4 max-w-3xl mx-auto">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                  <div className={`w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center ${msg.role === "ai" ? "bg-gradient-to-br from-primary/30 to-[oklch(0.65_0.18_250)]/30" : "bg-white/10"}`}>
                    {msg.role === "ai" ? <Bot className="w-3.5 h-3.5 text-primary" /> : <User className="w-3.5 h-3.5" />}
                  </div>
                  <div className={`rounded-2xl px-4 py-3 max-w-[85%] ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-white/5 border border-white/5"}`}>
                    {msg.role === "ai" ? (
                      <div className="prose prose-sm prose-invert max-w-none [&_p]:my-1 [&_ul]:my-1 [&_li]:my-0.5 [&_strong]:text-primary">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="text-sm">{msg.content}</p>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex gap-3">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary/30 to-[oklch(0.65_0.18_250)]/30 flex items-center justify-center">
                    <Bot className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <div className="rounded-2xl px-4 py-3 bg-white/5 border border-white/5">
                    <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                      <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                      <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={scrollRef} />
            </div>
          </ScrollArea>

          {/* Suggestion chips */}
          {messages.length <= 2 && (
            <div className="px-4 pb-2 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => handleSend(s)}
                  className="text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/5 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-all">
                  {s}
                </button>
              ))}
            </div>
          )}

          <div className="p-4 border-t border-white/5">
            <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2 max-w-3xl mx-auto">
              <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about your finances..." disabled={loading} className="flex-1" />
              <Button type="submit" disabled={loading || !input.trim()} size="icon"><Send className="h-4 w-4" /></Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
