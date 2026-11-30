import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  ArrowLeft,
  AudioLines,
  Check,
  CircleAlert,
  LoaderCircle,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { getErrorMessage } from "../api/client";
import { notebookApi } from "../api/notebook";
import { NOTE_BLOCK_TYPES, type Note, type NoteBlock, type NoteBlockType, type NoteRequest, type ProcessedNote } from "../types";

interface NoteEditorProps {
  chapterId: string;
  chapterTitle: string;
  noteId?: string;
  onClose: () => void;
  onSaved: (note: Note) => void;
  onCreated: (note: Note) => void;
}

type Stage = "raw" | "processed";

function editableBlocks(blocks: NoteBlock[]): NoteBlock[] {
  return blocks.map(({ type, text, headingLevel, emphasized }) => ({
    type,
    text,
    headingLevel: headingLevel ?? undefined,
    emphasized: emphasized ?? false,
  }));
}

function snapshot(title: string, blocks: NoteBlock[]): string {
  return JSON.stringify({
    title: title.trim(),
    blocks: blocks.map(({ type, text, headingLevel, emphasized }) => ({
      type,
      text,
      headingLevel: headingLevel ?? null,
      emphasized: Boolean(emphasized),
    })),
  });
}

export default function NoteEditor({
  chapterId,
  chapterTitle,
  noteId,
  onClose,
  onSaved,
  onCreated,
}: NoteEditorProps) {
  const rawEditorRef = useRef<HTMLTextAreaElement>(null);
  const isEditingSavedNote = Boolean(noteId && noteId !== "new");
  const [loadingNote, setLoadingNote] = useState(isEditingSavedNote);
  const [rawText, setRawText] = useState("");
  const [title, setTitle] = useState("");
  const [blocks, setBlocks] = useState<NoteBlock[]>([]);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>(isEditingSavedNote ? "processed" : "raw");
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [processingResult, setProcessingResult] = useState<ProcessedNote | null>(null);

  useEffect(() => {
    if (!isEditingSavedNote || !noteId) return;
    let active = true;
    setLoadingNote(true);
    setError("");
    notebookApi.getNote(noteId)
      .then((note) => {
        if (!active) return;
        const nextBlocks = editableBlocks(note.structuredContent);
        setTitle(note.title);
        setBlocks(nextBlocks);
        setSavedSnapshot(snapshot(note.title, nextBlocks));
        setStage("processed");
      })
      .catch((requestError: unknown) => {
        if (active) setError(getErrorMessage(requestError, "We couldn't load this note."));
      })
      .finally(() => {
        if (active) setLoadingNote(false);
      });
    return () => {
      active = false;
    };
  }, [isEditingSavedNote, noteId]);

  const isDirty = useMemo(
    () => savedSnapshot === null || snapshot(title, blocks) !== savedSnapshot,
    [savedSnapshot, title, blocks],
  );
  const hasUnsavedContent = Boolean(
    rawText.trim() || title.trim() || blocks.some((block) => block.text.trim()),
  );
  const validContent = title.trim().length > 0
    && blocks.length > 0
    && blocks.every((block) => block.text.trim().length > 0);

  function closeEditor() {
    if (isDirty && hasUnsavedContent && !window.confirm("You have unsaved changes. Close without saving?")) return;
    onClose();
  }

  async function structureNotes() {
    if (!rawText.trim()) return;
    setProcessing(true);
    setError("");
    try {
      const result = await notebookApi.processNote(rawText, chapterTitle);
      if (!result.structuredBlocks?.length) {
        throw new Error("The processor returned no note blocks. Your dictated text is still here.");
      }
      setProcessingResult(result);
      setBlocks(editableBlocks(result.structuredBlocks));
      setTitle(result.titleSuggestion?.trim() || `${chapterTitle} notes`);
      setStage("processed");
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Processing failed. Your dictated text is still here."));
    } finally {
      setProcessing(false);
    }
  }

  function changeBlock(index: number, patch: Partial<NoteBlock>) {
    setBlocks((current) => current.map((block, blockIndex) =>
      blockIndex === index ? { ...block, ...patch } : block,
    ));
  }

  function deleteBlock(index: number) {
    setBlocks((current) => current.filter((_, blockIndex) => blockIndex !== index));
  }

  function addBlock() {
    setBlocks((current) => [...current, {
      type: "PARAGRAPH",
      text: "",
      emphasized: false,
    }]);
  }

  async function saveNote() {
    if (!validContent || saving) return;
    setSaving(true);
    setError("");
    const payload: NoteRequest = {
      title: title.trim(),
      structuredContent: blocks.map(({ type, text, headingLevel, emphasized }) => ({
        type,
        text: text.trim(),
        headingLevel: type === "HEADING" ? headingLevel ?? undefined : undefined,
        emphasized: Boolean(emphasized),
      })),
    };
    try {
      const note = isEditingSavedNote && noteId
        ? await notebookApi.updateNote(noteId, payload)
        : await notebookApi.createNote(chapterId, payload);
      const nextBlocks = editableBlocks(note.structuredContent);
      setTitle(note.title);
      setBlocks(nextBlocks);
      setRawText("");
      setSavedSnapshot(snapshot(note.title, nextBlocks));
      setStage("processed");
      setProcessingResult(null);
      if (isEditingSavedNote) onSaved(note);
      else onCreated(note);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn't save this note."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[#f7f8f6]/95 p-3 backdrop-blur-sm sm:p-6">
      <div className="mx-auto my-2 max-w-[1050px] overflow-hidden rounded-3xl border border-[#e2e8e2] bg-white shadow-soft sm:my-5">
        <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button onClick={closeEditor} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted hover:bg-paper hover:text-ink" aria-label="Close note editor">
              <ArrowLeft size={18} />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-muted">{chapterTitle}</p>
              <h2 className="truncate text-sm font-bold text-ink">{isEditingSavedNote ? "Edit finalized note" : "New note"}</h2>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold sm:inline-flex ${isDirty ? "bg-[#fff4e3] text-[#9b6829]" : "bg-mint text-forest"}`}>
              {isDirty ? <CircleAlert size={13} /> : <Check size={13} />}
              {isDirty ? "Unsaved" : "Saved"}
            </span>
            <button onClick={closeEditor} className="grid h-9 w-9 place-items-center rounded-xl text-muted hover:bg-paper" aria-label="Close editor">
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="px-5 py-6 sm:px-8 sm:py-8">
          {loadingNote ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 text-sm text-muted">
              <LoaderCircle className="animate-spin text-forest" size={24} />
              Loading saved note...
            </div>
          ) : (
            <>
              {error && (
                <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800">
                  <CircleAlert className="mt-0.5 shrink-0" size={16} />
                  <span>{error}</span>
                </div>
              )}

              {!isEditingSavedNote && (
                <section className="rounded-2xl border border-[#e3e9e3] bg-[#fbfcfa] p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#e6f3ed] text-forest">
                        <AudioLines size={18} />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-ink">Stage A · Raw dictation</p>
                        <p className="mt-1 text-xs leading-5 text-muted">
                          Click into the note area, then dictate or paste your lecture notes.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => rawEditorRef.current?.focus()}
                      className="flex h-12 items-center gap-2 rounded-full bg-forest px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#154e45] active:scale-[0.98]"
                      aria-label="Dictate with Wispr: focus the note editor"
                      title="Focus the text editor for Wispr Flow"
                    >
                      <AudioLines size={17} />
                      Dictate with Wispr
                    </button>
                  </div>
                  <textarea
                    ref={rawEditorRef}
                    value={rawText}
                    onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setRawText(event.target.value)}
                    rows={stage === "processed" ? 4 : 9}
                    maxLength={50_000}
                    placeholder="Your dictated text will appear here. This is a regular text field — type, paste, or use Wispr Flow while it has focus."
                    className="mt-4 w-full resize-y rounded-xl border border-[#e2e8e2] bg-white px-4 py-3.5 text-sm leading-7 text-ink placeholder:text-[#a3ada7] focus:border-[#77a894] focus:outline-none focus:ring-4 focus:ring-[#e5f2eb]"
                    aria-label="Raw dictated note text"
                  />
                  <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                    <p className="max-w-[620px] text-[11px] leading-5 text-muted">
                      Press your configured Wispr Flow shortcut to start dictating. On Mac, the default push-to-talk shortcut is Fn.
                    </p>
                    <button
                      type="button"
                      disabled={!rawText.trim() || processing}
                      onClick={() => void structureNotes()}
                      className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#304240] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {processing ? <LoaderCircle size={15} className="animate-spin" /> : <Sparkles size={15} />}
                      {processing ? "Structuring notes..." : "Structure & Polish"}
                    </button>
                  </div>
                </section>
              )}

              {stage === "processed" && (
                <section className={isEditingSavedNote ? "" : "mt-6"}>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-ink">
                        Stage B · {isEditingSavedNote ? "Edit your finalized notes" : "Review & polish"}
                      </p>
                      <p className="mt-1 text-xs text-muted">Everything below is editable. Save only when it feels right.</p>
                    </div>
                    {!isEditingSavedNote && (
                      <button
                        onClick={() => setStage("raw")}
                        className="rounded-lg px-3 py-2 text-xs font-semibold text-muted hover:bg-paper hover:text-ink"
                      >
                        Back to raw text
                      </button>
                    )}
                  </div>

                  {processingResult?.fallback && (
                    <div role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-[#f1e4c9] bg-[#fff9ed] px-3.5 py-2.5 text-xs font-medium text-[#8f692b]">
                      <CircleAlert size={15} className="shrink-0" />
                      Basic formatting used — local AI model unavailable.
                    </div>
                  )}
                  {processingResult?.aiProcessed && (
                    <div role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-[#dbece2] bg-[#f3faf5] px-3.5 py-2.5 text-xs font-medium text-forest">
                      <Sparkles size={15} />
                      Structured with local AI · {processingResult.provider}
                    </div>
                  )}

                  <label className="mb-5 block text-xs font-bold uppercase tracking-[0.1em] text-[#85908a]">
                    Note title
                    <input
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      maxLength={200}
                      placeholder="Give these notes a title"
                      className="mt-2 w-full rounded-xl border border-[#e4e9e4] bg-white px-4 py-3 text-lg font-bold normal-case tracking-normal text-ink placeholder:text-[#a8b0ab] focus:border-[#77a894] focus:outline-none focus:ring-4 focus:ring-[#e5f2eb]"
                    />
                  </label>

                  <div className="space-y-3">
                    {blocks.map((block, index) => (
                      <NoteBlockEditor
                        key={`${index}-${block.type}`}
                        block={block}
                        index={index}
                        onChange={(patch) => changeBlock(index, patch)}
                        onDelete={() => deleteBlock(index)}
                      />
                    ))}
                  </div>
                  <button
                    onClick={addBlock}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl border border-dashed border-[#d2ddd5] px-3.5 py-2.5 text-xs font-semibold text-forest hover:border-forest hover:bg-mint"
                  >
                    <Plus size={15} /> Add a note block
                  </button>

                  <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0ed] pt-5">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${isDirty ? "text-[#9b6829]" : "text-forest"}`}>
                      {isDirty ? <CircleAlert size={14} /> : <Check size={14} />}
                      {isDirty ? "Unsaved changes" : "Saved"}
                    </span>
                    <div className="flex gap-2">
                      <button onClick={closeEditor} className="rounded-xl px-4 py-2.5 text-xs font-semibold text-muted hover:bg-paper">Close</button>
                      <button
                        disabled={!isDirty || !validContent || saving}
                        onClick={() => void saveNote()}
                        className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#154e45] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
                        {saving ? "Saving..." : isEditingSavedNote ? "Save changes" : "Save finalized note"}
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {stage === "raw" && (
                <div className="mt-5 flex justify-end">
                  <button onClick={closeEditor} className="rounded-xl px-4 py-2.5 text-xs font-semibold text-muted hover:bg-paper">Cancel</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function NoteBlockEditor({
  block,
  index,
  onChange,
  onDelete,
}: {
  block: NoteBlock;
  index: number;
  onChange: (patch: Partial<NoteBlock>) => void;
  onDelete: () => void;
}) {
  const style = blockStyle[block.type];
  return (
    <div className={`group rounded-2xl border p-3.5 sm:p-4 ${style.container}`}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label className="flex min-w-0 items-center gap-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`} />
          <span className="sr-only">Block {index + 1} type</span>
          <select
            value={block.type}
            onChange={(event) => onChange({
              type: event.target.value as NoteBlockType,
              headingLevel: event.target.value === "HEADING" ? block.headingLevel ?? 2 : undefined,
            })}
            className="max-w-[180px] cursor-pointer border-0 bg-transparent p-0 text-[10px] font-bold uppercase tracking-[0.12em] text-[#78847e] focus:outline-none"
            aria-label={`Block ${index + 1} type`}
          >
            {NOTE_BLOCK_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </label>
        <div className="flex items-center gap-2">
          {block.type === "HEADING" && (
            <select
              value={block.headingLevel ?? 2}
              onChange={(event) => onChange({ headingLevel: Number(event.target.value) })}
              className="rounded-md border border-[#e3e8e3] bg-white px-2 py-1 text-[10px] font-semibold text-muted"
              aria-label={`Block ${index + 1} heading level`}
            >
              {[1, 2, 3].map((level) => <option key={level} value={level}>H{level}</option>)}
            </select>
          )}
          <label className="flex items-center gap-1 text-[10px] font-medium text-muted">
            <input
              type="checkbox"
              checked={Boolean(block.emphasized)}
              onChange={(event) => onChange({ emphasized: event.target.checked })}
              className="accent-forest"
            />
            Emphasis
          </label>
          <button onClick={onDelete} className="grid h-7 w-7 place-items-center rounded-lg text-[#a2aba6] opacity-100 hover:bg-red-50 hover:text-red-700 sm:opacity-0 sm:group-hover:opacity-100" aria-label={`Remove block ${index + 1}`}>
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      <div className="flex items-start gap-2">
        {block.type === "BULLET" && <span aria-hidden="true" className="pt-1 text-lg leading-6 text-forest">•</span>}
        <textarea
          rows={Math.min(7, Math.max(2, Math.ceil(block.text.length / 90)))}
          value={block.text}
          onChange={(event) => onChange({ text: event.target.value })}
          className={`w-full resize-y border-0 bg-transparent p-0 text-sm leading-7 focus:outline-none ${style.text} ${block.emphasized ? "font-semibold" : ""} ${block.type === "HEADING" ? "text-base font-bold" : ""} ${block.type === "QUESTION" ? "font-semibold" : ""}`}
          aria-label={`Block ${index + 1} text`}
          placeholder="Write your note..."
        />
      </div>
    </div>
  );
}

const blockStyle: Record<NoteBlockType, { container: string; dot: string; text: string }> = {
  HEADING: { container: "border-transparent bg-[#f4f6f3]", dot: "bg-[#88958e]", text: "text-ink" },
  QUESTION: { container: "border-[#dfe8f3] bg-[#f5f8fc]", dot: "bg-[#52729a]", text: "text-[#24476f]" },
  DEFINITION: { container: "border-[#e5ece5] bg-white", dot: "bg-[#67977c]", text: "text-[#33413b]" },
  PARAGRAPH: { container: "border-[#e7ebe7] bg-white", dot: "bg-[#a2aaa4]", text: "text-[#303b36]" },
  BULLET: { container: "border-[#e6ebe7] bg-[#fbfcfb]", dot: "bg-[#7d9987]", text: "text-[#303b36]" },
  EXAMPLE: { container: "border-[#eee4d2] bg-[#fffbf4]", dot: "bg-[#c18e4a]", text: "text-[#584a35]" },
  IMPORTANT: { container: "border-[#f2e3bf] bg-[#fff9e9]", dot: "bg-[#ce9a3e]", text: "text-[#654e23]" },
};
