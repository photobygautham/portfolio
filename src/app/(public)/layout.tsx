import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/queries";
import { PublicNav } from "@/components/public/nav";
import { PublicFooter } from "@/components/public/footer";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: {
      default: settings.siteTitle,
      template: `%s | ${settings.siteTitle}`,
    },
    description: settings.tagline,
    openGraph: {
      siteName: settings.siteTitle,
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
      <PublicNav siteTitle={settings.siteTitle} />
      <main className="flex-1">{children}</main>
      <PublicFooter settings={settings} />
    </>
  );
}
