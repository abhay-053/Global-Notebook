import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { notebookApi } from "../api/notebook";
import ChapterDialog from "../components/ChapterDialog";
import { ErrorState, LoadingState } from "../components/LoadState";
import SubjectDialog from "../components/SubjectDialog";
import type { Chapter, Subject } from "../types";

export default function SubjectPage() {
  const { subjectId = "" } = useParams();
  const navigate = useNavigate();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [chapterDialog, setChapterDialog] = useState<Chapter | "new" | null>(null);
  const [editSubjectOpen, setEditSubjectOpen] = useState(false);

  const loadSubject = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [subjectResult, chapterResults] = await Promise.all([
        notebookApi.getSubject(subjectId),
        notebookApi.listChapters(subjectId),
      ]);
      setSubject(subjectResult);
      setChapters(chapterResults);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn't load this subject."));
    } finally {
      setLoading(false);
    }
  }, [subjectId]);

  useEffect(() => {
    void loadSubject();
  }, [loadSubject]);

  async function deleteChapter(chapter: Chapter) {
    if (!window.confirm(`Delete “${chapter.title}” and all notes in it? This cannot be undone.`)) return;
    try {
      await notebookApi.deleteChapter(chapter.id);
      setChapters((current) => current.filter((item) => item.id !== chapter.id));
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn't delete this chapter."));
    }
  }

  async function deleteSubject() {
    if (!subject || !window.confirm(`Delete “${subject.name}” and all of its chapters and notes? This cannot be undone.`)) return;
    try {
      await notebookApi.deleteSubject(subject.id);
      navigate("/");
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn't delete this subject."));
    }
  }

  if (loading) return <LoadingState />;
  if (error && !subject) return <ErrorState message={error} onRetry={() => void loadSubject()} />;
  if (!subject) return <ErrorState message="This subject could not be found." />;

  return (
    <>
      <Link to="/" className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-muted transition hover:text-forest">
        <ArrowLeft size={15} /> All subjects
      </Link>
      <div className="relative overflow-hidden rounded-3xl border border-[#e4ebe4] bg-white p-6 shadow-[0_8px_28px_rgba(32,54,46,0.035)] sm:p-8">
        <div className="absolute -right-10 -top-20 h-56 w-56 rounded-full bg-[#f1f7f2]" />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-forest">
              <BookOpen size={13} /> Subject notebook
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-[-0.04em] text-ink sm:text-4xl">{subject.name}</h1>
            <p className="mt-2 text-sm leading-6 text-muted">{subject.description || "Your ideas and notes for this subject."}</p>
          </div>
          <div className="relative flex gap-2">
            <button onClick={() => setEditSubjectOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2.5 text-xs font-semibold text-[#68746f] hover:border-[#cbd8cf] hover:text-forest">
              <Pencil size={14} /> Edit subject
            </button>
            <button onClick={() => void deleteSubject()} className="grid h-10 w-10 place-items-center rounded-xl border border-line text-muted hover:border-red-200 hover:bg-red-50 hover:text-red-700" aria-label="Delete subject">
              <Trash2 size={15} />
            </button>
          </div>
        </div>
        <div className="relative mt-7 flex flex-wrap gap-6 border-t border-[#edf0ed] pt-5 text-xs text-muted">
          <span><strong className="text-ink">{chapters.length}</strong> {chapters.length === 1 ? "chapter" : "chapters"}</span>
          <span>Created {new Date(subject.createdAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}</span>
        </div>
      </div>

      <section className="mt-9">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink">Chapters</h2>
            <p className="mt-1 text-xs text-muted">Break the subject into topics that make sense to you.</p>
          </div>
          <button onClick={() => setChapterDialog("new")} className="inline-flex items-center gap-2 rounded-xl bg-forest px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#154e45]">
            <Plus size={15} /> Add chapter
          </button>
        </div>

        {error && <div className="mb-4"><ErrorState message={error} /></div>}
        {chapters.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d7dfd8] bg-white px-5 py-12 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#fff2df] text-[#bb7b35]">
              <BookOpen size={21} />
            </span>
            <h3 className="mt-4 text-base font-bold text-ink">Start with a chapter</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted">Add a topic or lecture to give your notes a home.</p>
            <button onClick={() => setChapterDialog("new")} className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#dbe5dc] bg-white px-4 py-2.5 text-xs font-bold text-forest hover:bg-mint">
              <Plus size={15} /> Create a chapter
            </button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            {chapters.map((chapter, index) => (
              <div key={chapter.id} className={`group flex items-center gap-4 px-4 py-4 sm:px-5 ${index ? "border-t border-[#edf0ed]" : ""}`}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f5f6f2] text-xs font-bold text-[#88938e]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <Link to={`/subjects/${subject.id}/chapters/${chapter.id}`} className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink group-hover:text-forest">{chapter.title}</span>
                  <span className="mt-1 block text-xs text-muted">Open chapter and notes</span>
                </Link>
                <div className="flex items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                  <button onClick={() => setChapterDialog(chapter)} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-paper hover:text-forest" aria-label={`Rename ${chapter.title}`}>
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => void deleteChapter(chapter)} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-700" aria-label={`Delete ${chapter.title}`}>
                    <Trash2 size={14} />
                  </button>
                </div>
                <ChevronRight className="shrink-0 text-[#b8c0bb]" size={17} />
              </div>
            ))}
          </div>
        )}
      </section>

      {chapterDialog && (
        <ChapterDialog
          subjectId={subject.id}
          initialChapter={chapterDialog === "new" ? undefined : chapterDialog}
          nextPosition={chapters.length}
          onClose={() => setChapterDialog(null)}
          onSaved={(chapter) => {
            setChapterDialog(null);
            setChapters((current) => {
              const exists = current.some((item) => item.id === chapter.id);
              return exists
                ? current.map((item) => (item.id === chapter.id ? chapter : item))
                : [...current, chapter].sort((a, b) => a.position - b.position);
            });
          }}
        />
      )}
      {editSubjectOpen && (
        <SubjectDialog
          initialSubject={subject}
          onClose={() => setEditSubjectOpen(false)}
          onSaved={(updatedSubject) => {
            setSubject(updatedSubject);
            setEditSubjectOpen(false);
          }}
        />
      )}
    </>
  );
}
