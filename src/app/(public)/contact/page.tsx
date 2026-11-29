import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { getSiteSettings } from "@/lib/queries";
import { resolveSocialLinks } from "@/lib/social-links";
import { SocialIcon } from "@/components/public/social-icon";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Contact",
    description: "Get in touch.",
  };
}

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const socials = resolveSocialLinks(settings.socialLinks);
  const { contactEmail } = settings;

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <h1 className="mb-4 text-2xl font-bold tracking-tight">Get in Touch</h1>
      <p className="mb-10 text-muted-foreground">
        Have a question or want to work together? Reach out via email or any of the social
        links below.
      </p>

      {contactEmail && (
        <section className="mb-10" aria-label="Email contact">
          <h2 className="mb-3 text-sm font-semibold tracking-widest text-muted-foreground uppercase">
            Email
          </h2>
          <a
            href={`mailto:${contactEmail}`}
            className="inline-flex items-center gap-2 text-base font-medium hover:underline"
          >
            <Mail className="h-5 w-5 text-muted-foreground" />
            {contactEmail}
          </a>
        </section>
      )}

      {socials.length > 0 && (
        <section aria-label="Social links">
          <h2 className="mb-4 text-sm font-semibold tracking-widest text-muted-foreground uppercase">
            Social
          </h2>
          <ul className="space-y-3" role="list">
            {socials.map(({ key, href, label, display }) => (
              <li key={key}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="inline-flex items-center gap-3 text-sm hover:underline"
                >
                  <span className="text-muted-foreground">
                    <SocialIcon network={key} className="h-5 w-5" />
                  </span>
                  <span className="font-medium">{label}</span>
                  <span className="text-muted-foreground">{display}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!contactEmail && socials.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No contact details configured. Add them in Admin → Settings.
        </p>
      )}
    </div>
  );
}
