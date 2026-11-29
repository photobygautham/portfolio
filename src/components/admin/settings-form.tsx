"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import type { Photo, SiteSettings } from "@/db/schema";
import { updateSiteSettingsAction } from "@/server/actions/settings";
import { CloudinaryImage } from "@/components/cloudinary-image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function SettingsForm({
  settings,
  photos,
}: {
  settings: SiteSettings;
  photos: Array<Pick<Photo, "id" | "title" | "publicId" | "blurDataUrl" | "published">>;
}) {
  const router = useRouter();
  const [siteTitle, setSiteTitle] = React.useState(settings.siteTitle);
  const [tagline, setTagline] = React.useState(settings.tagline);
  const [aboutText, setAboutText] = React.useState(settings.aboutText);
  const [contactEmail, setContactEmail] = React.useState(settings.contactEmail);
  const [heroPhotoId, setHeroPhotoId] = React.useState(settings.heroPhotoId ?? "none");
  const [instagram, setInstagram] = React.useState(settings.socialLinks.instagram ?? "");
  const [github, setGithub] = React.useState(settings.socialLinks.github ?? "");
  const [x, setX] = React.useState(settings.socialLinks.x ?? "");
  const [threads, setThreads] = React.useState(settings.socialLinks.threads ?? "");
  const [flickr, setFlickr] = React.useState(settings.socialLinks.flickr ?? "");
  const [website, setWebsite] = React.useState(settings.socialLinks.website ?? "");
  const [isSaving, setIsSaving] = React.useState(false);

  const selectedHero = photos.find((p) => p.id === heroPhotoId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const res = await updateSiteSettingsAction({
      siteTitle,
      tagline,
      aboutText,
      contactEmail,
      heroPhotoId: heroPhotoId !== "none" ? heroPhotoId : null,
      socialLinks: {
        instagram,
        github,
        x,
        threads,
        flickr,
        website,
      },
    });

    setIsSaving(false);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to update settings");
      return;
    }

    toast.success("Site settings saved");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Identity &amp; Hero</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="site-title">Site Title</Label>
              <Input
                id="site-title"
                required
                value={siteTitle}
                onChange={(e) => setSiteTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contact-email">Public Contact Email</Label>
              <Input
                id="contact-email"
                type="email"
                placeholder="hello@example.com"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tagline">Tagline</Label>
            <Input
              id="tagline"
              required
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
            <div className="space-y-1.5">
              <Label htmlFor="hero-photo">Hero Photo</Label>
              <Select
                value={heroPhotoId}
                onValueChange={(value) => setHeroPhotoId(value ?? "none")}
              >
                <SelectTrigger id="hero-photo" className="w-full">
                  <SelectValue placeholder="Fallback to first featured photo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">
                    Auto (first featured / published photo)
                  </SelectItem>
                  {photos.map((photo) => (
                    <SelectItem key={photo.id} value={photo.id}>
                      {photo.title} {photo.published ? "" : "(Draft)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Displayed full-bleed on the home page.
              </p>
            </div>

            <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-border bg-muted">
              {selectedHero ? (
                <CloudinaryImage
                  publicId={selectedHero.publicId}
                  blurDataUrl={selectedHero.blurDataUrl}
                  alt={selectedHero.title}
                  fill
                  sizes="200px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  Auto hero
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">About Page</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5">
          <Label htmlFor="about-text">About Bio / Statement</Label>
          <Textarea
            id="about-text"
            rows={7}
            placeholder="Write a brief bio, camera philosophy, or location details..."
            value={aboutText}
            onChange={(e) => setAboutText(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Blank lines separate paragraphs on the About page.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Social Links</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="social-instagram">Instagram URL</Label>
            <Input
              id="social-instagram"
              type="url"
              placeholder="https://instagram.com/..."
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="social-github">GitHub URL</Label>
            <Input
              id="social-github"
              type="url"
              placeholder="https://github.com/..."
              value={github}
              onChange={(e) => setGithub(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="social-x">X / Twitter URL</Label>
            <Input
              id="social-x"
              type="url"
              placeholder="https://x.com/..."
              value={x}
              onChange={(e) => setX(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="social-threads">Threads URL</Label>
            <Input
              id="social-threads"
              type="url"
              placeholder="https://threads.net/@..."
              value={threads}
              onChange={(e) => setThreads(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="social-flickr">Flickr URL</Label>
            <Input
              id="social-flickr"
              type="url"
              placeholder="https://flickr.com/photos/..."
              value={flickr}
              onChange={(e) => setFlickr(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="social-website">Website URL</Label>
            <Input
              id="social-website"
              type="url"
              placeholder="https://example.com"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="mr-1.5 h-3.5 w-3.5" />
          )}
          Save Settings
        </Button>
      </div>
    </form>
  );
}
