import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NotesProtocol } from "@/components/app/notes-protocol";

afterEach(cleanup);

describe("Notes form", () => {
  it("adds a participant only once, ignoring case", () => {
    render(<NotesProtocol active />);
    const input = screen.getByRole("textbox", { name: "Добавить участника вручную" });
    fireEvent.change(input, { target: { value: "Анна Иванова" } });
    fireEvent.click(screen.getByRole("button", { name: "Добавить участника", exact: true }));
    fireEvent.change(input, { target: { value: "анна иванова" } });
    fireEvent.click(screen.getByRole("button", { name: "Добавить участника", exact: true }));
    const participants = screen.getByRole("list", { name: "Добавленные вручную участники" });
    expect(within(participants).getAllByRole("listitem")).toHaveLength(1);
  });

  it("only clears notes after confirmation and leaves the meeting passport", () => {
    render(<NotesProtocol active />);
    const topic = screen.getByRole("textbox", { name: "Тема / Название встречи" });
    const notes = screen.getByRole("textbox", { name: "Тезисы и мысли по ходу совещания" });
    fireEvent.change(topic, { target: { value: "Планирование" } });
    fireEvent.change(notes, { target: { value: "Уточнить сроки" } });
    fireEvent.click(screen.getByRole("button", { name: "Очистить поле", exact: true }));
    fireEvent.click(screen.getByRole("button", { name: "Отмена", exact: true }));
    expect(notes).toHaveValue("Уточнить сроки");
    fireEvent.click(screen.getByRole("button", { name: "Очистить поле", exact: true }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Очистить поле", exact: true }));
    expect(notes).toHaveValue("");
    expect(topic).toHaveValue("Планирование");
  });
});