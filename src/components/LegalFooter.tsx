import { useState } from 'react';
import { Coffee, Scale, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { KOFI_URL } from '../i18n/languages';

export function LegalFooter() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <>
      <footer className="shrink-0 z-20 border-t border-slate-800/90 bg-slate-950 px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
          <span className="font-semibold text-slate-300">{t.unofficialNotice}</span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="truncate">{t.copyrightShort}</span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1 text-slate-300 hover:text-indigo-300 font-semibold transition cursor-pointer shrink-0"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>{t.licenseCredits}</span>
          </button>

          <a
            href={KOFI_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={t.kofiModalText}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/35 text-amber-300 font-semibold transition shrink-0"
          >
            <Coffee className="w-3 h-3 shrink-0" />
            <span>{t.kofiFooterLabel}</span>
          </a>
        </div>
      </footer>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-700/90 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-extrabold text-white">{t.legalModalTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label={t.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-300 leading-relaxed max-h-[75vh] overflow-y-auto">
              <section className="space-y-1">
                <h3 className="text-sm font-bold text-white">{t.legalSec1Title}</h3>
                <p>{t.legalSec1Body}</p>
              </section>

              <section className="space-y-1">
                <h3 className="text-sm font-bold text-white">{t.legalSec2Title}</h3>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>{t.legalSec2Code}</li>
                  <li>{t.legalSec2Data}</li>
                  <li>{t.legalSec2Api}</li>
                </ul>
              </section>

              <section className="space-y-1">
                <h3 className="text-sm font-bold text-white">{t.legalSec3Title}</h3>
                <p>{t.legalSec3Body}</p>
              </section>
            </div>

            <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between gap-2">
              <a
                href={KOFI_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-xs font-bold text-amber-300 transition"
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>{t.kofiModalButton}</span>
              </a>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-100 cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
