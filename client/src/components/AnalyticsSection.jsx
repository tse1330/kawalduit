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

const CHART_PALETTES = {
  '8bit-light': {
    sliceStroke: '#111827',
    tick: '#334155',
    grid: '#CBD5E1',
    cursor: '#E2E8F0',
    incomeBar: '#10B981',
    expenseBar: '#F43F5E',
    barStroke: '#111827',
    barStrokeWidth: 2,
    barRadius: [0, 0, 0, 0],
  },
  '8bit-dark': {
    sliceStroke: '#0B0D14',
    tick: '#94A3B8',
    grid: '#27272A',
    cursor: '#1E293B',
    incomeBar: '#10B981',
    expenseBar: '#F43F5E',
    barStroke: '#0B0D14',
    barStrokeWidth: 2,
    barRadius: [0, 0, 0, 0],
  },
  'gore-brutal': {
    sliceStroke: '#070506',
    tick: '#FCA5A5',
    grid: '#450A0A',
    cursor: '#450A0A',
    incomeBar: '#16A34A',
    expenseBar: '#DC2626',
    barStroke: '#070506',
    barStrokeWidth: 2,
    barRadius: [0, 0, 0, 0],
  },
  'cyber-neon': {
    sliceStroke: '#090414',
    tick: '#67E8F9',
    grid: '#3B0764',
    cursor: '#3B0764',
    incomeBar: '#06B6D4',
    expenseBar: '#EC4899',
    barStroke: '#090414',
    barStrokeWidth: 2,
    barRadius: [0, 0, 0, 0],
  },
  'noir-gold': {
    sliceStroke: '#18181B',
    tick: '#71717A',
    grid: '#27272A',
    cursor: '#27272A',
    incomeBar: '#10B981',
    expenseBar: '#F43F5E',
    barStroke: 'none',
    barStrokeWidth: 0,
    barRadius: [4, 4, 0, 0],
  },
  gameboy: {
    sliceStroke: '#9BBC0F',
    tick: '#0F380F',
    grid: '#306230',
    cursor: '#8BAC0F',
    incomeBar: '#306230',
    expenseBar: '#0F380F',
    barStroke: '#0F380F',
    barStrokeWidth: 2,
    barRadius: [0, 0, 0, 0],
  },
  pipboy: {
    sliceStroke: '#081208',
    tick: '#8CFF8E',
    grid: '#14FE17',
    cursor: '#0D220D',
    incomeBar: '#14FE17',
    expenseBar: '#0D9488',
    barStroke: '#040804',
    barStrokeWidth: 2,
    barRadius: [0, 0, 0, 0],
  },
  solarpaper: {
    sliceStroke: '#FFFDF9',
    tick: '#1C1917',
    grid: '#D6D3CD',
    cursor: '#EAE5DC',
    incomeBar: '#15803D',
    expenseBar: '#EA580C',
    barStroke: '#1C1917',
    barStrokeWidth: 2,
    barRadius: [0, 0, 0, 0],
  },
  sakura: {
    sliceStroke: '#241B2D',
    tick: '#FDF4FF',
    grid: '#3B2D4A',
    cursor: '#32253E',
    incomeBar: '#7AF8CA',
    expenseBar: '#FF7EB6',
    barStroke: '#1A1320',
    barStrokeWidth: 2,
    barRadius: [0, 0, 0, 0],
  },
};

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

function CashflowTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const income = payload.find((p) => p.dataKey === 'income')?.value ?? 0;
  const expense = payload.find((p) => p.dataKey === 'expense')?.value ?? 0;

  return (
    <div className="pixel-card-sm kd-surface px-3 py-2 font-mono text-xs">
      <p className="font-bold">{label}</p>
      <p className="mt-1 font-bold tabular-nums text-emerald-500">
        Masuk: {formatRupiah(income)}
      </p>
      <p className="font-bold tabular-nums text-rose-500">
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

export default function AnalyticsSection({ summary, days, onDaysChange, theme = '8bit-dark' }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const palette = CHART_PALETTES[theme] || CHART_PALETTES['8bit-dark'];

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
    <section aria-label="Analitik Arus Kas" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Interactive Donut Chart */}
      <div className="pixel-card kd-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="kd-heading-accent font-pixel text-xs uppercase">
              Pengeluaran per Kategori
            </h2>
            <p className="mt-1 font-mono text-xs opacity-70">
              Ketuk / arahkan ke grafik untuk detail %
            </p>
          </div>
          <span className="pixel-badge bg-rose-500/20 px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-rose-400">
            {formatRupiah(totalExpense)}
          </span>
        </div>

        {categories.length === 0 ? (
          <div className="kd-surface-alt mt-4 flex h-56 items-center justify-center border-2 border-dashed border-current/25 text-center font-mono text-xs opacity-70">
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
                    stroke={palette.sliceStroke}
                    strokeWidth={theme === 'noir-gold' ? 0 : 3}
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
                    <span className="kd-heading-accent font-pixel text-sm">
                      {activeItem.percentage}%
                    </span>
                    <span className="mt-1 max-w-[92px] truncate font-mono text-[10px] font-bold opacity-85">
                      {activeItem.category}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-[10px] font-bold uppercase opacity-65">
                      Kategori
                    </span>
                    <span className="mt-0.5 font-pixel text-base">{categories.length}</span>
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
                    className={`flex w-full items-center justify-between gap-2 border px-2.5 py-1.5 text-left font-mono text-xs transition ${
                      isActive
                        ? 'kd-accent-btn border-[color:var(--kd-border)]'
                        : 'kd-surface-alt border-transparent hover:border-[color:var(--kd-border)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 border border-black/50"
                        style={{ backgroundColor: color }}
                      />
                      <span className="truncate font-bold">{item.category}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
                      <span className="kd-surface border border-current/25 px-1.5 py-0.5 font-pixel text-[8px]">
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

      {/* Bar Chart */}
      <div className="pixel-card kd-surface p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="kd-heading-accent font-pixel text-xs uppercase">Arus Kas Harian</h2>
            <p className="mt-1 font-mono text-xs opacity-70">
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
                  days === d ? 'kd-accent-btn' : 'kd-surface-alt'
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
              <CartesianGrid strokeDasharray="4 4" stroke={palette.grid} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: palette.tick, fontSize: 11 }}
                axisLine={{ stroke: palette.grid }}
                tickLine={false}
                interval={days === 14 ? 1 : 0}
              />
              <YAxis
                tickFormatter={formatCompactRupiah}
                tick={{ fill: palette.tick, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip
                content={<CashflowTooltip />}
                cursor={{ fill: palette.cursor, opacity: 0.45 }}
              />
              <Bar
                dataKey="income"
                name="Pemasukan"
                fill={palette.incomeBar}
                stroke={palette.barStroke}
                strokeWidth={palette.barStrokeWidth}
                radius={palette.barRadius}
                maxBarSize={18}
                isAnimationActive={false}
              />
              <Bar
                dataKey="expense"
                name="Pengeluaran"
                fill={palette.expenseBar}
                stroke={palette.barStroke}
                strokeWidth={palette.barStrokeWidth}
                radius={palette.barRadius}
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
