import type { Metadata } from "next";
import Link from "next/link";
import { buildCloudinaryUrl } from "@/lib/cloudinary-url";
import { getFeaturedPhotos, getHeroPhoto, getSiteSettings } from "@/lib/queries";
import { CloudinaryImage } from "@/components/cloudinary-image";
import { HeroSection } from "@/components/public/hero-section";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const heroPhoto = await getHeroPhoto(settings.heroPhotoId);

  const ogImages = heroPhoto
    ? [
        {
          url: buildCloudinaryUrl(heroPhoto.publicId, 1200),
          width: 1200,
          alt: heroPhoto.altText,
        },
      ]
    : undefined;

  return {
    title: settings.siteTitle,
    description: settings.tagline,
    openGraph: {
      title: settings.siteTitle,
      description: settings.tagline,
      type: "website",
      images: ogImages,
    },
  };
}

export default async function HomePage() {
  const settings = await getSiteSettings();
  const [heroPhoto, featuredPhotos] = await Promise.all([
    getHeroPhoto(settings.heroPhotoId),
    getFeaturedPhotos(),
  ]);

  const gridPhotos = featuredPhotos.slice(0, 12);

  return (
    <>
      <HeroSection
        siteTitle={settings.siteTitle}
        tagline={settings.tagline}
        heroPhoto={heroPhoto}
      />

      {gridPhotos.length > 0 && (
        <section
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6"
          aria-label="Featured photos"
        >
          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight">Featured Work</h2>
            <Link
              href="/gallery"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              View all →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {gridPhotos.map((photo) => (
              <Link
                key={photo.id}
                href={`/gallery?photo=${photo.id}`}
                className="group relative aspect-square overflow-hidden rounded-sm bg-muted"
                aria-label={photo.altText}
              >
                <CloudinaryImage
                  publicId={photo.publicId}
                  blurDataUrl={photo.blurDataUrl}
                  alt={photo.altText}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
