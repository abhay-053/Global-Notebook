import { Extension, type JSONContent } from "@tiptap/core";
import type { NoteBlock, NoteBlockType } from "../types";
import { NOTE_BLOCK_TYPES } from "../types";

type InlinePart = {
  text: string;
  bold: boolean;
  italic: boolean;
};

const EMPTY_DOCUMENT: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

function unescapeMarkdown(text: string): string {
  return text.replace(/\\([\\*_])/g, "$1");
}

function parseInlineMarkdown(
  text: string,
  inheritedBold = false,
  inheritedItalic = false,
): InlinePart[] {
  const parts: InlinePart[] = [];
  const delimiters = /(?<!\\)(\*\*|__|\*|_)([\s\S]+?)\1/g;
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = delimiters.exec(text)) !== null) {
    if (match.index > cursor) {
      parts.push({
        text: unescapeMarkdown(text.slice(cursor, match.index)),
        bold: inheritedBold,
        italic: inheritedItalic,
      });
    }

    const bold = match[1] === "**" || match[1] === "__";
    parts.push(...parseInlineMarkdown(
      match[2],
      inheritedBold || bold,
      inheritedItalic || !bold,
    ));
    cursor = match.index + match[0].length;
  }

  if (cursor < text.length) {
    parts.push({
      text: unescapeMarkdown(text.slice(cursor)),
      bold: inheritedBold,
      italic: inheritedItalic,
    });
  }

  return parts.filter((part) => part.text.length > 0);
}

function escapeMarkdown(text: string): string {
  return text.replace(/([\\*_])/g, "\\$1");
}

function inlineMarkdownToJson(text: string, emphasized = false): JSONContent[] {
  return parseInlineMarkdown(text, emphasized).map(({ text: part, bold, italic }) => ({
    type: "text",
    text: part,
    ...(bold || italic
      ? {
          marks: [
            ...(bold ? [{ type: "bold" }] : []),
            ...(italic ? [{ type: "italic" }] : []),
          ],
        }
      : {}),
  }));
}

function inlineJsonToMarkdown(nodes: JSONContent[] = []): string {
  return nodes.map((node) => {
    if (node.type === "hardBreak") return "\n";
    if (node.type !== "text" || node.text === undefined) {
      return inlineJsonToMarkdown(node.content);
    }

    const text = escapeMarkdown(node.text);
    const bold = node.marks?.some((mark) => mark.type === "bold") ?? false;
    const italic = node.marks?.some((mark) => mark.type === "italic") ?? false;
    if (bold && italic) return `**_${text}_**`;
    if (bold) return `**${text}**`;
    if (italic) return `*${text}*`;
    return text;
  }).join("");
}

function orderedPrefix(text: string): { start: number; text: string } | null {
  const match = text.match(/^(\d+)[.)]\s+(.*)$/s);
  return match ? { start: Number(match[1]), text: match[2] } : null;
}

function blockToInline(block: NoteBlock): JSONContent[] {
  return inlineMarkdownToJson(block.text);
}

export function blocksToDocument(blocks: NoteBlock[]): JSONContent {
  const content: JSONContent[] = [];
  let list: JSONContent | null = null;
  let listKind: "bulletList" | "orderedList" | null = null;

  const flushList = () => {
    if (list) content.push(list);
    list = null;
    listKind = null;
  };

  for (const block of blocks) {
    if (block.type === "BULLET") {
      const numbered = orderedPrefix(block.text);
      const nextKind = numbered ? "orderedList" : "bulletList";
      if (listKind !== nextKind) flushList();
      if (!list) {
        listKind = nextKind;
        list = {
          type: nextKind,
          ...(numbered ? { attrs: { start: numbered.start } } : {}),
          content: [],
        };
      }
      list.content?.push({
        type: "listItem",
        content: [{
          type: "paragraph",
          attrs: { noteType: "PARAGRAPH", emphasized: Boolean(block.emphasized) },
          content: inlineMarkdownToJson(numbered?.text ?? block.text),
        }],
      });
      continue;
    }

    flushList();
    if (block.type === "HEADING" || block.type === "QUESTION") {
      content.push({
        type: "heading",
        attrs: {
          level: block.type === "QUESTION" ? 2 : Math.max(1, Math.min(3, block.headingLevel ?? 2)),
          noteType: block.type,
          emphasized: Boolean(block.emphasized),
        },
        content: blockToInline(block),
      });
    } else {
      content.push({
        type: "paragraph",
        attrs: { noteType: block.type, emphasized: Boolean(block.emphasized) },
        content: blockToInline(block),
      });
    }
  }

  flushList();
  return { type: "doc", content: content.length > 0 ? content : EMPTY_DOCUMENT.content };
}

function readInlineNodes(nodes: JSONContent[] = []): string {
  return inlineJsonToMarkdown(nodes);
}

function validNoteType(value: unknown): value is NoteBlockType {
  return typeof value === "string" && NOTE_BLOCK_TYPES.includes(value as NoteBlockType);
}

function paragraphBlock(node: JSONContent): NoteBlock | null {
  const text = readInlineNodes(node.content);
  if (!text.trim()) return null;

  const noteType = validNoteType(node.attrs?.noteType) ? node.attrs.noteType : null;
  const type: NoteBlockType = node.type === "heading"
    ? noteType === "QUESTION" ? "QUESTION" : "HEADING"
    : noteType && ["DEFINITION", "EXAMPLE", "IMPORTANT", "PARAGRAPH"].includes(noteType)
      ? noteType
      : "PARAGRAPH";

  return {
    type,
    text,
    ...(type === "HEADING" ? { headingLevel: Number(node.attrs?.level ?? 2) } : {}),
    ...(node.attrs?.emphasized ? { emphasized: true } : {}),
  };
}

function listItemText(item: JSONContent): string {
  return item.content?.map((node) => readInlineNodes(node.content)).join("\n") ?? "";
}

export function documentToBlocks(document: JSONContent): NoteBlock[] {
  const blocks: NoteBlock[] = [];

  for (const node of document.content ?? []) {
    if (node.type === "bulletList" || node.type === "orderedList") {
      let number = Number(node.attrs?.start ?? 1);
      for (const item of node.content ?? []) {
        if (item.type !== "listItem") continue;
        const text = listItemText(item).trim();
        const firstParagraph = item.content?.find((child) => child.type === "paragraph");
        if (text) {
          blocks.push({
            type: "BULLET",
            text: node.type === "orderedList" ? `${number}. ${text}` : text,
            ...(firstParagraph?.attrs?.emphasized ? { emphasized: true } : {}),
          });
        }
        number += 1;
      }
      continue;
    }

    if (node.type === "blockquote") {
      for (const child of node.content ?? []) {
        const block = paragraphBlock(child);
        if (block) blocks.push({ ...block, type: "PARAGRAPH" });
      }
      continue;
    }

    if (["paragraph", "heading", "codeBlock"].includes(node.type ?? "")) {
      const block = paragraphBlock(node);
      if (block) blocks.push(block);
    }
  }

  return blocks;
}

export const noteMetadata = Extension.create({
  name: "noteMetadata",

  addGlobalAttributes() {
    return [{
      types: ["paragraph", "heading"],
      attributes: {
        noteType: {
          default: null,
          parseHTML: (element) => element.getAttribute("data-note-type"),
          renderHTML: (attributes) => attributes.noteType
            ? { "data-note-type": attributes.noteType }
            : {},
        },
        emphasized: {
          default: false,
          parseHTML: (element) => element.getAttribute("data-emphasized") === "true",
          renderHTML: (attributes) => attributes.emphasized
            ? { "data-emphasized": "true" }
            : {},
        },
      },
    }];
  },
});

export function inlineMarkdownParts(text: string): InlinePart[] {
  return parseInlineMarkdown(text);
}
