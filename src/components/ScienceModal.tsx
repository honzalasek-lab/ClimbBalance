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
    if (tier === 'well_supported') return 'text-[#4ADE80]';
    if (tier === 'practical_model') return 'text-[#FBBF24]';
    return 'text-[#F87171]';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#171B1F] border border-white/[0.1] p-5 pb-8 text-[#E6E9ED] space-y-5"
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-[#9BA3AF]">Transparentnost a evidence-based metodika</p>
            <h2 className="text-xl font-bold tracking-tight">
              Vědecké základy, výpočty a omezení
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavřít metodiku"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#222830] text-[#E6E9ED]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {SCIENTIFIC_METHODOLOGY_DOCS.map((doc) => (
            <section
              key={doc.id}
              className="rounded-2xl bg-[#111518] border border-white/[0.06] p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-[#E6E9ED]">{doc.title}</h3>
                <span className={`text-xs font-semibold ${tierLabelColor(doc.tier)}`}>
                  {doc.tierLabel}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-[#CBD5E1] leading-relaxed">
                <p>
                  <strong className="text-[#E6E9ED]">1. Co se počítá:</strong>{' '}
                  {doc.whatIsCalculated}
                </p>
                <p>
                  <strong className="text-[#E6E9ED]">2. Jak se to počítá:</strong>{' '}
                  {doc.howItIsCalculated}
                </p>
                <p>
                  <strong className="text-[#E6E9ED]">3. Proč tento přístup:</strong>{' '}
                  {doc.whyThisApproach}
                </p>
              </div>

              {doc.supportingStudies.length > 0 && (
                <div className="pt-1">
                  <div className="text-xs font-semibold text-[#A8C7FA] mb-1">
                    4. Podpůrné studie a zdroje
                  </div>
                  <ul className="space-y-1 text-[11px] text-[#9BA3AF]">
                    {doc.supportingStudies.map((st, idx) => (
                      <li key={idx}>• {st}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-1">
                <div className="text-xs font-semibold text-[#FBBF24] mb-1">
                  5. Omezení modelu
                </div>
                <ul className="space-y-1 text-[11px] text-[#9BA3AF]">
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
