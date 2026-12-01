"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Photo, SiteSettings } from "@/db/schema";
import { uploadAssetToCloudinary } from "@/lib/cloudinary-asset-upload";
import { buildCloudinaryUrl } from "@/lib/cloudinary-url";
import { updateSiteSettingsAction } from "@/server/actions/settings";
import { CloudinaryImage } from "@/components/cloudinary-image";
import { Badge } from "@/components/ui/badge";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

function inferFontFamilyFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("fonts.googleapis.com")) {
      const fam = parsed.searchParams.get("family");
      if (fam) {
        return fam.split(":")[0]?.replace(/\+/g, " ").trim() || null;
      }
    }
    const base = parsed.pathname
      .split("/")
      .pop()
      ?.replace(/\.[^.]+$/, "");
    return base ? base.replace(/[-_]+/g, " ").trim() : null;
  } catch {
    return null;
  }
}

export function SettingsForm({
  settings,
  photos,
}: {
  settings: SiteSettings;
  photos: Array<Pick<Photo, "id" | "title" | "publicId" | "blurDataUrl" | "published">>;
}) {
  const router = useRouter();
  const [siteTitle, setSiteTitle] = React.useState(settings.siteTitle);
  const [tabTitle, setTabTitle] = React.useState(settings.tabTitle || settings.siteTitle);
  const [navTitle, setNavTitle] = React.useState(settings.navTitle ?? settings.siteTitle);
  const [tagline, setTagline] = React.useState(settings.tagline);
  const [aboutText, setAboutText] = React.useState(settings.aboutText);
  const [contactEmail, setContactEmail] = React.useState(settings.contactEmail);

  const [logoUrl, setLogoUrl] = React.useState(settings.logoUrl ?? "");
  const [faviconUrl, setFaviconUrl] = React.useState(settings.faviconUrl ?? "");
  const [isUploadingLogo, setIsUploadingLogo] = React.useState(false);
  const [isUploadingFavicon, setIsUploadingFavicon] = React.useState(false);

  const [heroPhotoIds, setHeroPhotoIds] = React.useState<string[]>(() => {
    if (settings.heroPhotoIds && settings.heroPhotoIds.length > 0) {
      return settings.heroPhotoIds;
    }
    return settings.heroPhotoId ? [settings.heroPhotoId] : [];
  });
  const [addHeroSelection, setAddHeroSelection] = React.useState<string>("pick");

  const [showPhotoTitles, setShowPhotoTitles] = React.useState(settings.showPhotoTitles);

  const [navTitleFontName, setNavTitleFontName] = React.useState(
    settings.navTitleFontName ?? ""
  );
  const [navTitleFontUrl, setNavTitleFontUrl] = React.useState(
    settings.navTitleFontUrl ?? ""
  );
  const [heroTitleFontName, setHeroTitleFontName] = React.useState(
    settings.heroTitleFontName ?? ""
  );
  const [heroTitleFontUrl, setHeroTitleFontUrl] = React.useState(
    settings.heroTitleFontUrl ?? ""
  );
  const [isUploadingNavFont, setIsUploadingNavFont] = React.useState(false);
  const [isUploadingHeroFont, setIsUploadingHeroFont] = React.useState(false);

  const [instagram, setInstagram] = React.useState(settings.socialLinks.instagram ?? "");
  const [github, setGithub] = React.useState(settings.socialLinks.github ?? "");
  const [x, setX] = React.useState(settings.socialLinks.x ?? "");
  const [threads, setThreads] = React.useState(settings.socialLinks.threads ?? "");
  const [flickr, setFlickr] = React.useState(settings.socialLinks.flickr ?? "");
  const [website, setWebsite] = React.useState(settings.socialLinks.website ?? "");
  const [isSaving, setIsSaving] = React.useState(false);

  const photoMap = React.useMemo(() => new Map(photos.map((p) => [p.id, p])), [photos]);
  const selectedHeroPhotos = React.useMemo(
    () =>
      heroPhotoIds
        .map((id) => photoMap.get(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [heroPhotoIds, photoMap]
  );
  const availableHeroChoices = React.useMemo(
    () => photos.filter((p) => !heroPhotoIds.includes(p.id)),
    [photos, heroPhotoIds]
  );

  const handleUploadBranding = async (
    file: File | undefined,
    kind: "logo" | "favicon"
  ) => {
    if (!file) return;
    const setLoading = kind === "logo" ? setIsUploadingLogo : setIsUploadingFavicon;
    setLoading(true);
    try {
      const uploaded = await uploadAssetToCloudinary(file, "portfolio/branding");
      const ext =
        uploaded.format?.toLowerCase() ?? file.name.split(".").pop()?.toLowerCase();
      let finalUrl = uploaded.secureUrl;
      if (ext !== "svg" && ext !== "ico") {
        finalUrl =
          kind === "favicon"
            ? `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload/f_png,q_auto,c_fill,w_192,h_192/${uploaded.publicId}`
            : buildCloudinaryUrl(uploaded.publicId, 400);
      }
      if (kind === "logo") setLogoUrl(finalUrl);
      else setFaviconUrl(finalUrl);
      toast.success(kind === "logo" ? "Logo uploaded" : "Tab icon uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  const handleUploadFont = async (file: File | undefined, target: "nav" | "hero") => {
    if (!file) return;
    const setLoading = target === "nav" ? setIsUploadingNavFont : setIsUploadingHeroFont;
    setLoading(true);
    try {
      const uploaded = await uploadAssetToCloudinary(file, "portfolio/fonts");
      const baseName = file.name
        .replace(/\.[^.]+$/, "")
        .replace(/[-_]+/g, " ")
        .trim();
      if (target === "nav") {
        setNavTitleFontUrl(uploaded.secureUrl);
        if (!navTitleFontName.trim() && baseName) {
          setNavTitleFontName(baseName);
        }
      } else {
        setHeroTitleFontUrl(uploaded.secureUrl);
        if (!heroTitleFontName.trim() && baseName) {
          setHeroTitleFontName(baseName);
        }
      }
      toast.success("Font uploaded");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Font upload failed");
    } finally {
      setLoading(false);
    }
  };

  const moveHeroSlide = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= heroPhotoIds.length) return;
    const next = [...heroPhotoIds];
    const [moved] = next.splice(index, 1);
    if (moved) {
      next.splice(target, 0, moved);
      setHeroPhotoIds(next);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const res = await updateSiteSettingsAction({
      siteTitle,
      tabTitle,
      navTitle,
      tagline,
      aboutText,
      contactEmail,
      logoUrl: logoUrl.trim() || null,
      faviconUrl: faviconUrl.trim() || null,
      heroPhotoId: heroPhotoIds[0] ?? null,
      heroPhotoIds,
      showPhotoTitles,
      navTitleFontName: navTitleFontName.trim() || null,
      navTitleFontUrl: navTitleFontUrl.trim() || null,
      heroTitleFontName: heroTitleFontName.trim() || null,
      heroTitleFontUrl: heroTitleFontUrl.trim() || null,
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
          <CardTitle className="text-base">Titles &amp; Identity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="tab-title">Browser Tab Title</Label>
              <Input
                id="tab-title"
                required
                value={tabTitle}
                onChange={(e) => setTabTitle(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                Shown in the browser tab.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="nav-title">Navigation Bar Title</Label>
              <Input
                id="nav-title"
                value={navTitle}
                onChange={(e) => setNavTitle(e.target.value)}
                placeholder="Optional if using a logo"
              />
              <p className="text-[11px] text-muted-foreground">
                Shown top-left beside your logo.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="site-title">Webpage Hero Title</Label>
              <Input
                id="site-title"
                required
                value={siteTitle}
                onChange={(e) => setSiteTitle(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                Main headline inside the hero banner.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tagline">Tagline</Label>
              <Textarea
                id="tagline"
                rows={2}
                required
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder={"Light, shadow,\nand quiet moments."}
              />
              <p className="text-[11px] text-muted-foreground">
                Press Enter to split the tagline across two lines.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contact-email">Public Contact Email</Label>
              <Input
                id="contact-email"
                type="email"
                placeholder="photobygautham@gmail.com"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                Contact form inquiries also deliver here (defaults to
                photobygautham@gmail.com).
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Logo &amp; Browser Tab Icon</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-3">
            <Label htmlFor="logo-url">Top-Left Site Logo</Label>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted p-1">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoUrl}
                    alt="Site logo preview"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-[11px] text-muted-foreground">No logo</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent">
                  {isUploadingLogo ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Upload Logo
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={isUploadingLogo}
                    onChange={(e) => handleUploadBranding(e.target.files?.[0], "logo")}
                  />
                </label>
                {logoUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setLogoUrl("")}
                  >
                    <X className="mr-1 h-3 w-3" />
                    Remove
                  </Button>
                )}
              </div>
            </div>
            <Input
              id="logo-url"
              type="url"
              placeholder="Or paste logo image URL"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
            />
          </div>

          <div className="space-y-3">
            <Label htmlFor="favicon-url">Browser Tab Icon (Favicon)</Label>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted p-1.5">
                {faviconUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={faviconUrl}
                    alt="Tab icon preview"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] text-muted-foreground">Default</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent">
                  {isUploadingFavicon ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5" />
                  )}
                  Upload Icon
                  <input
                    type="file"
                    accept="image/*,.ico,.svg"
                    className="sr-only"
                    disabled={isUploadingFavicon}
                    onChange={(e) => handleUploadBranding(e.target.files?.[0], "favicon")}
                  />
                </label>
                {faviconUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setFaviconUrl("")}
                  >
                    <X className="mr-1 h-3 w-3" />
                    Reset
                  </Button>
                )}
              </div>
            </div>
            <Input
              id="favicon-url"
              type="url"
              placeholder="Or paste icon URL (.png, .ico, .svg)"
              value={faviconUrl}
              onChange={(e) => setFaviconUrl(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Hero Carousel Photos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={addHeroSelection}
              onValueChange={(value) => {
                if (value && value !== "pick") {
                  setHeroPhotoIds((prev) =>
                    prev.includes(value) ? prev : [...prev, value]
                  );
                }
                setAddHeroSelection("pick");
              }}
            >
              <SelectTrigger className="w-full sm:w-80">
                <SelectValue placeholder="Add a photo to Hero Carousel..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pick">Add a photo to Hero Carousel...</SelectItem>
                {availableHeroChoices.map((photo) => (
                  <SelectItem key={photo.id} value={photo.id}>
                    {photo.title} {photo.published ? "" : "(Draft)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground">
              {selectedHeroPhotos.length === 0
                ? "Auto: cycles through featured / published photos."
                : `${selectedHeroPhotos.length} slide${selectedHeroPhotos.length === 1 ? "" : "s"} in carousel`}
            </span>
          </div>

          {selectedHeroPhotos.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {selectedHeroPhotos.map((photo, index) => (
                <div
                  key={photo.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border p-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded bg-muted">
                      <CloudinaryImage
                        publicId={photo.publicId}
                        blurDataUrl={photo.blurDataUrl}
                        alt={photo.title}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">{photo.title}</p>
                      <div className="mt-0.5 flex items-center gap-1">
                        <Badge variant="outline" className="text-[10px]">
                          Slide {index + 1}
                        </Badge>
                        {!photo.published && (
                          <Badge variant="secondary" className="text-[10px]">
                            Draft
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      disabled={index === 0}
                      onClick={() => moveHeroSlide(index, -1)}
                      aria-label="Move slide earlier"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      disabled={index === selectedHeroPhotos.length - 1}
                      onClick={() => moveHeroSlide(index, 1)}
                      aria-label="Move slide later"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() =>
                        setHeroPhotoIds((prev) => prev.filter((id) => id !== photo.id))
                      }
                      aria-label={`Remove ${photo.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Title Fonts</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-3 rounded-lg border border-border p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Navigation Title Font</h3>
              {(navTitleFontName || navTitleFontUrl) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    setNavTitleFontName("");
                    setNavTitleFontUrl("");
                  }}
                >
                  Reset
                </Button>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nav-font-name">Font Family Name</Label>
              <Input
                id="nav-font-name"
                placeholder="e.g. Cormorant Garamond"
                value={navTitleFontName}
                onChange={(e) => setNavTitleFontName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nav-font-url">Font CSS or File URL</Label>
              <Input
                id="nav-font-url"
                type="url"
                placeholder="https://fonts.googleapis.com/css2?family=..."
                value={navTitleFontUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  setNavTitleFontUrl(val);
                  if (!navTitleFontName.trim()) {
                    const guessed = inferFontFamilyFromUrl(val);
                    if (guessed) setNavTitleFontName(guessed);
                  }
                }}
              />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent">
              {isUploadingNavFont ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Upload Font (.woff2, .ttf, .otf)
              <input
                type="file"
                accept=".woff2,.woff,.ttf,.otf"
                className="sr-only"
                disabled={isUploadingNavFont}
                onChange={(e) => handleUploadFont(e.target.files?.[0], "nav")}
              />
            </label>
          </div>

          <div className="space-y-3 rounded-lg border border-border p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Hero Title Font</h3>
              {(heroTitleFontName || heroTitleFontUrl) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    setHeroTitleFontName("");
                    setHeroTitleFontUrl("");
                  }}
                >
                  Reset
                </Button>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hero-font-name">Font Family Name</Label>
              <Input
                id="hero-font-name"
                placeholder="e.g. Playfair Display"
                value={heroTitleFontName}
                onChange={(e) => setHeroTitleFontName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hero-font-url">Font CSS or File URL</Label>
              <Input
                id="hero-font-url"
                type="url"
                placeholder="https://fonts.googleapis.com/css2?family=..."
                value={heroTitleFontUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  setHeroTitleFontUrl(val);
                  if (!heroTitleFontName.trim()) {
                    const guessed = inferFontFamilyFromUrl(val);
                    if (guessed) setHeroTitleFontName(guessed);
                  }
                }}
              />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent">
              {isUploadingHeroFont ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Upload Font (.woff2, .ttf, .otf)
              <input
                type="file"
                accept=".woff2,.woff,.ttf,.otf"
                className="sr-only"
                disabled={isUploadingHeroFont}
                onChange={(e) => handleUploadFont(e.target.files?.[0], "hero")}
              />
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Galleries Display</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <Label htmlFor="show-photo-titles">Show image titles in lightbox</Label>
              <p className="text-xs text-muted-foreground">
                Controls whether photo titles appear when visitors click an image in a
                gallery or featured grid.
              </p>
            </div>
            <Switch
              id="show-photo-titles"
              checked={showPhotoTitles}
              onCheckedChange={setShowPhotoTitles}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">About Section</CardTitle>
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
            Blank lines separate paragraphs on the About section.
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
