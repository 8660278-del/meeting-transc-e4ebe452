import { createFileRoute } from "@tanstack/react-router";
import { QuickProtocol } from "@/components/app/quick-protocol";
import { InstructionsDialog } from "@/components/app/instructions-dialog";
import { NotesProtocol } from "@/components/app/notes-protocol";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AudioLines, NotebookPen } from "lucide-react";
import { z } from "zod";

export const Route = createFileRoute("/")({
  validateSearch: z.object({ source: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Расшифровка встреч — ГК «ПИР»" },
      { name: "description", content: "Протокол встречи из аудиозаписи, текстовых тезисов и фотографий заметок — единый инструмент ГК «ПИР»." },
      { property: "og:title", content: "Расшифровка встреч и протоколы — ГК «ПИР»" },
      { property: "og:description", content: "Соберите аудио или заметки встречи и подготовьте промпт для нейросети." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { source } = Route.useSearch();
  const navigate = Route.useNavigate();
  const activeSource = source === "notes" ? "notes" : "audio";
  return (
    <div className="container mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <header className="relative overflow-hidden rounded-2xl border bg-card px-6 py-8 sm:px-10 sm:py-10">
          <div aria-hidden className="pattern-grid pointer-events-none absolute inset-0 opacity-60" />
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium tracking-wide text-primary uppercase">
                ГК «ПИР» · Партнёрство Инвестиции Развитие
              </span>
              <InstructionsDialog />
            </div>
            <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Расшифровка встреч и протоколы
            </h1>
            <p className="max-w-xl text-base text-muted-foreground">
              Выберите источник встречи: аудиозапись или заметки, тезисы и фото.
              Подготовьте готовый промпт для выбранной нейросети.
            </p>
          </div>
        </header>
        <Tabs value={activeSource} onValueChange={(value) => void navigate({ search: (previous) => ({ ...previous, source: value }) })}>
          <TabsList aria-label="Источник данных встречи" className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl border p-1.5">
            <TabsTrigger value="audio" className="min-h-12 gap-2 rounded-lg px-2 whitespace-normal data-[state=active]:text-primary">
              <AudioLines className="hidden size-4 shrink-0 sm:block" />Из аудиозаписи
            </TabsTrigger>
            <TabsTrigger value="notes" className="min-h-12 gap-2 rounded-lg px-2 whitespace-normal data-[state=active]:text-primary">
              <NotebookPen className="hidden size-4 shrink-0 sm:block" />Из заметок и записей
            </TabsTrigger>
          </TabsList>
          <TabsContent value="audio" forceMount className="mt-5 data-[state=inactive]:hidden"><QuickProtocol /></TabsContent>
          <TabsContent value="notes" forceMount className="mt-5 data-[state=inactive]:hidden"><NotesProtocol active={activeSource === "notes"} /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
