import { parseRichText, type Block, type Inline } from "@shared/rich-text";

function Inlines({ inlines }: { inlines: Inline[] }) {
  return (
    <>
      {inlines.map((part, i) =>
        part.bold ? <strong key={i}>{part.text}</strong> : <span key={i}>{part.text}</span>,
      )}
    </>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "h2":
      return (
        <h2>
          <Inlines inlines={block.inlines} />
        </h2>
      );
    case "h3":
      return (
        <h3>
          <Inlines inlines={block.inlines} />
        </h3>
      );
    case "quote":
      return (
        <blockquote>
          <Inlines inlines={block.inlines} />
        </blockquote>
      );
    case "ul":
      return (
        <ul>
          {block.items.map((item, i) => (
            <li key={i}>
              <Inlines inlines={item} />
            </li>
          ))}
        </ul>
      );
    case "p":
      return (
        <p>
          <Inlines inlines={block.inlines} />
        </p>
      );
  }
}

/** 作品解說：後台即時預覽與公開頁共用同一個解析器，所見即所得。 */
export function RichText({ source, className }: { source?: string | null; className?: string }) {
  const blocks = parseRichText(source);
  if (!blocks.length) return null;
  return (
    <div className={className ?? "prose-gallery"}>
      {blocks.map((block, i) => (
        <BlockView key={i} block={block} />
      ))}
    </div>
  );
}
