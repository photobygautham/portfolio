"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  FolderOpen,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { slugify } from "@/lib/validation";
import type { AdminAlbumItem } from "@/server/albums";
import {
  createAlbumAction,
  deleteAlbumAction,
  reorderAlbumsAction,
  updateAlbumAction,
} from "@/server/actions/albums";
import { CloudinaryImage } from "@/components/cloudinary-image";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

interface PhotoChoice {
  id: string;
  title: string;
}

export function AlbumsManager({
  initialAlbums,
  photoChoices,
}: {
  initialAlbums: AdminAlbumItem[];
  photoChoices: PhotoChoice[];
}) {
  const router = useRouter();
  const [localAlbums, setLocalAlbums] = React.useState(initialAlbums);
  const albums = localAlbums;
  const setAlbums = setLocalAlbums;
  const [draggedId, setDraggedId] = React.useState<string | null>(null);
  const [isSavingOrder, setIsSavingOrder] = React.useState(false);

  // Create/Edit modal state
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingAlbum, setEditingAlbum] = React.useState<AdminAlbumItem | null>(null);
  const [title, setTitle] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [slugEdited, setSlugEdited] = React.useState(false);
  const [description, setDescription] = React.useState("");
  const [coverPhotoId, setCoverPhotoId] = React.useState<string>("none");
  const [published, setPublished] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = React.useState<AdminAlbumItem | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);



  const openCreate = () => {
    setEditingAlbum(null);
    setTitle("");
    setSlug("");
    setSlugEdited(false);
    setDescription("");
    setCoverPhotoId("none");
    setPublished(true);
    setModalOpen(true);
  };

  const openEdit = (album: AdminAlbumItem) => {
    setEditingAlbum(album);
    setTitle(album.title);
    setSlug(album.slug);
    setSlugEdited(true);
    setDescription(album.description ?? "");
    setCoverPhotoId(album.coverPhotoId ?? "none");
    setPublished(album.published);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload = {
      title,
      slug,
      description: description.trim() || null,
      coverPhotoId: coverPhotoId !== "none" ? coverPhotoId : null,
      published,
    };

    const res = editingAlbum
      ? await updateAlbumAction(editingAlbum.id, payload)
      : await createAlbumAction(payload);

    setIsSubmitting(false);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to save album");
      return;
    }

    toast.success(editingAlbum ? "Album updated" : "Album created");
    setModalOpen(false);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const res = await deleteAlbumAction(deleteTarget.id);
    setIsDeleting(false);
    setDeleteTarget(null);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to delete album");
      return;
    }
    toast.success("Album deleted");
    router.refresh();
  };

  const persistOrder = async (next: AdminAlbumItem[]) => {
    setAlbums(next);
    setIsSavingOrder(true);
    const res = await reorderAlbumsAction(next.map((a) => a.id));
    setIsSavingOrder(false);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to save album order");
      router.refresh();
      return;
    }
    toast.success("Album order saved");
    router.refresh();
  };

  const moveIndex = async (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= albums.length || fromIndex === toIndex) return;
    const next = [...albums];
    const [moved] = next.splice(fromIndex, 1);
    if (moved) {
      next.splice(toIndex, 0, moved);
      await persistOrder(next);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {isSavingOrder
            ? "Saving order..."
            : "Drag albums or use arrows to reorder display order."}
        </p>
        <Button size="sm" onClick={openCreate}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          New Album
        </Button>
      </div>

      {albums.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <p className="text-sm text-muted-foreground">No albums yet.</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={openCreate}>
              Create your first album
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {albums.map((album, index) => (
            <Card
              key={album.id}
              draggable
              onDragStart={() => setDraggedId(album.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={async () => {
                if (!draggedId || draggedId === album.id) {
                  setDraggedId(null);
                  return;
                }
                const from = albums.findIndex((a) => a.id === draggedId);
                const to = albums.findIndex((a) => a.id === album.id);
                setDraggedId(null);
                await moveIndex(from, to);
              }}
              onDragEnd={() => setDraggedId(null)}
              className={`transition-opacity ${draggedId === album.id ? "opacity-50" : ""}`}
            >
              <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="flex items-center gap-4">
                  <GripVertical
                    className="h-4 w-4 shrink-0 cursor-grab text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md bg-muted">
                    {album.coverPhoto ? (
                      <CloudinaryImage
                        publicId={album.coverPhoto.publicId}
                        blurDataUrl={album.coverPhoto.blurDataUrl}
                        alt={album.coverPhoto.title}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                        No cover
                      </div>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-medium">{album.title}</h2>
                      <Badge variant={album.published ? "secondary" : "outline"}>
                        {album.published ? "Published" : "Draft"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      /{album.slug} · {album.photoCount} photo
                      {album.photoCount === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    disabled={index === 0 || isSavingOrder}
                    onClick={() => moveIndex(index, index - 1)}
                    aria-label="Move album up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    disabled={index === albums.length - 1 || isSavingOrder}
                    onClick={() => moveIndex(index, index + 1)}
                    aria-label="Move album down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Link
                    href={`/admin/albums/${album.id}`}
                    className={buttonVariants({ variant: "outline", size: "xs" })}
                  >
                    <FolderOpen className="mr-1 h-3 w-3" />
                    Photos
                  </Link>
                  <Button variant="outline" size="xs" onClick={() => openEdit(album)}>
                    <Pencil className="mr-1 h-3 w-3" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => setDeleteTarget(album)}
                    aria-label={`Delete ${album.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingAlbum ? "Edit Album" : "New Album"}</DialogTitle>
            <DialogDescription>
              Configure album metadata, cover photo, and visibility.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="album-title">Title</Label>
              <Input
                id="album-title"
                required
                value={title}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setTitle(nextTitle);
                  if (!slugEdited) {
                    setSlug(slugify(nextTitle));
                  }
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="album-slug">Slug</Label>
              <Input
                id="album-slug"
                required
                value={slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setSlug(slugify(e.target.value));
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="album-desc">Description</Label>
              <Textarea
                id="album-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="album-cover">Cover Photo</Label>
              <Select
                value={coverPhotoId}
                onValueChange={(value) => setCoverPhotoId(value ?? "none")}
              >
                <SelectTrigger id="album-cover" className="w-full">
                  <SelectValue placeholder="No cover photo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No cover photo</SelectItem>
                  {photoChoices.map((photo) => (
                    <SelectItem key={photo.id} value={photo.id}>
                      {photo.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="album-published"
                checked={published}
                onCheckedChange={setPublished}
              />
              <Label htmlFor="album-published">Published</Label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                {editingAlbum ? "Save" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete &ldquo;{deleteTarget?.title}&rdquo;?</DialogTitle>
            <DialogDescription>
              This deletes the album record only. Photos inside the album will remain in
              your library.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={isDeleting}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button variant="destructive" disabled={isDeleting} onClick={handleDelete}>
              {isDeleting && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Delete Album
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
