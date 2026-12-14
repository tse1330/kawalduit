import React from 'react';
import { Banknote, Landmark, Plus, Smartphone } from 'lucide-react';
import { formatRupiah } from '../lib/format';

const TYPE_META = {
  BANK: { icon: Landmark, label: 'Bank', badge: 'text-sky-400 bg-sky-500/10 border-sky-500/20' },
  EWALLET: { icon: Smartphone, label: 'E-Wallet', badge: 'text-[#D4AF37] bg-[#D4AF37]/10 border-[#D4AF37]/20' },
  CASH: { icon: Banknote, label: 'Cash', badge: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
};

export default function WalletStrip({ wallets, selectedWalletId, onSelectWallet, onAddWallet }) {
  return (
    <section aria-label="Daftar Dompet" className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-200">Dompet Saya</h2>
        <button
          type="button"
          onClick={onAddWallet}
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#18181B] px-2.5 py-1 text-xs font-medium text-[#D4AF37] transition hover:border-[#D4AF37]/50 hover:bg-[#D4AF37]/10"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah Dompet
        </button>
      </div>

      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:overflow-visible">
        {wallets.map((wallet) => {
          const meta = TYPE_META[wallet.type] || TYPE_META.CASH;
          const Icon = meta.icon;
          const isSelected = String(selectedWalletId) === String(wallet.id);

          return (
            <button
              key={wallet.id}
              type="button"
              onClick={() => onSelectWallet(isSelected ? '' : String(wallet.id))}
              className={`min-w-[205px] sm:min-w-0 rounded-2xl border p-3.5 text-left transition ${
                isSelected
                  ? 'border-[#D4AF37]/70 bg-[#D4AF37]/10'
                  : 'border-zinc-800 bg-[#18181B] hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`flex h-8 w-8 items-center justify-center rounded-xl border ${meta.badge}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                  {meta.label}
                </span>
              </div>
              <p className="mt-3 truncate text-xs font-medium text-zinc-400">{wallet.name}</p>
              <p
                className={`mt-0.5 truncate text-base font-bold tabular-nums ${
                  wallet.balance < 0 ? 'text-rose-400' : 'text-zinc-100'
                }`}
              >
                {formatRupiah(wallet.balance)}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
