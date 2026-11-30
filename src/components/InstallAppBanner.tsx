import { brandedStorage } from '@/lib/branded-storage';
import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'pacthrax_install_dismissed';

export function InstallAppBanner() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosHint, setIosHint] = useState(false);
  const [hidden, setHidden] = useState(() => {
    try {
      return brandedStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) {
      setHidden(true);
      return;
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    const ua = window.navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua) && /Safari/.test(ua)) setIosHint(true);

    const onInstalled = () => setHidden(true);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismiss = () => {
    setHidden(true);
    try {
      brandedStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* ignore */
    }
  };

  if (hidden || (!deferred && !iosHint)) return null;

  return (
    <div className="fixed bottom-3 left-3 right-3 z-50 flex items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-lg md:left-auto md:w-96">
      <img src="/icons/icon-192.png" alt="Logo PACTHRAX STORE" className="h-10 w-10 rounded-lg" width={40} height={40} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">Installer PACTHRAX STORE</p>
        <p className="text-xs text-muted-foreground">
          {deferred
            ? "Ajoutez l'app à votre écran d'accueil."
            : "Appuyez sur Partager puis « Sur l'écran d'accueil »."}
        </p>
      </div>
      {deferred && (
        <Button
          size="sm"
          onClick={async () => {
            await deferred.prompt();
            await deferred.userChoice;
            dismiss();
          }}
        >
          <Download className="mr-1 h-4 w-4" aria-hidden="true" />
          Installer
        </Button>
      )}
      <button type="button" onClick={dismiss} aria-label="Fermer" className="p-2 text-muted-foreground">
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
