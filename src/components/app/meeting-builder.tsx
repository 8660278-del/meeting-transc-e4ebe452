import { useMemo, useState } from "react";
import { AudioLines, Check, ChevronDown, Copy, Eraser, Image, MessageSquareText, Plus, Search, Settings2, Sparkles, UsersRound, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { SettingsDialog } from "@/components/app/notes/settings-dialog";
import { WorkspaceSection } from "@/components/app/notes/workspace-section";
import { defaultDirectory, emptyDraft, templateOptions, type DirectorySettings, type MeetingDraft, type ProtocolTemplate } from "@/lib/notes-protocol";
import { buildMeetingPrompt, defaultPromptOptions, toneOptions, type ProtocolTone } from "@/lib/meeting-prompt";
import { copyTextToClipboard } from "@/lib/notes-clipboard";
import { buildGeminiUrl, buildGooglePrefillUrl } from "@/lib/protocol-prompt";
import { cn } from "@/lib/utils";

type Service = "google" | "gemini" | "deepseek";
type ClearAction = "notes" | "all" | null;

export function MeetingBuilder() {
  const [draft, setDraft] = useState<MeetingDraft>(emptyDraft);
  const [directory, setDirectory] = useState<DirectorySettings>(defaultDirectory);
  const [options, setOptions] = useState(defaultPromptOptions);
  const [passportOpen, setPassportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [manualParticipant, setManualParticipant] = useState("");
  const [clearAction, setClearAction] = useState<ClearAction>(null);
  const prompt = useMemo(() => buildMeetingPrompt(draft, directory, options), [draft, directory, options]);
  const updateDraft = <Key extends keyof MeetingDraft>(key: Key, value: MeetingDraft[Key]) => setDraft((current) => ({ ...current, [key]: value }));

  const addParticipant = () => {
    const name = manualParticipant.trim();
    if (!name) return;
    if ([...draft.customParticipants, ...directory.employees.map((employee) => employee.name)].some((item) => item.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      toast.error("Этот участник уже добавлен или есть в справочнике.");
      return;
    }
    setDraft((current) => ({ ...current, customParticipants: [...current.customParticipants, name] }));
    setManualParticipant("");
  };
  const changeDirectory = (value: DirectorySettings) => {
    setDirectory(value);
    setDraft((current) => ({ ...current, participantIds: current.participantIds.filter((id) => value.employees.some((employee) => employee.id === id)) }));
  };
  const copyPrompt = async () => {
    try { await copyTextToClipboard(prompt); toast.success("Промпт скопирован в буфер обмена"); }
    catch { toast.error("Не удалось скопировать промпт. Выделите текст и скопируйте его вручную."); }
  };
  const openService = async (service: Service) => {
    const urls = { google: buildGooglePrefillUrl(prompt), gemini: buildGeminiUrl(prompt), deepseek: "https://chat.deepseek.com/" };
    const opened = window.open(urls[service], "_blank");
    if (opened) opened.opener = null;
    try {
      await copyTextToClipboard(prompt);
      toast.success("Промпт скопирован. Вставьте его в выбранном сервисе, прикрепите материалы и отправьте запрос сами.", { duration: 7000 });
    } catch { toast.error("Не удалось скопировать промпт. Скопируйте текст вручную перед отправкой."); }
    if (!opened) toast.error("Браузер заблокировал новую вкладку. Разрешите всплывающие окна для приложения.");
  };
  const confirmClear = () => {
    if (clearAction === "notes") updateDraft("notes", "");
    else if (clearAction === "all") {
      setDraft(emptyDraft());
      setOptions(defaultPromptOptions());
      setDirectory((current) => ({ ...current, template: "standard" }));
      setManualParticipant("");
    }
    setClearAction(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <WorkspaceSection number="01" title="Параметры протокола и режим работы" description="Выберите общий формат и тон — они применяются ко всем источникам встречи.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="protocol-template">Шаблон итогового протокола</Label>
            <Select value={directory.template} onValueChange={(value) => setDirectory((current) => ({ ...current, template: value as ProtocolTemplate }))}>
              <SelectTrigger id="protocol-template" className="h-auto min-h-11 w-full whitespace-normal text-left"><SelectValue /></SelectTrigger>
              <SelectContent>{templateOptions.map((item) => <SelectItem key={item.id} value={item.id}>{item.title}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="protocol-tone">Стиль / тон протокола</Label>
            <Select value={options.tone} onValueChange={(value) => setOptions((current) => ({ ...current, tone: value as ProtocolTone }))}>
              <SelectTrigger id="protocol-tone" className="h-auto min-h-11 w-full whitespace-normal text-left"><SelectValue /></SelectTrigger>
              <SelectContent>{toneOptions.map((item) => <SelectItem key={item.id} value={item.id}>{item.title}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-5 space-y-3">
          <div className="flex items-start gap-3 rounded-lg border bg-muted/25 p-3.5">
            <Checkbox id="clarify-mode" className="mt-0.5" checked={options.clarify} onCheckedChange={(checked) => setOptions((current) => ({ ...current, clarify: checked === true }))} />
            <Label htmlFor="clarify-mode" className="cursor-pointer text-sm leading-5">Режим уточнения (сначала задать 3–5 вопросов по неясным местам перед составлением протокола)</Label>
          </div>
          <div className="flex items-start gap-3 rounded-lg border bg-muted/25 p-3.5">
            <Checkbox id="include-risks" className="mt-0.5" checked={options.includeRisks} onCheckedChange={(checked) => setOptions((current) => ({ ...current, includeRisks: checked === true }))} />
            <div className="min-w-0">
              <Label htmlFor="include-risks" className="cursor-pointer text-sm leading-5">Добавить скрытый блок «Заметки и риски для организатора»</Label>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">Субъективные оценки будут отдельным текстовым блоком. Уберите его перед общей рассылкой — он не защищён от просмотра.</p>
            </div>
          </div>
        </div>
      </WorkspaceSection>

      <WorkspaceSection number="02" title="Источники данных" description="Можно использовать аудио, фото и текст одновременно. Файлы прикрепляйте напрямую в окне нейросети.">
        <div className="space-y-3">
          <div className={cn("rounded-lg border p-4", options.audio && "border-primary/40 bg-primary/5")}>
            <div className="flex items-center gap-3">
              <Checkbox id="source-audio" checked={options.audio} onCheckedChange={(checked) => setOptions((current) => ({ ...current, audio: checked === true }))} />
              <Label htmlFor="source-audio" className="flex cursor-pointer items-center gap-2 text-sm leading-5"><AudioLines className="size-4 shrink-0 text-primary" />Прикреплю аудиозапись</Label>
            </div>
            {options.audio && (
              <fieldset className="mt-4 space-y-3 rounded-lg border bg-card p-3.5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-200">
                <legend className="px-1 text-xs font-medium text-muted-foreground">Формат обработки аудио</legend>
                <label className="flex cursor-pointer items-start gap-3 text-sm leading-5">
                  <input type="radio" name="audio-format" className="mt-1 size-4 shrink-0 accent-primary" checked={options.audioFormat === "transcript"} onChange={() => setOptions((current) => ({ ...current, audioFormat: "transcript" }))} />
                  Сначала полная расшифровка, затем протокол
                </label>
                <label className="flex cursor-pointer items-start gap-3 text-sm leading-5">
                  <input type="radio" name="audio-format" className="mt-1 size-4 shrink-0 accent-primary" checked={options.audioFormat === "protocol"} onChange={() => setOptions((current) => ({ ...current, audioFormat: "protocol" }))} />
                  Только протокол (без полной расшифровки)
                </label>
              </fieldset>
            )}
          </div>
          <div className={cn("flex items-start gap-3 rounded-lg border p-4", options.photos && "border-primary/40 bg-primary/5")}>
            <Checkbox id="source-photos" className="mt-0.5" checked={options.photos} onCheckedChange={(checked) => setOptions((current) => ({ ...current, photos: checked === true }))} />
            <Label htmlFor="source-photos" className="flex min-w-0 cursor-pointer items-start gap-2 text-sm leading-5"><Image className="mt-0.5 size-4 shrink-0 text-primary" />Прикреплю фото рукописных заметок / доски</Label>
          </div>
        </div>
        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="meeting-notes">Текстовые тезисы и мысли</Label>
            <Button type="button" variant="ghost" size="sm" disabled={!draft.notes.length} onClick={() => setClearAction("notes")}><Eraser />Очистить</Button>
          </div>
          <Textarea id="meeting-notes" value={draft.notes} onChange={(event) => updateDraft("notes", event.target.value)} placeholder="Договорённости, решения, обрывки фраз и мысли по ходу встречи…" className="min-h-40 resize-y text-base leading-6" />
          <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span>Необязательно. Заполненный текст автоматически добавится в промпт.</span><span className="tabular-nums">{draft.notes.length} символов</span></div>
        </div>
      </WorkspaceSection>

      <Collapsible open={passportOpen} onOpenChange={setPassportOpen} className="overflow-hidden rounded-2xl border bg-card">
        <div className="grid gap-3 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-6">
          <CollapsibleTrigger asChild>
            <button type="button" className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-md text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
              <span className="font-mono text-xs font-semibold tracking-widest text-primary">03</span>
              <span className="min-w-0"><span className="block text-base font-semibold">Паспорт встречи и справочник</span><span className="mt-1 block text-sm text-muted-foreground">Дата, тема, участники и повестка — заполните при необходимости.</span></span>
              <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform", passportOpen && "rotate-180")} />
            </button>
          </CollapsibleTrigger>
          <Button type="button" variant="outline" className="h-auto min-h-11 whitespace-normal" onClick={() => setSettingsOpen(true)}><Settings2 />Справочник и настройки</Button>
        </div>
        <CollapsibleContent className="border-t p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="meeting-date">Дата</Label><Input id="meeting-date" type="date" value={draft.date} onChange={(event) => updateDraft("date", event.target.value)} className="h-11" /></div>
            <div className="space-y-2"><Label htmlFor="meeting-time">Время</Label><Input id="meeting-time" type="time" value={draft.time} onChange={(event) => updateDraft("time", event.target.value)} className="h-11" /></div>
          </div>
          <div className="mt-4 space-y-2"><Label htmlFor="meeting-topic">Тема / Название встречи</Label><Input id="meeting-topic" value={draft.topic} onChange={(event) => updateDraft("topic", event.target.value)} placeholder="Например, Еженедельный статус проекта" className="h-11" /></div>
          <fieldset className="mt-5">
            <legend className="text-sm font-medium">Участники</legend>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Выберите сотрудников из справочника или добавьте гостей вручную.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {directory.employees.map((employee) => {
                const selected = draft.participantIds.includes(employee.id);
                return <button key={employee.id} type="button" aria-pressed={selected} onClick={() => setDraft((current) => ({ ...current, participantIds: selected ? current.participantIds.filter((id) => id !== employee.id) : [...current.participantIds, employee.id] }))} className={cn("inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring", selected ? "border-primary bg-primary/10" : "hover:bg-muted")}>
                  <span className={cn("flex size-4 shrink-0 items-center justify-center rounded-sm border", selected && "border-primary bg-primary text-primary-foreground")}>{selected && <Check className="size-3" />}</span>
                  <span className="min-w-0"><span className="block truncate font-medium">{employee.name}</span>{employee.role && <span className="block truncate text-xs text-muted-foreground">{employee.role}</span>}</span>
                </button>;
              })}
              {!directory.employees.length && <Button type="button" variant="outline" onClick={() => setSettingsOpen(true)}><UsersRound />Заполнить справочник команды</Button>}
            </div>
            {!!draft.customParticipants.length && <ul className="mt-3 flex flex-wrap gap-2" aria-label="Добавленные вручную участники">{draft.customParticipants.map((name) => <li key={name} className="inline-flex max-w-full items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm"><span className="truncate">{name}</span><button type="button" aria-label={`Удалить участника ${name}`} onClick={() => updateDraft("customParticipants", draft.customParticipants.filter((item) => item !== name))} className="shrink-0 rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"><X className="size-4" /></button></li>)}</ul>}
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <Input aria-label="Добавить участника вручную" value={manualParticipant} onChange={(event) => setManualParticipant(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addParticipant(); } }} placeholder="ФИО гостя или внешнего участника" className="h-11" />
              <Button type="button" variant="secondary" aria-label="Добавить участника" className="h-11 px-3" onClick={addParticipant}><Plus /><span className="hidden sm:inline">Добавить</span></Button>
            </div>
          </fieldset>
          <div className="mt-5 space-y-2"><Label htmlFor="meeting-agenda">Повестка</Label><Textarea id="meeting-agenda" value={draft.agenda} onChange={(event) => updateDraft("agenda", event.target.value)} placeholder={"1. Статус текущих задач\n2. Сроки следующего этапа\n3. Ответственные и ресурсы"} className="min-h-28 text-base" /></div>
        </CollapsibleContent>
      </Collapsible>

      <WorkspaceSection number="04" title="Готовый промпт и отправка" description="Текст обновляется сразу и включает только выбранные источники и заполненные сведения.">
        <pre aria-label="Готовый промпт" className="max-h-96 overflow-auto rounded-lg border bg-muted/30 p-4 font-mono text-xs leading-5 whitespace-pre-wrap break-words">{prompt}</pre>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Button type="button" variant="outline" className="h-auto min-h-11 whitespace-normal py-3" onClick={() => void copyPrompt()}><Copy />Скопировать промпт</Button>
          <Button type="button" variant="outline" className="h-auto min-h-11 whitespace-normal py-3" onClick={() => setClearAction("all")}><Eraser />Очистить форму для новой встречи</Button>
        </div>
        <div className="mt-3 grid gap-2 lg:grid-cols-3">
          <Button type="button" className="gradient-hero h-auto min-h-12 border-0 px-3 py-3 whitespace-normal text-white hover:opacity-95" onClick={() => void openService("google")}><Search />Открыть в Google Поиске с ИИ</Button>
          <Button type="button" className="gradient-hero h-auto min-h-12 border-0 px-3 py-3 whitespace-normal text-white hover:opacity-95" onClick={() => void openService("gemini")}><Sparkles />Открыть в Gemini</Button>
          <Button type="button" className="gradient-hero h-auto min-h-12 border-0 px-3 py-3 whitespace-normal text-white hover:opacity-95" onClick={() => void openService("deepseek")}><MessageSquareText />Открыть в DeepSeek</Button>
        </div>
        {(options.audio || options.photos) && <div className="mt-4 space-y-2 rounded-lg border border-primary/25 bg-primary/5 p-4 text-sm" role="status">
          {options.audio && <p className="flex items-start gap-2"><AudioLines className="mt-0.5 size-4 shrink-0 text-primary" />Не забудьте прикрепить аудиофайл в окне нейросети.</p>}
          {options.photos && <p className="flex items-start gap-2"><Image className="mt-0.5 size-4 shrink-0 text-primary" />Не забудьте прикрепить фото рукописных заметок / доски в окне нейросети.</p>}
        </div>}
        <p className="mt-4 text-xs leading-5 text-muted-foreground">Если поле ввода сервиса пустое, вставьте скопированный промпт. Проверьте материалы и отправьте запрос сами. В режиме уточнения ответьте на вопросы в том же чате. Форма и справочник остаются до перезагрузки; справочник можно экспортировать.</p>
      </WorkspaceSection>

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} settings={directory} onChange={changeDirectory} />
      <AlertDialog open={clearAction !== null} onOpenChange={(open) => { if (!open) setClearAction(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>{clearAction === "notes" ? "Очистить текстовые тезисы?" : "Начать новую встречу?"}</AlertDialogTitle><AlertDialogDescription>{clearAction === "notes" ? "Введённые тезисы будут удалены. Остальные сведения сохранятся." : "Все сведения о встрече и выбранные режимы будут сброшены. Справочник сотрудников и терминов сохранится до перезагрузки приложения."}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Отмена</AlertDialogCancel><AlertDialogAction onClick={confirmClear}>{clearAction === "notes" ? "Очистить" : "Очистить форму"}</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
