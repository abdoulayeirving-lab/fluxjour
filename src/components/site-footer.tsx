import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { FluxJourLogo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-slate-200 bg-white pb-20 md:mt-16 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2.5 max-w-md">
            <FluxJourLogo size="sm" />
            <p className="text-sm leading-relaxed text-slate-500">
              Plateforme moderne d&apos;investissement à liquidité quotidienne.
              Suivez vos rendements chaque 24 heures et retirez librement vos
              gains comme votre capital.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-slate-600">
            <Link href="/" className="hover:text-slate-900 transition-colors">
              Accueil
            </Link>
            <Link href="/plans" className="hover:text-slate-900 transition-colors">
              Plans
            </Link>
            <Link
              href="/dashboard"
              className="hover:text-slate-900 transition-colors"
            >
              Tableau de bord
            </Link>
            <Link href="/wallet" className="hover:text-slate-900 transition-colors">
              Portefeuille
            </Link>
            <Link
              href="/history"
              className="hover:text-slate-900 transition-colors"
            >
              Historique
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2 text-xs text-slate-500">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Environnement de démonstration simulé : les packs thématiques
              (TikTok, Instagram, YouTube, Chrome, Google, Amazon, etc.), dépôts,
              rendements journaliers et retraits en FCFA sont simulés dans
              PostgreSQL sans affiliation officielle ni transfert d&apos;argent
              réel.
            </span>
          </div>
          <p className="shrink-0 text-xs text-slate-400">
            © {new Date().getFullYear()} FluxJour. Tous droits réservés.
          </p>
        </div>
      </div>
    </footer>
  );
}
