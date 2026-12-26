export interface PreparedFoodImage {
  uploadFile: File;
  thumbnailDataUrl: string | null;
  originalBytes: number;
  processedBytes: number;
  width: number;
  height: number;
  preprocessMs: number;
}

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
]);

const MAX_RAW_BYTES = 20 * 1024 * 1024; // 20 MB raw input guard before resize
const MAX_UPLOAD_DIMENSION = 768;
const THUMB_DIMENSION = 320;

export function validateFoodImageFile(file: File): string | null {
  const mime =
    file.type.toLowerCase() === "image/jpg"
      ? "image/jpeg"
      : file.type.toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(mime)) {
    return "Unsupported image format. Please use JPEG, PNG, WebP, or HEIC.";
  }
  if (file.size === 0) {
    return "Selected image file is empty.";
  }
  if (file.size > MAX_RAW_BYTES) {
    return "Image file is too large (max 20 MB before compression).";
  }
  return null;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Resizes and compresses a food photo ONCE on the client (max 1024px JPEG)
 * while producing a small thumbnail data URL in the same decode pass.
 */
export async function prepareFoodImageForUpload(
  file: File
): Promise<PreparedFoodImage> {
  const t0 = performance.now();
  const validationErr = validateFoodImageFile(file);
  if (validationErr) {
    throw new Error(validationErr);
  }

  const normalizedMime =
    file.type.toLowerCase() === "image/jpg"
      ? "image/jpeg"
      : file.type.toLowerCase();

  // HEIC often cannot be decoded on Canvas outside Safari; pass directly if <= 4 MB
  if (normalizedMime === "image/heic") {
    if (file.size > 4 * 1024 * 1024) {
      throw new Error(
        "HEIC images over 4 MB cannot be resized in this browser. Please convert to JPEG or PNG."
      );
    }
    return {
      uploadFile: file,
      thumbnailDataUrl: null,
      originalBytes: file.size,
      processedBytes: file.size,
      width: 0,
      height: 0,
      preprocessMs: Math.round(performance.now() - t0),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;

    const scale = Math.min(1, MAX_UPLOAD_DIMENSION / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Unable to initialize image canvas context.");
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Output JPEG at 0.74 quality (~45-95 KB) for 2-3x faster mobile upload & Gemini Vision parsing
    let compressedBlob = await canvasToBlob(canvas, "image/jpeg", 0.74);
    if (compressedBlob && compressedBlob.size > 900 * 1024) {
      compressedBlob = await canvasToBlob(canvas, "image/jpeg", 0.62);
    }

    const uploadFile =
      compressedBlob && compressedBlob.size < file.size
        ? new File(
            [compressedBlob],
            file.name.replace(/\.[^.]+$/, "") + ".jpg",
            { type: "image/jpeg" }
          )
        : compressedBlob && scale < 1
          ? new File(
              [compressedBlob],
              file.name.replace(/\.[^.]+$/, "") + ".jpg",
              { type: "image/jpeg" }
            )
          : file;

    // Reuse already-resized canvas to generate lightweight history thumbnail
    const thumbScale = Math.min(1, THUMB_DIMENSION / Math.max(targetW, targetH));
    const thumbW = Math.max(1, Math.round(targetW * thumbScale));
    const thumbH = Math.max(1, Math.round(targetH * thumbScale));
    const thumbCanvas = document.createElement("canvas");
    thumbCanvas.width = thumbW;
    thumbCanvas.height = thumbH;
    const thumbCtx = thumbCanvas.getContext("2d");
    let thumbnailDataUrl: string | null = null;
    if (thumbCtx) {
      thumbCtx.drawImage(canvas, 0, 0, thumbW, thumbH);
      thumbnailDataUrl = thumbCanvas.toDataURL("image/jpeg", 0.72);
    }

    return {
      uploadFile,
      thumbnailDataUrl,
      originalBytes: file.size,
      processedBytes: uploadFile.size,
      width: targetW,
      height: targetH,
      preprocessMs: Math.round(performance.now() - t0),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
