import { cn } from "@/lib/format";

export type PlatformCategory = "social" | "media" | "tech";

export interface PlatformMeta {
  code: string;
  shortName: string;
  category: PlatformCategory;
  categoryLabel: string;
  sector: string;
}

export const PLATFORM_META: Record<string, PlatformMeta> = {
  tiktok: {
    code: "D1",
    shortName: "TikTok",
    category: "social",
    categoryLabel: "Réseau social",
    sector: "Vidéos courtes & créateurs",
  },
  snapchat: {
    code: "D2",
    shortName: "Snapchat",
    category: "social",
    categoryLabel: "Réseau social",
    sector: "Stories & réalité augmentée",
  },
  whatsapp: {
    code: "D3",
    shortName: "WhatsApp",
    category: "social",
    categoryLabel: "Réseau social",
    sector: "Messagerie & commerce mobile",
  },
  facebook: {
    code: "D4",
    shortName: "Facebook",
    category: "social",
    categoryLabel: "Réseau social",
    sector: "Réseau mondial & Meta Ads",
  },
  instagram: {
    code: "D5",
    shortName: "Instagram",
    category: "social",
    categoryLabel: "Réseau social",
    sector: "Reels, marques & social ads",
  },
  x: {
    code: "D6",
    shortName: "X",
    category: "social",
    categoryLabel: "Réseau social",
    sector: "Actualités temps réel & abonnements",
  },
  youtube: {
    code: "D7",
    shortName: "YouTube",
    category: "media",
    categoryLabel: "Web & Vidéo",
    sector: "Streaming vidéo & régie Ads",
  },
  chrome: {
    code: "D8",
    shortName: "Chrome",
    category: "media",
    categoryLabel: "Web & Vidéo",
    sector: "Navigateur web n°1 mondial",
  },
  google: {
    code: "D9",
    shortName: "Google",
    category: "tech",
    categoryLabel: "Géant Tech",
    sector: "Recherche, Cloud & Intelligence IA",
  },
  amazon: {
    code: "D10",
    shortName: "Amazon",
    category: "tech",
    categoryLabel: "Géant Tech",
    sector: "E-commerce mondial & AWS",
  },
};

export function getPlatformMeta(slug: string, fallbackName = "Plan"): PlatformMeta {
  return (
    PLATFORM_META[slug] ?? {
      code: "D",
      shortName: fallbackName.split(" ")[0],
      category: "tech",
      categoryLabel: "Numérique",
      sector: "Actif numérique",
    }
  );
}

interface PlatformBadgeProps {
  slug: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  xs: "h-5 w-5 rounded-md",
  sm: "h-7 w-7 rounded-lg",
  md: "h-10 w-10 rounded-xl",
  lg: "h-11 w-11 rounded-xl",
};

const ICON_MAP = {
  xs: "h-3 w-3",
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
};

export function PlatformBadge({
  slug,
  size = "md",
  className,
}: PlatformBadgeProps) {
  const box = SIZE_MAP[size];
  const icon = ICON_MAP[size];
  const meta = getPlatformMeta(slug, "Pack");

  switch (slug) {
    case "tiktok":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center bg-[#0F172A] shadow-xs",
            box,
            className
          )}
        >
          <svg viewBox="0 0 24 24" className={icon} fill="none">
            <path
              d="M14.8 4.2v9.4a3.2 3.2 0 1 1-2.3-3.07V7.9a5.8 5.8 0 1 0 4.9 5.7V8.7a6.1 6.1 0 0 0 3.4 1.05V7.2a3.7 3.7 0 0 1-3.4-3h-2.6Z"
              fill="#25F4EE"
              transform="translate(-0.7 -0.5)"
            />
            <path
              d="M14.8 4.2v9.4a3.2 3.2 0 1 1-2.3-3.07V7.9a5.8 5.8 0 1 0 4.9 5.7V8.7a6.1 6.1 0 0 0 3.4 1.05V7.2a3.7 3.7 0 0 1-3.4-3h-2.6Z"
              fill="#FE2C55"
              transform="translate(0.7 0.5)"
            />
            <path
              d="M14.8 4.2v9.4a3.2 3.2 0 1 1-2.3-3.07V7.9a5.8 5.8 0 1 0 4.9 5.7V8.7a6.1 6.1 0 0 0 3.4 1.05V7.2a3.7 3.7 0 0 1-3.4-3h-2.6Z"
              fill="#FFFFFF"
            />
          </svg>
        </span>
      );

    case "snapchat":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center bg-[#FFFC00] border border-amber-300/70 shadow-xs",
            box,
            className
          )}
        >
          <svg viewBox="0 0 24 24" className={icon} fill="none">
            <path
              d="M12 4.5c-2.6 0-4.4 1.9-4.4 4.7v1.1c-.4.1-.9-.1-1.3.2-.4.3-.3.9.2 1.1.5.2 1 .4.9.9-.2.9-1.2 2-2.4 2.3-.4.1-.5.5-.2.8.6.4 1.4.6 2.2.7.2.1.3.7.6.9.4.2 1.1 0 1.8.2.8.2 1.6.9 2.6.9s1.8-.7 2.6-.9c.7-.2 1.4 0 1.8-.2.3-.2.4-.8.6-.9.8-.1 1.6-.3 2.2-.7.3-.3.2-.7-.2-.8-1.2-.3-2.2-1.4-2.4-2.3-.1-.5.4-.7.9-.9.5-.2.6-.8.2-1.1-.4-.3-.9-.1-1.3-.2V9.2c0-2.8-1.8-4.7-4.4-4.7Z"
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      );

    case "whatsapp":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center bg-[#25D366] shadow-xs",
            box,
            className
          )}
        >
          <svg viewBox="0 0 24 24" className={icon} fill="none">
            <path
              d="M12 4.3A7.6 7.6 0 0 0 5.4 15.7l-1 3.7 3.8-1A7.6 7.6 0 1 0 12 4.3Z"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M9.6 9.3c-.2-.4-.5-.4-.8-.4-.2 0-.6.1-.8.4-.3.3-1 1-1 2.3s1 2.7 1.2 2.9c.1.2 2 3.1 4.9 4.2 2.4.9 2.9.8 3.4.7.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.4l-1.8-.9c-.2-.1-.4-.1-.6.2l-.7.9c-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-.9-.8-1.6-1.9-1.7-2.2-.2-.3 0-.5.1-.6l.6-.7c.1-.2.2-.4.1-.6l-.8-1.9Z"
              fill="#FFFFFF"
              transform="scale(0.84) translate(2.2 1.8)"
            />
          </svg>
        </span>
      );

    case "facebook":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center bg-[#1877F2] shadow-xs",
            box,
            className
          )}
        >
          <svg viewBox="0 0 24 24" className={icon} fill="none">
            <path
              d="M13.7 20.5v-7.6h2.6l.4-3h-3V8c0-.9.3-1.5 1.5-1.5h1.6V3.8c-.3 0-1.2-.1-2.4-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.5v7.6h3.2Z"
              fill="#FFFFFF"
            />
          </svg>
        </span>
      );

    case "instagram":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] shadow-xs",
            box,
            className
          )}
        >
          <svg viewBox="0 0 24 24" className={icon} fill="none">
            <rect
              x="4.2"
              y="4.2"
              width="15.6"
              height="15.6"
              rx="4.6"
              stroke="#FFFFFF"
              strokeWidth="2.1"
            />
            <circle cx="12" cy="12" r="3.6" stroke="#FFFFFF" strokeWidth="2.1" />
            <circle cx="16.4" cy="7.6" r="1.15" fill="#FFFFFF" />
          </svg>
        </span>
      );

    case "x":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center bg-[#0F172A] shadow-xs",
            box,
            className
          )}
        >
          <svg viewBox="0 0 24 24" className={icon} fill="none">
            <path
              d="M17.5 4.5h2.6l-5.7 6.5 6.7 8.5h-5.2l-4.1-5.3-4.6 5.3H4.6l6.1-6.9L4.3 4.5h5.3l3.7 4.9 4.2-4.9Zm-.9 13.5h1.4L8.5 5.9H7l9.6 12.1Z"
              fill="#FFFFFF"
            />
          </svg>
        </span>
      );

    case "youtube":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center bg-[#FF0000] shadow-xs",
            box,
            className
          )}
        >
          <svg viewBox="0 0 24 24" className={icon} fill="none">
            <path d="M9.6 7.8 17 12l-7.4 4.2V7.8Z" fill="#FFFFFF" />
          </svg>
        </span>
      );

    case "chrome":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center border border-slate-200 bg-white shadow-xs",
            box,
            className
          )}
        >
          <svg viewBox="0 0 24 24" className={icon} fill="none">
            <circle cx="12" cy="12" r="9.5" fill="#FBBC05" />
            <path
              d="M3.77 7.25A9.5 9.5 0 0 1 20.66 8.5H12a3.5 3.5 0 0 0-3.03 1.75L3.77 7.25Z"
              fill="#EA4335"
            />
            <path
              d="M12 21.5a9.5 9.5 0 0 1-8.23-14.25l5.2 9A3.5 3.5 0 0 0 12 15.5l-2.6 5.63c.84.24 1.7.37 2.6.37Z"
              fill="#34A853"
            />
            <path
              d="M3.77 7.25A9.5 9.5 0 0 0 12 21.5l3.03-5.25A3.5 3.5 0 0 1 8.97 13.75L3.77 7.25Z"
              fill="#34A853"
            />
            <circle cx="12" cy="12" r="4.4" fill="#FFFFFF" />
            <circle cx="12" cy="12" r="3.3" fill="#1A73E8" />
          </svg>
        </span>
      );

    case "google":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center border border-slate-200 bg-white shadow-xs",
            box,
            className
          )}
        >
          <svg viewBox="0 0 24 24" className={icon} fill="none">
            <path
              d="M21.1 12.2c0-.7-.1-1.3-.2-1.9H12v3.7h5.1c-.2 1.2-.9 2.2-1.9 2.9v2.4h3.1c1.8-1.7 2.8-4.1 2.8-7.1Z"
              fill="#4285F4"
            />
            <path
              d="M12 21.5c2.6 0 4.7-.8 6.3-2.2l-3.1-2.4c-.9.6-2 .9-3.2.9-2.5 0-4.6-1.7-5.3-3.9H3.5v2.5A9.5 9.5 0 0 0 12 21.5Z"
              fill="#34A853"
            />
            <path
              d="M6.7 13.9a5.7 5.7 0 0 1 0-3.8V7.6H3.5a9.5 9.5 0 0 0 0 8.8l3.2-2.5Z"
              fill="#FBBC05"
            />
            <path
              d="M12 6.2c1.4 0 2.6.5 3.6 1.4l2.7-2.7A9.4 9.4 0 0 0 12 2.5a9.5 9.5 0 0 0-8.5 5.1l3.2 2.5c.7-2.2 2.8-3.9 5.3-3.9Z"
              fill="#EA4335"
            />
          </svg>
        </span>
      );

    case "amazon":
      return (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center bg-[#131921] shadow-xs",
            box,
            className
          )}
        >
          <svg viewBox="0 0 24 24" className={icon} fill="none">
            <path
              d="M15.1 13.7c-.2.2-.3.5-.1.8.2.3.5.7.8 1 .1.1.1.3 0 .4l-1.5 1.1c-.1.1-.3.1-.4 0-.6-.5-1-1-1.3-1.6-1.1 1-2.2 1.4-3.5 1.4-1.7 0-3-1-3-2.9 0-2.1 1.6-3.4 4.2-3.4.6 0 1.3.1 2 .2V9.9c0-1.2-.6-1.8-1.8-1.8-.9 0-1.6.4-1.9 1.1-.1.2-.2.3-.4.2l-1.9-.3c-.2-.1-.3-.2-.3-.4.5-1.8 2.1-2.9 4.5-2.9 2.7 0 4.4 1.3 4.4 3.9v3.2c0 .4.1.6.2.8Zm-2.8-1.4c-.5-.1-1-.1-1.4-.1-1.2 0-1.9.5-1.9 1.4 0 .8.5 1.2 1.2 1.2 1 0 1.8-.6 2.1-1.6v-.9Z"
              fill="#FFFFFF"
              transform="translate(0 -1.2)"
            />
            <path
              d="M4.8 16.9c2.2 1.6 4.9 2.4 7.7 2.4 2.1 0 4.3-.5 6.1-1.5.3-.2.6.2.3.5-1.8 1.5-4.3 2.3-6.8 2.3-2.9 0-5.6-1.1-7.6-3-.2-.2 0-.9.3-.7Z"
              fill="#FF9900"
            />
            <path
              d="M17.2 16.3c1.1-.1 2.2-.1 2.5.2.2.3-.1 1.4-.5 2.4-.1.2-.3.2-.2 0 .2-.6.4-1.5.2-1.8-.2-.3-1.1-.3-2-.2-.2 0-.2-.5 0-.6Z"
              fill="#FF9900"
            />
          </svg>
        </span>
      );

    default:
      return (
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center bg-slate-900 font-bold text-white text-xs",
            box,
            className
          )}
        >
          {slug.slice(0, 1).toUpperCase()}
        </span>
      );
  }
}
