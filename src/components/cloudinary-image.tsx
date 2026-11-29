import Image, { type ImageProps } from "next/image";

interface CloudinaryImageProps extends Omit<
  ImageProps,
  "src" | "placeholder" | "blurDataURL"
> {
  publicId: string;
  blurDataUrl?: string | null;
}

export function CloudinaryImage({
  publicId,
  blurDataUrl,
  alt,
  ...props
}: CloudinaryImageProps) {
  return (
    <Image
      src={publicId}
      alt={alt}
      placeholder={blurDataUrl ? "blur" : "empty"}
      blurDataURL={blurDataUrl || undefined}
      {...props}
    />
  );
}
