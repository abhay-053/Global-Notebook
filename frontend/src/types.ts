export type NoteBlockType =
  | "HEADING"
  | "QUESTION"
  | "DEFINITION"
  | "PARAGRAPH"
  | "BULLET"
  | "EXAMPLE"
  | "IMPORTANT";

export interface Subject {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Chapter {
  id: string;
  subjectId: string;
  title: string;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface NoteBlock {
  id?: string;
  position?: number;
  type: NoteBlockType;
  text: string;
  headingLevel?: number | null;
  emphasized?: boolean;
}

export interface Note {
  id: string;
  chapterId: string;
  title: string;
  structuredContent: NoteBlock[];
  plainText: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProcessedNote {
  titleSuggestion: string | null;
  structuredBlocks: NoteBlock[];
  provider: string;
  aiProcessed: boolean;
  fallback: boolean;
  fallbackReason: string | null;
}

export interface NoteRequest {
  title: string;
  structuredContent: Omit<NoteBlock, "id" | "position">[];
}

export interface ProcessingOptions {
  preserveParagraphBreaks?: boolean;
  suggestTitle?: boolean;
}

export const NOTE_BLOCK_TYPES: NoteBlockType[] = [
  "HEADING",
  "QUESTION",
  "DEFINITION",
  "PARAGRAPH",
  "BULLET",
  "EXAMPLE",
  "IMPORTANT",
];
