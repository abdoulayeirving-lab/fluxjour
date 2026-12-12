import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin/",
        "/dashboard/",
        "/badges/",
        "/history/",
        "/investments/",
        "/referrals/",
        "/wallet/",
        "/weekly-report/",
        "/withdrawals/",
        "/api/",
      ],
    },
    sitemap: "https://fluxjour.vercel.app/sitemap.xml",
  };
}
