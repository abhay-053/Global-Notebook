import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  FileText,
  Plus,
  Trash2,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { notebookApi } from "../api/notebook";
import NoteEditor from "../components/NoteEditor";
import NoteReader from "../components/NoteReader";
import { ErrorState, LoadingState } from "../components/LoadState";
import type { Chapter, Note, Subject } from "../types";

export default function ChapterPage() {
  const { subjectId = "", chapterId = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const noteQuery = searchParams.get("note");
  const isEditingNote = noteQuery === "new" || searchParams.get("edit") === "true";
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadChapterData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const chapterResult = await notebookApi.getChapter(chapterId);
      const [subjectResult, noteResults] = await Promise.all([
        notebookApi.getSubject(chapterResult.subjectId || subjectId),
        notebookApi.listNotes(chapterId),
      ]);
      setChapter(chapterResult);
      setSubject(subjectResult);
      setNotes(noteResults);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn't load this chapter."));
    } finally {
      setLoading(false);
    }
  }, [chapterId, subjectId]);

  useEffect(() => {
    void loadChapterData();
  }, [loadChapterData]);

  function openNewNote() {
    setSearchParams({ note: "new" });
  }

  function openNote(note: Note) {
    setSearchParams({ note: note.id });
  }

  function editNote(noteId: string) {
    setSearchParams({ note: noteId, edit: "true" });
  }

  function closeEditor() {
    setSearchParams({});
  }

  async function deleteNote(note: Note) {
    if (!window.confirm(`Delete “${note.title}”? This cannot be undone.`)) return;
    setError("");
    try {
      await notebookApi.deleteNote(note.id);
      setNotes((current) => current.filter((item) => item.id !== note.id));
      if (noteQuery === note.id) closeEditor();
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn't delete this note."));
    }
  }

  if (loading) return <LoadingState label="Opening chapter..." />;
  if (error && !chapter) return <ErrorState message={error} onRetry={() => void loadChapterData()} />;
  if (!chapter || !subject) return <ErrorState message="This chapter could not be found." />;

  if (noteQuery && !isEditingNote) {
    return (
      <NoteReader
        noteId={noteQuery}
        subjectId={subject.id}
        subjectName={subject.name}
        chapterId={chapter.id}
        chapterTitle={chapter.title}
        onEdit={() => editNote(noteQuery)}
        onClose={closeEditor}
      />
    );
  }

  if (noteQuery && isEditingNote) {
    return (
      <NoteEditor
        key={noteQuery}
        chapterId={chapter.id}
        chapterTitle={chapter.title}
        noteId={noteQuery}
        onClose={closeEditor}
        onSaved={(updatedNote) => {
          setNotes((current) => current.map((note) => note.id === updatedNote.id ? updatedNote : note));
          setSearchParams({ note: updatedNote.id });
        }}
        onCreated={(createdNote) => {
          setNotes((current) => [...current.filter((note) => note.id !== createdNote.id), createdNote]);
          setSearchParams({ note: createdNote.id });
        }}
      />
    );
  }

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs font-medium text-muted">
        <Link to="/" className="hover:text-forest">Subjects</Link>
        <span className="text-[#bec6c0]">/</span>
        <Link to={`/subjects/${subject.id}`} className="max-w-[160px] truncate hover:text-forest">{subject.name}</Link>
        <span className="text-[#bec6c0]">/</span>
        <span className="max-w-[180px] truncate font-semibold text-ink">{chapter.title}</span>
      </nav>

      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#fff1dc] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#a8722f]">
            <BookOpen size={12} /> Chapter notebook
          </div>
          <h1 className="text-3xl font-bold tracking-[-0.04em] text-ink sm:text-[38px]">{chapter.title}</h1>
          <p className="mt-2 text-sm text-muted">{subject.name} · Your finalized notes for this topic.</p>
        </div>
        <button onClick={openNewNote} className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#154e45]">
          <Plus size={17} /> Create note
        </button>
      </div>

      {error && <div className="mb-5"><ErrorState message={error} /></div>}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink">Finalized notes</h2>
            <p className="mt-1 text-xs text-muted">Only notes you’ve reviewed and saved appear here.</p>
          </div>
          {notes.length > 0 && <span className="text-xs font-medium text-muted">{notes.length} {notes.length === 1 ? "note" : "notes"}</span>}
        </div>

        {notes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d7dfd8] bg-white px-5 py-12 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#f1f3f0] text-[#75827a]">
              <FileText size={21} />
            </span>
            <h3 className="mt-4 text-base font-bold text-ink">Your notes will live here.</h3>
            <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted">
              Start with a voice dictation or type your notes, then review and save the polished version.
            </p>
            <button onClick={openNewNote} className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#dbe5dc] bg-white px-4 py-2.5 text-xs font-bold text-forest hover:bg-mint">
              <Plus size={15} /> Create your first note
            </button>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {notes.map((note) => (
              <article key={note.id} className="group rounded-2xl border border-line bg-white p-5 transition hover:border-[#cbd9ce] hover:shadow-[0_8px_24px_rgba(32,54,46,0.06)]">
                <div className="flex items-start justify-between gap-3">
                  <button onClick={() => openNote(note)} className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-2">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#f1f6f1] text-forest">
                        <FileText size={15} />
                      </span>
                      <h3 className="truncate text-sm font-bold text-ink group-hover:text-forest">{note.title}</h3>
                    </div>
                    <p className="mt-3 line-clamp-3 text-xs leading-5 text-muted">
                      {note.plainText || note.structuredContent.map((block) => block.text).join(" ") || "No preview available."}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-[10px] font-medium text-[#9aa39e]">
                      <CalendarDays size={12} />
                      Updated {new Date(note.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <button onClick={() => openNote(note)} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-mint hover:text-forest" aria-label={`Read ${note.title}`}>
                      <ArrowUpRight size={15} />
                    </button>
                    <button onClick={() => void deleteNote(note)} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-700" aria-label={`Delete ${note.title}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

    </>
  );
}
