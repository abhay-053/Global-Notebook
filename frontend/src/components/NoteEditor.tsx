import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  AudioLines,
  Bold,
  Check,
  CircleAlert,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  LoaderCircle,
  Redo2,
  Save,
  Sparkles,
  Undo2,
} from "lucide-react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { JSONContent } from "@tiptap/core";
import { getErrorMessage } from "../api/client";
import { notebookApi } from "../api/notebook";
import { blocksToDocument, documentToBlocks, noteMetadata } from "../notes/noteDocument";
import { ErrorState, LoadingState } from "./LoadState";
import type { Note, NoteBlock, NoteRequest, ProcessedNote } from "../types";

interface NoteEditorProps {
  chapterId: string;
  chapterTitle: string;
  noteId?: string;
  onClose: () => void;
  onSaved: (note: Note) => void;
  onCreated: (note: Note) => void;
}

const EMPTY_DOCUMENT: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
  noteMetadata,
];

function documentSnapshot(title: string, document: JSONContent): string {
  return JSON.stringify({ title: title.trim(), document });
}

function makeRequest(title: string, blocks: NoteBlock[]): NoteRequest {
  return {
    title: title.trim(),
    structuredContent: blocks.map(({ type, text, headingLevel, emphasized }) => ({
      type,
      text: text.trim(),
      headingLevel: type === "HEADING" ? headingLevel ?? undefined : undefined,
      emphasized: Boolean(emphasized),
    })),
  };
}

function FormatButton({
  label,
  pressed = false,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`grid h-9 min-w-9 place-items-center rounded-lg px-2 text-xs font-semibold transition hover:bg-[#edf3ef] hover:text-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest ${pressed ? "bg-[#e6f3ed] text-forest" : "text-[#64716b]"}`}
    >
      {children}
    </button>
  );
}

export default function NoteEditor({
  chapterId,
  chapterTitle,
  noteId,
  onClose,
  onSaved,
  onCreated,
}: NoteEditorProps) {
  const isEditingSavedNote = Boolean(noteId && noteId !== "new");
  const [title, setTitle] = useState("");
  const [document, setDocument] = useState<JSONContent>(EMPTY_DOCUMENT);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  const [loadedNote, setLoadedNote] = useState<Note | null>(null);
  const [loadingNote, setLoadingNote] = useState(isEditingSavedNote);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [processingResult, setProcessingResult] = useState<ProcessedNote | null>(null);
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    extensions,
    content: EMPTY_DOCUMENT,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-label": "Note body",
        "aria-multiline": "true",
        class: "tiptap",
      },
    },
    onUpdate: ({ editor: currentEditor }) => setDocument(currentEditor.getJSON()),
  });

  useEffect(() => {
    if (!isEditingSavedNote || !noteId) return;
    let active = true;
    setLoadingNote(true);
    setError("");
    notebookApi.getNote(noteId)
      .then((note) => {
        if (active) setLoadedNote(note);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(getErrorMessage(requestError, "We couldn't load this note."));
        setLoadingNote(false);
      });
    return () => {
      active = false;
    };
  }, [isEditingSavedNote, noteId]);

  useEffect(() => {
    if (!editor || !loadedNote) return;
    const nextDocument = blocksToDocument(loadedNote.structuredContent);
    setTitle(loadedNote.title);
    editor.commands.setContent(nextDocument);
    setDocument(nextDocument);
    setSavedSnapshot(documentSnapshot(loadedNote.title, nextDocument));
    setLoadingNote(false);
  }, [editor, loadedNote]);

  const isDirty = useMemo(() => {
    if (savedSnapshot === null) return Boolean(title.trim() || editor?.getText().trim());
    return documentSnapshot(title, document) !== savedSnapshot;
  }, [document, editor, savedSnapshot, title]);

  const contentText = editor?.getText({ blockSeparator: "\n" }).trim() ?? "";
  const validContent = Boolean(title.trim() && contentText);
  const showSaved = isEditingSavedNote && savedSnapshot !== null && !isDirty;

  const closeEditor = useCallback(() => {
    if (isDirty && !window.confirm("You have unsaved changes. Close without saving?")) return;
    onClose();
  }, [isDirty, onClose]);

  async function structureNotes() {
    const rawText = editor?.getText({ blockSeparator: "\n" }).trim() ?? "";
    if (!rawText || processing || !editor) return;

    setProcessing(true);
    setError("");
    try {
      const result = await notebookApi.processNote(rawText, chapterTitle);
      if (!result.structuredBlocks?.length) {
        throw new Error("The processor returned no note blocks. Your text remains in the editor.");
      }

      const structuredDocument = blocksToDocument(result.structuredBlocks);
      editor.commands.setContent(structuredDocument);
      setDocument(structuredDocument);
      if (result.titleSuggestion?.trim()) setTitle(result.titleSuggestion.trim());
      setProcessingResult(result);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Processing failed. Your note text remains in the editor."));
    } finally {
      setProcessing(false);
    }
  }

  async function saveNote() {
    if (!editor || !validContent || saving) return;
    const blocks = documentToBlocks(editor.getJSON());
    if (blocks.length === 0) {
      setError("Add some note content before saving.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const payload = makeRequest(title, blocks);
      const note = isEditingSavedNote && noteId
        ? await notebookApi.updateNote(noteId, payload)
        : await notebookApi.createNote(chapterId, payload);
      if (isEditingSavedNote) onSaved(note);
      else onCreated(note);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn't save this note. Your edits are still here."));
    } finally {
      setSaving(false);
    }
  }

  if (loadingNote) return <LoadingState label="Opening your note for editing..." />;
  if (isEditingSavedNote && error && !loadedNote) {
    return (
      <div className="mx-auto max-w-[720px]">
        <ErrorState message={error} />
        <button onClick={onClose} className="mt-4 rounded-lg px-3 py-2 text-sm font-semibold text-forest hover:bg-mint">
          Back to chapter
        </button>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-[920px]">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button onClick={closeEditor} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-muted hover:bg-white hover:text-forest">
          <ArrowLeft size={16} /> Back to chapter
        </button>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold ${showSaved ? "bg-mint text-forest" : "bg-[#fff4e3] text-[#9b6829]"}`}>
          {showSaved ? <Check size={13} /> : <CircleAlert size={13} />}
          {showSaved ? "Saved" : isDirty ? "Unsaved changes" : "Draft"}
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_8px_28px_rgba(32,54,46,0.035)]">
        <div className="border-b border-[#edf0ed] px-5 py-5 sm:px-9 sm:py-7">
          <p className="mb-3 text-xs font-semibold text-muted">{chapterTitle}</p>
          <input
            aria-label="Note title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={200}
            placeholder="Untitled note"
            className="w-full border-0 bg-transparent p-0 text-3xl font-bold leading-tight tracking-[-0.04em] text-ink placeholder:text-[#b4bdb7] focus:outline-none sm:text-[38px]"
          />
        </div>

        <div className="border-b border-[#edf0ed] px-4 py-2 sm:px-8">
          <div role="toolbar" aria-label="Document formatting" className="flex items-center gap-1 overflow-x-auto">
            {editor && (
              <>
                <FormatButton label="Heading 1" pressed={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>
                  <Heading1 size={17} />
                </FormatButton>
                <FormatButton label="Heading 2" pressed={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
                  <Heading2 size={17} />
                </FormatButton>
                <FormatButton label="Normal paragraph" pressed={editor.isActive("paragraph")} onClick={() => editor.chain().focus().setParagraph().run()}>
                  <span className="px-1">¶</span>
                </FormatButton>
                <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-line" />
                <FormatButton label="Bold" pressed={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
                  <Bold size={16} />
                </FormatButton>
                <FormatButton label="Italic" pressed={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
                  <Italic size={16} />
                </FormatButton>
                <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-line" />
                <FormatButton label="Bullet list" pressed={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
                  <List size={17} />
                </FormatButton>
                <FormatButton label="Numbered list" pressed={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
                  <ListOrdered size={17} />
                </FormatButton>
                <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-line" />
                <FormatButton label="Undo" onClick={() => editor.chain().focus().undo().run()}>
                  <Undo2 size={16} />
                </FormatButton>
                <FormatButton label="Redo" onClick={() => editor.chain().focus().redo().run()}>
                  <Redo2 size={16} />
                </FormatButton>
              </>
            )}
          </div>
        </div>

        <div className="px-5 py-5 sm:px-9 sm:py-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">Type naturally, paste notes, or use your configured Wispr Flow shortcut.</p>
            <div className="inline-flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => editorContainerRef.current?.querySelector<HTMLElement>('[contenteditable="true"]')?.focus()}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#dce7df] bg-[#f0f7f2] text-forest transition hover:bg-mint"
                aria-label="Dictate with Wispr"
                title="Focuses the text editor; it does not start Wispr Flow."
              >
                <AudioLines size={17} />
              </button>
              <span className="text-xs font-semibold text-forest">Dictate with Wispr</span>
            </div>
          </div>

          <div ref={editorContainerRef} className="note-editor-content min-h-[48vh]">
            <EditorContent editor={editor} />
          </div>

          <p className="mt-4 text-[11px] leading-5 text-muted">
            Press your configured Wispr Flow shortcut to start dictating. On Mac, the default push-to-talk shortcut is Fn.
          </p>

          <details className="mt-6 rounded-xl border border-[#e8ece8] bg-[#fbfcfa]">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-xs font-semibold text-[#55645c]">
              <Sparkles size={15} className="text-forest" /> Structure &amp; Polish (optional)
            </summary>
            <div className="border-t border-[#e8ece8] px-4 py-4">
              <p className="max-w-2xl text-xs leading-5 text-muted">
                Organize the text currently in this document. Review the result before saving; the processing step itself does not save anything.
              </p>
              {processingResult?.fallback && (
                <div role="status" className="mt-3 flex items-center gap-2 rounded-lg bg-[#fff6e8] px-3 py-2 text-xs text-[#8f692b]">
                  <CircleAlert size={14} /> Basic formatting used — local AI model unavailable.
                </div>
              )}
              {processingResult?.aiProcessed && (
                <div role="status" className="mt-3 flex items-center gap-2 rounded-lg bg-mint px-3 py-2 text-xs text-forest">
                  <Sparkles size={14} /> Structured with local AI · {processingResult.provider}
                </div>
              )}
              <button
                type="button"
                disabled={!contentText || processing}
                onClick={() => void structureNotes()}
                className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-ink px-4 text-xs font-bold text-white transition hover:bg-[#304240] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {processing ? <LoaderCircle size={15} className="animate-spin" /> : <Sparkles size={15} />}
                {processing ? "Structuring notes..." : "Structure & Polish"}
              </button>
            </div>
          </details>

          {error && (
            <div role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800">
              <CircleAlert className="mt-0.5 shrink-0" size={16} />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0ed] pt-5">
            <p className="text-xs text-muted">Only the note you save is kept in your notebook.</p>
            <div className="flex items-center gap-2">
              <button onClick={closeEditor} className="min-h-10 rounded-xl px-4 text-xs font-semibold text-muted hover:bg-paper">Cancel</button>
              <button
                disabled={!validContent || !isDirty || saving}
                onClick={() => void saveNote()}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-forest px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#154e45] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
                {saving ? "Saving..." : isEditingSavedNote ? "Save changes" : "Save note"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
