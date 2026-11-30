import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NoteEditor from "./NoteEditor";
import { notebookApi } from "../api/notebook";
import type { Note, NoteRequest, ProcessedNote } from "../types";

vi.mock("../api/notebook", () => ({
  notebookApi: {
    processNote: vi.fn(),
    createNote: vi.fn(),
    getNote: vi.fn(),
    updateNote: vi.fn(),
  },
}));

const processed: ProcessedNote = {
  titleSuggestion: "Database notes",
  structuredBlocks: [
    { type: "QUESTION", text: "What is a database?" },
    { type: "DEFINITION", text: "A database stores related information." },
  ],
  provider: "deterministic-fallback",
  aiProcessed: false,
  fallback: true,
  fallbackReason: "OLLAMA_DISABLED",
};

const savedNote: Note = {
  id: "note-1",
  chapterId: "chapter-1",
  title: "Database notes",
  structuredContent: processed.structuredBlocks,
  plainText: "What is a database? A database stores related information.",
  createdAt: "2025-01-01T00:00:00Z",
  updatedAt: "2025-01-01T00:00:00Z",
};

describe("NoteEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("focuses a normal text editor for Wispr Flow without claiming to start recording", async () => {
    const user = userEvent.setup();
    render(
      <NoteEditor
        chapterId="chapter-1"
        chapterTitle="Databases"
        noteId="new"
        onClose={vi.fn()}
        onSaved={vi.fn()}
        onCreated={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: /dictate with wispr/i }));

    expect(screen.getByRole("textbox", { name: "Raw dictated note text" })).toHaveFocus();
    expect(screen.getByText(/Press your configured Wispr Flow shortcut/i)).toBeInTheDocument();
    expect(screen.queryByText(/recording started/i)).not.toBeInTheDocument();
  });

  it("closes an untouched draft without a discard confirmation", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(
      <NoteEditor
        chapterId="chapter-1"
        chapterTitle="Databases"
        noteId="new"
        onClose={onClose}
        onSaved={vi.fn()}
        onCreated={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(confirm).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();
    confirm.mockRestore();
  });

  it("processes raw text, indicates fallback, and saves only finalized editable blocks", async () => {
    const user = userEvent.setup();
    vi.mocked(notebookApi.processNote).mockResolvedValue(processed);
    vi.mocked(notebookApi.createNote).mockResolvedValue(savedNote);
    render(
      <NoteEditor
        chapterId="chapter-1"
        chapterTitle="Databases"
        noteId="new"
        onClose={vi.fn()}
        onSaved={vi.fn()}
        onCreated={vi.fn()}
      />,
    );

    await user.type(
      screen.getByRole("textbox", { name: "Raw dictated note text" }),
      "what is database it stores information",
    );
    await user.click(screen.getByRole("button", { name: "Structure & Polish" }));

    expect(await screen.findByText("Basic formatting used — local AI model unavailable.")).toBeInTheDocument();
    expect(notebookApi.processNote).toHaveBeenCalledWith(
      "what is database it stores information",
      "Databases",
    );

    await user.clear(screen.getByLabelText("Note title"));
    await user.type(screen.getByLabelText("Note title"), "Database notes");
    await user.clear(screen.getByRole("textbox", { name: "Block 2 text" }));
    await user.type(screen.getByRole("textbox", { name: "Block 2 text" }), "Reviewed definition.");
    await user.click(screen.getByRole("button", { name: "Save finalized note" }));

    await waitFor(() => expect(notebookApi.createNote).toHaveBeenCalled());
    const payload = vi.mocked(notebookApi.createNote).mock.calls[0][1] as NoteRequest;
    expect(notebookApi.createNote).toHaveBeenCalledWith("chapter-1", {
      title: "Database notes",
      structuredContent: [
        { type: "QUESTION", text: "What is a database?", headingLevel: undefined, emphasized: false },
        { type: "DEFINITION", text: "Reviewed definition.", headingLevel: undefined, emphasized: false },
      ],
    });
    expect(JSON.stringify(payload)).not.toContain("what is database it stores information");
  });
});
