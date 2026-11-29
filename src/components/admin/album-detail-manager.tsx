"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  GripVertical,
  Image as ImageIcon,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Album, Photo } from "@/db/schema";
import { updateAlbumAction, updateAlbumPhotosAction } from "@/server/actions/albums";
import { CloudinaryImage } from "@/components/cloudinary-image";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AlbumDetailManager({
  album,
  initialPhotos,
  allPhotos,
}: {
  album: Album;
  initialPhotos: Photo[];
  allPhotos: Photo[];
}) {
  const router = useRouter();
  const [memberIds, setMemberIds] = React.useState<string[]>(() =>
    initialPhotos.map((p) => p.id)
  );
  const [coverId, setCoverId] = React.useState<string | null>(album.coverPhotoId);
  const [draggedId, setDraggedId] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const photoMap = React.useMemo(
    () => new Map(allPhotos.map((p) => [p.id, p])),
    [allPhotos]
  );

  const members = React.useMemo(
    () => memberIds.map((id) => photoMap.get(id)).filter(Boolean) as Photo[],
    [memberIds, photoMap]
  );

  const setMembers = React.useCallback((next: Photo[]) => {
    setMemberIds(next.map((p) => p.id));
  }, []);

  const memberIdSet = React.useMemo(() => new Set(memberIds), [memberIds]);
  const availablePhotos = React.useMemo(
    () => allPhotos.filter((p) => !memberIdSet.has(p.id)),
    [allPhotos, memberIdSet]
  );

  const saveMembers = async (next: Photo[]) => {
    setMembers(next);
    setIsSaving(true);
    const res = await updateAlbumPhotosAction(
      album.id,
      next.map((p) => p.id)
    );
    setIsSaving(false);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to update album photos");
      router.refresh();
      return;
    }
    toast.success("Album photos updated");
    router.refresh();
  };

  const handleSetCover = async (photoId: string) => {
    setIsSaving(true);
    const res = await updateAlbumAction(album.id, {
      title: album.title,
      slug: album.slug,
      description: album.description,
      published: album.published,
      coverPhotoId: photoId,
    });
    setIsSaving(false);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to set cover photo");
      return;
    }
    setCoverId(photoId);
    toast.success("Cover photo updated");
    router.refresh();
  };

  const moveMember = async (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= members.length || fromIndex === toIndex) return;
    const next = [...members];
    const [moved] = next.splice(fromIndex, 1);
    if (moved) {
      next.splice(toIndex, 0, moved);
      await saveMembers(next);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/albums"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
          Back to Albums
        </Link>
        {isSaving && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Saving...
          </span>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Photos in &ldquo;{album.title}&rdquo; ({members.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No photos in this album yet. Add photos from the library below.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {members.map((photo, index) => (
                <div
                  key={photo.id}
                  draggable
                  onDragStart={() => setDraggedId(photo.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={async () => {
                    if (!draggedId || draggedId === photo.id) {
                      setDraggedId(null);
                      return;
                    }
                    const from = members.findIndex((p) => p.id === draggedId);
                    const to = members.findIndex((p) => p.id === photo.id);
                    setDraggedId(null);
                    await moveMember(from, to);
                  }}
                  onDragEnd={() => setDraggedId(null)}
                  className={`overflow-hidden rounded-lg border border-border bg-card transition-opacity ${
                    draggedId === photo.id ? "opacity-50" : ""
                  }`}
                >
                  <div className="relative aspect-[4/3] bg-muted">
                    <CloudinaryImage
                      publicId={photo.publicId}
                      blurDataUrl={photo.blurDataUrl}
                      alt={photo.altText}
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="object-cover"
                    />
                    <div className="absolute top-2 left-2 rounded bg-background/85 p-1 backdrop-blur">
                      <GripVertical className="h-3.5 w-3.5 cursor-grab text-muted-foreground" />
                    </div>
                    {coverId === photo.id && (
                      <Badge className="absolute top-2 right-2">Cover</Badge>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 p-2.5">
                    <span className="truncate text-xs font-medium">{photo.title}</span>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={index === 0 || isSaving}
                        onClick={() => moveMember(index, index - 1)}
                        aria-label="Move earlier"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={index === members.length - 1 || isSaving}
                        onClick={() => moveMember(index, index + 1)}
                        aria-label="Move later"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </Button>
                      {coverId !== photo.id && (
                        <Button
                          variant="outline"
                          size="xs"
                          disabled={isSaving}
                          onClick={() => handleSetCover(photo.id)}
                          title="Set as album cover"
                        >
                          <ImageIcon className="h-3 w-3" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={isSaving}
                        onClick={() =>
                          saveMembers(members.filter((m) => m.id !== photo.id))
                        }
                        aria-label={`Remove ${photo.title} from album`}
                      >
                        <X className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Add from Library ({availablePhotos.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {availablePhotos.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              All uploaded photos are already in this album.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {availablePhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="overflow-hidden rounded-lg border border-border bg-card"
                >
                  <div className="relative aspect-[4/3] bg-muted">
                    <CloudinaryImage
                      publicId={photo.publicId}
                      blurDataUrl={photo.blurDataUrl}
                      alt={photo.altText}
                      fill
                      sizes="25vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 p-2">
                    <span className="truncate text-xs">{photo.title}</span>
                    <Button
                      variant="outline"
                      size="xs"
                      disabled={isSaving}
                      onClick={() => saveMembers([...members, photo])}
                    >
                      <Plus className="mr-1 h-3 w-3" />
                      Add
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
