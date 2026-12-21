import { Share2, Smartphone, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/brand";

const DISMISS_KEY = "o2-a2hs-dismissed";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandalone(): boolean {
  if (typeof window === "undefined") return true;
  return (
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches
  );
}

function isIos(): boolean {
  const ua = window.navigator.userAgent;
  const iDevice = /iPhone|iPad|iPod/i.test(ua);
  const iPadOs = window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1;
  return iDevice || iPadOs;
}

export function InstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [ios, setIos] = useState(false);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (isStandalone()) return;
    try {
      if (window.localStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      /* ignore */
    }
    setIos(isIos());
    setVisible(true);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setVisible(false);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function dismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
    setVisible(false);
  }

  async function install() {
    if (!deferred) return;
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      setDeferred(null);
      if (choice.outcome === "accepted") setVisible(false);
    } catch {
      /* ignore */
    }
  }

  if (!visible) return null;

  return (
    <div
      className="border-b border-line bg-cream px-4 py-3 print:hidden"
      role="region"
      aria-label={`Install ${APP_NAME} app`}
    >
      <div className="mx-auto flex max-w-4xl items-start gap-3">
        <Smartphone className="mt-0.5 size-5 shrink-0 text-orange-ink" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-snug text-foreground">
            Install {APP_NAME} on your phone
          </p>
          {ios ? (
            <ol className="mt-1.5 space-y-1 text-sm leading-snug text-muted-foreground">
              <li className="flex items-start gap-1.5">
                <Share2 className="mt-0.5 size-4 shrink-0 text-orange-ink" aria-hidden="true" />
                <span>Tap the Share button in Safari, then choose <span className="font-medium text-foreground">Add to Home Screen</span>.</span>
              </li>
            </ol>
          ) : deferred ? (
            <p className="mt-0.5 text-sm text-muted-foreground">
              One tap — works offline in the field like a native app.
            </p>
          ) : (
            <p className="mt-0.5 text-sm text-muted-foreground">
              Open your browser menu and choose <span className="font-medium text-foreground">Install app</span> or <span className="font-medium text-foreground">Add to Home Screen</span>.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-2 hover:text-foreground"
          aria-label="Dismiss install banner"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      {!ios && deferred ? (
        <div className="mx-auto mt-2.5 max-w-4xl">
          <Button
            type="button"
            variant="accent"
            size="sm"
            className="min-h-11 w-full"
            onClick={() => void install()}
          >
            Install app
          </Button>
        </div>
      ) : null}
    </div>
  );
}
