import { useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';

const STORAGE_KEY = 'kd_work_notes';

function isWorkNote(note) {
  return (
    note &&
    typeof note.id === 'string' &&
    typeof note.title === 'string' &&
    Number.isInteger(note.doneCount) &&
    note.doneCount >= 0 &&
    (note.status === 'active' || note.status === 'done') &&
    typeof note.updatedAt === 'string'
  );
}

function readWorkNotes() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(stored) ? stored.filter(isWorkNote) : [];
  } catch {
    return [];
  }
}

export default function WorkTracker() {
  const [notes, setNotes] = useState(readWorkNotes);
  const [title, setTitle] = useState('');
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
        doneCount: 0,
        status: 'active',
        updatedAt: new Date().toISOString(),
      },
      ...notes,
    ]);
    setTitle('');
  }

  function updateNote(id, change) {
    saveNotes(
      notes.map((note) =>
        note.id === id
          ? { ...note, ...change, updatedAt: new Date().toISOString() }
          : note
      )
    );
  }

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
        <button
          type="submit"
          disabled={!title.trim()}
          className="pixel-btn-sm kd-accent-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 font-mono text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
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
          {notes.map((note) => (
            <li
              key={note.id}
              className="pixel-card kd-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <h3 className="break-words font-mono text-sm font-bold">{note.title}</h3>
                <p className="mt-1 font-mono text-[11px] opacity-65">
                  Diperbarui {new Date(note.updatedAt).toLocaleString()}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="pixel-badge kd-surface-alt px-2.5 py-1 font-mono text-xs">
                  {note.doneCount} selesai
                </span>
                <button
                  type="button"
                  aria-label={`Kurangi progres ${note.title}`}
                  disabled={note.doneCount === 0}
                  onClick={() => updateNote(note.id, { doneCount: note.doneCount - 1 })}
                  className="pixel-btn-sm kd-surface-alt inline-flex h-9 w-9 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Tambah progres ${note.title}`}
                  onClick={() => updateNote(note.id, { doneCount: note.doneCount + 1 })}
                  className="pixel-btn-sm kd-surface-alt inline-flex h-9 w-9 items-center justify-center"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-pressed={note.status === 'done'}
                  onClick={() =>
                    updateNote(note.id, {
                      status: note.status === 'done' ? 'active' : 'done',
                    })
                  }
                  className={`pixel-btn-sm inline-flex items-center gap-1.5 px-3 py-2 font-mono text-[11px] font-bold ${
                    note.status === 'done'
                      ? 'kd-accent-btn'
                      : 'kd-surface-alt opacity-75 hover:opacity-100'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {note.status === 'done' ? 'Selesai' : 'Aktif'}
                </button>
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
