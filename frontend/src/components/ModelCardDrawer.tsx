import React from 'react';
import { createPortal } from 'react-dom';
import { BrainCircuit, CheckCircle2, Database, ExternalLink, Globe, X } from './Icons';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import type { Lang, ModelCardResponse } from '../types/api';

interface Props {
  open: boolean;
  onClose: () => void;
  modelCard: ModelCardResponse | null;
  lang: Lang;
}

export const ModelCardDrawer: React.FC<Props> = ({ open, onClose, modelCard, lang }) => {
  useBodyScrollLock(open);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden overscroll-contain bg-slate-950/55 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="shrink-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white dark:bg-emerald-600">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {lang === 'bn'
                  ? 'লোকাল ML মডেল কার্ড ও সিস্টেম আর্কিটেকচার'
                  : 'Local ML Model Card & AgriTech System Architecture'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {modelCard
                  ? `${modelCard.system_name} v${modelCard.version} · Trained ${new Date(
                      modelCard.trained_at
                    ).toLocaleDateString()}`
                  : 'Loading evaluation benchmarks...'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 space-y-6">
          {modelCard ? (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                {modelCard.models.map((m) => (
                  <div
                    key={m.model_name}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                        {m.task_type}
                      </div>
                      <h3 className="mt-1 text-sm font-extrabold text-slate-900">{m.model_name}</h3>
                      <p className="text-xs text-slate-500">{m.algorithm}</p>
                      <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        <Database className="h-3 w-3 text-emerald-600" />
                        {m.training_samples.toLocaleString()} samples
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {Object.entries(m.metrics).map(([k, v]) => (
                          <div
                            key={k}
                            className="rounded-lg bg-white border border-slate-200/80 px-2.5 py-1.5"
                          >
                            <div className="text-[10px] uppercase text-slate-500">
                              {k.replace(/_/g, ' ')}
                            </div>
                            <div className="text-sm font-extrabold text-slate-900">{v}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200/80">
                      <div className="text-[10px] font-bold uppercase text-slate-500 mb-2">
                        Top Feature Importances
                      </div>
                      <div className="space-y-1.5">
                        {m.top_features.slice(0, 4).map((f) => (
                          <div key={f.feature}>
                            <div className="flex justify-between text-[11px] text-slate-700">
                              <span className="font-mono">{f.feature}</span>
                              <span className="font-bold">{f.importance_pct}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden mt-0.5">
                              <div
                                className="h-full rounded-full bg-emerald-600"
                                style={{ width: `${Math.min(100, f.importance_pct)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Scientific Frameworks & Live APIs */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 mb-2.5 flex items-center gap-1.5">
                    <Globe className="h-4 w-4 text-sky-600" />
                    External Real-Time APIs
                  </h4>
                  {modelCard.external_apis.map((api) => (
                    <div key={api.name} className="text-xs space-y-1">
                      <div className="font-bold text-slate-900">{api.name}</div>
                      <div className="font-mono text-[11px] text-sky-700 break-all">{api.endpoint}</div>
                      <p className="text-slate-600">{api.telemetry}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-slate-200 p-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 mb-2.5">
                    Agronomic & Economic Frameworks
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {modelCard.economic_frameworks.map((fw) => (
                      <li key={fw} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{fw}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-4 text-slate-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-white">
                <div className="text-xs">
                  <div className="font-bold text-sm">REST API &amp; OpenAPI Interactive Documentation</div>
                  <div className="text-slate-600 dark:text-slate-300">
                    FastAPI + Pydantic v2 + Scikit-Learn local inference + Pytest verified
                  </div>
                </div>
                <a
                  href="http://127.0.0.1:8000/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  Open Swagger /docs
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </>
          ) : (
            <div className="py-10 text-center text-sm text-slate-500">Loading model metrics...</div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};
