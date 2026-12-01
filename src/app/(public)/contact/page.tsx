import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { getSiteSettings } from "@/lib/queries";
import { resolveSocialLinks } from "@/lib/social-links";
import { ContactForm } from "@/components/public/contact-form";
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
  const contactEmail = settings.contactEmail?.trim() || "photobygautham@gmail.com";

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="mb-4 text-2xl font-bold tracking-tight">Get in Touch</h1>
      <p className="mb-8 text-muted-foreground">
        Have a question, print inquiry, or want to work together? Send a message below or
        reach out directly via email.
      </p>

      <div className="mb-10 rounded-xl border border-border/60 bg-card p-6">
        <ContactForm recipientEmail={contactEmail} />
      </div>

      <section className="mb-8" aria-label="Email contact">
        <h2 className="mb-3 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          Direct Email
        </h2>
        <a
          href={`mailto:${contactEmail}`}
          className="inline-flex items-center gap-2 text-sm font-medium hover:underline"
        >
          <Mail className="h-4 w-4 text-muted-foreground" />
          {contactEmail}
        </a>
      </section>

      {socials.length > 0 && (
        <section aria-label="Social links">
          <h2 className="mb-3 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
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
                    <SocialIcon network={key} className="h-4 w-4" />
                  </span>
                  <span className="font-medium">{label}</span>
                  <span className="text-muted-foreground">{display}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
