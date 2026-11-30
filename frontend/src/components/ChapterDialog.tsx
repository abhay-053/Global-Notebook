import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { getErrorMessage } from "../api/client";
import { notebookApi } from "../api/notebook";
import type { Chapter } from "../types";

interface ChapterDialogProps {
  subjectId: string;
  initialChapter?: Chapter;
  nextPosition: number;
  onClose: () => void;
  onSaved: (chapter: Chapter) => void;
}

export default function ChapterDialog({
  subjectId,
  initialChapter,
  nextPosition,
  onClose,
  onSaved,
}: ChapterDialogProps) {
  const [title, setTitle] = useState(initialChapter?.title ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        title: title.trim(),
        position: initialChapter?.position ?? nextPosition,
      };
      const chapter = initialChapter
        ? await notebookApi.updateChapter(initialChapter.id, payload)
        : await notebookApi.createChapter(subjectId, payload);
      onSaved(chapter);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn't save this chapter."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4 backdrop-blur-[2px]">
      <div role="dialog" aria-modal="true" aria-labelledby="chapter-dialog-title" className="w-full max-w-[440px] rounded-3xl bg-white p-6 shadow-soft sm:p-8">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <span className="mb-3 grid h-10 w-10 place-items-center rounded-2xl bg-[#fff1dc] text-[#bc7625]">
              <span className="text-lg font-bold">C</span>
            </span>
            <h2 id="chapter-dialog-title" className="text-xl font-bold tracking-tight text-ink">
              {initialChapter ? "Rename chapter" : "Add a chapter"}
            </h2>
            <p className="mt-1 text-sm text-muted">Keep your notes organized into focused topics.</p>
          </div>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-xl text-muted hover:bg-paper" aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-semibold text-ink">
            Chapter title
            <input
              autoFocus
              required
              maxLength={160}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Cell structure"
              className="mt-2 w-full rounded-xl border border-line bg-[#fbfcfa] px-4 py-3 text-sm font-normal text-ink placeholder:text-[#a5aeaa] focus:border-forest focus:bg-white focus:outline-none"
            />
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted hover:bg-paper">Cancel</button>
            <button disabled={saving || !title.trim()} className="rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#154e45] disabled:opacity-50">
              {saving ? "Saving..." : initialChapter ? "Save chapter" : "Add chapter"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
