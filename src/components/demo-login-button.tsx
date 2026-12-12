"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/format";
import { useToast } from "@/components/toast-provider";

interface DemoLoginButtonProps {
  label?: string;
  redirectTo?: string;
  variant?: "primary" | "secondary" | "emerald";
  className?: string;
  showSparkle?: boolean;
}

export function DemoLoginButton({
  label = "Essayer le compte démo",
  redirectTo = "/dashboard",
  variant = "secondary",
  className,
  showSparkle = true,
}: DemoLoginButtonProps) {
  const router = useRouter();
  const { notify } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleDemo() {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Impossible d'ouvrir le compte démo.", "error");
        return;
      }
      notify(
        "Bienvenue Camille ! Deux versements quotidiens sont déjà prêts à retirer.",
        "success"
      );
      router.push(redirectTo);
      router.refresh();
    } catch {
      notify("Erreur réseau lors de la connexion démo.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDemo}
      disabled={loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all disabled:opacity-60",
        variant === "primary" &&
          "bg-slate-900 text-white hover:bg-slate-800 shadow-sm",
        variant === "emerald" &&
          "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
        variant === "secondary" &&
          "border border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50",
        className
      )}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        showSparkle && <Sparkles className="h-4 w-4 text-emerald-500" />
      )}
      <span>{loading ? "Ouverture..." : label}</span>
      {!loading && <ArrowRight className="h-4 w-4" />}
    </button>
  );
}
