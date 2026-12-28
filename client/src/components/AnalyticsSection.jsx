import React, { memo, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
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
import { MASKED_BALANCE, formatAxisRupiah, formatCompactRupiah, formatRupiah } from '../lib/format';
import { getThemeMeta, isRetroTheme } from '../lib/themes';

const CATEGORY_COLOR_MAP = {
  'Makan & Kopi': '#F59E0B',
  'Transport & Bensin': '#06B6D4',
  'Tagihan & Kuota': '#A78BFA',
  Belanja: '#F43F5E',
  Hiburan: '#38BDF8',
  Transfer: '#38BDF8',
  Lainnya: '#64748B',
};

function getCategoryColor(name, idx, palette) {
  return CATEGORY_COLOR_MAP[name] || palette.categories[idx % palette.categories.length];
}

function CashflowTooltip({ active, payload, label, palette, hideBalance }) {
  if (!active || !payload?.length) return null;
  const income = payload.find((p) => p.dataKey === 'income')?.value ?? 0;
  const expense = payload.find((p) => p.dataKey === 'expense')?.value ?? 0;

  return (
    <div className="pixel-card-sm kd-surface px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-slate-200">{label}</p>
      <p className="mt-1 font-semibold tabular-nums" style={{ color: palette.incomeBar }}>
        Masuk: {hideBalance ? MASKED_BALANCE : formatRupiah(income)}
      </p>
      <p className="font-semibold tabular-nums" style={{ color: palette.expenseBar }}>
        Keluar: {hideBalance ? MASKED_BALANCE : formatRupiah(expense)}
      </p>
    </div>
  );
}

function DonutTooltip({ active, payload, hideBalance }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="pixel-card-sm kd-surface px-3 py-2 font-mono text-xs">
      <p className="font-bold">{item.category}</p>
      <p className="mt-0.5 tabular-nums opacity-85">
        {hideBalance ? MASKED_BALANCE : formatRupiah(item.total)} ({item.percentage}%)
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

function AnalyticsSection({
  summary,
  days,
  onDaysChange,
  hideBalance = false,
  theme = 'aura',
}) {
  const [activeIndex, setActiveIndex] = useState(null);
  const isRetro = isRetroTheme(theme);
  const palette = getThemeMeta(theme).chartPalette;

  const categories = useMemo(
    () =>
      (summary?.expenseByCategory ?? []).filter(
        (item) => String(item.category || '').toLowerCase() !== 'transfer'
      ),
    [summary]
  );

  const daily = summary?.dailyCashflow ?? [];
  const totalExpense = Math.round(Number(summary?.expense) || 0);
  const totalCategoryAmount = useMemo(
    () => categories.reduce((acc, item) => acc + Math.max(0, Math.round(Number(item.total) || 0)), 0),
    [categories]
  );
  const activeItem = activeIndex !== null ? categories[activeIndex] : null;

  if (!isRetro) {
    return (
      <section aria-label="Analitik Arus Kas" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Smooth Spline Area Chart */}
        <div className="pixel-card flex min-w-0 flex-col p-4 sm:p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold tracking-tight text-slate-100">Arus Kas Harian</h2>
              <p className="text-xs text-slate-400">{days} hari terakhir</p>
            </div>
            <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] p-0.5">
              {[7, 14].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onDaysChange(d)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    days === d
                      ? 'bg-emerald-500 text-[#062118]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {d}H
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 h-52 w-full sm:h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ top: 8, right: 6, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="auraIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="auraExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval={days === 14 ? 2 : 'preserveStartEnd'}
                />
                <YAxis
                  tickFormatter={formatAxisRupiah}
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  content={<CashflowTooltip palette={palette} hideBalance={hideBalance} />}
                  cursor={{ stroke: 'rgba(255,255,255,0.18)', strokeWidth: 1 }}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Pemasukan"
                  stroke="#10B981"
                  strokeWidth={2.2}
                  fill="url(#auraIncomeGrad)"
                  dot={false}
                  activeDot={{ r: 4, fill: '#10B981', stroke: '#090C0E', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Pengeluaran"
                  stroke="#F43F5E"
                  strokeWidth={2.2}
                  fill="url(#auraExpenseGrad)"
                  dot={false}
                  activeDot={{ r: 4, fill: '#F43F5E', stroke: '#090C0E', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stacked Horizontal Progress Bar for Categories */}
        <div className="pixel-card flex min-w-0 flex-col justify-between gap-4 p-4 sm:p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold tracking-tight text-slate-100">
                Pengeluaran per Kategori
              </h2>
              <p className="text-xs text-slate-400">Distribusi bulan terpilih</p>
            </div>
            <span className="shrink-0 rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-300 tabular-nums">
              {hideBalance ? MASKED_BALANCE : formatCompactRupiah(totalExpense)}
            </span>
          </div>

          {categories.length === 0 ? (
            <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-white/10 text-center text-xs text-slate-400">
              Belum ada pengeluaran di bulan ini.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Thin Multi-Color Stacked Progress Bar */}
              <div
                className="flex h-3 w-full overflow-hidden rounded-full bg-white/[0.06]"
                role="img"
                aria-label="Proporsi pengeluaran per kategori"
              >
                {categories.map((item, idx) => {
                  const rawTotal = Math.max(0, Math.round(Number(item.total) || 0));
                  const pct =
                    totalCategoryAmount > 0 ? (rawTotal / totalCategoryAmount) * 100 : item.percentage;
                  const color = getCategoryColor(item.category, idx, palette);
                  return (
                    <button
                      key={item.category}
                      type="button"
                      title={`${item.category}: ${item.percentage}%`}
                      onClick={() => setActiveIndex((prev) => (prev === idx ? null : idx))}
                      className="h-full transition-opacity"
                      style={{
                        width: `${Math.max(pct, 2)}%`,
                        backgroundColor: color,
                        opacity: activeIndex === null || activeIndex === idx ? 1 : 0.35,
                      }}
                    />
                  );
                })}
              </div>

              {/* Legend Dots */}
              <div className="grid grid-cols-2 gap-2.5">
                {categories.map((item, idx) => {
                  const color = getCategoryColor(item.category, idx, palette);
                  const isActive = activeIndex === idx;
                  return (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() => setActiveIndex((prev) => (prev === idx ? null : idx))}
                      className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition ${
                        isActive ? 'bg-white/[0.09]' : 'bg-white/[0.03] hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="truncate text-xs font-medium text-slate-200">
                          {item.category}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-slate-400 tabular-nums">
                        {item.percentage}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  /* Retro 8-Bit Analytics (Classic Donut + Bar Chart) */
  return (
    <section aria-label="Analitik Arus Kas" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="pixel-card kd-surface min-w-0 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <h2 className="kd-heading-accent font-pixel text-[10px] uppercase">
            Pengeluaran per Kategori
          </h2>
          <span className="pixel-badge bg-rose-500/20 px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-rose-400">
            {hideBalance ? MASKED_BALANCE : formatCompactRupiah(totalExpense)}
          </span>
        </div>

        {categories.length === 0 ? (
          <div className="kd-surface-alt mt-4 flex h-44 items-center justify-center border border-dashed border-[#4A3D44] p-3 text-center font-mono text-xs opacity-70">
            Belum ada pengeluaran di bulan ini.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="relative h-48 w-full">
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
                        fill={palette.categories[idx % palette.categories.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<DonutTooltip hideBalance={hideBalance} />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                {activeItem ? (
                  <>
                    <span className="font-pixel text-sm">{activeItem.percentage}%</span>
                    <span className="mt-1 max-w-[84px] truncate font-mono text-[9px] font-bold">
                      {activeItem.category}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-[9px] uppercase opacity-65">Kategori</span>
                    <span className="mt-0.5 font-pixel text-base">{categories.length}</span>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              {categories.map((item, idx) => (
                <button
                  key={item.category}
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev === idx ? null : idx))}
                  className="kd-surface-alt flex w-full items-center justify-between gap-2 border border-[#4A3D44] px-2.5 py-1.5 text-left font-mono text-xs"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0"
                      style={{ backgroundColor: palette.categories[idx % palette.categories.length] }}
                    />
                    <span className="truncate font-bold">{item.category}</span>
                  </span>
                  <span className="shrink-0 font-pixel text-[8px]">{item.percentage}%</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="pixel-card kd-surface flex min-w-0 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="kd-heading-accent font-pixel text-[10px] uppercase">Arus Kas Harian</h2>
            <p className="mt-0.5 font-mono text-xs opacity-70">{days} hari terakhir</p>
          </div>
          <div className="flex gap-1.5">
            {[7, 14].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onDaysChange(d)}
                className={`pixel-btn-sm px-2.5 py-1 font-pixel text-[8px] ${
                  days === d ? 'kd-accent-btn' : 'kd-surface-alt'
                }`}
              >
                {d}H
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 h-48 w-full flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ top: 6, right: 2, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={palette.grid} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: palette.axisLabel, fontSize: 9 }}
                axisLine={{ stroke: palette.grid }}
                tickLine={false}
                interval={days === 14 ? 2 : 'preserveStartEnd'}
              />
              <YAxis
                tickFormatter={formatAxisRupiah}
                tick={{ fill: palette.axisLabel, fontSize: 9 }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <Tooltip
                content={<CashflowTooltip palette={palette} hideBalance={hideBalance} />}
                cursor={{ fill: palette.cursor, opacity: 0.45 }}
              />
              <Bar
                dataKey="income"
                fill={palette.incomeBar}
                stroke={palette.barStroke}
                strokeWidth={palette.barStrokeWidth}
                maxBarSize={14}
                isAnimationActive={false}
              />
              <Bar
                dataKey="expense"
                fill={palette.expenseBar}
                stroke={palette.barStroke}
                strokeWidth={palette.barStrokeWidth}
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

export default memo(AnalyticsSection);
