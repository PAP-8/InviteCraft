/**
 * Client-side image compression using HTML5 Canvas.
 * Compresses uploads before storing them in Firebase Storage or falling back to
 * base64 Data URLs in localStorage/Firestore drafts, keeping payloads well below
 * Firestore's 1 MiB document limit and localStorage's ~5 MiB quota.
 */

export interface CompressedImageResult {
  dataUrl: string;
  blob: Blob;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

export interface CompressOptions {
  /** Maximum edge length (width or height) in pixels. */
  maxDimension?: number;
  /** Target JPEG/WebP quality (0–1). */
  quality?: number;
  /** Prefer WebP when supported; falls back cleanly to JPEG. */
  mimeType?: 'image/webp' | 'image/jpeg';
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode the selected image file.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas compression failed.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not convert compressed image to Data URL.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed reading compressed image data.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Resizes and compresses an image file in the browser. If the first pass is
 * still larger than ~280 KB, performs a second lower-quality pass so offline
 * base64 drafts stay snappy and reliable on mobile devices.
 */
export async function compressImageFile(
  file: File,
  options: CompressOptions = {}
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const maxDimension = options.maxDimension ?? 1280;
  const preferredMime = options.mimeType ?? 'image/webp';
  const quality = options.quality ?? 0.8;

  const img = await loadImage(file);
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available in this browser.');
  }
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let blob = await canvasToBlob(canvas, preferredMime, quality);
  // Some older browsers ignore image/webp and emit image/png; fall back to JPEG if too large.
  const actualMime = blob.type === 'image/png' ? 'image/jpeg' : blob.type;
  if (actualMime !== blob.type) {
    blob = await canvasToBlob(canvas, actualMime, quality);
  }

  // Secondary compression pass when storing as Data URL inside localStorage/Firestore.
  if (blob.size > 280 * 1024) {
    blob = await canvasToBlob(canvas, 'image/jpeg', 0.65);
  }

  const dataUrl = await blobToDataUrl(blob);
  return {
    dataUrl,
    blob,
    originalBytes: file.size,
    compressedBytes: blob.size,
    width: targetWidth,
    height: targetHeight,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
