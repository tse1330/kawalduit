import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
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
    <div className="rounded-xl border border-zinc-700 bg-zinc-900/95 px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-zinc-100">{item.category}</p>
      <p className="mt-0.5 tabular-nums text-zinc-300">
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
    <div className="rounded-xl border border-zinc-700 bg-zinc-900/95 px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-zinc-200">{label}</p>
      <p className="mt-1 tabular-nums text-emerald-400">Masuk: {formatRupiah(income)}</p>
      <p className="tabular-nums text-rose-400">Keluar: {formatRupiah(expense)}</p>
    </div>
  );
}

export default function AnalyticsSection({ summary, days, onDaysChange }) {
  const categories = summary?.expenseByCategory ?? [];
  const daily = summary?.dailyCashflow ?? [];
  const totalExpense = summary?.expense ?? 0;

  return (
    <section aria-label="Analitik Arus Kas" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Donut Chart */}
      <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">Pengeluaran per Kategori</h2>
            <p className="text-xs text-zinc-500">Distribusi pengeluaran bulan terpilih</p>
          </div>
          <span className="text-xs font-semibold tabular-nums text-rose-400">
            {formatRupiah(totalExpense)}
          </span>
        </div>

        {categories.length === 0 ? (
          <div className="flex h-56 items-center justify-center text-center text-xs text-zinc-500">
            Belum ada pengeluaran di bulan ini.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="relative h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="total"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={80}
                    paddingAngle={3}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {categories.map((entry, idx) => (
                      <Cell key={entry.category} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<DonutTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[11px] text-zinc-400">Kategori</span>
                <span className="text-base font-bold text-zinc-100">{categories.length}</span>
              </div>
            </div>

            <div className="space-y-2">
              {categories.map((item, idx) => (
                <div key={item.category} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                    />
                    <span className="truncate text-zinc-300">{item.category}</span>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <span className="font-medium text-zinc-200">{item.percentage}%</span>
                    <span className="ml-1.5 text-zinc-500">{formatCompactRupiah(item.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bar Chart */}
      <div className="rounded-2xl border border-zinc-800 bg-[#18181B] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">Arus Kas Harian</h2>
            <p className="text-xs text-zinc-500">Pemasukan vs pengeluaran {days} hari terakhir</p>
          </div>
          <div className="flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5 text-xs">
            {[7, 14].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onDaysChange(d)}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  days === d ? 'bg-[#D4AF37] text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {d}H
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#71717A', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                interval={days === 14 ? 1 : 0}
              />
              <YAxis
                tickFormatter={formatCompactRupiah}
                tick={{ fill: '#71717A', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip content={<CashflowTooltip />} cursor={{ fill: '#27272A', opacity: 0.35 }} />
              <Bar dataKey="income" name="Pemasukan" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
              <Bar dataKey="expense" name="Pengeluaran" fill="#F43F5E" radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
