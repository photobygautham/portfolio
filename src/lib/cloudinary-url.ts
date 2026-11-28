import { clientEnv } from "@/env";

/**
 * Fixed delivery widths to avoid generating unbounded derived variants
 * and exhausting Cloudinary free-tier transformation quota.
 */
export const CLOUDINARY_WIDTHS = [400, 800, 1200, 2000] as const;
export type CloudinaryWidth = (typeof CLOUDINARY_WIDTHS)[number];

export function snapToCloudinaryWidth(requestedWidth: number): CloudinaryWidth {
  for (const w of CLOUDINARY_WIDTHS) {
    if (requestedWidth <= w) {
      return w;
    }
  }
  return 2000;
}

/**
 * Builds a Cloudinary transformation delivery URL from a public_id.
 * Never links raw originals; f_auto,q_auto,c_limit transformations strip EXIF/GPS metadata.
 */
export function buildCloudinaryUrl(
  publicId: string,
  width: CloudinaryWidth = 1200
): string {
  const cloudName = clientEnv.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const cleanId = publicId.replace(/^\/+/, "");
  return `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto,c_limit,w_${width}/${cleanId}`;
}

export function buildCloudinarySrcSet(publicId: string): string {
  return CLOUDINARY_WIDTHS.map((w) => `${buildCloudinaryUrl(publicId, w)} ${w}w`).join(
    ", "
  );
}
