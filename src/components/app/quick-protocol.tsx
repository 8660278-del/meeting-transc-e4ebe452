import { useCallback, useMemo, useState } from "react";
import { Copy, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PROTOCOL_TEMPLATE_OPTIONS,
  buildGeminiPrompt,
  buildGeminiUrl,
  buildGooglePrefillUrl,
  type ProtocolTemplate,
} from "@/lib/protocol-prompt";

export function QuickProtocol() {
  const [template, setTemplate] = useState<ProtocolTemplate>("standard");
  const [context, setContext] = useState("");

  const prompt = useMemo(
    () => buildGeminiPrompt({ template, context }),
    [template, context]
  );

  const copyPrompt = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      toast.success("Промт скопирован в буфер обмена");
    } catch {
      toast.error("Не удалось скопировать в буфер обмена");
    }
  }, [prompt]);

  const handleOpenGemini = useCallback(async () => {
    const geminiUrl = buildGeminiUrl(prompt);

    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      // Копирование не критично: основной сценарий — открыть Gemini
      // с уже подставленным промтом.
    }

    window.open(geminiUrl, "_blank");
    toast.success(
      "Открываем Gemini. Промт скопирован в буфер обмена — вставьте его (Ctrl+V), если поле ввода пустое, и отправьте запрос сами"
    );
  }, [prompt]);

  const handleOpenGoogleAi = useCallback(async () => {
    const prefillUrl = buildGooglePrefillUrl(prompt);

    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      // Копирование не критично: основной сценарий — открыть Google
      // с уже подставленным промтом.
    }

    window.open(prefillUrl, "_blank");
    toast.success(
      "Промт подставлен в окно поиска Google и скопирован в буфер обмена. Отправьте запрос сами, когда будете готовы"
    );
  }, [prompt]);

  return (
    <div className="flex flex-col gap-5 rounded-2xl border bg-card px-5 py-5">
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Sparkles className="size-4 text-primary" />
          Быстрый протокол через Gemini
        </h2>
        <p className="text-xs text-muted-foreground">
          Готовый промт без ожидания расшифровки: скопируйте его и прикрепите
          аудио прямо в Gemini или подставьте запрос в Google Поиск с ИИ, не
          отправляя его.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label>Шаблон протокола</Label>
        <Select
          value={template}
          onValueChange={(value) => setTemplate(value as ProtocolTemplate)}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {PROTOCOL_TEMPLATE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="gemini-context">Контекст встречи</Label>
        <Textarea
          id="gemini-context"
          value={context}
          onChange={(event) => setContext(event.target.value)}
          placeholder="Имена участников, термины и другие подсказки"
          className="min-h-20"
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <Label>Готовый промт</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void copyPrompt()}
          >
            <Copy />
            Скопировать промт
          </Button>
        </div>
        <div className="max-h-[20rem] overflow-auto rounded-lg border bg-muted/30 px-4 py-3">
          <pre className="font-mono text-xs whitespace-pre-wrap text-foreground">
            {prompt}
          </pre>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button
          type="button"
          size="lg"
          className="gradient-hero border-0 text-white shadow-sm hover:opacity-95"
          onClick={() => void handleOpenGoogleAi()}
        >
          <Search />
          Открыть в Google Поиске с ИИ
        </Button>
        <Button
          type="button"
          size="lg"
          className="gradient-hero border-0 text-white shadow-sm hover:opacity-95"
          onClick={() => void handleOpenGemini()}
        >
          <Sparkles />
          Открыть в Gemini
        </Button>
      </div>

      <p className="text-sm font-medium text-foreground">
        Выберите шаблон, при желании заполните контекст и скопируйте готовый
        промт либо откройте нужный сервис кнопками под промтом: промт
        подставится в окно, но не отправится — проверьте его и отправьте сами.
      </p>
    </div>
  );
}
