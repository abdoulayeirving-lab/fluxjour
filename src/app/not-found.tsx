import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FluxJourLogo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center">
      <FluxJourLogo size="lg" />
      <p className="mt-8 font-num text-sm font-semibold text-emerald-700">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        Page introuvable
      </h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        La page que vous recherchez n&apos;existe pas ou a été déplacée.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
