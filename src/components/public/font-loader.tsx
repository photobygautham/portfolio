import type { SiteSettings } from "@/db/schema";

function isStylesheetUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes("fonts.googleapis.com") ||
    lower.includes("use.typekit.net") ||
    lower.endsWith(".css") ||
    lower.includes(".css?")
  );
}

function sanitizeFontName(name: string): string {
  return name.replace(/['"\\;{}<>]/g, "").trim();
}

function sanitizeCssUrl(url: string): string {
  return url.replace(/['"\\()\s]/g, "");
}

export function FontLoader({ settings }: { settings: SiteSettings }) {
  const entries = [
    {
      cssVar: "--font-nav-title",
      name: settings.navTitleFontName,
      url: settings.navTitleFontUrl,
    },
    {
      cssVar: "--font-hero-title",
      name: settings.heroTitleFontName,
      url: settings.heroTitleFontUrl,
    },
  ];

  const stylesheetUrls = new Set<string>();
  const fontFaceRules: string[] = [];
  const rootVars: string[] = [];

  for (const entry of entries) {
    const cleanName = entry.name ? sanitizeFontName(entry.name) : "";
    const cleanUrl = entry.url?.trim() ?? "";

    if (cleanUrl) {
      if (isStylesheetUrl(cleanUrl)) {
        stylesheetUrls.add(cleanUrl);
      } else if (cleanName) {
        fontFaceRules.push(
          `@font-face { font-family: '${cleanName}'; src: url('${sanitizeCssUrl(cleanUrl)}'); font-display: swap; }`
        );
      }
    }

    if (cleanName) {
      rootVars.push(`${entry.cssVar}: '${cleanName}', var(--font-sans);`);
    }
  }

  const cssText = [
    ...fontFaceRules,
    rootVars.length > 0 ? `:root { ${rootVars.join(" ")} }` : "",
  ]
    .filter(Boolean)
    .join("\n");

  if (stylesheetUrls.size === 0 && !cssText) {
    return null;
  }

  return (
    <>
      {Array.from(stylesheetUrls).map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
      {cssText && <style dangerouslySetInnerHTML={{ __html: cssText }} />}
    </>
  );
}
