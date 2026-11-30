import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { getErrorMessage } from "../api/client";
import { notebookApi } from "../api/notebook";
import type { Subject } from "../types";

interface SubjectDialogProps {
  initialSubject?: Subject;
  onClose: () => void;
  onSaved: (subject: Subject) => void;
}

export default function SubjectDialog({ initialSubject, onClose, onSaved }: SubjectDialogProps) {
  const [name, setName] = useState(initialSubject?.name ?? "");
  const [description, setDescription] = useState(initialSubject?.description ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !saving) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, saving]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = { name: name.trim(), description: description.trim() || null };
      const subject = initialSubject
        ? await notebookApi.updateSubject(initialSubject.id, payload)
        : await notebookApi.createSubject(payload);
      onSaved(subject);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn't save this subject."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="subject-dialog-title"
        className="w-full max-w-[460px] rounded-3xl border border-white/80 bg-white p-6 shadow-soft sm:p-8"
      >
        <div className="mb-6 flex items-start justify-between">
          <div>
            <span className="mb-3 grid h-10 w-10 place-items-center rounded-2xl bg-mint text-forest">
              <span className="text-lg font-bold">S</span>
            </span>
            <h2 id="subject-dialog-title" className="text-xl font-bold tracking-tight text-ink">
              {initialSubject ? "Edit subject" : "Create a subject"}
            </h2>
            <p className="mt-1 text-sm text-muted">Give your study space a name and a little context.</p>
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-xl text-muted hover:bg-paper hover:text-ink"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-semibold text-ink">
            Subject name
            <input
              autoFocus
              required
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Biology"
              className="mt-2 w-full rounded-xl border border-line bg-[#fbfcfa] px-4 py-3 text-sm font-normal text-ink placeholder:text-[#a5aeaa] focus:border-forest focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block text-sm font-semibold text-ink">
            Description <span className="font-normal text-muted">(optional)</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What are you learning in this subject?"
              className="mt-2 w-full resize-none rounded-xl border border-line bg-[#fbfcfa] px-4 py-3 text-sm font-normal leading-6 text-ink placeholder:text-[#a5aeaa] focus:border-forest focus:bg-white focus:outline-none"
            />
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-muted hover:bg-paper">
              Cancel
            </button>
            <button
              disabled={saving || !name.trim()}
              className="rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#154e45] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : initialSubject ? "Save changes" : "Create subject"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
