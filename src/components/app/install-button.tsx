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
  const [showInstallHint, setShowInstallHint] = useState(false);
  const [iosDevice, setIosDevice] = useState(false);
  const [installedThisSession, setInstalledThisSession] = useState(false);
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
    const onInstalled = () => {
      setInstalledThisSession(true);
      setDeferredPrompt(null);
      setShowInstallHint(false);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleClick = useCallback(async () => {
    if (deferredPrompt) {
      setDeferredPrompt(null);
      try {
        await deferredPrompt.prompt();
        await deferredPrompt.userChoice;
      } catch {
        setIosDevice(isIosSafari());
        setShowInstallHint(true);
      }
      return;
    }
    setIosDevice(isIosSafari());
    setShowInstallHint(true);
  }, [deferredPrompt]);

  if (isInstalled || installedThisSession) {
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

      <Dialog open={showInstallHint} onOpenChange={setShowInstallHint}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Установка на телефон</DialogTitle>
            <DialogDescription>
              Добавьте приложение на главный экран телефона, чтобы запускать
              его по значку в отдельном окне. Для работы нужен интернет.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Откройте опубликованный сайт напрямую в браузере телефона.
            В окне предпросмотра установка может быть недоступна.
          </p>
          {iosDevice ? (
            <ol className="flex flex-col gap-3 text-sm text-foreground">
              <li className="flex items-start gap-3">
                <Share className="mt-0.5 size-5 shrink-0 text-primary" />
                <span>Откройте сайт в Safari и нажмите «Поделиться» в меню браузера.</span>
              </li>
              <li className="flex items-start gap-3">
                <SquarePlus className="mt-0.5 size-5 shrink-0 text-primary" />
                <span>Выберите «На экран Домой» и подтвердите действие.</span>
              </li>
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">
              На Android откройте сайт в Chrome, нажмите меню ⋮ и выберите
              «Установить приложение» или «Добавить на главный экран».
              Если такого пункта нет, попробуйте открыть сайт в другом браузере.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
