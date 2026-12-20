
export type ImageFormat =
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export interface ImageSettings {
  width: number;
  height: number;
  quality: number;
  format: ImageFormat;
  background: string;
  transparent: boolean;
  zoom: number;
  positionX: number;
  positionY: number;
  targetBytes: number;
}

export interface ImageResult {
  blob: Blob;
  width: number;
  height: number;
  quality: number | null;
  targetReached: boolean;
}

export const MAX_FILE_BYTES = 20 * 1024 * 1024;

export const MAX_PIXELS = 16_000_000;

export const MAX_SIDE = 8192;

export function validateDimensions(
  width: number,
  height: number
) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1
  ) {
    throw new Error(
      "Width and height must be positive whole numbers."
    );
  }

  if (
    width > MAX_SIDE ||
    height > MAX_SIDE ||
    width * height > MAX_PIXELS
  ) {
    throw new Error(
      "Image dimensions exceed the current safety limit of 16 megapixels or 8192 pixels per side."
    );
  }
}

export async function loadImageFile(
  file: File
): Promise<ImageBitmap> {
  if (file.size === 0) {
    throw new Error("The selected file is empty.");
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new Error(
      "Please choose an image smaller than 20 MB."
    );
  }

  const header = new Uint8Array(
    await file.slice(0, 16).arrayBuffer()
  );

  const jpeg =
    header[0] === 255 &&
    header[1] === 216 &&
    header[2] === 255;

  const png =
    header[0] === 137 &&
    header[1] === 80 &&
    header[2] === 78 &&
    header[3] === 71 &&
    header[4] === 13 &&
    header[5] === 10 &&
    header[6] === 26 &&
    header[7] === 10;

  const webp =
    header[0] === 82 &&
    header[1] === 73 &&
    header[2] === 70 &&
    header[3] === 70 &&
    header[8] === 87 &&
    header[9] === 69 &&
    header[10] === 66 &&
    header[11] === 80;

  if (!jpeg && !png && !webp) {
    throw new Error(
      "Unsupported image. Select a valid JPG, PNG or WebP file."
    );
  }

  if (png) {
    const data = await file.slice(0, 24).arrayBuffer();

    if (data.byteLength < 24) {
      throw new Error("This PNG file is incomplete.");
    }

    const view = new DataView(data);

    validateDimensions(
      view.getUint32(16),
      view.getUint32(20)
    );
  }

  let bitmap: ImageBitmap;

  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(
      "The browser could not decode this image. It may be damaged or unsupported."
    );
  }

  try {
    validateDimensions(bitmap.width, bitmap.height);
  } catch (error) {
    bitmap.close();
    throw error;
  }

  return bitmap;
}

export function drawImageOutput(
  canvas: HTMLCanvasElement,
  image: ImageBitmap,
  settings: ImageSettings,
  crop: boolean,
  preview = false
) {
  const width = settings.width;
  const height = settings.height;

  validateDimensions(width, height);

  const scale = preview
    ? Math.min(1, 900 / Math.max(width, height))
    : 1;

  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error(
      "Your browser does not support image processing."
    );
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  if (
    settings.format === "image/jpeg" ||
    !settings.transparent
  ) {
    context.fillStyle = settings.background;

    context.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );
  }

  if (!crop) {
    context.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    );

    return;
  }

  const coverScale = Math.max(
    canvas.width / image.width,
    canvas.height / image.height
  );

  const zoom = Math.max(
    1,
    Math.min(5, settings.zoom)
  );

  const drawWidth =
    image.width * coverScale * zoom;

  const drawHeight =
    image.height * coverScale * zoom;

  const x =
    (canvas.width - drawWidth) *
    Math.max(
      0,
      Math.min(1, settings.positionX / 100)
    );

  const y =
    (canvas.height - drawHeight) *
    Math.max(
      0,
      Math.min(1, settings.positionY / 100)
    );

  context.drawImage(
    image,
    x,
    y,
    drawWidth,
    drawHeight
  );
}

function encode(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => {
        if (!blob) {
          reject(
            new Error(
              "The browser was unable to create the output image."
            )
          );

          return;
        }

        if (blob.type !== format) {
          reject(
            new Error(
              "Your browser does not support this output format."
            )
          );

          return;
        }

        resolve(blob);
      },
      format,
      quality
    );
  });
}

export async function processImage(
  image: ImageBitmap,
  settings: ImageSettings,
  crop: boolean
): Promise<ImageResult> {
  validateDimensions(
    settings.width,
    settings.height
  );

  if (
    !Number.isFinite(settings.quality) ||
    settings.quality < 1 ||
    settings.quality > 100
  ) {
    throw new Error("Choose a valid quality level.");
  }

  if (
    !Number.isFinite(settings.targetBytes) ||
    settings.targetBytes < 0
  ) {
    throw new Error("Enter a valid target size.");
  }

  const canvas = document.createElement("canvas");

  try {
    drawImageOutput(
      canvas,
      image,
      settings,
      crop
    );

    const maximumQuality = settings.quality / 100;

    let quality = maximumQuality;

    let blob = await encode(
      canvas,
      settings.format,
      quality
    );

    const target = settings.targetBytes;

    if (
      target > 0 &&
      settings.format !== "image/png" &&
      blob.size > target
    ) {
      const minimumQuality = 0.01;

      const smallest = await encode(
        canvas,
        settings.format,
        minimumQuality
      );

      if (smallest.size < blob.size) {
        blob = smallest;
        quality = minimumQuality;
      }

      if (smallest.size <= target) {
        let low = minimumQuality;
        let high = maximumQuality;

        for (let iteration = 0; iteration < 9; iteration++) {
          const middle = (low + high) / 2;

          const candidate = await encode(
            canvas,
            settings.format,
            middle
          );

          if (candidate.size <= target) {
            low = middle;
            blob = candidate;
            quality = middle;
          } else {
            high = middle;
          }
        }
      }
    }

    return {
      blob,

      width: settings.width,

      height: settings.height,

      quality:
        settings.format === "image/png"
          ? null
          : Math.round(quality * 100),

      targetReached:
        target === 0 || blob.size <= target
    };
  } finally {
    canvas.width = 1;
    canvas.height = 1;
  }
}

export function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024) {
    return (
      (bytes / (1024 * 1024)).toFixed(2) + " MB"
    );
  }

  if (bytes >= 1024) {
    return (bytes / 1024).toFixed(2) + " KB";
  }

  return bytes + " bytes";
}

export function extensionFor(format: ImageFormat) {
  if (format === "image/jpeg") return "jpg";
  if (format === "image/png") return "png";

  return "webp";
}
