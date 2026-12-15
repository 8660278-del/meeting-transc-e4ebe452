export type ProtocolTemplate = "standard" | "detailed" | "short";

export const PROTOCOL_TEMPLATE_OPTIONS: { value: ProtocolTemplate; label: string }[] = [
  { value: "standard", label: "Стандартный (Итоги и задачи)" },
  { value: "detailed", label: "Подробный по темам" },
  { value: "short", label: "Короткое саммари для мессенджера" },
];

export function buildGeminiUrl(prompt: string): string {
  return `https://gemini.google.com/app?q=${encodeURIComponent(prompt)}`;
}

/** Google main page with `q` fills the search box without running the search. */
export function buildGooglePrefillUrl(prompt: string): string {
  return `https://www.google.com/?q=${encodeURIComponent(prompt)}`;
}

const TEMPLATE_LABELS: Record<ProtocolTemplate, string> = {
  standard: "Стандартный (Итоги и задачи)",
  detailed: "Подробный по темам",
  short: "Короткое саммари для мессенджера",
};

const TEMPLATE_STRUCTURE: Record<ProtocolTemplate, string[]> = {
  standard: [
    "1. Название и дата встречи (определи из содержания записи)",
    "2. Краткое резюме (3–4 предложения)",
    "3. Ключевые обсуждаемые темы",
    "4. Принятые решения",
    "5. Задачи (Action Items) в виде таблицы: Задача | Ответственный | Срок (если не указан, напиши «Не указан»)",
  ],
  detailed: [
    "1. Название и дата встречи (определи из содержания записи)",
    "2. Подробное изложение по темам: для каждой темы отдельный подраздел с деталями обсуждения, аргументами и итогом",
    "3. Принятые решения",
    "4. Задачи (Action Items) в виде таблицы: Задача | Ответственный | Срок (если не указан, напиши «Не указан»)",
  ],
  short: [
    "1. Название и дата встречи (определи из содержания записи)",
    "2. Краткое саммари (2–3 предложения)",
    "3. Ключевые договорённости и задачи коротким списком",
  ],
};

export interface GeminiPromptInput {
  template: ProtocolTemplate;
  context: string;
}

/**
 * Собирает промт для Gemini: нейросеть должна прослушать прикреплённый
 * аудиофайл, сделать точную расшифровку речи на русском языке (с разделением
 * по спикерам, если голоса различаются) и ниже оформить структурированный
 * протокол встречи по выбранному шаблону.
 */
export function buildGeminiPrompt({
  template,
  context,
}: GeminiPromptInput): string {
  const lines = [
    "Ты — профессиональный ассистент по расшифровке и протоколированию встреч. К этому сообщению прикреплён аудиофайл (.m4a).",
    "",
    "Выполни два шага:",
    "1. Прослушай прикреплённый аудиофайл и сделай точную расшифровку речи на русском языке. Сохраняй смысл и формулировки говорящих, ничего не добавляй от себя.",
    "2. Если голоса различаются, разделяй реплики по спикерам («Спикер 1:», «Спикер 2:» и так далее). Если различить голоса невозможно, веди непрерывный текст без разметки спикеров.",
    "3. Ниже расшифровки оформи структурированный протокол встречи в формате Markdown по выбранному шаблону.",
    "",
  ];

  const trimmedContext = context.trim();
  if (trimmedContext) {
    lines.push(`Контекст и участники: ${trimmedContext}`, "");
  }

  lines.push(`Шаблон протокола: ${TEMPLATE_LABELS[template]}`, "");

  lines.push("Структура протокола:");
  lines.push(...TEMPLATE_STRUCTURE[template], "");

  lines.push(
    "Оформи расшифровку и протокол в одном ответе: сначала полная расшифровка речи, затем протокол встречи."
  );

  return lines.join("\n");
}
