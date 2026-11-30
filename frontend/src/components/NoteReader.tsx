import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, Pencil, RotateCw } from "lucide-react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { notebookApi } from "../api/notebook";
import { ErrorState, LoadingState } from "./LoadState";
import NoteDocument from "./NoteDocument";
import type { Note } from "../types";

interface NoteReaderProps {
  noteId: string;
  subjectId: string;
  subjectName: string;
  chapterId: string;
  chapterTitle: string;
  onEdit: () => void;
  onClose: () => void;
}

export default function NoteReader({
  noteId,
  subjectId,
  subjectName,
  chapterId,
  chapterTitle,
  onEdit,
  onClose,
}: NoteReaderProps) {
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    notebookApi.getNote(noteId)
      .then((loadedNote) => {
        if (active) setNote(loadedNote);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getErrorMessage(requestError, "We couldn't open this note."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [noteId]);

  if (loading) return <LoadingState label="Opening your note..." />;
  if (error || !note) {
    return (
      <div className="mx-auto max-w-3xl">
        <button onClick={onClose} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-forest">
          <ArrowLeft size={16} /> Back to chapter
        </button>
        <ErrorState message={error || "This note could not be found."} />
      </div>
    );
  }

  return (
    <article>
      <nav aria-label="Breadcrumb" className="mb-7 flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
        <Link to="/" className="hover:text-forest">Subjects</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/subjects/${subjectId}`} className="max-w-[180px] truncate hover:text-forest">{subjectName}</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/subjects/${subjectId}/chapters/${chapterId}`} className="max-w-[220px] truncate hover:text-forest">{chapterTitle}</Link>
        <span aria-hidden="true">/</span>
        <span className="max-w-[220px] truncate font-semibold text-ink">{note.title}</span>
      </nav>

      <div className="mx-auto max-w-[840px]">
        <div className="mb-9 border-b border-line pb-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <button onClick={onClose} className="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-muted hover:bg-white hover:text-forest">
              <ArrowLeft size={15} /> Back to chapter
            </button>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                <CalendarDays size={13} /> Updated {new Date(note.updatedAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
              </span>
              <button onClick={onEdit} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-forest px-4 text-xs font-bold text-white transition hover:bg-[#154e45]">
                <Pencil size={14} /> Edit note
              </button>
            </div>
          </div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#829089]">{chapterTitle}</p>
          <h1 className="break-words text-3xl font-bold leading-tight tracking-[-0.04em] text-ink sm:text-[40px]">{note.title}</h1>
          <p className="mt-3 text-sm text-muted">Your study notes for this chapter.</p>
        </div>

        {note.structuredContent.length > 0 ? (
          <NoteDocument blocks={note.structuredContent} />
        ) : (
          <div className="rounded-xl border border-dashed border-line px-5 py-10 text-center text-sm text-muted">
            This note is empty. Choose Edit note to add your content.
          </div>
        )}

        <div className="mt-12 border-t border-line pt-5">
          <button onClick={onEdit} className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-forest">
            <RotateCw size={14} /> Continue editing
          </button>
        </div>
      </div>
    </article>
  );
}
