import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

const STORAGE_KEY = 'kd_work_notes';
const STATUS_ORDER = { revisi: 0, proses: 1, selesai: 2 };

function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function isDateInput(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function normalizeWorkNote(note) {
  if (
    !note ||
    typeof note.id !== 'string' ||
    typeof note.title !== 'string' ||
    !Number.isInteger(note.doneCount) ||
    note.doneCount < 0 ||
    typeof note.updatedAt !== 'string'
  ) {
    return null;
  }

  const status =
    note.status === 'active'
      ? 'proses'
      : note.status === 'done'
        ? 'selesai'
        : note.status;
  if (!['proses', 'selesai', 'revisi'].includes(status)) return null;

  const updatedDate = note.updatedAt.slice(0, 10);
  const entryDate = isDateInput(note.entryDate)
    ? note.entryDate
    : isDateInput(updatedDate)
      ? updatedDate
      : today();
  const revisiCount =
    Number.isInteger(note.revisiCount) && note.revisiCount >= 0 ? note.revisiCount : 0;
  const paymentStatus = note.paymentStatus === 'lunas' ? 'lunas' : 'belum';
  const completedAt =
    typeof note.completedAt === 'string' && !Number.isNaN(Date.parse(note.completedAt))
      ? new Date(note.completedAt).toISOString()
      : null;

  return {
    ...note,
    entryDate,
    status,
    revisiCount,
    paymentStatus,
    completedAt,
  };
}

function readWorkNotes() {
  let stored;
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(stored)) return [];

  const notes = stored.map(normalizeWorkNote).filter(Boolean);
  const normalized = JSON.stringify(notes);
  if (normalized !== JSON.stringify(stored)) {
    try {
      localStorage.setItem(STORAGE_KEY, normalized);
    } catch (error) {
      console.warn('Gagal memperbarui catatan kerja lama.', error);
    }
  }
  return notes;
}

function formatEntryDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('id-ID');
}

export default function WorkTracker() {
  const [notes, setNotes] = useState(readWorkNotes);
  const [title, setTitle] = useState('');
  const [entryDate, setEntryDate] = useState(today);
  const [storageError, setStorageError] = useState('');

  function saveNotes(nextNotes) {
    setNotes(nextNotes);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextNotes));
      setStorageError('');
    } catch (error) {
      console.warn('Gagal menyimpan catatan kerja.', error);
      setStorageError('Catatan kerja tidak dapat disimpan di perangkat ini.');
    }
  }

  function addNote(event) {
    event.preventDefault();
    const noteTitle = title.trim();
    if (!noteTitle) return;
    saveNotes([
      {
        id: crypto.randomUUID(),
        title: noteTitle,
        entryDate,
        doneCount: 0,
        status: 'proses',
        revisiCount: 0,
        paymentStatus: 'belum',
        completedAt: null,
        updatedAt: new Date().toISOString(),
      },
      ...notes,
    ]);
    setTitle('');
    setEntryDate(today());
  }

  function updateNote(id, change) {
    saveNotes(
      notes.map((note) =>
        note.id === id
          ? note.paymentStatus === 'lunas' && change.paymentStatus === 'belum'
            ? note
            : { ...note, ...change, updatedAt: new Date().toISOString() }
          : note
      )
    );
  }

  const sortedNotes = [...notes].sort(
    (first, second) => STATUS_ORDER[first.status] - STATUS_ORDER[second.status]
  );

  return (
    <section aria-labelledby="work-tracker-title" className="space-y-5">
      <header className="space-y-1">
        <h2 id="work-tracker-title" className="font-pixel text-sm tracking-wide">
          LOG KERJA
        </h2>
        <p className="font-mono text-xs opacity-70">Catat progres proyek dan klien.</p>
      </header>

      <form onSubmit={addNote} className="flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="work-note-title">Nama proyek atau klien</label>
        <input
          id="work-note-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Nama proyek / klien"
          maxLength={120}
          className="pixel-input kd-surface-alt min-w-0 flex-1 px-3 py-2.5 font-mono text-sm placeholder:opacity-45 focus:outline-none focus:ring-2 focus:ring-[var(--kd-accent)]/60"
        />
        <label className="sr-only" htmlFor="work-note-date">Tgl Masuk</label>
        <input
          id="work-note-date"
          type="date"
          aria-label="Tgl Masuk"
          value={entryDate}
          onChange={(event) => setEntryDate(event.target.value)}
          className="pixel-input kd-surface-alt px-2 py-2.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[var(--kd-accent)]/60"
        />
        <button
          type="submit"
          disabled={!title.trim()}
          className="pixel-btn-sm kd-accent-btn inline-flex items-center justify-center gap-1 px-3 py-2.5 font-mono text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah
        </button>
      </form>

      {storageError && (
        <p role="alert" className="font-mono text-xs text-rose-400">{storageError}</p>
      )}

      {notes.length ? (
        <ul className="space-y-3">
          {sortedNotes.map((note) => (
            <li
              key={note.id}
              className={`pixel-card kd-surface flex flex-col gap-3 p-4 ${
                note.status === 'revisi'
                  ? 'border-amber-400 bg-amber-400/10'
                  : note.status === 'selesai'
                    ? 'opacity-70'
                    : ''
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <h3 className="min-w-0 flex-1 break-words font-mono text-sm font-bold">
                  {note.title}
                </h3>
                <span
                  className={`pixel-badge px-2 py-1 font-mono text-[10px] font-bold ${
                    note.status === 'revisi'
                      ? 'border-amber-400 text-amber-300'
                      : note.status === 'selesai'
                        ? 'kd-surface-alt'
                        : 'kd-accent-btn'
                  }`}
                >
                  {note.status === 'revisi'
                    ? `Revisi #${note.revisiCount}`
                    : note.status === 'selesai'
                      ? 'Selesai'
                      : 'Proses'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] opacity-70">
                <span>Masuk: {formatEntryDate(note.entryDate)}</span>
                {note.completedAt && (
                  <span>
                    Selesai: {new Date(note.completedAt).toLocaleDateString('id-ID')}
                  </span>
                )}
              </div>
              <div
                role="group"
                aria-label={`Status pembayaran ${note.title}`}
                className="flex items-center gap-2"
              >
                {[
                  ['belum', 'Belum', '#ef4444', '#991b1b'],
                  ['lunas', 'Lunas', '#22c55e', '#166534'],
                ].map(([paymentStatus, label, fill, border]) => {
                  const isActive = note.paymentStatus === paymentStatus;
                  return (
                    <button
                      key={paymentStatus}
                      type="button"
                      disabled={paymentStatus === 'belum' && note.paymentStatus === 'lunas'}
                      aria-pressed={isActive}
                      onClick={() => updateNote(note.id, { paymentStatus })}
                      style={
                        isActive
                          ? {
                              backgroundColor: fill,
                              borderColor: border,
                              borderWidth: '2px',
                              color: '#111827',
                            }
                          : undefined
                      }
                      className={`pixel-btn-sm inline-flex min-h-9 min-w-20 items-center justify-center px-3 py-2 font-mono text-[10px] font-bold ${
                        isActive
                          ? ''
                          : paymentStatus === 'belum'
                            ? 'kd-surface-alt opacity-55 hover:opacity-90'
                            : 'kd-surface-alt hover:opacity-90'
                      } ${
                        paymentStatus === 'belum' && note.paymentStatus === 'lunas'
                          ? 'pointer-events-none cursor-not-allowed opacity-35'
                          : ''
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs">{note.doneCount} progres</span>
                <button
                  type="button"
                  aria-label={`Kurangi progres ${note.title}`}
                  disabled={note.doneCount === 0}
                  onClick={() => updateNote(note.id, { doneCount: note.doneCount - 1 })}
                  className="pixel-btn-sm kd-surface-alt inline-flex h-8 w-8 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Tambah progres ${note.title}`}
                  onClick={() => updateNote(note.id, { doneCount: note.doneCount + 1 })}
                  className="pixel-btn-sm kd-surface-alt inline-flex h-8 w-8 items-center justify-center"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
                {note.status === 'selesai' ? (
                  <button
                    type="button"
                    onClick={() =>
                      updateNote(note.id, {
                        status: 'revisi',
                        revisiCount: note.revisiCount + 1,
                        completedAt: null,
                      })
                    }
                    className="pixel-btn-sm kd-surface-alt inline-flex items-center px-3 py-2 font-mono text-[11px] font-bold"
                  >
                    ↻ Revisi
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updateNote(note.id, {
                        status: 'selesai',
                        completedAt: new Date().toISOString(),
                      })
                    }
                    className="pixel-btn-sm kd-accent-btn inline-flex items-center px-3 py-2 font-mono text-[11px] font-bold"
                  >
                    ✓ Selesai
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="pixel-card kd-surface px-4 py-8 text-center font-mono text-xs opacity-65">
          Belum ada catatan kerja.
        </div>
      )}
    </section>
  );
}
