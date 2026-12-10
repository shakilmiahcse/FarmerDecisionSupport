import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Lang } from '../types/api';

interface Props {
  lang: Lang;
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export const PaginationControls: React.FC<Props> = ({
  lang,
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const firstItem = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <span>
          {lang === 'bn'
            ? `${firstItem}–${lastItem} / ${totalItems} টি`
            : `${firstItem}–${lastItem} of ${totalItems}`}
        </span>
        <label className="inline-flex items-center gap-1.5">
          <span>{lang === 'bn' ? 'প্রতি পৃষ্ঠা' : 'Rows'}</span>
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700"
            aria-label={lang === 'bn' ? 'প্রতি পৃষ্ঠায় আইটেম' : 'Items per page'}
          >
            {[10, 20, 50].map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label={lang === 'bn' ? 'আগের পৃষ্ঠা' : 'Previous page'}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          {lang === 'bn' ? 'আগে' : 'Previous'}
        </button>
        <span className="min-w-16 text-center text-xs font-bold text-slate-700">
          {lang === 'bn' ? `পৃষ্ঠা ${page}/${totalPages}` : `${page} / ${totalPages}`}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label={lang === 'bn' ? 'পরের পৃষ্ঠা' : 'Next page'}
        >
          {lang === 'bn' ? 'পরের' : 'Next'}
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
