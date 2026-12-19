'use client';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Plus,
  Download,
  NotebookPen,
  Trash2,
  Check,
  Search,
  Pencil,
  ArrowUpRight,
} from 'lucide-react';
import type { Note } from '@campuscart/shared';
import { api, json } from '@/lib/api';
import { useApp } from './providers';
import { Protected, PageHeading, Loading, ErrorState, EmptyState, Modal } from './ui';
function Notes() {
  const [notes, setNotes] = useState<Note[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [q, setQ] = useState(''),
    [filter, setFilter] = useState('all'),
    [editing, setEditing] = useState<Note | 'new' | null>(null),
    [deleting, setDeleting] = useState<Note | null>(null),
    [title, setTitle] = useState(''),
    [content, setContent] = useState(''),
    [busy, setBusy] = useState(false),
    [formError, setFormError] = useState('');
  const titleRef = useRef<HTMLInputElement>(null);
  const { notify } = useApp();
  const load = useCallback(async () => {
    setError('');
    try {
      setNotes((await api<Note[]>('/notes')).data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load notes');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (editing) {
      setTitle(editing === 'new' ? '' : editing.title);
      setContent(editing === 'new' ? '' : editing.content);
      setFormError('');
      requestAnimationFrame(() => titleRef.current?.focus());
    }
  }, [editing]);
  const filtered = useMemo(
    () =>
      notes.filter(
        (n) =>
          (n.title + ' ' + n.content).toLowerCase().includes(q.toLowerCase()) &&
          (filter === 'all' || (filter === 'completed' ? n.completed : !n.completed)),
      ),
    [notes, q, filter],
  );
  const remaining = useMemo(() => notes.filter((n) => !n.completed).length, [notes]);
  return (
    <div className="page">
      <PageHeading
        eyebrow="ROOM FOR YOUR IDEAS"
        title="A little clarity, one note at a time."
        description={`${notes.length} notes · ${remaining} on your to-do list. Only you can see these.`}
        action={
          <div className="heading-actions">
            <a className="button secondary" href="/api/notes/export">
              <Download size={16} />
              Export notes
            </a>
            <button className="button" onClick={() => setEditing('new')}>
              <Plus size={17} />
              New note
            </button>
          </div>
        }
      />
      <div className="notes-tools">
        <label className="search-field">
          <Search size={18} />
          <input
            type="search"
            aria-label="Search notes"
            placeholder="Find a thought…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <div className="category-tabs">
          {['all', 'active', 'completed'].map((f) => (
            <button className={f === filter ? 'active' : ''} key={f} onClick={() => setFilter(f)}>
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>
      {error ? (
        <ErrorState message={error} retry={load} />
      ) : loading ? (
        <Loading />
      ) : !filtered.length ? (
        <EmptyState
          icon={<NotebookPen />}
          title="Make room for an idea."
          description="Add a revision reminder, a project task, or anything on your mind."
          action={
            <button className="button" onClick={() => setEditing('new')}>
              <Plus size={16} />
              Write a note
            </button>
          }
        />
      ) : (
        <div className="notes-grid">
          {filtered.map((n, i) => (
            <article
              className={`note-card note-color-${i % 3} ${n.completed ? 'note-done' : ''}`}
              key={n._id}
            >
              <div className="note-card-top">
                <span className="eyebrow">{n.completed ? 'ALL DONE' : 'A THOUGHT TO KEEP'}</span>
                <button
                  className={`note-checkbox ${n.completed ? 'checked' : ''}`}
                  aria-label={`Mark ${n.title} ${n.completed ? 'active' : 'completed'}`}
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await api(`/notes/${n._id}`, {
                        method: 'PATCH',
                        body: json({ completed: !n.completed }),
                      });
                      await load();
                    } catch (e) {
                      notify(e instanceof Error ? e.message : 'Could not update note');
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {n.completed && <Check size={14} />}
                </button>
              </div>
              <h2>{n.title}</h2>
              <p>{n.content || 'A little space for a big idea.'}</p>
              <div className="note-card-bottom">
                <small>
                  {new Date(n.updatedAt).toLocaleDateString('en-PK', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </small>
                <div>
                  <button
                    className="icon-button"
                    aria-label={`Edit ${n.title}`}
                    onClick={() => setEditing(n)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-button danger"
                    aria-label={`Delete ${n.title}`}
                    onClick={() => setDeleting(n)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {editing && (
        <Modal
          title={editing === 'new' ? 'A new thought.' : 'Edit your note.'}
          onClose={() => setEditing(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setFormError('');
              try {
                await api(editing === 'new' ? '/notes' : `/notes/${editing._id}`, {
                  method: editing === 'new' ? 'POST' : 'PATCH',
                  body: json({ title, content }),
                });
                setEditing(null);
                notify('Note saved');
                await load();
              } catch (e) {
                setFormError(e instanceof Error ? e.message : 'Could not save note');
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Title
              <input
                ref={titleRef}
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What’s on your mind?"
              />
            </label>
            <label>
              Your note
              <textarea
                rows={7}
                maxLength={10000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Start writing…"
              />
            </label>
            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}
            <div className="form-actions">
              <button type="button" className="button secondary" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button className="button" disabled={busy}>
                {busy ? 'Saving…' : 'Save note'}
                <ArrowUpRight size={16} />
              </button>
            </div>
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal title="Let this note go?" onClose={() => setDeleting(null)}>
          <p className="modal-description">“{deleting.title}” will be permanently deleted.</p>
          <div className="form-actions">
            <button className="button secondary" onClick={() => setDeleting(null)}>
              Keep note
            </button>
            <button
              className="button danger-button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api(`/notes/${deleting._id}`, { method: 'DELETE' });
                  setDeleting(null);
                  notify('Note deleted');
                  await load();
                } catch (e) {
                  notify(e instanceof Error ? e.message : 'Could not delete note');
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? 'Deleting…' : 'Delete note'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
export function NotesPage() {
  return (
    <Protected>
      <Notes />
    </Protected>
  );
}
