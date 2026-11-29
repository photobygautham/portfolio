import exifr from "exifr";

export interface ExtractedExif {
  takenAt: string | null;
  cameraMake: string | null;
  cameraModel: string | null;
  lensModel: string | null;
  focalLength: string | null;
  aperture: string | null;
  shutterSpeed: string | null;
  iso: number | null;
}

export interface PreparedImage {
  blob: Blob;
  width: number;
  height: number;
  blurDataUrl: string;
  exif: ExtractedExif;
}

function formatShutterSpeed(exposureTime: unknown): string | null {
  if (
    typeof exposureTime !== "number" ||
    !Number.isFinite(exposureTime) ||
    exposureTime <= 0
  ) {
    return null;
  }
  if (exposureTime < 1) {
    const denominator = Math.round(1 / exposureTime);
    return `1/${denominator}s`;
  }
  const rounded = Number(exposureTime.toFixed(1));
  return `${rounded}s`;
}

function formatAperture(fNumber: unknown): string | null {
  if (typeof fNumber !== "number" || !Number.isFinite(fNumber) || fNumber <= 0) {
    return null;
  }
  return `f/${Number(fNumber.toFixed(1))}`;
}

function formatFocalLength(focalLength: unknown): string | null {
  if (
    typeof focalLength !== "number" ||
    !Number.isFinite(focalLength) ||
    focalLength <= 0
  ) {
    return null;
  }
  return `${Math.round(focalLength)}mm`;
}

function cleanString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function extractExif(file: File): Promise<ExtractedExif> {
  try {
    // Explicitly disable GPS parsing so location coordinates are never read or stored.
    const data = await exifr.parse(file, {
      tiff: true,
      exif: true,
      gps: false,
      xmp: false,
      icc: false,
    });

    if (!data || typeof data !== "object") {
      return {
        takenAt: null,
        cameraMake: null,
        cameraModel: null,
        lensModel: null,
        focalLength: null,
        aperture: null,
        shutterSpeed: null,
        iso: null,
      };
    }

    const rawDate = data.DateTimeOriginal ?? data.CreateDate;
    const takenAt =
      rawDate instanceof Date && !Number.isNaN(rawDate.getTime())
        ? rawDate.toISOString()
        : null;

    const rawIso = typeof data.ISO === "number" ? Math.round(data.ISO) : null;

    return {
      takenAt,
      cameraMake: cleanString(data.Make),
      cameraModel: cleanString(data.Model),
      lensModel: cleanString(data.LensModel ?? data.Lens),
      focalLength: formatFocalLength(data.FocalLength),
      aperture: formatAperture(data.FNumber),
      shutterSpeed: formatShutterSpeed(data.ExposureTime),
      iso: rawIso && rawIso > 0 ? rawIso : null,
    };
  } catch {
    return {
      takenAt: null,
      cameraMake: null,
      cameraModel: null,
      lensModel: null,
      focalLength: null,
      aperture: null,
      shutterSpeed: null,
      iso: null,
    };
  }
}

async function decodeImageSource(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      cleanup: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("Failed to decode image"));
    element.src = objectUrl;
  });

  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    cleanup: () => URL.revokeObjectURL(objectUrl),
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Failed to encode image blob"));
          return;
        }
        resolve(blob);
      },
      type,
      quality
    );
  });
}

/**
 * Extracts EXIF (without GPS), downscales the image client-side so its long edge
 * is at most 3000px (stripping embedded EXIF/GPS via canvas re-encode), and
 * generates a tiny blur placeholder data URL.
 */
export async function prepareUploadImage(
  file: File,
  maxLongEdge = 3000
): Promise<PreparedImage> {
  const exif = await extractExif(file);
  const decoded = await decodeImageSource(file);

  try {
    const longEdge = Math.max(decoded.width, decoded.height);
    const scale = longEdge > maxLongEdge ? maxLongEdge / longEdge : 1;
    const targetWidth = Math.max(1, Math.round(decoded.width * scale));
    const targetHeight = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context is unavailable");
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    decoded.draw(ctx, targetWidth, targetHeight);

    const blob = await canvasToBlob(canvas, "image/jpeg", 0.9);

    // Generate tiny blur placeholder (~24px wide)
    const blurWidth = 24;
    const blurHeight = Math.max(1, Math.round((targetHeight / targetWidth) * blurWidth));
    const blurCanvas = document.createElement("canvas");
    blurCanvas.width = blurWidth;
    blurCanvas.height = blurHeight;
    const blurCtx = blurCanvas.getContext("2d");
    if (!blurCtx) {
      throw new Error("Blur canvas 2D context is unavailable");
    }
    blurCtx.drawImage(canvas, 0, 0, blurWidth, blurHeight);
    const blurDataUrl = blurCanvas.toDataURL("image/jpeg", 0.55);

    return {
      blob,
      width: targetWidth,
      height: targetHeight,
      blurDataUrl,
      exif,
    };
  } finally {
    decoded.cleanup();
  }
}

export function filenameToTitle(filename: string): string {
  const withoutExt = filename.replace(/\.[^/.]+$/, "");
  const cleaned = withoutExt.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return "Untitled Photograph";
  }
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
