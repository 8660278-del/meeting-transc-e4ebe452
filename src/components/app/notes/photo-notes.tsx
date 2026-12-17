import { useRef } from "react";
import { Camera, Check, ImagePlus, Paperclip, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { WorkspaceSection } from "@/components/app/notes/workspace-section";
import { formatFileSize } from "@/lib/notes-image-compression";
import type { NotePhoto } from "@/lib/notes-protocol";
import { cn } from "@/lib/utils";

interface PhotoNotesProps {
  photos: NotePhoto[];
  compress: boolean;
  processing: boolean;
  onCompressChange: (value: boolean) => void;
  onAdd: (files: File[]) => Promise<void>;
  onRemove: (id: string) => void;
}

export function PhotoNotes({
  photos,
  compress,
  processing,
  onCompressChange,
  onAdd,
  onRemove,
}: PhotoNotesProps) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const handleFiles = async (fileList: FileList | null, reset: () => void) => {
    const files = Array.from(fileList ?? []);
    if (files.length === 0) return;

    try {
      await onAdd(files);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Не удалось добавить фотографии.");
    } finally {
      reset();
    }
  };

  return (
    <WorkspaceSection
      number="03"
      title="Рукописные заметки"
      description="Добавьте фото блокнота или доски — они станут визуальным чек-листом для отправки."
    >
      <input
        id="photo-gallery"
        ref={galleryRef}
        aria-label="Фото блокнота или доски"
        className="sr-only"
        type="file"
        accept="image/*"
        multiple
        disabled={processing}
        onChange={(event) => {
          const input = event.currentTarget;
          void handleFiles(input.files, () => {
            input.value = "";
          });
        }}
      />
      <input
        id="photo-camera"
        ref={cameraRef}
        aria-label="Снять фотозаметку"
        className="sr-only"
        type="file"
        accept="image/*"
        capture="environment"
        disabled={processing}
        onChange={(event) => {
          const input = event.currentTarget;
          void handleFiles(input.files, () => {
            input.value = "";
          });
        }}
      />

      {photos.length === 0 ? (
        <div className="mb-5 rounded-lg border border-dashed border-input bg-muted/45 px-5 py-8 text-center">
          <ImagePlus className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium">Пока нет фотозаметок</p>
          <p className="mt-1 text-sm leading-5 text-muted-foreground">
            Снимки не отправляются в нейросеть автоматически.
          </p>
        </div>
      ) : (
        <div className="mb-5 grid grid-cols-2 gap-3">
          {photos.map((photo, index) => (
            <figure key={photo.id} className="group relative min-w-0 overflow-hidden rounded-lg border">
              <img
                src={photo.dataUrl}
                alt={`Рукописная заметка ${index + 1}: ${photo.name}`}
                loading="lazy"
                className="aspect-[4/3] w-full bg-muted object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-primary/90 px-2.5 py-2 text-primary-foreground">
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{photo.name}</span>
                </div>
                <p className="mt-0.5 pl-5 text-[11px] text-primary-foreground/70">
                  {formatFileSize(photo.size)}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="absolute right-2 top-2 h-8 w-8 bg-card/95 text-foreground shadow-sm hover:bg-card"
                aria-label={`Удалить фото ${index + 1}`}
                onClick={() => onRemove(photo.id)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </figure>
          ))}
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Button type="button" className="h-auto min-h-11 whitespace-normal px-3" disabled={processing} onClick={() => galleryRef.current?.click()}>
          <ImagePlus aria-hidden="true" />
          {processing ? "Обрабатываем фото…" : "Добавить фото блокнота / доски"}
        </Button>
        <Button type="button" variant="outline" className="h-11" disabled={processing} onClick={() => cameraRef.current?.click()}>
          <Camera aria-hidden="true" />Камера
        </Button>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4 rounded-lg bg-muted px-4 py-3">
        <div className="min-w-0">
          <label htmlFor="compress-photos" className="text-sm font-medium">
            Сжимать фотографии
          </label>
          <p className="mt-0.5 text-xs leading-4 text-muted-foreground">До 1600 px для быстрой загрузки</p>
        </div>
        <Switch
          id="compress-photos"
          checked={compress}
          onCheckedChange={onCompressChange}
          aria-label="Сжимать фотографии"
        />
      </div>

      {photos.length > 0 && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-accent bg-accent/55 p-3 text-sm text-accent-foreground">
          <Paperclip className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Не забудьте прикрепить в нейросервисе: <strong>{photos.length} фото</strong>
          </p>
        </div>
      )}
    </WorkspaceSection>
  );
}
