import React from 'react';
import { ArrowLeftRight, Banknote, Landmark, Plus, Smartphone } from 'lucide-react';
import { formatRupiah } from '../lib/format';

const MASKED_BALANCE = 'Rp •••••••';

const TYPE_META = {
  BANK: {
    icon: Landmark,
    label: 'BANK',
    cardClass:
      'bg-gradient-to-br from-cyan-300 via-sky-400 to-blue-500 text-[#111827] dark:from-cyan-500 dark:via-sky-600 dark:to-blue-700 dark:text-white',
    badgeClass: 'bg-white text-[#111827]',
    subClass: 'text-[#111827]/80 dark:text-white/85',
  },
  EWALLET: {
    icon: Smartphone,
    label: 'E-WALLET',
    cardClass:
      'bg-gradient-to-br from-fuchsia-300 via-purple-400 to-pink-400 text-[#111827] dark:from-purple-600 dark:via-fuchsia-600 dark:to-pink-600 dark:text-white',
    badgeClass: 'bg-white text-[#111827]',
    subClass: 'text-[#111827]/80 dark:text-white/85',
  },
  CASH: {
    icon: Banknote,
    label: 'CASH',
    cardClass:
      'bg-gradient-to-br from-yellow-200 via-amber-300 to-orange-400 text-[#111827] dark:from-yellow-400 dark:via-amber-500 dark:to-orange-500 dark:text-[#111827]',
    badgeClass: 'bg-white text-[#111827]',
    subClass: 'text-[#111827]/80',
  },
};

export default function WalletStrip({
  wallets,
  selectedWalletId,
  hideBalance,
  onSelectWallet,
  onAddWallet,
  onOpenTransfer,
}) {
  return (
    <section aria-label="Daftar Dompet" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-pixel text-xs uppercase text-[#111827] dark:text-[#FACC15] sm:text-sm">
            Dompet Saya
          </h2>
          {selectedWalletId && (
            <button
              type="button"
              onClick={() => onSelectWallet('')}
              className="border-2 border-[#111827] bg-amber-300 px-2 py-0.5 font-mono text-[10px] font-bold text-[#111827] dark:border-[#FACC15]"
            >
              Reset Filter ×
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenTransfer}
            className="pixel-btn-sm inline-flex items-center gap-1.5 bg-gradient-to-r from-cyan-300 to-sky-400 px-3 py-1.5 font-mono text-xs font-bold text-[#111827]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Transfer</span>
          </button>

          <button
            type="button"
            onClick={onAddWallet}
            className="pixel-btn-sm inline-flex items-center gap-1 bg-gradient-to-r from-amber-300 to-yellow-400 px-3 py-1.5 font-mono text-xs font-bold text-[#111827]"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Tambah Dompet</span>
          </button>
        </div>
      </div>

      <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:overflow-visible sm:pb-0">
        {wallets.map((wallet) => {
          const meta = TYPE_META[wallet.type] || TYPE_META.CASH;
          const Icon = meta.icon;
          const isSelected = String(selectedWalletId) === String(wallet.id);

          return (
            <button
              key={wallet.id}
              type="button"
              onClick={() => onSelectWallet(isSelected ? '' : String(wallet.id))}
              className={`pixel-card min-w-[215px] p-4 text-left transition sm:min-w-0 ${meta.cardClass} ${
                isSelected
                  ? 'ring-4 ring-[#111827] ring-offset-2 ring-offset-[#F8FAFC] dark:ring-[#FACC15] dark:ring-offset-[#0F0F11]'
                  : 'hover:-translate-y-0.5'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-8 w-8 items-center justify-center border-2 border-[#111827] bg-white text-[#111827]">
                  <Icon className="h-4 w-4 stroke-[2.5]" />
                </div>
                <span
                  className={`border-2 border-[#111827] px-2 py-0.5 font-pixel text-[8px] ${meta.badgeClass}`}
                >
                  {isSelected ? '★ AKTIF' : meta.label}
                </span>
              </div>

              <p className={`mt-3 truncate font-mono text-xs font-bold uppercase ${meta.subClass}`}>
                {wallet.name}
              </p>
              <p className="mt-1 truncate font-pixel text-xs leading-relaxed tabular-nums sm:text-sm">
                {hideBalance ? MASKED_BALANCE : formatRupiah(wallet.balance)}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
