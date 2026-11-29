import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { getSiteSettings } from "@/lib/queries";
import { resolveSocialLinks } from "@/lib/social-links";
import { SocialIcon } from "@/components/public/social-icon";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: "About",
    description: `About ${settings.siteTitle}`,
  };
}

export default async function AboutPage() {
  const settings = await getSiteSettings();
  const socials = resolveSocialLinks(settings.socialLinks);

  const paragraphs = settings.aboutText
    ? settings.aboutText
        .split(/\n\n+/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="mb-8 text-2xl font-bold tracking-tight">About</h1>

      {paragraphs.length > 0 ? (
        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-4">
          {paragraphs.map((p, i) => (
            <p key={i} className="text-base leading-relaxed text-foreground/90">
              {p}
            </p>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">
          No about text configured yet. Visit{" "}
          <Link href="/admin/settings" className="underline">
            Admin → Settings
          </Link>{" "}
          to add it.
        </p>
      )}

      {(settings.contactEmail || socials.length > 0) && (
        <div className="mt-10 space-y-4">
          {settings.contactEmail && (
            <div>
              <a
                href={`mailto:${settings.contactEmail}`}
                className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <Mail className="h-4 w-4" />
                {settings.contactEmail}
              </a>
            </div>
          )}

          {socials.length > 0 && (
            <ul className="flex gap-4" role="list">
              {socials.map(({ key, href, label }) => (
                <li key={key}>
                  <a
                    href={href}
                    aria-label={label}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <SocialIcon network={key} className="h-5 w-5" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
