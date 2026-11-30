import { describe, expect, it } from "vitest";
import { blocksToDocument, documentToBlocks } from "./noteDocument";
import type { NoteBlock } from "../types";

describe("note document adapter", () => {
  it("preserves semantic note blocks, heading levels, emphasis, and ordered list positions", () => {
    const blocks: NoteBlock[] = [
      { type: "HEADING", text: "Database basics", headingLevel: 1 },
      { type: "QUESTION", text: "What is a database?" },
      { type: "DEFINITION", text: "An organized collection of information." },
      { type: "PARAGRAPH", text: "It stores data for later use." },
      { type: "BULLET", text: "3. First item" },
      { type: "BULLET", text: "4. Second item", emphasized: true },
      { type: "EXAMPLE", text: "A library catalogue." },
      { type: "IMPORTANT", text: "Remember the key term.", emphasized: true },
    ];

    expect(documentToBlocks(blocksToDocument(blocks))).toEqual(blocks);
  });

  it("keeps inline emphasis editable and serializes bold and italic text", () => {
    const blocks: NoteBlock[] = [
      { type: "PARAGRAPH", text: "A **relational** model uses *tables*." },
    ];

    expect(documentToBlocks(blocksToDocument(blocks))).toEqual(blocks);
  });

  it("returns an editable empty paragraph for notes without blocks", () => {
    expect(blocksToDocument([])).toEqual({
      type: "doc",
      content: [{ type: "paragraph" }],
    });
  });

  it("preserves text pasted as a code block when converting to stored note blocks", () => {
    expect(documentToBlocks({
      type: "doc",
      content: [{
        type: "codeBlock",
        content: [{ type: "text", text: "SELECT * FROM students;" }],
      }],
    })).toEqual([{
      type: "PARAGRAPH",
      text: "SELECT \\* FROM students;",
    }]);
  });
});
