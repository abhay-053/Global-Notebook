import { Fragment, type ReactNode } from "react";
import type { NoteBlock } from "../types";
import { inlineMarkdownParts } from "../notes/noteDocument";

function InlineContent({ text, emphasized = false }: { text: string; emphasized?: boolean }) {
  const parts = inlineMarkdownParts(text);
  return (
    <>
      {parts.map((part, index) => {
        let content: ReactNode = part.text;
        if (part.italic) content = <em>{content}</em>;
        if (part.bold || emphasized) content = <strong>{content}</strong>;
        return <Fragment key={`${index}-${part.text}`}>{content}</Fragment>;
      })}
    </>
  );
}

function isOrderedBullet(text: string): boolean {
  return /^\d+[.)]\s+/.test(text);
}

function bulletText(text: string): string {
  return text.replace(/^\d+[.)]\s+/, "");
}

export default function NoteDocument({ blocks }: { blocks: NoteBlock[] }) {
  const content: ReactNode[] = [];

  for (let index = 0; index < blocks.length;) {
    const block = blocks[index];
    if (block.type === "BULLET") {
      const ordered = isOrderedBullet(block.text);
      const items: NoteBlock[] = [];
      while (
        index < blocks.length
        && blocks[index].type === "BULLET"
        && isOrderedBullet(blocks[index].text) === ordered
      ) {
        items.push(blocks[index]);
        index += 1;
      }
      const List = ordered ? "ol" : "ul";
      content.push(
        <List key={`list-${index}`} className={ordered ? "note-list note-list-ordered" : "note-list"}>
          {items.map((item, itemIndex) => (
            <li key={`${itemIndex}-${item.text}`}>
              <InlineContent text={ordered ? bulletText(item.text) : item.text} emphasized={item.emphasized} />
            </li>
          ))}
        </List>,
      );
      continue;
    }

    if (block.type === "HEADING") {
      const Heading = (block.headingLevel ?? 2) <= 1 ? "h2" : "h3";
      content.push(
        <Heading key={`heading-${index}`} className="note-document-heading">
          <InlineContent text={block.text} emphasized={block.emphasized} />
        </Heading>,
      );
    } else if (block.type === "QUESTION") {
      content.push(
        <h2 key={`question-${index}`} className="note-document-question">
          <InlineContent text={block.text} emphasized={block.emphasized} />
        </h2>,
      );
    } else if (block.type === "EXAMPLE") {
      content.push(
        <aside key={`example-${index}`} className="note-example">
          <span className="note-example-label">Example</span>
          <p><InlineContent text={block.text} emphasized={block.emphasized} /></p>
        </aside>,
      );
    } else if (block.type === "IMPORTANT") {
      content.push(
        <p key={`important-${index}`} className="note-important">
          <InlineContent text={block.text} emphasized={block.emphasized} />
        </p>,
      );
    } else if (block.type === "DEFINITION") {
      content.push(
        <p key={`definition-${index}`} className="note-definition">
          <InlineContent text={block.text} emphasized={block.emphasized} />
        </p>,
      );
    } else {
      content.push(
        <p key={`paragraph-${index}`} className="note-document-paragraph">
          <InlineContent text={block.text} emphasized={block.emphasized} />
        </p>,
      );
    }

    index += 1;
  }

  return <div className="note-document-content">{content}</div>;
}
