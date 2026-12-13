import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FluxJour — Investissement Quotidien FCFA",
    short_name: "FluxJour",
    description:
      "Packs d'investissement D1 à D10 en FCFA (TikTok, Snapchat, WhatsApp, Facebook, Instagram, X, YouTube, Chrome, Google, Amazon) avec retrait quotidien.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F8FAFC",
    theme_color: "#0F172A",
    lang: "fr",
    icons: [
      {
        src: "/favicon.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
