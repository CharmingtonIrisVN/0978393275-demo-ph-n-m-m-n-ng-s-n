import React, { useState } from 'react';
import { formatNumber } from '../utils/formulas';

export interface ChartPoint {
  label: string;
  value: number;
  secondaryValue?: number;
  color?: string;
}

export const BarComparisonChart: React.FC<{
  title: string;
  subtitle?: string;
  data: ChartPoint[];
  primaryLabel?: string;
  secondaryLabel?: string;
  valueFormatter?: (v: number) => string;
  height?: number;
}> = ({
  title,
  subtitle,
  data,
  primaryLabel = 'Giá trị',
  secondaryLabel,
  valueFormatter = (v) => formatNumber(v),
  height = 228,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.value, d.secondaryValue || 0])
  );

  return (
    <div className="rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] p-5 shadow-[0_1px_2px_rgba(16,61,44,0.03)]">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-5">
        <div>
          <h3 className="text-sm font-bold text-[#172B21] dark:text-[#EDF4EF]">{title}</h3>
          {subtitle && <p className="text-xs text-[#5A6B62] dark:text-[#96AA9E] mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3.5 text-[11px] font-medium text-[#5A6B62] dark:text-[#96AA9E] shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#164B35] dark:bg-[#398D45]" />
            <span>{primaryLabel}</span>
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#D5A43C]" />
              <span>{secondaryLabel}</span>
            </span>
          )}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-xs text-[#5A6B62] dark:text-[#96AA9E]">
          Chưa có dữ liệu biểu đồ
        </div>
      ) : (
        <div className="relative">
          {/* Subtle Horizontal Gridlines */}
          <div
            className="absolute inset-x-0 top-4 bottom-6 flex flex-col justify-between pointer-events-none"
            aria-hidden="true"
          >
            {[0, 1, 2, 3].map((line) => (
              <div
                key={line}
                className="w-full border-b border-dashed border-[#E2E8E0] dark:border-[#1F392D]"
              />
            ))}
          </div>

          <div className="relative flex items-end gap-2 sm:gap-3 pt-4" style={{ height }}>
            {data.map((d, i) => {
              const barSpace = height - 48;
              const h1 = Math.max(4, Math.round((d.value / maxVal) * barSpace));
              const h2 =
                d.secondaryValue !== undefined
                  ? Math.max(4, Math.round((d.secondaryValue / maxVal) * barSpace))
                  : 0;
              const isHover = hoveredIdx === i;
              return (
                <div
                  key={`${d.label}-${i}`}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className={`flex-1 flex flex-col items-center justify-end h-full min-w-[28px] relative rounded-lg transition-colors ${
                    isHover ? 'bg-[#F4F8F0]/70 dark:bg-[#172E23]/60' : ''
                  }`}
                >
                  {isHover && (
                    <div className="absolute -top-2 z-20 px-3 py-2 rounded-xl bg-[#103D2C] dark:bg-[#08130E] text-white text-[11px] shadow-xl border border-white/15 whitespace-nowrap pointer-events-none tabular-nums animate-ui-in">
                      <div className="font-bold text-[#F5D78E] mb-0.5">{d.label}</div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-white/80">{primaryLabel}:</span>
                        <span className="font-semibold">{valueFormatter(d.value)}</span>
                      </div>
                      {secondaryLabel && d.secondaryValue !== undefined && (
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-white/80">{secondaryLabel}:</span>
                          <span className="font-semibold text-[#F5D78E]">{valueFormatter(d.secondaryValue)}</span>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex items-end gap-1.5 w-full justify-center px-1">
                    <div
                      style={{ height: h1 }}
                      className={`w-full max-w-[22px] rounded-t-md transition-all duration-150 ${
                        isHover
                          ? 'bg-[#103D2C] dark:bg-[#4ADE80]'
                          : 'bg-[#164B35] dark:bg-[#398D45]'
                      }`}
                    />
                    {d.secondaryValue !== undefined && (
                      <div
                        style={{ height: h2 }}
                        className={`w-full max-w-[22px] rounded-t-md transition-all duration-150 ${
                          isHover ? 'bg-[#E3B44C]' : 'bg-[#D5A43C]'
                        }`}
                      />
                    )}
                  </div>
                  <span className="mt-2 text-[11px] font-medium text-[#5A6B62] dark:text-[#96AA9E] truncate max-w-full px-1">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const DonutBreakdownChart: React.FC<{
  title: string;
  subtitle?: string;
  segments: { label: string; value: number; color: string }[];
  valueFormatter?: (v: number) => string;
}> = ({ title, subtitle, segments, valueFormatter = (v) => formatNumber(v) }) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  let offsetAcc = 0;

  return (
    <div className="rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] p-5 shadow-[0_1px_2px_rgba(16,61,44,0.03)]">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-[#172B21] dark:text-[#EDF4EF]">{title}</h3>
        {subtitle && <p className="text-xs text-[#5A6B62] dark:text-[#96AA9E] mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-36 h-36 shrink-0">
          <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90">
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-[#F4F8F0] dark:text-[#1A3127]"
              strokeWidth="18"
            />
            {total > 0 &&
              segments.map((seg, i) => {
                const frac = Math.max(0, seg.value) / total;
                const dash = Math.max(0, frac * circumference - 1.5);
                const dashOffset = -offsetAcc;
                offsetAcc += frac * circumference;
                return (
                  <circle
                    key={seg.label}
                    cx="72"
                    cy="72"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={activeIdx === i ? 22 : 18}
                    strokeDasharray={`${dash} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    onMouseEnter={() => setActiveIdx(i)}
                    onMouseLeave={() => setActiveIdx(null)}
                    className="transition-all duration-150 cursor-pointer"
                  />
                );
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
            <span className="text-[10px] font-medium text-[#5A6B62] dark:text-[#96AA9E] truncate max-w-[84px]">
              {activeIdx !== null ? segments[activeIdx]?.label : 'Tổng cộng'}
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#172B21] dark:text-[#EDF4EF] tabular-nums mt-0.5">
              {activeIdx !== null
                ? valueFormatter(segments[activeIdx]?.value || 0)
                : valueFormatter(total)}
            </span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-1.5">
          {segments.map((seg, i) => {
            const pct = total > 0 ? ((seg.value / total) * 100).toFixed(1) : '0.0';
            const isHover = activeIdx === i;
            return (
              <div
                key={seg.label}
                onMouseEnter={() => setActiveIdx(i)}
                onMouseLeave={() => setActiveIdx(null)}
                className={`flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-lg transition-colors cursor-default ${
                  isHover ? 'bg-[#F4F8F0] dark:bg-[#172E23]' : 'hover:bg-[#F8FBF5] dark:hover:bg-[#15281F]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                  <span className="text-[#172B21] dark:text-[#EDF4EF] font-medium truncate">{seg.label}</span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  <span className="font-semibold text-[#172B21] dark:text-[#EDF4EF]">
                    {valueFormatter(seg.value)}
                  </span>
                  <span className="text-[#5A6B62] dark:text-[#96AA9E] w-11 text-right font-medium">{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const HorizontalMetricBars: React.FC<{
  title: string;
  subtitle?: string;
  items: { label: string; value: number; color?: string }[];
  valueFormatter?: (v: number) => string;
}> = ({ title, subtitle, items, valueFormatter = (v) => formatNumber(v) }) => {
  const maxVal = Math.max(1, ...items.map((x) => x.value));
  return (
    <div className="rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] p-5 shadow-[0_1px_2px_rgba(16,61,44,0.03)]">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-[#172B21] dark:text-[#EDF4EF]">{title}</h3>
        {subtitle && <p className="text-xs text-[#5A6B62] dark:text-[#96AA9E] mt-0.5">{subtitle}</p>}
      </div>
      <div className="space-y-3">
        {items.length === 0 ? (
          <p className="text-xs text-[#5A6B62] dark:text-[#96AA9E] py-6 text-center">Chưa có dữ liệu</p>
        ) : (
          items.map((item) => {
            const pct = Math.max(2, Math.round((item.value / maxVal) * 100));
            return (
              <div key={item.label} className="group">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-[#172B21] dark:text-[#EDF4EF] truncate pr-2">
                    {item.label}
                  </span>
                  <span className="font-semibold text-[#103D2C] dark:text-[#8BC34A] tabular-nums shrink-0">
                    {valueFormatter(item.value)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#F4F8F0] dark:bg-[#0D1A14] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-200 group-hover:opacity-85"
                    style={{ width: `${pct}%`, backgroundColor: item.color || '#398D45' }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
