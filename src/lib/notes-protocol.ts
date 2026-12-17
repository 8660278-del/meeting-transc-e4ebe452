export type ProtocolTemplate = "standard" | "summary" | "tasks";

export interface Employee {
  id: string;
  name: string;
  role: string;
}

export interface NotePhoto {
  id: string;
  name: string;
  dataUrl: string;
  size: number;
}

export interface MeetingDraft {
  date: string;
  time: string;
  topic: string;
  participantIds: string[];
  customParticipants: string[];
  agenda: string;
  notes: string;
  photos: NotePhoto[];
}

export interface DirectorySettings {
  employees: Employee[];
  terms: string[];
  template: ProtocolTemplate;
}

export const templateOptions: Array<{
  id: ProtocolTemplate;
  title: string;
  shortTitle: string;
  description: string;
}> = [
  {
    id: "standard",
    title: "Стандартный протокол",
    shortTitle: "Вопрос — Решение — Ответственный — Срок",
    description: "Полный документ с решениями, ответственными и сроками по пунктам повестки.",
  },
  {
    id: "summary",
    title: "Краткие итоги для чата",
    shortTitle: "Короткая сводка для рабочего чата",
    description: "Компактный текст с главными договорённостями для быстрой отправки команде.",
  },
  {
    id: "tasks",
    title: "Список поручений для трекера",
    shortTitle: "Задача — Ответственный — Срок",
    description: "Структурированный перечень задач, готовый к переносу в рабочий трекер.",
  },
];

export const emptyDraft = (): MeetingDraft => ({
  date: "",
  time: "",
  topic: "",
  participantIds: [],
  customParticipants: [],
  agenda: "",
  notes: "",
  photos: [],
});

export const defaultDirectory = (): DirectorySettings => ({
  employees: [],
  terms: [],
  template: "standard",
});

export function createFreshDraft(): MeetingDraft {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);

  return {
    ...emptyDraft(),
    date: localDate.toISOString().slice(0, 10),
    time: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function asPhotos(value: unknown): NotePhoto[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (!isRecord(item)) return [];
    const dataUrl = asString(item["dataUrl"]);
    if (!dataUrl.startsWith("data:image/")) return [];

    return [
      {
        id: asString(item["id"]) || `restored-${dataUrl.length}`,
        name: asString(item["name"]) || "Фотозаметка",
        dataUrl,
        size: typeof item["size"] === "number" ? item["size"] : 0,
      },
    ];
  });
}

export function restoreDraft(value: unknown): MeetingDraft {
  if (!isRecord(value)) return createFreshDraft();
  const fresh = createFreshDraft();

  return {
    date: asString(value["date"]) || fresh.date,
    time: asString(value["time"]),
    topic: asString(value["topic"]),
    participantIds: asStringArray(value["participantIds"]),
    customParticipants: asStringArray(value["customParticipants"]),
    agenda: asString(value["agenda"]),
    notes: asString(value["notes"]),
    photos: asPhotos(value["photos"]),
  };
}

export function parseDirectoryImport(text: string): DirectorySettings {
  const parsed: unknown = JSON.parse(text);
  if (!isRecord(parsed)) throw new Error("Файл должен содержать объект справочника.");

  const source = isRecord(parsed["directory"]) ? parsed["directory"] : parsed;
  if (!Array.isArray(source["employees"]) || !Array.isArray(source["terms"])) {
    throw new Error("В файле нет списка сотрудников или терминов.");
  }

  const employees = source["employees"].flatMap((item, index) => {
    if (!isRecord(item)) return [];
    const name = asString(item["name"]).trim();
    if (!name) return [];

    return [
      {
        id: asString(item["id"]) || `imported-${index}-${name}`,
        name,
        role: asString(item["role"]).trim(),
      },
    ];
  });
  const terms = asStringArray(source["terms"])
    .map((term) => term.trim())
    .filter(Boolean);
  const requestedTemplate = asString(source["template"]);
  const template = templateOptions.some((option) => option.id === requestedTemplate)
    ? (requestedTemplate as ProtocolTemplate)
    : "standard";

  return { employees, terms, template };
}

function formatParticipants(draft: MeetingDraft, directory: DirectorySettings): string {
  const selected = directory.employees
    .filter((employee) => draft.participantIds.includes(employee.id))
    .map((employee) => `${employee.name}${employee.role ? ` — ${employee.role}` : ""}`);
  const participants = [...selected, ...draft.customParticipants];

  return participants.length > 0 ? participants.map((person) => `- ${person}`).join("\n") : "Не указаны";
}

function formatPhotos(photos: NotePhoto[]): string {
  if (photos.length === 0) return "Фотографии не добавлены.";

  return `Пользователь должен прикрепить к сообщению ${photos.length} фото: ${photos
    .map((photo) => photo.name)
    .join(", ")}. Учти их при анализе, если они приложены.`;
}

export const PROTOCOL_SYSTEM_INSTRUCTION = `Ты опытный бизнес-ассистент и секретарь совещаний. Твоя задача — помочь мне собрать идеальный протокол на основе паспорта встречи, моих текстовых тезисов и прикрепленных фотографий рукописных заметок (если они приложены). Обязательно сверяйся со словарем терминов и списком участников, чтобы исключить искажения имен и названий.

РАБОТАЙ СТРОГО В ДВА ЭТАПА:
ЭТАП 1 (Текущий ответ — ТОЛЬКО ВОПРОСЫ): Внимательно изучи все переданные материалы и фото. НЕ СОСТАВЛЯЙ протокол прямо сейчас. Вместо этого:
1. Напиши в 1–2 предложениях, что материалы приняты и проанализированы.
2. Задай мне от 3 до 5 конкретных, коротких нумерованных вопросов по «белым пятнам»: неразборчивый почерк на фото, задачи без ответственных или конкретных сроков, противоречия между тезисами и записями в блокноте.
3. Остановись и жди моих ответов.

ЭТАП 2 (После того как я отвечу на вопросы): Сформируй финальный результат, разделив его на 2 блока:
1. Официальный протокол строго по выбранному шаблону (привязывай решения к пунктам повестки).
2. Скрытый блок "Заметки и риски для организатора" (вынеси сюда мои субъективные оценки, сомнения и скрытые риски из тезисов, которые не предназначены для общей рассылки)`;

export function buildProtocolPrompt(draft: MeetingDraft, directory: DirectorySettings): string {
  const template = templateOptions.find((option) => option.id === directory.template) ?? templateOptions[0];
  const terms = directory.terms.length > 0 ? directory.terms.map((term) => `- ${term}`).join("\n") : "Словарь пуст";

  return `${PROTOCOL_SYSTEM_INSTRUCTION}

---

МАТЕРИАЛЫ СОВЕЩАНИЯ

Дата: ${draft.date || "Не указана"}
Время: ${draft.time || "Не указано"}
Тема / название: ${draft.topic.trim() || "Не указана"}

УЧАСТНИКИ
${formatParticipants(draft, directory)}

ПОВЕСТКА
${draft.agenda.trim() || "Не указана"}

ТЕЗИСЫ, ДОГОВОРЁННОСТИ И ЛИЧНЫЕ КОММЕНТАРИИ ОРГАНИЗАТОРА
${draft.notes.trim() || "Текстовые тезисы не добавлены."}

ФОТОГРАФИИ РУКОПИСНЫХ ЗАМЕТОК
${formatPhotos(draft.photos)}

СЛОВАРЬ ТЕРМИНОВ КОМПАНИИ
${terms}

ВЫБРАННЫЙ ШАБЛОН ИТОГОВОГО ПРОТОКОЛА
${template?.title ?? "Стандартный протокол"}: ${template?.shortTitle ?? "Вопрос — Решение — Ответственный — Срок"}`;
}
