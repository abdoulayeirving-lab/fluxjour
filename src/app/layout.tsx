import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/toast-provider";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://fluxjour.vercel.app"),
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png", sizes: "192x192" }],
  },
  title: {
    default: "FluxJour — Simulation d’investissement en FCFA",
    template: "%s | FluxJour",
  },
  description:
    "Découvrez la plateforme de démonstration FluxJour : packs fictifs, rendements simulés et suivi de portefeuille en FCFA. Aucun paiement ni transfert d'argent réel.",
  verification: {
    google: "kSPAtr9zE3MYiqjz15YTw88IeZxYDoW8_bId-CHhi4w",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FluxJour",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${plusJakartaSans.variable} ${jetBrainsMono.variable}`}
    >
      <body className="min-h-dvh bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-emerald-100 selection:text-emerald-900">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
