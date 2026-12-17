import { describe, expect, it } from "vitest";

import {
  buildProtocolPrompt,
  createFreshDraft,
  parseDirectoryImport,
  PROTOCOL_SYSTEM_INSTRUCTION,
  type MeetingDraft,
} from "@/lib/notes-protocol";

const draft: MeetingDraft = {
  ...createFreshDraft(),
  date: "2026-12-16",
  time: "10:30",
  topic: "Запуск новой линии",
  participantIds: ["employee-1"],
  customParticipants: ["Пётр Внешний"],
  agenda: "1. Готовность оборудования",
  notes: "Нужно проверить срок поставки.",
  photos: [
    {
      id: "photo-1",
      name: "board.jpg",
      dataUrl: "data:image/jpeg;base64,abc",
      size: 1024,
    },
  ],
};

const directory = {
  employees: [{ id: "employee-1", name: "Иванова Анна", role: "Руководитель проекта" }],
  terms: ["Линия А-17", "ОПР"],
  template: "standard" as const,
};

describe("Сборка промпта", () => {
  it("включает точную двухэтапную системную инструкцию", () => {
    const prompt = buildProtocolPrompt(draft, directory);

    expect(prompt.startsWith(PROTOCOL_SYSTEM_INSTRUCTION)).toBe(true);
    expect(prompt).toContain("ЭТАП 1 (Текущий ответ — ТОЛЬКО ВОПРОСЫ)");
    expect(prompt).toContain("ЭТАП 2 (После того как я отвечу на вопросы)");
  });

  it("передаёт паспорт, участников, тезисы, термины, шаблон и напоминание о фото", () => {
    const prompt = buildProtocolPrompt(draft, directory);

    expect(prompt).toContain("Дата: 2026-12-16");
    expect(prompt).toContain("Тема / название: Запуск новой линии");
    expect(prompt).toContain("Иванова Анна — Руководитель проекта");
    expect(prompt).toContain("Пётр Внешний");
    expect(prompt).toContain("Нужно проверить срок поставки.");
    expect(prompt).toContain("Линия А-17");
    expect(prompt).toContain("Вопрос — Решение — Ответственный — Срок");
    expect(prompt).toContain("Пользователь должен прикрепить к сообщению 1 фото: board.jpg");
  });

  it("использует выбранный шаблон кратких итогов", () => {
    const prompt = buildProtocolPrompt(draft, { ...directory, template: "summary" });

    expect(prompt).toContain("Краткие итоги для чата: Короткая сводка для рабочего чата");
  });
});

describe("Импорт справочника", () => {
  it("читает экспортированную структуру и очищает пустые термины", () => {
    const imported = parseDirectoryImport(
      JSON.stringify({
        app: "Протокол-Сборщик",
        directory: {
          employees: [{ id: "1", name: "  Сидоров Иван  ", role: " Инженер " }],
          terms: [" Цех №3 ", ""],
          template: "tasks",
        },
      }),
    );

    expect(imported).toEqual({
      employees: [{ id: "1", name: "Сидоров Иван", role: "Инженер" }],
      terms: ["Цех №3"],
      template: "tasks",
    });
  });

  it("отклоняет JSON без обязательных списков", () => {
    expect(() => parseDirectoryImport('{"employees":[]}')).toThrow(
      "В файле нет списка сотрудников или терминов.",
    );
  });
});
