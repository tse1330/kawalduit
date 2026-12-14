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
import { CATEGORY_COLORS } from '../lib/constants';
import { formatCompactRupiah, formatRupiah } from '../lib/format';

function DonutTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="pixel-card-sm bg-white px-3 py-2 font-mono text-xs text-[#111827] dark:bg-[#18181B] dark:text-zinc-100">
      <p className="font-bold">{item.category}</p>
      <p className="mt-0.5 tabular-nums">
        {formatRupiah(item.total)} ({item.percentage}%)
      </p>
    </div>
  );
}

function CashflowTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const income = payload.find((p) => p.dataKey === 'income')?.value ?? 0;
  const expense = payload.find((p) => p.dataKey === 'expense')?.value ?? 0;

  return (
    <div className="pixel-card-sm bg-white px-3 py-2 font-mono text-xs text-[#111827] dark:bg-[#18181B] dark:text-zinc-100">
      <p className="font-bold">{label}</p>
      <p className="mt-1 font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
        Masuk: {formatRupiah(income)}
      </p>
      <p className="font-bold tabular-nums text-rose-600 dark:text-rose-400">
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
      innerRadius={innerRadius - 2}
      outerRadius={outerRadius + 6}
      startAngle={startAngle}
      endAngle={endAngle}
      fill={fill}
      stroke={stroke}
      strokeWidth={3}
    />
  );
}

export default function AnalyticsSection({ summary, days, onDaysChange, theme }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const isDark = theme === 'dark';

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
  const sliceStroke = isDark ? '#0F0F11' : '#111827';
  const tickColor = isDark ? '#A1A1AA' : '#334155';
  const gridColor = isDark ? '#27272A' : '#CBD5E1';

  return (
    <section aria-label="Analitik Arus Kas" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* 8-Bit Interactive Donut Chart */}
      <div className="pixel-card bg-[#FFFDF8] p-4 dark:bg-[#141824] sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-pixel text-xs uppercase text-[#111827] dark:text-[#FACC15]">
              Pengeluaran per Kategori
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-600 dark:text-zinc-400">
              Ketuk / arahkan ke grafik untuk detail %
            </p>
          </div>
          <span className="border-2 border-[#111827] bg-rose-300 px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-[#111827] dark:border-[#FACC15]">
            {formatRupiah(totalExpense)}
          </span>
        </div>

        {categories.length === 0 ? (
          <div className="mt-4 flex h-56 items-center justify-center border-2 border-dashed border-[#111827]/30 bg-slate-50 text-center font-mono text-xs text-slate-500 dark:border-zinc-700 dark:bg-[#0F0F11] dark:text-zinc-400">
            Belum ada pengeluaran di bulan ini.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="relative h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="total"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                    stroke={sliceStroke}
                    strokeWidth={3}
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
                        fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                        style={{ cursor: 'pointer', outline: 'none' }}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<DonutTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                {activeItem ? (
                  <>
                    <span className="font-pixel text-sm text-[#111827] dark:text-[#FACC15]">
                      {activeItem.percentage}%
                    </span>
                    <span className="mt-1 max-w-[92px] truncate font-mono text-[10px] font-bold text-slate-600 dark:text-zinc-300">
                      {activeItem.category}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">
                      Kategori
                    </span>
                    <span className="mt-0.5 font-pixel text-base text-[#111827] dark:text-zinc-100">
                      {categories.length}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {categories.map((item, idx) => {
                const isActive = activeIndex === idx;
                const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
                return (
                  <button
                    key={item.category}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onClick={() => setActiveIndex((prev) => (prev === idx ? null : idx))}
                    className={`flex w-full items-center justify-between gap-2 border-2 px-2.5 py-1.5 text-left font-mono text-xs transition ${
                      isActive
                        ? 'border-[#111827] bg-amber-200 text-[#111827] shadow-[2px_2px_0px_#111827] dark:border-[#FACC15] dark:bg-zinc-800 dark:text-zinc-100'
                        : 'border-transparent bg-slate-100 text-[#111827] hover:border-[#111827] dark:bg-[#0F0F11] dark:text-zinc-200 dark:hover:border-zinc-600'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 border-2 border-[#111827]"
                        style={{ backgroundColor: color }}
                      />
                      <span className="truncate font-bold">{item.category}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
                      <span className="border border-[#111827] bg-white px-1.5 py-0.5 font-pixel text-[8px] text-[#111827]">
                        {item.percentage}%
                      </span>
                      <span className="text-[11px] font-bold opacity-80">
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

      {/* 8-Bit Bar Chart */}
      <div className="pixel-card bg-[#FFFDF8] p-4 dark:bg-[#141824] sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-pixel text-xs uppercase text-[#111827] dark:text-[#FACC15]">
              Arus Kas Harian
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-600 dark:text-zinc-400">
              Masuk vs keluar {days} hari terakhir
            </p>
          </div>
          <div className="flex gap-1.5">
            {[7, 14].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onDaysChange(d)}
                className={`pixel-btn-sm px-2.5 py-1 font-pixel text-[9px] ${
                  days === d
                    ? 'bg-amber-300 text-[#111827] dark:bg-[#FACC15]'
                    : 'bg-slate-100 text-slate-700 dark:bg-[#0F0F11] dark:text-zinc-300'
                }`}
              >
                {d}H
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: tickColor, fontSize: 11, fontFamily: 'Space Mono' }}
                axisLine={{ stroke: gridColor }}
                tickLine={false}
                interval={days === 14 ? 1 : 0}
              />
              <YAxis
                tickFormatter={formatCompactRupiah}
                tick={{ fill: tickColor, fontSize: 11, fontFamily: 'Space Mono' }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip
                content={<CashflowTooltip />}
                cursor={{ fill: isDark ? '#27272A' : '#E2E8F0', opacity: 0.5 }}
              />
              <Bar
                dataKey="income"
                name="Pemasukan"
                fill="#10B981"
                stroke="#111827"
                strokeWidth={2}
                radius={[0, 0, 0, 0]}
                maxBarSize={18}
                isAnimationActive={false}
              />
              <Bar
                dataKey="expense"
                name="Pengeluaran"
                fill="#F43F5E"
                stroke="#111827"
                strokeWidth={2}
                radius={[0, 0, 0, 0]}
                maxBarSize={18}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
