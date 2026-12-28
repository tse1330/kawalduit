import React, { memo, useState } from 'react';
import { Banknote, CreditCard, Plus, Smartphone, Trash2, X } from 'lucide-react';
import { MASKED_BALANCE, formatRupiah } from '../lib/format';
import { isRetroTheme } from '../lib/themes';
import { PixelBankCardSvg, PixelBoltPhoneSvg, PixelTreasureChestSvg } from './PixelArt';

const TYPE_META = {
  BANK: {
    Art: PixelBankCardSvg,
    Icon: CreditCard,
    label: 'BANK',
    retroClass: 'kd-wallet-bank',
    auraClass: 'aura-wallet-bank',
  },
  EWALLET: {
    Art: PixelBoltPhoneSvg,
    Icon: Smartphone,
    label: 'E-WALLET',
    retroClass: 'kd-wallet-ewallet',
    auraClass: 'aura-wallet-ewallet',
  },
  CASH: {
    Art: PixelTreasureChestSvg,
    Icon: Banknote,
    label: 'CASH',
    retroClass: 'kd-wallet-cash',
    auraClass: 'aura-wallet-cash',
  },
};

function WalletStrip({
  wallets,
  selectedWalletId,
  hideBalance,
  theme = 'aura',
  onSelectWallet,
  onAddWallet,
  onPrefetchAddWallet,
  onDeleteWallet,
}) {
  const [walletToDelete, setWalletToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const isRetro = isRetroTheme(theme);

  async function handleConfirmDelete() {
    if (!walletToDelete || !onDeleteWallet || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await onDeleteWallet(walletToDelete.id);
      setWalletToDelete(null);
    } catch (err) {
      setDeleteError(err?.message || 'Gagal menghapus dompet.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section aria-label="Daftar Dompet" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2
            className={`kd-heading-accent ${
              isRetro
                ? 'font-pixel text-xs uppercase'
                : 'text-sm font-bold tracking-tight text-slate-100'
            }`}
          >
            Dompet Saya
          </h2>
          {selectedWalletId && (
            <button
              type="button"
              onClick={() => onSelectWallet('')}
              className={`px-2.5 py-0.5 text-[10px] font-semibold ${
                isRetro
                  ? 'pixel-badge kd-accent-btn font-mono'
                  : 'rounded-full bg-emerald-500/20 text-emerald-300'
              }`}
            >
              Reset Filter ×
            </button>
          )}
        </div>

        {isRetro && (
          <button
            type="button"
            onPointerDown={onPrefetchAddWallet}
            onTouchStart={onPrefetchAddWallet}
            onClick={onAddWallet}
            className="pixel-btn-sm kd-accent-btn inline-flex items-center gap-1 px-3 py-1.5 font-mono text-xs font-bold"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Tambah Dompet</span>
          </button>
        )}
      </div>

      {/* Horizontal modern debit cards + dashed Add card */}
      <div className="no-scrollbar kd-wallet-scroll flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:overflow-visible sm:pb-0">
        {wallets.map((wallet) => {
          const meta = TYPE_META[wallet.type] || TYPE_META.CASH;
          const Art = meta.Art;
          const Icon = meta.Icon;
          const isSelected = String(selectedWalletId) === String(wallet.id);

          if (!isRetro) {
            return (
              <div
                key={wallet.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectWallet(isSelected ? '' : String(wallet.id))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectWallet(isSelected ? '' : String(wallet.id));
                  }
                }}
                className={`kd-wallet-card-snap relative flex min-h-[124px] min-w-[215px] cursor-pointer flex-col justify-between rounded-[20px] p-4 text-left transition sm:min-w-0 ${meta.auraClass} ${
                  isSelected
                    ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-[#090C0E]'
                    : 'hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-100">
                    <Icon className="h-4 w-4 stroke-[2]" />
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-slate-200">
                      {isSelected ? 'AKTIF' : meta.label}
                    </span>
                    {wallets.length > 1 && onDeleteWallet && (
                      <button
                        type="button"
                        title={`Hapus dompet ${wallet.name}`}
                        aria-label={`Hapus dompet ${wallet.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteError('');
                          setWalletToDelete(wallet);
                        }}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/25 text-slate-300 transition hover:bg-rose-500/30 hover:text-rose-200"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <p className="truncate text-xs font-medium text-slate-300">{wallet.name}</p>
                  <p className="mt-0.5 truncate text-base font-bold text-slate-50 tabular-nums">
                    {hideBalance ? MASKED_BALANCE : formatRupiah(wallet.balance)}
                  </p>
                </div>
              </div>
            );
          }

          return (
            <div
              key={wallet.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectWallet(isSelected ? '' : String(wallet.id))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectWallet(isSelected ? '' : String(wallet.id));
                }
              }}
              className={`pixel-card min-w-[220px] cursor-pointer p-4 text-left transition sm:min-w-0 ${meta.retroClass} ${
                isSelected ? 'ring-2 ring-[#EFEAEB] ring-offset-2 ring-offset-[#0B090A]' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="pixel-card-sm kd-gothic-icon-frame flex h-10 w-10 items-center justify-center p-1">
                  <Art className="h-7 w-7" />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="pixel-badge px-2 py-0.5 font-pixel text-[8px]">
                    {isSelected ? '★ AKTIF' : meta.label}
                  </span>
                  {wallets.length > 1 && onDeleteWallet && (
                    <button
                      type="button"
                      title={`Hapus dompet ${wallet.name}`}
                      aria-label={`Hapus dompet ${wallet.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteError('');
                        setWalletToDelete(wallet);
                      }}
                      className="pixel-btn-sm p-1 text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 truncate font-mono text-xs font-bold uppercase opacity-85">
                {wallet.name}
              </p>
              <p className="mt-1 truncate font-pixel text-sm tabular-nums">
                {hideBalance ? MASKED_BALANCE : formatRupiah(wallet.balance)}
              </p>
            </div>
          );
        })}

        {!isRetro && (
          <button
            type="button"
            onPointerDown={onPrefetchAddWallet}
            onTouchStart={onPrefetchAddWallet}
            onClick={onAddWallet}
            className="aura-wallet-add flex min-h-[124px] min-w-[160px] flex-col items-center justify-center gap-2 rounded-[20px] p-4 sm:min-w-0"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-current/40">
              <Plus className="h-4 w-4" />
            </span>
            <span className="text-xs font-semibold">+ Tambah Dompet</span>
          </button>
        )}
      </div>

      {walletToDelete && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setWalletToDelete(null);
          }}
          className="kd-modal-overlay kd-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="pixel-card kd-surface kd-modal-in w-full max-w-md p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="kd-heading-accent text-sm font-bold">Hapus Dompet?</h3>
              <button
                type="button"
                onClick={() => !deleting && setWalletToDelete(null)}
                className="pixel-btn-sm kd-surface-alt p-1.5"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Dompet <span className="font-bold text-slate-100">{walletToDelete.name}</span> akan dihapus permanen, atau diarsipkan otomatis jika sudah memiliki riwayat transaksi.
            </p>

            {deleteError && <p className="mt-3 text-xs font-semibold text-rose-400">{deleteError}</p>}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setWalletToDelete(null)}
                className="pixel-btn-sm kd-surface-alt px-4 py-2 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="pixel-btn-sm bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400 disabled:opacity-60"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default memo(WalletStrip);
