import React, { useState } from 'react';
import { ArrowLeftRight, Banknote, Landmark, Plus, Smartphone, Trash2, X } from 'lucide-react';
import { formatRupiah } from '../lib/format';
import { PixelBankCardSvg, PixelBoltPhoneSvg, PixelTreasureChestSvg } from './PixelArt';

const MASKED_BALANCE = 'Rp •••••••';

const TYPE_META = {
  BANK: {
    Art: PixelBankCardSvg,
    LucideIcon: Landmark,
    label: 'BANK',
    cardClass: 'kd-wallet-bank',
    noirIconClass: 'text-sky-400',
  },
  EWALLET: {
    Art: PixelBoltPhoneSvg,
    LucideIcon: Smartphone,
    label: 'E-WALLET',
    cardClass: 'kd-wallet-ewallet',
    noirIconClass: 'text-[#D4AF37]',
  },
  CASH: {
    Art: PixelTreasureChestSvg,
    LucideIcon: Banknote,
    label: 'CASH',
    cardClass: 'kd-wallet-cash',
    noirIconClass: 'text-emerald-400',
  },
};

export default function WalletStrip({
  wallets,
  selectedWalletId,
  hideBalance,
  theme = '8bit-dark',
  onSelectWallet,
  onAddWallet,
  onOpenTransfer,
  onDeleteWallet,
}) {
  const isNoir = theme === 'noir-gold';
  const [walletToDelete, setWalletToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="kd-heading-accent font-pixel text-xs uppercase sm:text-sm">
            Dompet Saya
          </h2>
          {selectedWalletId && (
            <button
              type="button"
              onClick={() => onSelectWallet('')}
              className="pixel-badge kd-accent-btn px-2 py-0.5 font-mono text-[10px] font-bold"
            >
              Reset Filter ×
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenTransfer}
            className="pixel-btn-sm kd-transfer-btn inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Transfer</span>
          </button>

          <button
            type="button"
            onClick={onAddWallet}
            className="pixel-btn-sm kd-accent-btn inline-flex items-center gap-1 px-3 py-1.5 font-mono text-xs font-bold"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Tambah Dompet</span>
          </button>
        </div>
      </div>

      <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:overflow-visible sm:pb-0">
        {wallets.map((wallet) => {
          const meta = TYPE_META[wallet.type] || TYPE_META.CASH;
          const Art = meta.Art;
          const LucideIcon = meta.LucideIcon;
          const isSelected = String(selectedWalletId) === String(wallet.id);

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
              className={`pixel-card min-w-[230px] cursor-pointer p-4 text-left transition sm:min-w-0 sm:p-5 ${meta.cardClass} ${
                isSelected
                  ? 'ring-4 ring-[var(--kd-border)] ring-offset-2 ring-offset-[var(--kd-bg)]'
                  : 'hover:-translate-y-0.5'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="pixel-card-sm kd-surface flex h-11 w-11 items-center justify-center p-1">
                  {isNoir ? (
                    <LucideIcon className={`h-5 w-5 ${meta.noirIconClass}`} />
                  ) : (
                    <Art className="h-8 w-8" />
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="pixel-badge kd-surface px-2 py-0.5 font-pixel text-[8px]">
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
                      className="pixel-btn-sm kd-surface p-1 text-rose-400 transition hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-3.5 truncate font-mono text-xs font-bold uppercase opacity-85">
                {wallet.name}
              </p>
              <p
                className={`mt-1.5 truncate font-pixel text-sm leading-relaxed tabular-nums sm:text-base ${
                  isNoir && wallet.balance < 0 ? 'text-rose-400' : ''
                }`}
              >
                {hideBalance ? MASKED_BALANCE : formatRupiah(wallet.balance)}
              </p>
            </div>
          );
        })}
      </div>

      {walletToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="pixel-modal kd-surface w-full max-w-md p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="kd-heading-accent font-pixel text-xs uppercase sm:text-sm">
                Hapus Dompet?
              </h3>
              <button
                type="button"
                onClick={() => !deleting && setWalletToDelete(null)}
                className="pixel-btn-sm kd-surface p-1"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 font-mono text-xs leading-relaxed opacity-90 sm:text-sm">
              Dompet <span className="font-bold uppercase">{walletToDelete.name}</span> akan dihapus permanen, atau diarsipkan otomatis jika sudah memiliki riwayat transaksi agar catatan lama tetap aman.
            </p>

            {deleteError && (
              <p className="mt-3 font-mono text-xs font-bold text-rose-400">{deleteError}</p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setWalletToDelete(null)}
                className="pixel-btn-sm kd-surface px-3 py-2 font-mono text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="pixel-btn-sm bg-rose-600 px-3 py-2 font-mono text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-60"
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
