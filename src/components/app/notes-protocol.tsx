import { useEffect, useState } from "react";
import {
  Check,
  ClipboardPaste,
  Eraser,
  Mic,
  Square,
  Plus,
  Settings2,
  UsersRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { PhotoNotes } from "@/components/app/notes/photo-notes";
import { PromptLauncher, type AiService } from "@/components/app/notes/prompt-launcher";
import { SettingsDialog } from "@/components/app/notes/settings-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { WorkspaceSection } from "@/components/app/notes/workspace-section";
import { copyTextToClipboard } from "@/lib/notes-clipboard";
import { preparePhotos } from "@/lib/notes-image-compression";
import {
  buildProtocolPrompt,
  createFreshDraft,
  defaultDirectory,
  emptyDraft,
  type DirectorySettings,
  type MeetingDraft,
} from "@/lib/notes-protocol";
import { cn } from "@/lib/utils";
import { useNotesDictation } from "@/hooks/use-notes-dictation";

const serviceUrls: Record<AiService, string> = {
  google: "https://www.google.com/",
  gemini: "https://gemini.google.com/app",
  deepseek: "https://chat.deepseek.com/",
};

type ClearAction = "notes" | "all" | null;

export function NotesProtocol({ active }: { active: boolean }) {
  const [draft, setDraft] = useState<MeetingDraft>(emptyDraft);
  const [settings, setSettings] = useState<DirectorySettings>(defaultDirectory);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [manualParticipant, setManualParticipant] = useState("");
  const [compressPhotos, setCompressPhotos] = useState(true);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [clearAction, setClearAction] = useState<ClearAction>(null);
  const dictation = useNotesDictation((text) => {
    setDraft((current) => ({ ...current, notes: current.notes ? `${current.notes.trimEnd()}\n${text}` : text }));
  }, active);

  useEffect(() => {
    setDraft(createFreshDraft());
  }, []);

  const updateDraft = <Key extends keyof MeetingDraft>(key: Key, value: MeetingDraft[Key]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const toggleParticipant = (id: string) => {
    setDraft((current) => ({
      ...current,
      participantIds: current.participantIds.includes(id)
        ? current.participantIds.filter((participantId) => participantId !== id)
        : [...current.participantIds, id],
    }));
  };

  const addManualParticipant = () => {
    const name = manualParticipant.trim();
    if (!name) return;
    if (
      draft.customParticipants.some((participant) => participant.toLowerCase() === name.toLowerCase()) ||
      settings.employees.some((employee) => employee.name.toLowerCase() === name.toLowerCase())
    ) {
      toast.error("Этот участник уже добавлен.");
      return;
    }

    updateDraft("customParticipants", [...draft.customParticipants, name]);
    setManualParticipant("");
  };

  const pasteAgenda = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        toast.error("Буфер обмена пуст.");
        return;
      }
      updateDraft("agenda", draft.agenda.trim() ? `${draft.agenda.trimEnd()}\n${text}` : text);
      toast.success("Повестка вставлена из буфера обмена.");
    } catch {
      toast.error("Браузер не разрешил чтение буфера. Вставьте текст в поле вручную.");
    }
  };

  const addPhotos = async (files: File[]) => {
    setProcessingPhotos(true);
    try {
      const prepared = await preparePhotos(files, compressPhotos);
      setDraft((current) => ({ ...current, photos: [...current.photos, ...prepared] }));
      toast.success(`Добавлено фотографий: ${prepared.length}. Не забудьте прикрепить их к запросу.`);
    } finally {
      setProcessingPhotos(false);
    }
  };

  const copyPrompt = async () => {
    try {
      await copyTextToClipboard(buildProtocolPrompt(draft, settings));
      toast.success("Промпт скопирован в буфер обмена.");
    } catch {
      toast.error("Не удалось скопировать промпт. Разрешите доступ к буферу обмена.");
    }
  };

  const openAiService = async (service: AiService) => {
    const prompt = buildProtocolPrompt(draft, settings);
    const openedWindow = window.open(serviceUrls[service], "_blank");
    if (openedWindow) openedWindow.opener = null;

    try {
      await copyTextToClipboard(prompt);
      toast.success("Промпт скопирован! Вставьте его в открывшемся окне, прикрепите фото и нажмите Отправить", {
        duration: 7000,
      });
    } catch {
      toast.error("Сервис открыт, но промпт не скопирован. Разрешите доступ к буферу обмена.");
    }

    if (!openedWindow) {
      toast.error("Браузер заблокировал новую вкладку. Разрешите всплывающие окна для этого приложения.");
    }
  };

  const confirmClear = () => {
    if (clearAction === "notes") {
      updateDraft("notes", "");
      toast.success("Поле тезисов очищено.");
    }
    if (clearAction === "all") {
      setDraft(createFreshDraft());
      setManualParticipant("");
      toast.success("Форма готова для новой встречи. Справочник сохранён.");
    }
    setClearAction(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">Протокол из заметок и записей</h2>
          <p className="mt-1 text-xs text-muted-foreground">Соберите материалы. Нейросеть сначала задаст 3–5 вопросов, затем составит протокол.</p>
          <p className="mt-2 text-xs text-muted-foreground">Ввод сохраняется при переключении вкладок, но не после перезагрузки. Справочник можно экспортировать.</p>
        </div>
        <Button type="button" variant="outline" className="shrink-0" onClick={() => setSettingsOpen(true)}>
          <Settings2 aria-hidden="true" />Справочник и настройки
        </Button>
      </div>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <WorkspaceSection
              number="01"
              title="Паспорт совещания"
              description="Регламентированные сведения, которые лягут в основу итогового документа."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="meeting-date" className="mb-2 block text-sm font-semibold">
                    Дата
                  </label>
                  <Input
                    id="meeting-date"
                    type="date"
                    value={draft.date}
                    onChange={(event) => updateDraft("date", event.target.value)}
                    className="h-12 text-base"
                  />
                </div>
                <div>
                  <label htmlFor="meeting-time" className="mb-2 block text-sm font-semibold">
                    Время
                  </label>
                  <Input
                    id="meeting-time"
                    type="time"
                    value={draft.time}
                    onChange={(event) => updateDraft("time", event.target.value)}
                    className="h-12 text-base"
                  />
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="meeting-topic" className="mb-2 block text-sm font-semibold">
                  Тема / Название встречи
                </label>
                <Input
                  id="meeting-topic"
                  value={draft.topic}
                  onChange={(event) => updateDraft("topic", event.target.value)}
                  placeholder="Например, Еженедельный статус проекта"
                  autoComplete="off"
                  className="h-12 text-base"
                />
              </div>

              <fieldset className="mt-6">
                <legend className="text-sm font-semibold">Участники</legend>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Выберите сотрудников из справочника одним нажатием или добавьте имя вручную.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {settings.employees.map((employee) => {
                    const selected = draft.participantIds.includes(employee.id);
                    return (
                      <button
                        key={employee.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleParticipant(employee.id)}
                        className={cn(
                          "inline-flex min-h-10 max-w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                          selected
                            ? "border-primary bg-accent text-accent-foreground"
                            : "bg-card hover:bg-muted",
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border",
                            selected ? "border-primary bg-primary text-primary-foreground" : "border-input",
                          )}
                          aria-hidden="true"
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{employee.name}</span>
                          {employee.role && (
                            <span className="block truncate text-xs text-muted-foreground">{employee.role}</span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                  {settings.employees.length === 0 && (
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-md border border-dashed px-3.5 text-sm text-muted-foreground hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <UsersRound className="h-4 w-4" aria-hidden="true" />
                      Заполнить справочник команды
                    </button>
                  )}
                </div>

                {draft.customParticipants.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2" aria-label="Добавленные вручную участники">
                    {draft.customParticipants.map((participant) => (
                      <li
                        key={participant}
                        className="inline-flex max-w-full items-center gap-2 rounded-md bg-secondary px-3 py-2 text-sm text-secondary-foreground"
                      >
                        <span className="truncate">{participant}</span>
                        <button
                          type="button"
                          aria-label={`Удалить участника ${participant}`}
                          className="shrink-0 rounded-sm hover:text-destructive focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() =>
                            updateDraft(
                              "customParticipants",
                              draft.customParticipants.filter((name) => name !== participant),
                            )
                          }
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <Input
                    aria-label="Добавить участника вручную"
                    value={manualParticipant}
                    onChange={(event) => setManualParticipant(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addManualParticipant();
                      }
                    }}
                    placeholder="ФИО гостя или внешнего участника"
                    className="h-11"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    className="h-11 px-3 sm:px-4"
                    aria-label="Добавить участника"
                    onClick={addManualParticipant}
                  >
                    <Plus aria-hidden="true" />
                    <span className="hidden sm:inline">Добавить</span>
                  </Button>
                </div>
              </fieldset>

              <div className="mt-6">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="meeting-agenda" className="text-sm font-semibold">
                    Повестка
                  </label>
                  <Button type="button" variant="ghost" size="sm" onClick={() => void pasteAgenda()}>
                    <ClipboardPaste aria-hidden="true" />
                    Вставить из буфера
                  </Button>
                </div>
                <Textarea
                  id="meeting-agenda"
                  value={draft.agenda}
                  onChange={(event) => updateDraft("agenda", event.target.value)}
                  placeholder={"1. Статус текущих задач\n2. Сроки следующего этапа\n3. Ответственные и ресурсы"}
                  className="min-h-36 resize-y p-3.5 text-base leading-6"
                />
              </div>
            </WorkspaceSection>

            <WorkspaceSection
              number="02"
              title="Сбор тезисов и мыслей"
              description="Фиксируйте ход обсуждения свободно — структурирование будет на следующем этапе."
            >
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <Button type="button" variant="outline" disabled={!dictation.supported} aria-pressed={dictation.listening} onClick={dictation.toggle}>
                  {dictation.listening ? <Square /> : <Mic />}
                  {dictation.listening ? "Остановить диктовку" : "Начать диктовку"}
                </Button>
                <span className="text-xs text-muted-foreground" role="status">
                  {dictation.listening ? "Слушаю… Говорите по-русски." : dictation.supported ? "Разрешите доступ к микрофону для голосового ввода." : "Диктовка браузера недоступна. Используйте микрофон клавиатуры телефона или вводите текст."}
                </span>
              </div>
              {dictation.error && <p className="mb-3 text-sm text-destructive" role="alert">{dictation.error}</p>}
              {dictation.interim && <p className="mb-3 rounded-lg bg-muted p-3 text-sm" aria-live="polite">{dictation.interim}</p>}
              <label htmlFor="meeting-notes" className="sr-only">
                Тезисы и мысли по ходу совещания
              </label>
              <Textarea
                id="meeting-notes"
                value={draft.notes}
                onChange={(event) => updateDraft("notes", event.target.value)}
                placeholder="Договоренности, обрывки фраз, решения, личные комментарии организатора…"
                className="min-h-[300px] resize-y border-0 bg-muted/45 p-4 text-base leading-7 focus-visible:ring-1"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-xs tabular-nums text-muted-foreground" aria-live="polite">
                  {draft.notes.length} символов
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive"
                  disabled={draft.notes.length === 0 || dictation.listening}
                  onClick={() => setClearAction("notes")}
                >
                  <Eraser aria-hidden="true" />
                  Очистить поле
                </Button>
              </div>
            </WorkspaceSection>
          </div>

          <div className="min-w-0 space-y-6">
            <PhotoNotes
              photos={draft.photos}
              compress={compressPhotos}
              processing={processingPhotos}
              onCompressChange={setCompressPhotos}
              onAdd={addPhotos}
              onRemove={(id) =>
                setDraft((current) => ({
                  ...current,
                  photos: current.photos.filter((photo) => photo.id !== id),
                }))
              }
            />
            <section className="rounded-2xl border bg-card p-5" aria-label="Готовый промт из заметок">
              <h2 className="text-sm font-medium">Готовый промт</h2>
              <pre className="mt-3 max-h-80 overflow-auto rounded-lg border bg-muted/30 p-4 font-mono text-xs whitespace-pre-wrap break-words">{buildProtocolPrompt(draft, settings)}</pre>
              <p className="mt-3 text-xs text-muted-foreground">Вопросы и итоговый протокол появятся в выбранном сервисе, а не в этом приложении. Личные риски будут отдельным блоком: проверьте его перед рассылкой.</p>
            </section>
            <PromptLauncher
              onOpenService={openAiService}
              onCopy={copyPrompt}
              onClear={() => {
                if (dictation.listening) dictation.toggle();
                setClearAction("all");
              }}
            />
          </div>
        </div>

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onChange={setSettings}
      />

      <AlertDialog
        open={clearAction !== null}
        onOpenChange={(open) => {
          if (!open) setClearAction(null);
        }}
      >
        <AlertDialogContent className="w-[calc(100%-2rem)] rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {clearAction === "notes" ? "Очистить поле тезисов?" : "Начать новую встречу?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="leading-5">
              {clearAction === "notes"
                ? "Все введённые тезисы и комментарии будут удалены. Это действие нельзя отменить."
                : "Дата обновится, а тема, участники, повестка, тезисы и фотографии будут удалены. Справочник команды и настройки сохранятся."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmClear}
            >
              {clearAction === "notes" ? "Очистить поле" : "Очистить форму"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
