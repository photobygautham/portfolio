import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/queries";
import { FontLoader } from "@/components/public/font-loader";
import { PublicFooter } from "@/components/public/footer";
import { PublicNav } from "@/components/public/nav";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const browserTitle = settings.tabTitle?.trim() || settings.siteTitle;

  return {
    title: {
      default: browserTitle,
      template: `%s | ${browserTitle}`,
    },
    description: settings.tagline,
    icons: settings.faviconUrl
      ? {
          icon: settings.faviconUrl,
          apple: settings.faviconUrl,
        }
      : undefined,
    openGraph: {
      siteName: browserTitle,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
    },
  };
}

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();

  return (
    <>
      <FontLoader settings={settings} />
      <PublicNav
        navTitle={settings.navTitle ?? settings.siteTitle}
        logoUrl={settings.logoUrl ?? null}
        fallbackTitle={settings.siteTitle}
      />
      <main className="flex-1">{children}</main>
      <PublicFooter settings={settings} />
    </>
  );
}
