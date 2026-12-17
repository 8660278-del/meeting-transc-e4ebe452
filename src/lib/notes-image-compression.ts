import type { NotePhoto } from "@/lib/notes-protocol";

const MAX_IMAGE_SIDE = 1600;
const JPEG_QUALITY = 0.82;

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Не удалось прочитать изображение."));
    reader.readAsDataURL(blob);
  });
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Не удалось открыть изображение."));
    image.src = url;
  });
}

async function compressImage(file: File): Promise<{ dataUrl: string; size: number }> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await loadImage(objectUrl);
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Сжатие не поддерживается этим браузером.");

    context.fillStyle = "white";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY);
    });
    if (!blob) throw new Error("Не удалось сжать изображение.");

    return { dataUrl: await readBlob(blob), size: blob.size };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function preparePhotos(files: File[], compress: boolean): Promise<NotePhoto[]> {
  const images = files.filter((file) => file.type.startsWith("image/"));
  if (images.length === 0) throw new Error("Выберите файлы изображений.");

  return Promise.all(
    images.map(async (file, index) => {
      if (!compress) {
        return {
          id: crypto.randomUUID(),
          name: file.name || `Фото ${index + 1}.jpg`,
          dataUrl: await readBlob(file),
          size: file.size,
        };
      }

      try {
        const compressed = await compressImage(file);
        return {
          id: crypto.randomUUID(),
          name: file.name || `Фото ${index + 1}.jpg`,
          ...compressed,
        };
      } catch {
        return {
          id: crypto.randomUUID(),
          name: file.name || `Фото ${index + 1}.jpg`,
          dataUrl: await readBlob(file),
          size: file.size,
        };
      }
    }),
  );
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}
