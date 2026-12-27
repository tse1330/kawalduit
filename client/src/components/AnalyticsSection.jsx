import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactRupiah, formatRupiah } from '../lib/format';
import { getThemeMeta } from '../lib/themes';

function DonutTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="pixel-card-sm kd-surface px-3 py-2 font-mono text-xs">
      <p className="font-bold">{item.category}</p>
      <p className="mt-0.5 tabular-nums opacity-85">
        {formatRupiah(item.total)} ({item.percentage}%)
      </p>
    </div>
  );
}

function CashflowTooltip({ active, payload, label, palette }) {
  if (!active || !payload?.length) return null;
  const income = payload.find((p) => p.dataKey === 'income')?.value ?? 0;
  const expense = payload.find((p) => p.dataKey === 'expense')?.value ?? 0;

  return (
    <div className="pixel-card-sm kd-surface px-3 py-2 font-mono text-xs">
      <p className="font-bold">{label}</p>
      <p className="mt-1 font-bold tabular-nums" style={{ color: palette.incomeBar }}>
        Masuk: {formatRupiah(income)}
      </p>
      <p className="font-bold tabular-nums" style={{ color: palette.expenseBar }}>
        Keluar: {formatRupiah(expense)}
      </p>
    </div>
  );
}

function renderActiveSlice(props) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, stroke } = props;
  return (
    <Sector
      cx={cx}
      cy={cy}
      innerRadius={Math.max(0, innerRadius - 1)}
      outerRadius={outerRadius + 4}
      startAngle={startAngle}
      endAngle={endAngle}
      fill={fill}
      stroke={stroke}
      strokeWidth={2}
    />
  );
}

export default function AnalyticsSection({ summary, days, onDaysChange, theme = 'black-gothic' }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const palette = getThemeMeta(theme).chartPalette;
  const categoryColors = palette.categories;

  const categories = useMemo(
    () =>
      (summary?.expenseByCategory ?? []).filter(
        (item) => String(item.category || '').toLowerCase() !== 'transfer'
      ),
    [summary]
  );

  const daily = summary?.dailyCashflow ?? [];
  const totalExpense = summary?.expense ?? 0;
  const activeItem = activeIndex !== null ? categories[activeIndex] : null;

  return (
    <section aria-label="Analitik Arus Kas" className="grid grid-cols-2 gap-2 sm:gap-4">
      <div className="pixel-card kd-surface min-w-0 p-2.5 sm:p-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
          <div className="min-w-0">
            <h2 className="kd-heading-accent font-pixel text-[8px] uppercase leading-tight sm:text-xs">
              Pengeluaran per Kategori
            </h2>
            <p className="mt-0.5 hidden font-mono text-xs opacity-70 sm:block">
              Ketuk / arahkan ke grafik untuk detail %
            </p>
          </div>
          <span
            title={formatRupiah(totalExpense)}
            className="pixel-badge w-fit bg-rose-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold tabular-nums text-rose-400 sm:px-2.5 sm:py-1 sm:text-xs"
          >
            <span className="sm:hidden">{formatCompactRupiah(totalExpense)}</span>
            <span className="hidden sm:inline">{formatRupiah(totalExpense)}</span>
          </span>
        </div>

        {categories.length === 0 ? (
          <div className="kd-surface-alt mt-2 flex h-32 items-center justify-center border-2 border-dashed border-current/25 p-2 text-center font-mono text-[10px] opacity-70 sm:mt-4 sm:h-56 sm:text-xs">
            Belum ada pengeluaran di bulan ini.
          </div>
        ) : (
          <div className="mt-2 grid grid-cols-1 items-center gap-2 sm:mt-4 sm:grid-cols-2 sm:gap-4">
            <div className="relative h-32 w-full sm:h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="total"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius="52%"
                    outerRadius="78%"
                    paddingAngle={2}
                    stroke={palette.sliceStroke}
                    strokeWidth={2}
                    activeIndex={activeIndex ?? undefined}
                    activeShape={renderActiveSlice}
                    onMouseEnter={(_, idx) => setActiveIndex(idx)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onClick={(_, idx) => setActiveIndex((prev) => (prev === idx ? null : idx))}
                    isAnimationActive={false}
                  >
                    {categories.map((entry, idx) => (
                      <Cell
                        key={entry.category}
                        fill={categoryColors[idx % categoryColors.length]}
                        style={{ cursor: 'pointer', outline: 'none' }}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<DonutTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center sm:px-6">
                {activeItem ? (
                  <>
                    <span className="kd-heading-accent font-pixel text-[10px] sm:text-sm">
                      {activeItem.percentage}%
                    </span>
                    <span className="mt-0.5 max-w-[64px] truncate font-mono text-[8px] font-bold opacity-85 sm:mt-1 sm:max-w-[92px] sm:text-[10px]">
                      {activeItem.category}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-[8px] font-bold uppercase opacity-65 sm:text-[10px]">
                      Kategori
                    </span>
                    <span className="mt-0.5 font-pixel text-xs sm:text-base">{categories.length}</span>
                  </>
                )}
              </div>
            </div>

            <div className="max-h-24 space-y-1 overflow-y-auto pr-0.5 sm:max-h-none sm:space-y-2 sm:overflow-visible sm:pr-0">
              {categories.map((item, idx) => {
                const isActive = activeIndex === idx;
                const color = categoryColors[idx % categoryColors.length];
                return (
                  <button
                    key={item.category}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onClick={() => setActiveIndex((prev) => (prev === idx ? null : idx))}
                    className={`flex w-full items-center justify-between gap-1 border px-1.5 py-1 text-left font-mono text-[9px] transition sm:gap-2 sm:px-2.5 sm:py-1.5 sm:text-xs ${
                      isActive
                        ? 'kd-accent-btn border-[color:var(--kd-border)]'
                        : 'kd-surface-alt border-transparent hover:border-[color:var(--kd-border)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                      <span
                        className="h-2 w-2 shrink-0 border border-black/50 sm:h-3 sm:w-3"
                        style={{ backgroundColor: color }}
                      />
                      <span className="truncate font-bold" style={{ color: palette.axisLabel }}>
                        {item.category}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 tabular-nums sm:gap-1.5">
                      <span className="kd-surface border border-current/25 px-1 py-0.5 font-pixel text-[7px] sm:px-1.5 sm:text-[8px]">
                        {item.percentage}%
                      </span>
                      <span className="hidden text-[11px] font-bold opacity-80 sm:inline">
                        {formatCompactRupiah(item.total)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="pixel-card kd-surface flex min-w-0 flex-col p-2.5 sm:p-5">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
          <div className="min-w-0">
            <h2 className="kd-heading-accent font-pixel text-[8px] uppercase leading-tight sm:text-xs">
              Arus Kas Harian
            </h2>
            <p className="mt-0.5 font-mono text-[9px] opacity-70 sm:text-xs">
              {days} hari terakhir
            </p>
          </div>
          <div className="flex shrink-0 gap-1 sm:gap-1.5">
            {[7, 14].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onDaysChange(d)}
                className={`pixel-btn-sm px-1.5 py-0.5 font-pixel text-[7px] sm:px-2.5 sm:py-1 sm:text-[9px] ${
                  days === d ? 'kd-accent-btn' : 'kd-surface-alt'
                }`}
              >
                {d}H
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2 h-40 w-full flex-1 sm:mt-4 sm:h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ top: 6, right: 2, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={palette.grid} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: palette.axisLabel, fontSize: 9 }}
                axisLine={{ stroke: palette.grid }}
                tickLine={false}
                interval={days === 14 ? 2 : 'preserveStartEnd'}
              />
              <YAxis
                tickFormatter={formatCompactRupiah}
                tick={{ fill: palette.axisLabel, fontSize: 9 }}
                axisLine={false}
                tickLine={false}
                width={42}
              />
              <Tooltip
                content={<CashflowTooltip palette={palette} />}
                cursor={{ fill: palette.cursor, opacity: 0.45 }}
              />
              <Bar
                dataKey="income"
                name="Pemasukan"
                fill={palette.incomeBar}
                stroke={palette.barStroke}
                strokeWidth={palette.barStrokeWidth}
                radius={palette.barRadius}
                maxBarSize={14}
                isAnimationActive={false}
              />
              <Bar
                dataKey="expense"
                name="Pengeluaran"
                fill={palette.expenseBar}
                stroke={palette.barStroke}
                strokeWidth={palette.barStrokeWidth}
                radius={palette.barRadius}
                maxBarSize={14}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
