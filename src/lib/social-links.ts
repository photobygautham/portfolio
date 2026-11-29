import type { SocialLinks } from "@/db/schema";

export interface ResolvedSocialLink {
  key: keyof SocialLinks;
  href: string;
  label: string;
  display: string;
}

const SOCIAL_META: Array<{
  key: keyof SocialLinks;
  label: string;
  baseUrl?: string;
}> = [
  { key: "instagram", label: "Instagram", baseUrl: "https://instagram.com/" },
  { key: "github", label: "GitHub", baseUrl: "https://github.com/" },
  { key: "x", label: "X", baseUrl: "https://x.com/" },
  { key: "threads", label: "Threads", baseUrl: "https://threads.net/" },
  { key: "flickr", label: "Flickr", baseUrl: "https://flickr.com/people/" },
  { key: "website", label: "Website" },
];

function formatDisplay(url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/+$/, "");
    return path && path !== "/" ? `${parsed.hostname}${path}` : parsed.hostname;
  } catch {
    return url;
  }
}

export function resolveSocialLinks(
  links: SocialLinks | null | undefined
): ResolvedSocialLink[] {
  if (!links) return [];

  const resolved: ResolvedSocialLink[] = [];

  for (const { key, label, baseUrl } of SOCIAL_META) {
    const raw = links[key]?.trim();
    if (!raw) continue;

    let href: string;
    if (/^https?:\/\//i.test(raw)) {
      href = raw;
    } else if (baseUrl) {
      href = `${baseUrl}${raw.replace(/^@/, "")}`;
    } else {
      href = `https://${raw}`;
    }

    resolved.push({
      key,
      href,
      label,
      display: formatDisplay(href),
    });
  }

  return resolved;
}

