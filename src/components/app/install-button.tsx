import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function getStandaloneSnapshot(): boolean {
  const iosStandalone = (
    window.navigator as Navigator & {
      standalone?: boolean;
    }
  ).standalone;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    iosStandalone === true
  );
}

function subscribeStandalone(onChange: () => void): () => void {
  const queries = [
    window.matchMedia("(display-mode: standalone)"),
    window.matchMedia("(display-mode: fullscreen)"),
  ];
  for (const query of queries) {
    query.addEventListener("change", onChange);
  }
  window.addEventListener("appinstalled", onChange);
  return () => {
    for (const query of queries) {
      query.removeEventListener("change", onChange);
    }
    window.removeEventListener("appinstalled", onChange);
  };
}

function isIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return isIos;
}

export function InstallButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const isInstalled = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    () => false
  );

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    };
  }, []);

  const handleClick = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      return;
    }
    setShowIosHint(true);
  }, [deferredPrompt]);

  if (isInstalled) {
    return null;
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => void handleClick()}
        aria-label="Установить приложение на телефон"
      >
        <Download />
        <span className="hidden sm:inline">Установить на телефон</span>
        <span className="sm:hidden">Установить</span>
      </Button>

      <Dialog open={showIosHint} onOpenChange={setShowIosHint}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Установка на телефон</DialogTitle>
            <DialogDescription>
              {isIosSafari()
                ? "Добавьте приложение на экран «Домой», чтобы открывать его как нативное."
                : "Установите приложение на главный экран, чтобы открывать его как нативное."}
            </DialogDescription>
          </DialogHeader>
          {isIosSafari() ? (
            <ol className="flex flex-col gap-3 text-sm text-foreground">
              <li className="flex items-start gap-3">
                <Share className="mt-0.5 size-5 shrink-0 text-primary" />
                <span>Нажмите кнопку «Поделиться» внизу экрана Safari.</span>
              </li>
              <li className="flex items-start gap-3">
                <SquarePlus className="mt-0.5 size-5 shrink-0 text-primary" />
                <span>Выберите «На экран Домой» и подтвердите действие.</span>
              </li>
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">
              Откройте меню браузера и выберите «Установить приложение» или
              «Добавить на главный экран».
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
