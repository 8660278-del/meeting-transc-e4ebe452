import { useEffect, useRef, useState } from "react";

interface RecognitionResult {
  isFinal: boolean;
  [index: number]: { transcript: string };
}

interface RecognitionEvent {
  resultIndex: number;
  results: { length: number; [index: number]: RecognitionResult };
}

export interface NotesRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type RecognitionConstructor = new () => NotesRecognition;

export function useNotesDictation(onText: (text: string) => void, active: boolean) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const recognitionRef = useRef<NotesRecognition | null>(null);
  const onTextRef = useRef(onText);
  useEffect(() => { onTextRef.current = onText; }, [onText]);

  useEffect(() => {
    const browser = window as Window & {
      SpeechRecognition?: RecognitionConstructor;
      webkitSpeechRecognition?: RecognitionConstructor;
    };
    const Constructor = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    setSupported(Boolean(Constructor));
    if (!Constructor || !active) return;

    const recognition = new Constructor();
    recognition.lang = "ru-RU";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognitionRef.current = recognition;
    const committed = new Set<number>();
    recognition.onresult = (event) => {
      let partial = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const text = result?.[0]?.transcript.trim();
        if (!result || !text) continue;
        if (result.isFinal && !committed.has(index)) {
          committed.add(index);
          onTextRef.current(text);
        } else if (!result.isFinal) {
          partial += `${text} `;
        }
      }
      setInterim(partial.trim());
    };
    recognition.onerror = (event) => {
      if (event.error !== "aborted") {
        setError(event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "Доступ к микрофону запрещён. Разрешите его в настройках браузера или введите текст вручную."
          : "Диктовка остановилась. Проверьте микрофон и интернет или введите текст вручную.");
      }
      setListening(false);
      setInterim("");
    };
    recognition.onend = () => {
      setListening(false);
      setInterim("");
      committed.clear();
    };
    return () => {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.abort();
      recognitionRef.current = null;
      setListening(false);
      setInterim("");
    };
  }, [active]);

  const toggle = () => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    if (listening) {
      recognition.stop();
      return;
    }
    setError("");
    try {
      recognition.start();
      setListening(true);
    } catch {
      setError("Не удалось начать диктовку. Попробуйте ещё раз или введите текст вручную.");
      setListening(false);
    }
  };
  return { supported, listening, interim, error, toggle };
}