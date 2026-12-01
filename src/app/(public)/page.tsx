import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { buildCloudinaryUrl } from "@/lib/cloudinary-url";
import {
  getFeaturedPhotos,
  getHeroPhotos,
  getPublishedAlbums,
  getSiteSettings,
} from "@/lib/queries";
import { resolveSocialLinks } from "@/lib/social-links";
import { ContactForm } from "@/components/public/contact-form";
import { FeaturedGrid } from "@/components/public/featured-grid";
import { GalleriesMasonry } from "@/components/public/galleries-masonry";
import { HeroSection } from "@/components/public/hero-section";
import { Reveal } from "@/components/public/reveal";
import { SocialIcon } from "@/components/public/social-icon";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const heroPhotos = await getHeroPhotos(settings.heroPhotoIds, settings.heroPhotoId);
  const firstHero = heroPhotos[0];
  const browserTitle = settings.tabTitle?.trim() || settings.siteTitle;

  const ogImages = firstHero
    ? [
        {
          url: buildCloudinaryUrl(firstHero.publicId, 1200),
          width: 1200,
          alt: firstHero.altText,
        },
      ]
    : undefined;

  return {
    title: browserTitle,
    description: settings.tagline,
    openGraph: {
      title: browserTitle,
      description: settings.tagline,
      type: "website",
      images: ogImages,
    },
  };
}

export default async function HomePage() {
  const settings = await getSiteSettings();
  const [heroPhotos, featuredPhotos, albums] = await Promise.all([
    getHeroPhotos(settings.heroPhotoIds, settings.heroPhotoId),
    getFeaturedPhotos(),
    getPublishedAlbums(),
  ]);

  const aboutParagraphs = settings.aboutText
    ? settings.aboutText
        .split(/\n\n+/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const socials = resolveSocialLinks(settings.socialLinks);
  const contactEmail = settings.contactEmail?.trim() || "photobygautham@gmail.com";

  return (
    <>
      <HeroSection
        siteTitle={settings.siteTitle}
        tagline={settings.tagline}
        heroPhotos={heroPhotos}
      />

      {/* Featured Work */}
      <section
        id="featured"
        className="mx-auto max-w-7xl scroll-mt-16 px-4 py-20 sm:px-6"
        aria-label="Featured Work"
      >
        <Reveal>
          <div className="mb-8 flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-semibold tracking-tight">Featured Work</h2>
          </div>
          <FeaturedGrid photos={featuredPhotos} showTitle={settings.showPhotoTitles} />
        </Reveal>
      </section>

      {/* Galleries */}
      <section
        id="galleries"
        className="border-t border-border/40 bg-muted/20 scroll-mt-16"
        aria-label="Galleries"
      >
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <Reveal>
            <div className="mb-8 flex items-baseline justify-between gap-4">
              <h2 className="text-2xl font-semibold tracking-tight">Galleries</h2>
              <Link
                href="/galleries"
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                All galleries →
              </Link>
            </div>
            <GalleriesMasonry albums={albums} />
          </Reveal>
        </div>
      </section>

      {/* About */}
      <section
        id="about"
        className="mx-auto max-w-4xl scroll-mt-16 px-4 py-20 sm:px-6"
        aria-label="About"
      >
        <Reveal>
          <h2 className="mb-8 text-2xl font-semibold tracking-tight">About</h2>
          {aboutParagraphs.length > 0 ? (
            <div className="space-y-4">
              {aboutParagraphs.map((p, i) => (
                <p key={i} className="text-base leading-relaxed text-foreground/90">
                  {p}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              About text hasn&apos;t been added yet. Configure it in Admin → Settings.
            </p>
          )}

          {socials.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-5" role="list">
              {socials.map(({ key, href, label, display }) => (
                <li key={key}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <SocialIcon network={key} className="h-4 w-4" />
                    <span>{display}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </section>

      {/* Contact */}
      <section
        id="contact"
        className="border-t border-border/40 bg-muted/20 scroll-mt-16"
        aria-label="Contact"
      >
        <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6">
          <Reveal>
            <div className="grid gap-10 md:grid-cols-[1fr_1.3fr]">
              <div className="space-y-4">
                <h2 className="text-2xl font-semibold tracking-tight">Contact</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Have a question, print inquiry, or project in mind? Send a message
                  directly or reach out by email.
                </p>
                <a
                  href={`mailto:${contactEmail}`}
                  className="inline-flex items-center gap-2 text-sm font-medium hover:underline"
                >
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  {contactEmail}
                </a>
                {socials.length > 0 && (
                  <ul className="flex gap-4 pt-2" role="list">
                    {socials.map(({ key, href, label }) => (
                      <li key={key}>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={label}
                          className="text-muted-foreground transition-colors hover:text-foreground"
                        >
                          <SocialIcon network={key} className="h-5 w-5" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-border/60 bg-background p-6 shadow-xs">
                <ContactForm recipientEmail={contactEmail} />
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
