import type { MetadataRoute } from "next";
import { LEARNING_ARTICLES } from "@/lib/learning";

const siteUrl = "https://fluxjour.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const publicPages = ["/", "/plans", "/apprentissage"];

  return [
    ...publicPages.map((path) => ({
      url: `${siteUrl}${path}`,
    })),
    ...LEARNING_ARTICLES.map((article) => ({
      url: `${siteUrl}/apprentissage/${article.slug}`,
    })),
  ];
}
