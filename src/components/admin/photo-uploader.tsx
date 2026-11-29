"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  filenameToTitle,
  prepareUploadImage,
  type ExtractedExif,
} from "@/lib/client-image";
import { ALLOWED_UPLOAD_FOLDER } from "@/lib/validation";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface AlbumOption {
  id: string;
  title: string;
}

type UploadStatus =
  "queued" | "processing" | "signing" | "uploading" | "saving" | "done" | "error";

interface QueuedFile {
  localId: string;
  file: File;
  previewUrl: string;
  title: string;
  altText: string;
  caption: string;
  tagsInput: string;
  albumId: string;
  featured: boolean;
  published: boolean;
  status: UploadStatus;
  progress: number;
  error?: string;
  exifPreview?: ExtractedExif;
}

interface SignedResponse {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}

function uploadBlobToCloudinary(
  blob: Blob,
  filename: string,
  signed: SignedResponse,
  onProgress: (percent: number) => void
): Promise<{ public_id: string }> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", blob, filename);
    formData.append("api_key", signed.apiKey);
    formData.append("timestamp", String(signed.timestamp));
    formData.append("signature", signed.signature);
    formData.append("folder", signed.folder);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText) as {
          public_id?: string;
          error?: { message?: string };
        };
        if (xhr.status >= 200 && xhr.status < 300 && json.public_id) {
          resolve({ public_id: json.public_id });
        } else {
          reject(new Error(json.error?.message ?? `Cloudinary error (${xhr.status})`));
        }
      } catch {
        reject(new Error(`Unexpected response from Cloudinary (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during Cloudinary upload"));
    xhr.send(formData);
  });
}

function formatExifLine(exif?: ExtractedExif): string | null {
  if (!exif) {
    return null;
  }
  const parts = [
    exif.cameraModel,
    exif.lensModel,
    exif.focalLength,
    exif.aperture,
    exif.shutterSpeed,
    exif.iso ? `ISO ${exif.iso}` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function PhotoUploader({ albums }: { albums: AlbumOption[] }) {
  const router = useRouter();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [items, setItems] = React.useState<QueuedFile[]>([]);
  const [isDragging, setIsDragging] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [defaultAlbumId, setDefaultAlbumId] = React.useState<string>("none");
  const [defaultPublished, setDefaultPublished] = React.useState<boolean>(true);
  const [defaultTags, setDefaultTags] = React.useState<string>("");

  const itemsRef = React.useRef(items);

  React.useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  React.useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const addFiles = React.useCallback(
    (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList).filter((file) =>
        file.type.startsWith("image/")
      );
      if (incoming.length === 0) {
        toast.error("Please select image files.");
        return;
      }

      const nextItems: QueuedFile[] = incoming.map((file) => {
        const baseTitle = filenameToTitle(file.name);
        return {
          localId: crypto.randomUUID(),
          file,
          previewUrl: URL.createObjectURL(file),
          title: baseTitle,
          altText: baseTitle,
          caption: "",
          tagsInput: defaultTags,
          albumId: defaultAlbumId,
          featured: false,
          published: defaultPublished,
          status: "queued",
          progress: 0,
        };
      });

      setItems((prev) => [...prev, ...nextItems]);
    },
    [defaultAlbumId, defaultPublished, defaultTags]
  );

  const updateItem = (localId: string, patch: Partial<QueuedFile>) => {
    setItems((prev) =>
      prev.map((item) => (item.localId === localId ? { ...item, ...patch } : item))
    );
  };

  const removeItem = (localId: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.localId === localId);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((i) => i.localId !== localId);
    });
  };

  const processSingleItem = async (item: QueuedFile): Promise<boolean> => {
    try {
      updateItem(item.localId, { status: "processing", progress: 0, error: undefined });
      const prepared = await prepareUploadImage(item.file, 3000);
      updateItem(item.localId, { exifPreview: prepared.exif, status: "signing" });

      const signRes = await fetch("/api/admin/cloudinary/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: ALLOWED_UPLOAD_FOLDER }),
      });

      if (!signRes.ok) {
        const err = (await signRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? "Failed to sign upload");
      }

      const signed = (await signRes.json()) as SignedResponse;
      updateItem(item.localId, { status: "uploading", progress: 0 });

      const uploaded = await uploadBlobToCloudinary(
        prepared.blob,
        item.file.name.replace(/\.[^/.]+$/, ".jpg"),
        signed,
        (percent) => updateItem(item.localId, { progress: percent })
      );

      updateItem(item.localId, { status: "saving", progress: 100 });

      const parsedTags = item.tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const saveRes = await fetch("/api/admin/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publicId: uploaded.public_id,
          width: prepared.width,
          height: prepared.height,
          blurDataUrl: prepared.blurDataUrl,
          title: item.title.trim() || filenameToTitle(item.file.name),
          altText:
            item.altText.trim() || item.title.trim() || filenameToTitle(item.file.name),
          caption: item.caption.trim() || null,
          featured: item.featured,
          published: item.published,
          albumId: item.albumId !== "none" ? item.albumId : null,
          tags: parsedTags,
          exif: prepared.exif,
        }),
      });

      if (!saveRes.ok) {
        const err = (await saveRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? "Failed to save photo metadata");
      }

      updateItem(item.localId, { status: "done", progress: 100 });
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed";
      updateItem(item.localId, { status: "error", error: message });
      return false;
    }
  };

  const handleUploadAll = async () => {
    const pending = items.filter((i) => i.status === "queued" || i.status === "error");
    if (pending.length === 0) {
      return;
    }

    setIsUploading(true);
    let succeeded = 0;
    let failed = 0;

    // Upload 2 at a time to keep browser canvas + network responsive.
    const concurrency = 2;
    for (let i = 0; i < pending.length; i += concurrency) {
      const batch = pending.slice(i, i + concurrency);
      const results = await Promise.all(batch.map(processSingleItem));
      for (const ok of results) {
        if (ok) succeeded += 1;
        else failed += 1;
      }
    }

    setIsUploading(false);
    router.refresh();

    if (failed === 0) {
      toast.success(`Uploaded ${succeeded} photo${succeeded === 1 ? "" : "s"}.`);
    } else {
      toast.error(`${succeeded} uploaded, ${failed} failed.`);
    }
  };

  const pendingCount = items.filter(
    (i) => i.status === "queued" || i.status === "error"
  ).length;
  const doneCount = items.filter((i) => i.status === "done").length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Batch Defaults</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="default-album">Default album</Label>
            <Select
              value={defaultAlbumId}
              onValueChange={(value) => setDefaultAlbumId(value ?? "none")}
            >
              <SelectTrigger id="default-album" className="w-full">
                <SelectValue placeholder="No album" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No album</SelectItem>
                {albums.map((album) => (
                  <SelectItem key={album.id} value={album.id}>
                    {album.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="default-tags">Default tags (comma-separated)</Label>
            <Input
              id="default-tags"
              placeholder="street, monochrome, 35mm"
              value={defaultTags}
              onChange={(e) => setDefaultTags(e.target.value)}
            />
          </div>

          <div className="flex items-end pb-1.5">
            <div className="flex items-center gap-2">
              <Switch
                id="default-published"
                checked={defaultPublished}
                onCheckedChange={setDefaultPublished}
              />
              <Label htmlFor="default-published">Publish immediately</Label>
            </div>
          </div>
        </CardContent>
      </Card>

      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files.length > 0) {
            addFiles(e.dataTransfer.files);
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          isDragging
            ? "border-primary bg-muted/60"
            : "border-border hover:border-foreground/40 hover:bg-muted/30"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              addFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />
        <UploadCloud className="mb-3 h-9 w-9 text-muted-foreground" />
        <p className="text-sm font-medium">
          Drag and drop photos here, or click to select
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Images are automatically downscaled to 3000px max edge, stripped of GPS data,
          and uploaded directly to Cloudinary.
        </p>
      </div>

      {items.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>{items.length} queued</span>
              {doneCount > 0 && <Badge variant="secondary">{doneCount} uploaded</Badge>}
            </div>
            <div className="flex items-center gap-2">
              {doneCount > 0 && (
                <Link
                  href="/admin/photos"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Manage Photos
                </Link>
              )}
              <Button
                variant="outline"
                size="sm"
                disabled={isUploading}
                onClick={() => {
                  for (const item of items) {
                    URL.revokeObjectURL(item.previewUrl);
                  }
                  setItems([]);
                }}
              >
                Clear List
              </Button>
              <Button
                size="sm"
                disabled={isUploading || pendingCount === 0}
                onClick={handleUploadAll}
              >
                {isUploading ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <ImagePlus className="mr-1.5 h-3.5 w-3.5" />
                    Upload {pendingCount} Photo{pendingCount === 1 ? "" : "s"}
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {items.map((item) => {
              const locked = item.status !== "queued" && item.status !== "error";
              const exifText = formatExifLine(item.exifPreview);

              return (
                <Card key={item.localId}>
                  <CardContent className="grid gap-4 pt-4 md:grid-cols-[180px_1fr]">
                    <div className="space-y-2">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.previewUrl}
                          alt={item.altText || item.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="truncate">{item.file.name}</span>
                        {!locked && (
                          <button
                            type="button"
                            onClick={() => removeItem(item.localId)}
                            className="text-muted-foreground hover:text-destructive"
                            aria-label={`Remove ${item.file.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {item.status !== "queued" && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="capitalize">{item.status}</span>
                            {item.status === "uploading" && <span>{item.progress}%</span>}
                            {item.status === "done" && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                            )}
                            {item.status === "error" && (
                              <XCircle className="h-3.5 w-3.5 text-destructive" />
                            )}
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-full transition-all ${
                                item.status === "error"
                                  ? "bg-destructive"
                                  : item.status === "done"
                                    ? "bg-emerald-500"
                                    : "bg-primary"
                              }`}
                              style={{
                                width: `${
                                  item.status === "done"
                                    ? 100
                                    : item.status === "uploading"
                                      ? item.progress
                                      : item.status === "saving"
                                        ? 100
                                        : 25
                                }%`,
                              }}
                            />
                          </div>
                          {item.error && (
                            <p className="text-xs text-destructive">{item.error}</p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor={`title-${item.localId}`}>Title</Label>
                        <Input
                          id={`title-${item.localId}`}
                          disabled={locked}
                          value={item.title}
                          onChange={(e) =>
                            updateItem(item.localId, { title: e.target.value })
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`alt-${item.localId}`}>Alt text</Label>
                        <Input
                          id={`alt-${item.localId}`}
                          disabled={locked}
                          value={item.altText}
                          onChange={(e) =>
                            updateItem(item.localId, { altText: e.target.value })
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`tags-${item.localId}`}>Tags</Label>
                        <Input
                          id={`tags-${item.localId}`}
                          disabled={locked}
                          placeholder="landscape, dusk"
                          value={item.tagsInput}
                          onChange={(e) =>
                            updateItem(item.localId, { tagsInput: e.target.value })
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`album-${item.localId}`}>Album</Label>
                        <Select
                          disabled={locked}
                          value={item.albumId}
                          onValueChange={(value) =>
                            updateItem(item.localId, { albumId: value ?? "none" })
                          }
                        >
                          <SelectTrigger id={`album-${item.localId}`} className="w-full">
                            <SelectValue placeholder="No album" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">No album</SelectItem>
                            {albums.map((album) => (
                              <SelectItem key={album.id} value={album.id}>
                                {album.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor={`caption-${item.localId}`}>Caption</Label>
                        <Textarea
                          id={`caption-${item.localId}`}
                          rows={2}
                          disabled={locked}
                          placeholder="Optional story or notes..."
                          value={item.caption}
                          onChange={(e) =>
                            updateItem(item.localId, { caption: e.target.value })
                          }
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-6 sm:col-span-2">
                        <div className="flex items-center gap-2">
                          <Switch
                            id={`pub-${item.localId}`}
                            disabled={locked}
                            checked={item.published}
                            onCheckedChange={(checked) =>
                              updateItem(item.localId, { published: checked })
                            }
                          />
                          <Label htmlFor={`pub-${item.localId}`}>Published</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            id={`feat-${item.localId}`}
                            disabled={locked}
                            checked={item.featured}
                            onCheckedChange={(checked) =>
                              updateItem(item.localId, { featured: checked })
                            }
                          />
                          <Label htmlFor={`feat-${item.localId}`}>Featured</Label>
                        </div>
                        {exifText && (
                          <span className="text-xs text-muted-foreground">
                            EXIF: {exifText}
                          </span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
