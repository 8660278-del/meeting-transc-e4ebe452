import type { DirectorySettings, MeetingDraft, ProtocolTemplate } from "@/lib/notes-protocol";
import { templateOptions } from "@/lib/notes-protocol";

export type ProtocolTone = "neutral" | "official" | "chat" | "detailed";
export type AudioFormat = "protocol" | "transcript";
export interface PromptOptions {
  tone: ProtocolTone;
  clarify: boolean;
  includeRisks: boolean;
  audio: boolean;
  photos: boolean;
  audioFormat: AudioFormat;
}
export const defaultPromptOptions = (): PromptOptions => ({
  tone: "neutral", clarify: false, includeRisks: false, audio: false, photos: false, audioFormat: "protocol",
});
export const toneOptions: Array<{ id: ProtocolTone; title: string; instruction: string }> = [
  { id: "neutral", title: "Деловой нейтральный", instruction: "Пиши в сбалансированном корпоративном стиле, чётко и по делу, без лишней воды" },
  { id: "official", title: "Строгий официальный", instruction: "Используй строгий официально-деловой стиль, формальные формулировки, акцент на утверждённых решениях и персональной ответственности" },
  { id: "chat", title: "Краткий для мессенджера", instruction: "Сделай максимально сжатую выжимку для отправки в рабочий чат: короткие тезисы, минимум текста, удобное форматирование для чтения с телефона" },
  { id: "detailed", title: "Детальный с аргументацией", instruction: "Подробно зафиксируй не только итоговые решения, но и ход обсуждения, ключевые аргументы сторон и причины выбора решений" },
];
export const audioInstructions: Record<AudioFormat, string> = {
  transcript: "Внимательно прослушай прикреплённый аудиофайл и сначала сделай точную расшифровку речи на русском языке с разделением по спикерам («Спикер 1:», «Спикер 2:» и т. д.), ничего не добавляя от себя. Ниже расшифровки оформи структурированный протокол встречи",
  protocol: "Внимательно прослушай прикреплённый аудиофайл и сразу составь структурированный протокол встречи без вывода полной дословной расшифровки речи",
};
const templateStructures: Record<ProtocolTemplate, string> = {
  standard: "Краткое резюме, ключевые обсуждаемые темы, принятые решения и таблица поручений: Задача | Ответственный | Срок.",
  detailed: "Для каждой темы опиши детали обсуждения, аргументы сторон, причины принятых решений и итог. Затем перечисли решения и поручения: Задача | Ответственный | Срок.",
  summary: "Краткое саммари в 2–3 предложениях и ключевые договорённости и задачи коротким списком для рабочего чата.",
  tasks: "Таблица поручений для трекера: Задача | Ответственный | Срок. Привяжи каждое поручение к соответствующему решению, если оно есть в материалах.",
};

export function buildMeetingPrompt(draft: MeetingDraft, directory: DirectorySettings, options: PromptOptions): string {
  const template = templateOptions.find((item) => item.id === directory.template);
  const tone = toneOptions.find((item) => item.id === options.tone);
  const sections = [
    "Ты — профессиональный бизнес-ассистент и секретарь совещаний. Составь точный протокол встречи на русском языке по предоставленным материалам. Сохраняй смысл, не выдумывай факты, имена, решения или сроки. Оформи итог в Markdown.",
    `ШАБЛОН ПРОТОКОЛА\n${template?.title ?? templateOptions[0]?.title}\n${templateStructures[directory.template]}`,
    `СТИЛЬ ПРОТОКОЛА\n${tone?.instruction ?? toneOptions[0]?.instruction}`,
  ];
  if (options.audio) sections.push(`АУДИОЗАПИСЬ\n${audioInstructions[options.audioFormat]}`);
  if (options.photos) sections.push("ФОТО РУКОПИСНЫХ ЗАМЕТОК / ДОСКИ\nВнимательно изучи прикреплённые изображения рукописных заметок или доски. Учти распознанный текст, решения и схемы при составлении протокола. Не выдумывай содержание неразборчивых фрагментов.");

  const passport: string[] = [];
  if (draft.date.trim()) passport.push(`Дата: ${draft.date.trim()}`);
  if (draft.time.trim()) passport.push(`Время: ${draft.time.trim()}`);
  if (draft.topic.trim()) passport.push(`Тема: ${draft.topic.trim()}`);
  if (passport.length) sections.push(`ПАСПОРТ ВСТРЕЧИ\n${passport.join("\n")}`);
  const participants = [
    ...directory.employees.filter((employee) => draft.participantIds.includes(employee.id)).map((employee) => `${employee.name}${employee.role ? ` — ${employee.role}` : ""}`),
    ...draft.customParticipants.map((name) => name.trim()).filter(Boolean),
  ];
  if (participants.length) sections.push(`УЧАСТНИКИ ВСТРЕЧИ\n${participants.map((name) => `- ${name}`).join("\n")}`);
  if (draft.agenda.trim()) sections.push(`ПОВЕСТКА\n${draft.agenda.trim()}\nПривязывай решения к соответствующим пунктам повестки.`);
  if (draft.notes.trim()) sections.push(`ТЕКСТОВЫЕ ТЕЗИСЫ И МЫСЛИ\n${draft.notes.trim()}`);
  if (directory.employees.length) sections.push(`СПРАВОЧНИК ИМЁН КОМАНДЫ\n${directory.employees.map((employee) => `- ${employee.name}${employee.role ? ` — ${employee.role}` : ""}`).join("\n")}\nИспользуй эти имена для точного распознавания и написания. Не считай всех сотрудников участниками встречи, если они не выбраны или не упомянуты в материалах.`);
  const terms = directory.terms.map((term) => term.trim()).filter(Boolean);
  if (terms.length) sections.push(`СЛОВАРЬ ТЕРМИНОВ КОМПАНИИ\n${terms.map((term) => `- ${term}`).join("\n")}\nСверяй названия и аббревиатуры с этим словарём для точной расшифровки аудио и текста.`);

  if (options.clarify) sections.push("РЕЖИМ УТОЧНЕНИЯ — РАБОТАЙ В ДВА ЭТАПА\nЭТАП 1: Сначала изучи все материалы и задай 3–5 конкретных коротких нумерованных вопросов по неясным местам, противоречиям, неразборчивым записям, ответственным и срокам. В первом ответе не составляй протокол и не выводи полную расшифровку. Остановись и жди моих ответов.\nЭТАП 2: После моих ответов подготовь окончательный результат по выбранному шаблону, стилю и формату обработки аудио.");
  if (options.includeRisks) sections.push('ЗАМЕТКИ И РИСКИ ДЛЯ ОРГАНИЗАТОРА\nПосле официального протокола добавь отдельный блок «Заметки и риски для организатора». Вынеси сюда субъективные оценки, сомнения и скрытые риски из материалов, не предназначенные для общей рассылки. Не включай их в официальный протокол. Этот блок — отдельный текст, а не технически скрытая или защищённая часть документа.');
  return sections.join("\n\n");
}
