"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { PhotoWithRelations } from "@/server/photos";
import {
  bulkDeletePhotosAction,
  reorderFeaturedPhotosAction,
  reorderPhotosAction,
  updatePhotoAction,
} from "@/server/actions/photos";
import { CloudinaryImage } from "@/components/cloudinary-image";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

interface AlbumOption {
  id: string;
  title: string;
}

type StatusFilter = "all" | "published" | "draft" | "featured";

function moveItem<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  if (moved !== undefined) {
    next.splice(toIndex, 0, moved);
  }
  return next;
}

export function PhotosManager({
  initialPhotos,
  albums,
}: {
  initialPhotos: PhotoWithRelations[];
  albums: AlbumOption[];
}) {
  const router = useRouter();
  const [orderedIds, setOrderedIds] = React.useState<string[]>([]);
  const [orderedFeaturedIds, setOrderedFeaturedIds] = React.useState<string[]>([]);
  const photos = React.useMemo(() => {
    if (orderedIds.length === 0) return initialPhotos;
    const map = new Map(initialPhotos.map((p) => [p.id, p]));
    const ordered = orderedIds
      .map((id) => map.get(id))
      .filter(Boolean) as typeof initialPhotos;
    return ordered.length === initialPhotos.length ? ordered : initialPhotos;
  }, [initialPhotos, orderedIds]);
  const setPhotos = React.useCallback((next: typeof initialPhotos) => {
    setOrderedIds(next.map((p) => p.id));
  }, []);

  const defaultFeaturedPhotos = React.useMemo(
    () =>
      [...initialPhotos]
        .filter((p) => p.featured)
        .sort(
          (a, b) => a.featuredPosition - b.featuredPosition || a.position - b.position
        ),
    [initialPhotos]
  );

  const featuredPhotos = React.useMemo(() => {
    if (orderedFeaturedIds.length === 0) return defaultFeaturedPhotos;
    const map = new Map(defaultFeaturedPhotos.map((p) => [p.id, p]));
    const ordered = orderedFeaturedIds
      .map((id) => map.get(id))
      .filter(Boolean) as typeof initialPhotos;
    return ordered.length === defaultFeaturedPhotos.length
      ? ordered
      : defaultFeaturedPhotos;
  }, [defaultFeaturedPhotos, orderedFeaturedIds]);

  const [filter, setFilter] = React.useState<StatusFilter>("all");
  const [search, setSearch] = React.useState("");
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [draggedId, setDraggedId] = React.useState<string | null>(null);
  const [isSavingOrder, setIsSavingOrder] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [confirmBulkDeleteOpen, setConfirmBulkDeleteOpen] = React.useState(false);

  // Edit dialog state
  const [editing, setEditing] = React.useState<PhotoWithRelations | null>(null);
  const [editTitle, setEditTitle] = React.useState("");
  const [editAltText, setEditAltText] = React.useState("");
  const [editCaption, setEditCaption] = React.useState("");
  const [editTags, setEditTags] = React.useState("");
  const [editAlbumIds, setEditAlbumIds] = React.useState<Set<string>>(new Set());
  const [editFeatured, setEditFeatured] = React.useState(false);
  const [editPublished, setEditPublished] = React.useState(false);
  const [isSavingEdit, setIsSavingEdit] = React.useState(false);

  const isFeaturedOrderMode = filter === "featured" && search.trim() === "";
  const isLibraryOrderMode = filter === "all" && search.trim() === "";
  const canReorder = isLibraryOrderMode || isFeaturedOrderMode;

  const filteredPhotos = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    if (filter === "featured") {
      return featuredPhotos.filter((photo) => {
        if (!query) return true;
        const inTitle = photo.title.toLowerCase().includes(query);
        const inTags = photo.tags.some((t) => t.name.toLowerCase().includes(query));
        const inAlbums = photo.albums.some((a) => a.title.toLowerCase().includes(query));
        return inTitle || inTags || inAlbums;
      });
    }
    return photos.filter((photo) => {
      if (filter === "published" && !photo.published) return false;
      if (filter === "draft" && photo.published) return false;
      if (!query) return true;
      const inTitle = photo.title.toLowerCase().includes(query);
      const inTags = photo.tags.some((t) => t.name.toLowerCase().includes(query));
      const inAlbums = photo.albums.some((a) => a.title.toLowerCase().includes(query));
      return inTitle || inTags || inAlbums;
    });
  }, [photos, featuredPhotos, filter, search]);

  const openEdit = (photo: PhotoWithRelations) => {
    setEditing(photo);
    setEditTitle(photo.title);
    setEditAltText(photo.altText);
    setEditCaption(photo.caption ?? "");
    setEditTags(photo.tags.map((t) => t.name).join(", "));
    setEditAlbumIds(new Set(photo.albums.map((a) => a.id)));
    setEditFeatured(photo.featured);
    setEditPublished(photo.published);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;

    setIsSavingEdit(true);
    const parsedTags = editTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const res = await updatePhotoAction({
      id: editing.id,
      title: editTitle,
      altText: editAltText,
      caption: editCaption.trim() || null,
      featured: editFeatured,
      published: editPublished,
      tags: parsedTags,
      albumIds: Array.from(editAlbumIds),
    });

    setIsSavingEdit(false);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to update photo");
      return;
    }

    toast.success("Photo updated");
    setEditing(null);
    router.refresh();
  };

  const persistOrder = async (nextList: PhotoWithRelations[]) => {
    if (isFeaturedOrderMode) {
      setOrderedFeaturedIds(nextList.map((p) => p.id));
    } else {
      setPhotos(nextList);
    }
    setIsSavingOrder(true);
    const res = isFeaturedOrderMode
      ? await reorderFeaturedPhotosAction(nextList.map((p) => p.id))
      : await reorderPhotosAction(nextList.map((p) => p.id));
    setIsSavingOrder(false);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to save order");
      router.refresh();
      return;
    }
    toast.success(isFeaturedOrderMode ? "Featured order saved" : "Order saved");
    router.refresh();
  };

  const handleDropOn = async (targetId: string) => {
    if (!canReorder || !draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const activeList = isFeaturedOrderMode ? featuredPhotos : photos;
    const fromIndex = activeList.findIndex((p) => p.id === draggedId);
    const toIndex = activeList.findIndex((p) => p.id === targetId);
    setDraggedId(null);
    if (fromIndex === -1 || toIndex === -1) return;
    await persistOrder(moveItem(activeList, fromIndex, toIndex));
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    if (!canReorder) return;
    const activeList = isFeaturedOrderMode ? featuredPhotos : photos;
    const target = index + delta;
    if (target < 0 || target >= activeList.length) return;
    await persistOrder(moveItem(activeList, index, target));
  };

  const toggleSelect = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setIsDeleting(true);
    const res = await bulkDeletePhotosAction(Array.from(selectedIds));
    setIsDeleting(false);
    setConfirmBulkDeleteOpen(false);

    if (!res.ok) {
      toast.error(res.error ?? "Failed to delete photos");
      return;
    }

    toast.success(
      `Deleted ${selectedIds.size} photo${selectedIds.size === 1 ? "" : "s"}`
    );
    setSelectedIds(new Set());
    router.refresh();
  };

  const allFilteredSelected =
    filteredPhotos.length > 0 && filteredPhotos.every((p) => selectedIds.has(p.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as StatusFilter)}>
          <TabsList>
            <TabsTrigger value="all">All ({photos.length})</TabsTrigger>
            <TabsTrigger value="published">
              Published ({photos.filter((p) => p.published).length})
            </TabsTrigger>
            <TabsTrigger value="draft">
              Drafts ({photos.filter((p) => !p.published).length})
            </TabsTrigger>
            <TabsTrigger value="featured">
              Featured ({photos.filter((p) => p.featured).length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, tag, album..."
              className="pl-8"
            />
          </div>
          <Link href="/admin/upload" className={buttonVariants({ size: "sm" })}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Upload
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs">
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 font-medium">
            <Checkbox
              checked={allFilteredSelected}
              onCheckedChange={(checked) => {
                if (checked) {
                  setSelectedIds(new Set(filteredPhotos.map((p) => p.id)));
                } else {
                  setSelectedIds(new Set());
                }
              }}
            />
            Select all shown
          </label>
          {selectedIds.size > 0 && (
            <Button
              variant="destructive"
              size="xs"
              onClick={() => setConfirmBulkDeleteOpen(true)}
            >
              <Trash2 className="mr-1 h-3 w-3" />
              Delete selected ({selectedIds.size})
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          {isSavingOrder && (
            <span className="flex items-center gap-1">
              <Loader2 className="h-3 w-3 animate-spin" />
              Saving order...
            </span>
          )}
          <span>
            {isFeaturedOrderMode
              ? "Drag cards or use arrows to reorder Featured Work"
              : isLibraryOrderMode
                ? "Drag cards or use arrows to reorder"
                : "Switch to All or Featured (clear search) to reorder"}
          </span>
        </div>
      </div>

      {filteredPhotos.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <p className="text-sm text-muted-foreground">No photos match this view.</p>
            <Link
              href="/admin/upload"
              className={buttonVariants({ variant: "outline", size: "sm" }) + " mt-4"}
            >
              Upload photos
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPhotos.map((photo, index) => {
            const isSelected = selectedIds.has(photo.id);
            const exifSummary = [
              photo.cameraModel,
              photo.focalLength,
              photo.aperture,
              photo.shutterSpeed,
              photo.iso ? `ISO ${photo.iso}` : null,
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <Card
                key={photo.id}
                draggable={canReorder}
                onDragStart={() => setDraggedId(photo.id)}
                onDragOver={(e) => {
                  if (canReorder) e.preventDefault();
                }}
                onDrop={() => handleDropOn(photo.id)}
                onDragEnd={() => setDraggedId(null)}
                className={`overflow-hidden pt-0 transition-opacity ${
                  draggedId === photo.id ? "opacity-50" : ""
                }`}
              >
                <div className="relative aspect-[4/3] bg-muted">
                  <CloudinaryImage
                    publicId={photo.publicId}
                    blurDataUrl={photo.blurDataUrl}
                    alt={photo.altText}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover"
                  />
                  <div className="absolute top-2 left-2 flex items-center gap-1.5 rounded-md bg-background/85 px-1.5 py-1 backdrop-blur">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={(checked) =>
                        toggleSelect(photo.id, Boolean(checked))
                      }
                      aria-label={`Select ${photo.title}`}
                    />
                    {canReorder && (
                      <GripVertical
                        className="h-3.5 w-3.5 cursor-grab text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    {photo.featured && (
                      <Badge variant="default" className="gap-1">
                        <Star className="h-2.5 w-2.5 fill-current" />
                        Featured
                      </Badge>
                    )}
                    <Badge variant={photo.published ? "secondary" : "outline"}>
                      {photo.published ? "Published" : "Draft"}
                    </Badge>
                  </div>
                </div>

                <CardContent className="space-y-3 pt-3">
                  <div className="space-y-1">
                    <h2 className="truncate text-sm font-medium">{photo.title}</h2>
                    {exifSummary && (
                      <p className="truncate text-xs text-muted-foreground">
                        {exifSummary}
                      </p>
                    )}
                  </div>

                  {photo.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {photo.tags.map((tag) => (
                        <Badge key={tag.id} variant="outline" className="text-[11px]">
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1">
                      {canReorder && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            disabled={index === 0 || isSavingOrder}
                            onClick={() => handleMove(index, -1)}
                            aria-label="Move photo earlier"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            disabled={
                              index === filteredPhotos.length - 1 || isSavingOrder
                            }
                            onClick={() => handleMove(index, 1)}
                            aria-label="Move photo later"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                    <Button variant="outline" size="xs" onClick={() => openEdit(photo)}>
                      <Pencil className="mr-1 h-3 w-3" />
                      Edit
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Photo</DialogTitle>
            <DialogDescription>
              Update metadata, visibility, albums, and tags.
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-title">Title</Label>
                <Input
                  id="edit-title"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-alt">Alt text</Label>
                <Input
                  id="edit-alt"
                  required
                  value={editAltText}
                  onChange={(e) => setEditAltText(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-caption">Caption</Label>
                <Textarea
                  id="edit-caption"
                  rows={3}
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-tags">Tags (comma-separated)</Label>
                <Input
                  id="edit-tags"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="landscape, monochrome"
                />
              </div>

              {albums.length > 0 && (
                <div className="space-y-2">
                  <Label>Albums</Label>
                  <div className="grid max-h-36 gap-2 overflow-y-auto rounded-md border border-border p-2.5 sm:grid-cols-2">
                    {albums.map((album) => {
                      const checked = editAlbumIds.has(album.id);
                      return (
                        <label
                          key={album.id}
                          className="flex cursor-pointer items-center gap-2 text-xs"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(isChecked) => {
                              setEditAlbumIds((prev) => {
                                const next = new Set(prev);
                                if (isChecked) next.add(album.id);
                                else next.delete(album.id);
                                return next;
                              });
                            }}
                          />
                          <span className="truncate">{album.title}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                  <Switch
                    id="edit-published"
                    checked={editPublished}
                    onCheckedChange={setEditPublished}
                  />
                  <Label htmlFor="edit-published">Published</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="edit-featured"
                    checked={editFeatured}
                    onCheckedChange={setEditFeatured}
                  />
                  <Label htmlFor="edit-featured">Featured</Label>
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSavingEdit}>
                  {isSavingEdit && (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  )}
                  Save Changes
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={confirmBulkDeleteOpen} onOpenChange={setConfirmBulkDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {selectedIds.size} photo(s)?</DialogTitle>
            <DialogDescription>
              This will permanently remove the selected photos from the database and
              delete their assets from Cloudinary. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={isDeleting}
              onClick={() => setConfirmBulkDeleteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={isDeleting}
              onClick={handleBulkDelete}
            >
              {isDeleting && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Delete Permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
