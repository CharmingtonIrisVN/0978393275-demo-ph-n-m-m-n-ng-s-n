import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { ToastMessage, useErp } from '../context/ErpContext';

export const Tooltip: React.FC<{
  content: string;
  children: React.ReactNode;
  position?: 'top' | 'bottom';
}> = ({ content, children, position = 'top' }) => {
  const [visible, setVisible] = useState(false);

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && content && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-50 px-2.5 py-1.5 rounded-lg bg-[#103D2C] dark:bg-[#08130E] text-white text-[11px] font-medium whitespace-nowrap shadow-lg border border-white/15 animate-ui-in ${
            position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          {content}
        </span>
      )}
    </span>
  );
};

export const StatusLabel: React.FC<{
  text: string;
  tone?: 'green' | 'amber' | 'red' | 'blue' | 'slate' | 'gold';
}> = ({ text, tone = 'slate' }) => {
  const toneClasses: Record<string, string> = {
    green:
      'text-[#15803D] dark:text-[#4ADE80] bg-[#16A34A]/10 dark:bg-[#16A34A]/15 border-[#16A34A]/20 dark:border-[#4ADE80]/25',
    amber:
      'text-[#B45309] dark:text-[#FBBF24] bg-[#F59E0B]/10 dark:bg-[#F59E0B]/15 border-[#F59E0B]/25 dark:border-[#FBBF24]/25',
    red:
      'text-[#B91C1C] dark:text-[#F87171] bg-[#DC2626]/10 dark:bg-[#DC2626]/15 border-[#DC2626]/20 dark:border-[#F87171]/25',
    blue:
      'text-[#1D4ED8] dark:text-[#60A5FA] bg-[#2563EB]/10 dark:bg-[#2563EB]/15 border-[#2563EB]/20 dark:border-[#60A5FA]/25',
    gold:
      'text-[#9A6B13] dark:text-[#F5D78E] bg-[#D5A43C]/12 dark:bg-[#D5A43C]/18 border-[#D5A43C]/30 dark:border-[#D5A43C]/30',
    slate:
      'text-[#475569] dark:text-[#94A89C] bg-[#64748B]/10 dark:bg-[#64748B]/15 border-[#64748B]/20 dark:border-[#94A89C]/20',
  };

  const dotClasses: Record<string, string> = {
    green: 'bg-[#16A34A] dark:bg-[#4ADE80]',
    amber: 'bg-[#D97706] dark:bg-[#FBBF24]',
    red: 'bg-[#DC2626] dark:bg-[#F87171]',
    blue: 'bg-[#2563EB] dark:bg-[#60A5FA]',
    gold: 'bg-[#D5A43C] dark:bg-[#F5D78E]',
    slate: 'bg-[#64748B] dark:bg-[#94A89C]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap leading-5 ${toneClasses[tone]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotClasses[tone]}`} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
};

export function inferStatusTone(status: string): 'green' | 'amber' | 'red' | 'blue' | 'gold' | 'slate' {
  const s = status.toLowerCase();
  if (
    s.includes('hoàn tất') ||
    s.includes('hoàn thành') ||
    s.includes('đạt') ||
    s.includes('đã giao') ||
    s.includes('thành công') ||
    s.includes('đã đóng gói') ||
    s.includes('đã thông quan') ||
    s.includes('đang kinh doanh') ||
    s.includes('đang hợp tác') ||
    s.includes('đã thanh toán') ||
    s.includes('sẵn sàng') ||
    s.includes('đã kiểm tra') ||
    s.includes('đang bật')
  ) {
    return 'green';
  }
  if (
    s.includes('không đạt') ||
    s.includes('hủy') ||
    s.includes('quá hạn') ||
    s.includes('cách ly') ||
    s.includes('sự cố') ||
    s.includes('ngừng') ||
    s.includes('tồn lâu')
  ) {
    return 'red';
  }
  if (
    s.includes('chờ') ||
    s.includes('sắp') ||
    s.includes('một phần') ||
    s.includes('thương lượng') ||
    s.includes('chưa có') ||
    s.includes('simulation')
  ) {
    return 'amber';
  }
  if (s.includes('đang') || s.includes('xác nhận') || s.includes('đã gửi') || s.includes('đã tiếp nhận')) {
    return 'blue';
  }
  if (s.includes('chuyển thành') || s.includes('chấp thuận') || s.includes('thừa') || s.includes('đủ')) {
    return 'gold';
  }
  return 'slate';
}

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between pb-5 border-b border-[#E2E8E0] dark:border-[#1F392D]">
    <div className="min-w-0 space-y-1">
      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#172B21] dark:text-[#EDF4EF] text-balance leading-snug">
        {title}
      </h1>
      {subtitle && (
        <p className="text-[13px] sm:text-sm text-[#5A6B62] dark:text-[#96AA9E] leading-relaxed max-w-4xl">
          {subtitle}
        </p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ open, onClose, title, subtitle, size = 'lg', children, footer }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const maxW = size === 'xl' ? 'max-w-5xl' : size === 'lg' ? 'max-w-3xl' : 'max-w-xl';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#08130E]/60 p-3 sm:p-5 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxW} max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] shadow-2xl overflow-hidden animate-ui-in`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E2E8E0] dark:border-[#1F392D] bg-[#F8FBF5] dark:bg-[#0D1A14]">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-[#172B21] dark:text-[#EDF4EF] leading-snug">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#5A6B62] dark:text-[#96AA9E] mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#5A6B62] hover:text-[#172B21] hover:bg-[#E2E8E0]/60 dark:text-[#96AA9E] dark:hover:bg-[#1A3127] dark:hover:text-white transition-colors shrink-0"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 px-6 py-3.5 border-t border-[#E2E8E0] dark:border-[#1F392D] bg-[#F8FBF5] dark:bg-[#0D1A14]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#08130E]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-full bg-white dark:bg-[#11221A] border-l border-[#E2E8E0] dark:border-[#1F392D] shadow-2xl flex flex-col animate-ui-in"
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E2E8E0] dark:border-[#1F392D] bg-[#F8FBF5] dark:bg-[#0D1A14]">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-[#172B21] dark:text-[#EDF4EF] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#5A6B62] dark:text-[#96AA9E] mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#5A6B62] hover:text-[#172B21] hover:bg-[#E2E8E0]/60 dark:text-[#96AA9E] dark:hover:bg-[#1A3127] dark:hover:text-white transition-colors shrink-0"
            aria-label="Đóng chi tiết"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
};

export interface TableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

export function DataTable<T extends { id: string }>({
  data,
  columns,
  searchPlaceholder = 'Tìm kiếm dữ liệu...',
  searchFilter,
  pageSize = 10,
  emptyTitle = 'Chưa có dữ liệu phù hợp',
  emptyAction,
  onRowClick,
  selectable = false,
  toolbarExtra,
}: {
  data: T[];
  columns: TableColumn<T>[];
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  pageSize?: number;
  emptyTitle?: string;
  emptyAction?: React.ReactNode;
  onRowClick?: (row: T) => void;
  selectable?: boolean;
  toolbarExtra?: React.ReactNode;
}) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = q && searchFilter ? data.filter((r) => searchFilter(r, q)) : data;
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col?.sortValue) {
        const getter = col.sortValue;
        rows = [...rows].sort((a, b) => {
          const va = getter(a);
          const vb = getter(b);
          if (typeof va === 'number' && typeof vb === 'number') {
            return sortDir === 'asc' ? va - vb : vb - va;
          }
          return sortDir === 'asc'
            ? String(va).localeCompare(String(vb), 'vi')
            : String(vb).localeCompare(String(va), 'vi');
        });
      }
    }
    return rows;
  }, [data, query, searchFilter, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const toggleAll = () => {
    if (selectedIds.length === paged.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paged.map((r) => r.id));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] overflow-hidden shadow-[0_1px_2px_rgba(16,61,44,0.04)]">
      {(searchFilter || toolbarExtra) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-4 py-3 border-b border-[#E2E8E0] dark:border-[#1F392D] bg-[#F8FBF5]/80 dark:bg-[#0D1A14]/60">
          {searchFilter ? (
            <div className="relative w-full sm:max-w-sm">
              <Search className="w-4 h-4 text-[#5A6B62] dark:text-[#96AA9E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-8 py-2 text-[13px] rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] bg-white dark:bg-[#11221A] text-[#172B21] dark:text-[#EDF4EF] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#398D45]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setPage(1);
                  }}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#172B21] dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {selectable && selectedIds.length > 0 && (
              <span className="text-xs font-semibold text-[#103D2C] dark:text-[#8BC34A] px-2.5 py-1 rounded-md bg-[#398D45]/10">
                Đã chọn {selectedIds.length} dòng
              </span>
            )}
            {toolbarExtra}
          </div>
        </div>
      )}

      {paged.length === 0 ? (
        <div className="py-14 px-6 text-center">
          <div className="mx-auto w-10 h-10 rounded-full bg-[#F4F8F0] dark:bg-[#1A3127] flex items-center justify-center text-[#5A6B62] dark:text-[#96AA9E] mb-3">
            <Search className="w-4 h-4" />
          </div>
          <p className="text-sm font-semibold text-[#172B21] dark:text-[#EDF4EF]">{emptyTitle}</p>
          <p className="text-xs text-[#5A6B62] dark:text-[#96AA9E] mt-1">
            Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc hiện tại.
          </p>
          {emptyAction && <div className="mt-4">{emptyAction}</div>}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-[#F4F8F0] dark:bg-[#0D1A14] border-b border-[#E2E8E0] dark:border-[#1F392D]">
              <tr>
                {selectable && (
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={paged.length > 0 && selectedIds.length === paged.length}
                      onChange={toggleAll}
                      aria-label="Chọn tất cả dòng trang này"
                      className="rounded border-[#CBD5E1] text-[#103D2C] accent-[#398D45]"
                    />
                  </th>
                )}
                {columns.map((col) => {
                  const isSorted = sortKey === col.key;
                  return (
                    <th
                      key={col.key}
                      className={`px-4 py-3 text-[11px] font-bold tracking-wide text-[#5A6B62] dark:text-[#96AA9E] whitespace-nowrap ${
                        col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                      }`}
                    >
                      {col.sortValue ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(col.key)}
                          className={`inline-flex items-center gap-1 hover:text-[#103D2C] dark:hover:text-[#F5D78E] transition-colors ${
                            isSorted ? 'text-[#103D2C] dark:text-[#F5D78E]' : ''
                          }`}
                        >
                          <span>{col.label}</span>
                          {isSorted ? (
                            sortDir === 'asc' ? (
                              <ArrowUp className="w-3 h-3 text-[#398D45] dark:text-[#D5A43C]" />
                            ) : (
                              <ArrowDown className="w-3 h-3 text-[#398D45] dark:text-[#D5A43C]" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3 h-3 opacity-45" />
                          )}
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E0]/80 dark:divide-[#1F392D]">
              {paged.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`text-[13px] text-[#172B21] dark:text-[#EDF4EF] transition-colors ${
                    onRowClick
                      ? 'cursor-pointer hover:bg-[#F4F8F0] dark:hover:bg-[#172D22]'
                      : 'hover:bg-[#F8FBF5] dark:hover:bg-[#15281F]'
                  }`}
                >
                  {selectable && (
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(row.id)}
                        onChange={() => toggleOne(row.id)}
                        aria-label="Chọn dòng"
                        className="rounded border-[#CBD5E1] text-[#103D2C] accent-[#398D45]"
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 align-middle ${
                        col.align === 'right' ? 'text-right tabular-nums' : col.align === 'center' ? 'text-center' : 'text-left'
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 py-3 border-t border-[#E2E8E0] dark:border-[#1F392D] bg-[#F8FBF5]/60 dark:bg-[#0D1A14]/40 text-xs text-[#5A6B62] dark:text-[#96AA9E]">
        <span className="tabular-nums">
          Hiển thị{' '}
          <strong className="font-semibold text-[#172B21] dark:text-[#EDF4EF]">
            {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)}
          </strong>{' '}
          trên tổng <strong className="font-semibold text-[#172B21] dark:text-[#EDF4EF]">{filtered.length}</strong> bản ghi
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] bg-white dark:bg-[#11221A] disabled:opacity-40 hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127] transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Trước</span>
          </button>
          <span className="px-2.5 py-1 font-semibold tabular-nums text-[#172B21] dark:text-[#EDF4EF]">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] bg-white dark:bg-[#11221A] disabled:opacity-40 hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127] transition-colors"
          >
            <span>Sau</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useErp();
  if (!toasts.length) return null;

  const iconMap: Record<ToastMessage['type'], React.ReactNode> = {
    success: <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0" />,
    error: <XCircle className="w-5 h-5 text-[#DC2626] shrink-0" />,
    info: <Info className="w-5 h-5 text-[#2563EB] shrink-0" />,
  };

  return (
    <div className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 w-full max-w-sm pointer-events-none no-print px-3 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] shadow-xl animate-ui-in"
        >
          {iconMap[t.type]}
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-[#172B21] dark:text-[#EDF4EF] leading-snug">{t.title}</p>
            {t.description && (
              <p className="text-xs text-[#5A6B62] dark:text-[#96AA9E] mt-0.5 leading-relaxed">{t.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="text-[#5A6B62] hover:text-[#172B21] dark:hover:text-white p-0.5"
            aria-label="Đóng thông báo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
