import type { ImageLoaderProps } from "next/image";
import { buildCloudinaryUrl, snapToCloudinaryWidth } from "@/lib/cloudinary-url";

export default function cloudinaryLoader({ src, width }: ImageLoaderProps): string {
  if (src.startsWith("/") || src.startsWith("http://") || src.startsWith("https://")) {
    return src;
  }
  const snappedWidth = snapToCloudinaryWidth(width);
  return buildCloudinaryUrl(src, snappedWidth);
}

