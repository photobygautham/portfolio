import { Mail } from "lucide-react";
import type { SiteSettings } from "@/db/schema";
import { resolveSocialLinks } from "@/lib/social-links";
import { CopyrightYear } from "@/components/public/copyright-year";
import { SocialIcon } from "@/components/public/social-icon";

export function PublicFooter({ settings }: { settings: SiteSettings }) {
  const { siteTitle, contactEmail, socialLinks } = settings;
  const socials = resolveSocialLinks(socialLinks);

  return (
    <footer className="mt-16 border-t border-border/50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <CopyrightYear siteTitle={siteTitle} />
          {(socials.length > 0 || contactEmail) && (
            <ul className="flex items-center gap-4" role="list">
              {socials.map(({ key, href, label }) => (
                <li key={key}>
                  <a
                    href={href}
                    aria-label={label}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <SocialIcon network={key} className="h-4 w-4" />
                  </a>
                </li>
              ))}
              {contactEmail && (
                <li>
                  <a
                    href={`mailto:${contactEmail}`}
                    aria-label="Email"
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Mail className="h-4 w-4" />
                  </a>
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
    </footer>
  );
}
