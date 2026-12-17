import { useState } from "react";
import {
  BookOpen,
  ClipboardList,
  Copy,
  Sparkles,
  Search,
  Smartphone,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface InstructionStep {
  icon: React.ReactNode;
  title: string;
  text: string;
}

const STEPS: InstructionStep[] = [
  {
    icon: <ClipboardList className="size-4 text-primary" />,
    title: "1. Выберите шаблон протокола",
    text: "Выберите источник: «Из аудиозаписи» или «Из заметок и записей». Для аудио выберите шаблон и укажите контекст. Для заметок заполните паспорт встречи, участников, повестку и тезисы; добавьте фото блокнота или доски и настройте справочник команды.",
  },
  {
    icon: <Copy className="size-4 text-primary" />,
    title: "2. Скопируйте готовый промт",
    text: "Промпт обновляется сразу. В режиме аудио он просит расшифровать запись; в режиме заметок — сначала задать 3–5 уточняющих вопросов, а после ваших ответов подготовить протокол и отдельный блок рисков для организатора. Скопируйте промпт кнопкой выбранного режима.",
  },
  {
    icon: <Sparkles className="size-4 text-primary" />,
    title: "3. Откройте в Gemini",
    text: "Откройте выбранный сервис и вставьте промпт. Для аудио прикрепите запись; для заметок — добавленные фотографии. Отправьте запрос сами и ответьте на уточнения в том же чате. В режиме заметок доступны Gemini, Google Поиск с ИИ и DeepSeek.",
  },
  {
    icon: <Search className="size-4 text-primary" />,
    title: "4. Или откройте в Google Поиске с ИИ",
    text: "Нажмите «Открыть в Google Поиске с ИИ» — промт скопируется и подставится в строку поиска Google, но запрос не отправится. Проверьте текст и отправьте запрос сами, когда будете готовы.",
  },
  {
    icon: <Smartphone className="size-4 text-primary" />,
    title: "5. Установите на телефон",
    text: "Откройте опубликованный сайт в браузере телефона и нажмите «Установить на телефон» в шапке. На Android появится окно установки или инструкция для меню Chrome, на iPhone — подсказка для Safari: «Поделиться → На экран Домой». Приложение запускается по значку в отдельном окне; для работы нужен интернет.",
  },
];

export function InstructionsDialog() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <BookOpen />
          Инструкция
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Как пользоваться приложением</DialogTitle>
          <DialogDescription>
            Короткая инструкция по быстрому получению протокола встречи через
            аудиозапись или заметки и фотографии.
          </DialogDescription>
        </DialogHeader>
        <ol className="flex max-h-[60vh] flex-col gap-4 overflow-auto pr-1">
          {STEPS.map((step) => (
            <li key={step.title} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border bg-muted/40">
                {step.icon}
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{step.title}</span>
                <span className="text-xs text-muted-foreground">
                  {step.text}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  );
}
