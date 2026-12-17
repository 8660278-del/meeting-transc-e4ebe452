import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useNotesDictation, type NotesRecognition } from "@/hooks/use-notes-dictation";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Notes dictation", () => {
  it("adds only final speech once and stops when the source changes", () => {
    let instance: NotesRecognition | undefined;
    class Recognition implements NotesRecognition {
      lang = "";
      continuous = false;
      interimResults = false;
      onresult: NotesRecognition["onresult"] = null;
      onerror: NotesRecognition["onerror"] = null;
      onend: NotesRecognition["onend"] = null;
      start = vi.fn();
      stop = vi.fn();
      abort = vi.fn();
      constructor() { instance = this; }
    }
    vi.stubGlobal("SpeechRecognition", Recognition);
    const onText = vi.fn();
    const { result, rerender } = renderHook(({ active }) => useNotesDictation(onText, active), { initialProps: { active: true } });
    expect(result.current.supported).toBe(true);
    act(() => result.current.toggle());
    expect(instance?.start).toHaveBeenCalledOnce();
    expect(instance?.lang).toBe("ru-RU");
    act(() => instance?.onresult?.({ resultIndex: 0, results: { length: 1, 0: { isFinal: false, 0: { transcript: "Проверить срок" } } } }));
    expect(onText).not.toHaveBeenCalled();
    expect(result.current.interim).toBe("Проверить срок");
    const final = { resultIndex: 0, results: { length: 1, 0: { isFinal: true, 0: { transcript: "Проверить срок поставки." } } } };
    act(() => { instance?.onresult?.(final); instance?.onresult?.(final); });
    expect(onText).toHaveBeenCalledExactlyOnceWith("Проверить срок поставки.");
    rerender({ active: false });
    expect(instance?.abort).toHaveBeenCalledOnce();
    expect(result.current.listening).toBe(false);
  });

  it("keeps text entry available when speech recognition is absent", () => {
    vi.stubGlobal("SpeechRecognition", undefined);
    vi.stubGlobal("webkitSpeechRecognition", undefined);
    const { result } = renderHook(() => useNotesDictation(vi.fn(), true));
    expect(result.current.supported).toBe(false);
    act(() => result.current.toggle());
    expect(result.current.listening).toBe(false);
  });
});