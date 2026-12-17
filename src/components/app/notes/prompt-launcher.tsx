import {
  ArrowUpRight,
  Copy,
  Eraser,
  MessageSquareText,
  Search,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { WorkspaceSection } from "@/components/app/notes/workspace-section";

export type AiService = "google" | "gemini" | "deepseek";

interface PromptLauncherProps {
  onOpenService: (service: AiService) => Promise<void>;
  onCopy: () => Promise<void>;
  onClear: () => void;
}

const services = [
  {
    id: "google" as const,
    name: "Google Поиск с ИИ",
    note: "Открыть Google",
    icon: Search,
  },
  {
    id: "gemini" as const,
    name: "Gemini",
    note: "Открыть Gemini",
    icon: Sparkles,
  },
  {
    id: "deepseek" as const,
    name: "DeepSeek",
    note: "Открыть DeepSeek",
    icon: MessageSquareText,
  },
];

export function PromptLauncher({ onOpenService, onCopy, onClear }: PromptLauncherProps) {
  return (
    <WorkspaceSection
      number="04"
      title="Отправка в нейросеть"
      description="Скопируем структурированный промпт и откроем сервис. Запрос не отправится автоматически."
      inverted
    >
      <div className="space-y-2.5">
        {services.map((service) => {
          const Icon = service.icon;
          return (
            <button
              key={service.id}
              type="button"
              className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg bg-card px-4 py-3.5 text-left text-card-foreground shadow-sm transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => void onOpenService(service.id)}
            >
              <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{service.name}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{service.note}</span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      <p className="mt-4 rounded-lg border border-primary-foreground/15 px-3.5 py-3 text-xs leading-5 text-primary-foreground/75">
        После перехода вставьте промпт, прикрепите фотографии из блока 03 и отправьте сообщение.
      </p>

      <div className="mt-5 grid gap-2 border-t border-primary-foreground/15 pt-5 sm:grid-cols-2">
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="h-11 bg-accent px-3 text-accent-foreground hover:bg-accent/80"
          onClick={() => void onCopy()}
        >
          <Copy aria-hidden="true" />
          Просто скопировать промпт
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="h-11 border border-primary-foreground/20 px-3 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
          onClick={onClear}
        >
          <Eraser aria-hidden="true" />
          Очистить для новой встречи
        </Button>
      </div>
    </WorkspaceSection>
  );
}
