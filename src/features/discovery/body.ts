/**
 * Article bodies are stored as plain text so editors can't inject markup:
 * blank lines separate paragraphs, "## " starts a heading and "- " a bullet.
 */
export type BodyBlock =
  { type: "heading"; text: string } | { type: "paragraph"; text: string } | { type: "list"; items: string[] };

export function parseBody(body: string): BodyBlock[] {
  const blocks: BodyBlock[] = [];
  for (const chunk of body.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    const lines = chunk
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    let paragraph: string[] = [];
    let list: string[] | null = null;
    const flush = () => {
      if (paragraph.length) blocks.push({ type: "paragraph", text: paragraph.join(" ") });
      if (list?.length) blocks.push({ type: "list", items: list });
      paragraph = [];
      list = null;
    };
    for (const line of lines) {
      if (/^#{1,3}\s+/.test(line)) {
        flush();
        blocks.push({ type: "heading", text: line.replace(/^#{1,3}\s+/, "") });
      } else if (/^[-*•]\s+/.test(line)) {
        if (paragraph.length) {
          blocks.push({ type: "paragraph", text: paragraph.join(" ") });
          paragraph = [];
        }
        list ??= [];
        list.push(line.replace(/^[-*•]\s+/, ""));
      } else {
        if (list) {
          blocks.push({ type: "list", items: list });
          list = null;
        }
        paragraph.push(line);
      }
    }
    flush();
  }
  return blocks;
}
