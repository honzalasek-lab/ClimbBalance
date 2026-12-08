import React from 'react';
import { X } from 'lucide-react';
import { SCIENTIFIC_METHODOLOGY_DOCS } from '../data/physiology';

interface ScienceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ScienceModal: React.FC<ScienceModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const tierLabelColor = (tier: string) => {
    if (tier === 'well_supported') return 'text-emerald-700 dark:text-[#4ADE80]';
    if (tier === 'practical_model') return 'text-amber-700 dark:text-[#FBBF24]';
    return 'text-red-600 dark:text-[#F87171]';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-surface border border-line-strong p-5 pb-8 text-ink space-y-5 shadow-2xl"
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-ink-muted/30 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-ink-muted">Transparentnost a evidence-based metodika</p>
            <h2 className="text-xl font-bold tracking-tight text-ink">
              Vědecké základy, výpočty a omezení
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavřít metodiku"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-elevated hover:bg-elevated-hover text-ink transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {SCIENTIFIC_METHODOLOGY_DOCS.map((doc) => (
            <section
              key={doc.id}
              className="rounded-2xl bg-inset border border-line p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-ink">{doc.title}</h3>
                <span className={`text-xs font-semibold ${tierLabelColor(doc.tier)}`}>
                  {doc.tierLabel}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-ink-secondary leading-relaxed">
                <p>
                  <strong className="text-ink">1. Co se počítá:</strong>{' '}
                  {doc.whatIsCalculated}
                </p>
                <p>
                  <strong className="text-ink">2. Jak se to počítá:</strong>{' '}
                  {doc.howItIsCalculated}
                </p>
                <p>
                  <strong className="text-ink">3. Proč tento přístup:</strong>{' '}
                  {doc.whyThisApproach}
                </p>
              </div>

              {doc.supportingStudies.length > 0 && (
                <div className="pt-1">
                  <div className="text-xs font-semibold text-accent mb-1">
                    4. Podpůrné studie a zdroje
                  </div>
                  <ul className="space-y-1 text-[11px] text-ink-muted">
                    {doc.supportingStudies.map((st, idx) => (
                      <li key={idx}>• {st}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-1">
                <div className="text-xs font-semibold text-amber-700 dark:text-[#FBBF24] mb-1">
                  5. Omezení modelu
                </div>
                <ul className="space-y-1 text-[11px] text-ink-muted">
                  {doc.limitations.map((lim, idx) => (
                    <li key={idx}>• {lim}</li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
