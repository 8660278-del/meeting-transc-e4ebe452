export type ProtocolTemplate = "standard" | "detailed" | "summary" | "tasks";

export interface Employee { id: string; name: string; role: string; }
export interface MeetingDraft {
  date: string;
  time: string;
  topic: string;
  participantIds: string[];
  customParticipants: string[];
  agenda: string;
  notes: string;
}
export interface DirectorySettings {
  employees: Employee[];
  terms: string[];
  template: ProtocolTemplate;
}

export const templateOptions: Array<{ id: ProtocolTemplate; title: string; shortTitle: string; description: string }> = [
  { id: "standard", title: "Стандартный (Итоги и задачи)", shortTitle: "Итоги — Решения — Ответственный — Срок", description: "Краткое резюме, темы, решения и таблица поручений." },
  { id: "detailed", title: "Подробный по темам", shortTitle: "Обсуждение — Аргументы — Решения — Задачи", description: "Подробное изложение по темам с аргументами и итогами." },
  { id: "summary", title: "Короткое саммари для мессенджера", shortTitle: "Краткие итоги и договорённости", description: "Компактная сводка для рабочего чата." },
  { id: "tasks", title: "Список поручений для трекера", shortTitle: "Задача — Ответственный — Срок", description: "Поручения для переноса в рабочий трекер." },
];

export const emptyDraft = (): MeetingDraft => ({ date: "", time: "", topic: "", participantIds: [], customParticipants: [], agenda: "", notes: "" });
export const defaultDirectory = (): DirectorySettings => ({ employees: [], terms: [], template: "standard" });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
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

