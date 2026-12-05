import { parseBody } from "../body";

/** Renders editor-written plain text (see body.ts). No HTML is ever injected. */
export function RichText({ text }: { text: string }) {
  return (
    <div className="space-y-4 leading-relaxed">
      {parseBody(text).map((block, i) =>
        block.type === "heading" ? (
          <h2 key={i} className="pt-2 font-heading text-xl">
            {block.text}
          </h2>
        ) : block.type === "list" ? (
          <ul key={i} className="list-disc space-y-1.5 pl-5">
            {block.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{block.text}</p>
        ),
      )}
    </div>
  );
}
