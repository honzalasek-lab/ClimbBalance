import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'banner' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'card' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [dismissedBanner, setDismissedBanner] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuideModal(true);
    }
  };

  if (variant === 'banner') {
    if (dismissedBanner || (!isInstallable && !isIOS)) {
      return null;
    }

    return (
      <>
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-accent-soft border border-accent/35 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-ink truncate">
                Nainstalovat jako aplikaci do mobilu
              </div>
              <div className="text-[11px] text-ink-muted truncate">
                Spouštění na celou obrazovku bez lišty prohlížeče a práce offline
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleAction}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-1.5 text-xs font-bold text-accent-fg hover:bg-accent-hover active:scale-[0.98] transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              {isIOS ? 'Jak přidat' : 'Instalovat'}
            </button>
            <button
              type="button"
              onClick={() => setDismissedBanner(true)}
              aria-label="Skrýt výzvu k instalaci"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-ink-muted hover:bg-elevated hover:text-ink transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {showGuideModal && (
          <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuideModal(false)} />
        )}
      </>
    );
  }

  return (
    <>
      <section className="rounded-3xl bg-surface/95 backdrop-blur-md border border-line-strong p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm dark:shadow-none">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ink">
              Aplikace do mobilu (PWA)
            </h2>
            <p className="text-xs text-ink-muted leading-relaxed mt-0.5">
              {isInstallable
                ? 'Přidej aplikaci na plochu telefonu — poběží samostatně bez lišty prohlížeče i bez internetu.'
                : isIOS
                  ? 'Na iPhonu / iPadu přidej aplikaci na plochu přes Safari pro samostatný běh bez lišty.'
                  : 'Otevři na mobilu v Chrome nebo Safari a přidej si aplikaci na plochu telefonu.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAction}
          className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-2.5 text-xs sm:text-sm font-bold text-accent-fg hover:bg-accent-hover active:scale-[0.98] transition-all"
        >
          {isInstallable ? (
            <>
              <Download className="w-4 h-4" />
              Nainstalovat aplikaci
            </>
          ) : (
            <>
              <Share className="w-4 h-4" />
              {isIOS ? 'Návod pro iPhone / iPad' : 'Jak nainstalovat'}
            </>
          )}
        </button>
      </section>

      {showGuideModal && (
        <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuideModal(false)} />
      )}
    </>
  );
};

const InstallGuideModal: React.FC<{ isIOS: boolean; onClose: () => void }> = ({
  isIOS,
  onClose,
}) => (
  <div
    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    onClick={onClose}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-sm rounded-3xl bg-surface border border-line-strong p-5 text-ink space-y-4 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-ink">
            {isIOS ? 'Instalace na iPhone / iPad' : 'Instalace na plochu'}
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">
            Samostatná aplikace bez lišty prohlížeče
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Zavřít návod"
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-elevated hover:bg-elevated-hover text-ink transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {isIOS ? (
        <ol className="space-y-2.5 text-xs sm:text-sm text-ink-secondary list-decimal list-inside leading-relaxed">
          <li>
            Otevři tuto stránku v prohlížeči <strong className="text-ink">Safari</strong>.
          </li>
          <li>
            Klepni na ikonu <strong className="text-accent">Sdílet</strong> ve spodní liště.
          </li>
          <li>
            Sjeď níže a zvol <strong className="text-ink">Přidat na plochu</strong>.
          </li>
        </ol>
      ) : (
        <ol className="space-y-2.5 text-xs sm:text-sm text-ink-secondary list-decimal list-inside leading-relaxed">
          <li>
            V prohlížeči Chrome nebo Edge otevři menu <strong className="text-ink">⋮</strong> vpravo nahoře.
          </li>
          <li>
            Zvol <strong className="text-accent">Přidat na plochu</strong> nebo <strong className="text-ink">Nainstalovat aplikaci</strong>.
          </li>
        </ol>
      )}

      <button
        type="button"
        onClick={onClose}
        className="w-full min-h-[44px] rounded-2xl bg-elevated hover:bg-elevated-hover text-sm font-semibold text-ink transition-colors"
      >
        Rozumím
      </button>
    </div>
  </div>
);
