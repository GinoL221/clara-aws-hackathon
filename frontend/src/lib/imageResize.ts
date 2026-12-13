export const MAX_IMAGE_SIDE_PX = 1600;
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

export type SupportedImageMime = "image/jpeg" | "image/png";

export interface PreparedImage {
  imageBase64: string;
  mimeType: SupportedImageMime;
}

export function isSupportedImageFile(file: File): boolean {
  return file.type === "image/jpeg" || file.type === "image/png";
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read file"));
      }
    };
    reader.onerror = () => reject(new Error("FileReader error"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image decode error"));
    img.src = src;
  });
}

function estimateBase64Bytes(base64: string): number {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

/**
 * Resizes a JPG/PNG image in the browser to <= 1600px on its longest side
 * and ensures the resulting payload stays within the 3 MB backend limit (RF-03).
 */
export async function prepareImageForUpload(file: File): Promise<PreparedImage> {
  if (!isSupportedImageFile(file)) {
    throw new Error("UNSUPPORTED_IMAGE");
  }

  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const longestSide = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const scale = longestSide > MAX_IMAGE_SIDE_PX ? MAX_IMAGE_SIDE_PX / longestSide : 1;
  const targetWidth = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const targetHeight = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("CANVAS_UNAVAILABLE");
  }
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const mimeType: SupportedImageMime = file.type === "image/png" ? "image/png" : "image/jpeg";

  if (mimeType === "image/png") {
    const pngDataUrl = canvas.toDataURL("image/png");
    const pngBase64 = pngDataUrl.split(",")[1] ?? "";
    if (pngBase64 && estimateBase64Bytes(pngBase64) <= MAX_IMAGE_BYTES) {
      return { imageBase64: pngBase64, mimeType: "image/png" };
    }
  }

  // Fallback or JPEG path: step quality down if needed to fit <= 3 MB
  const qualities = [0.86, 0.72, 0.56];
  for (const quality of qualities) {
    const jpegDataUrl = canvas.toDataURL("image/jpeg", quality);
    const jpegBase64 = jpegDataUrl.split(",")[1] ?? "";
    if (jpegBase64 && estimateBase64Bytes(jpegBase64) <= MAX_IMAGE_BYTES) {
      return { imageBase64: jpegBase64, mimeType: "image/jpeg" };
    }
  }

  throw new Error("IMAGE_TOO_LARGE");
}
