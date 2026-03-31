import { type Status } from "@/data/types";

const COIN_MAP: Record<string, string> = {
  "&cp&": "⊕",
  "&cg&": "●",
  "&bc&": "○",
  "&fc&": "◉",
  "&+1cp&": "+1⊕", "&+2cp&": "+2⊕", "&+3cp&": "+3⊕",
  "&+1cg&": "+1●", "&+2cg&": "+2●", "&+3cg&": "+3●",
  "&+1fc&": "+1◉", "&+2fc&": "+2◉",
  "&+bc&": "+○",
  "&bc& +": "+○",
};

function replaceCoinTokens(text: string): string {
  let out = text;
  for (const [token, repl] of Object.entries(COIN_MAP)) {
    out = out.replaceAll(token, repl);
  }
  return out;
}

export interface ParsedSegment {
  type: "text" | "status" | "timing";
  text: string;
  statusId?: string;
}

/**
 * Parse a grade description into segments for rendering.
 * Returns [segments, Set of statusIds referenced]
 */
export function parseDescription(
  raw: string,
  statusMap: Map<string, Status>
): [ParsedSegment[], Set<string>] {
  if (!raw) return [[], new Set()];

  const referencedIds = new Set<string>();

  // Pre-process: replace <br><br> and <br> markers
  let text = raw
    .replace(/<br><br>/gi, "\n\n")
    .replace(/<br>/gi, "\n");

  // Replace coin tokens
  text = replaceCoinTokens(text);

  // We'll parse in order:
  // 1. $[...text...]$ → timing badge
  // 2. #statusId{optionalDisplay}# → status underline
  // 3. Everything else → plain text

  const segments: ParsedSegment[] = [];

  // Combined regex to match timing tags or status refs
  const tokenRegex = /\$\[([^\]]+)\]\$|#([^#{}\n]+)(?:\{[^}]*\})?#/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    const before = text.slice(lastIndex, match.index);
    if (before) segments.push({ type: "text", text: before });

    if (match[1] !== undefined) {
      // Timing badge $[...]$
      segments.push({ type: "timing", text: match[1] });
    } else if (match[2] !== undefined) {
      // Status ref #statusId{...}# or #statusId#
      const rawId = match[2].trim();
      // Try to find in status map (case sensitive first, then case insensitive)
      const status = statusMap.get(rawId);
      if (status) {
        referencedIds.add(rawId);
        segments.push({ type: "status", text: status.nameEN, statusId: rawId });
      } else {
        // Not found — just render the id as underlined text
        segments.push({ type: "status", text: rawId, statusId: rawId });
      }
    }

    lastIndex = match.index + match[0].length;
  }

  const tail = text.slice(lastIndex);
  if (tail) segments.push({ type: "text", text: tail });

  return [segments, referencedIds];
}

/** Render parsed segments as React nodes */
export function renderSegments(segments: ParsedSegment[]): React.ReactNode[] {
  return segments.map((seg, i) => {
    if (seg.type === "timing") {
      return (
        <span
          key={i}
          className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-primary/20 text-primary border border-primary/30 mx-0.5 align-middle"
        >
          {seg.text}
        </span>
      );
    }
    if (seg.type === "status") {
      return (
        <span
          key={i}
          className="underline decoration-dotted underline-offset-2 text-amber-300 font-medium cursor-help"
          title={seg.statusId}
        >
          {seg.text}
        </span>
      );
    }
    // plain text — handle newlines
    return (
      <span key={i}>
        {seg.text.split("\n").map((line, li, arr) => (
          <span key={li}>
            {line}
            {li < arr.length - 1 && <br />}
          </span>
        ))}
      </span>
    );
  });
}

/** Extract status IDs referenced by a description string */
export function extractStatusIds(raw: string): string[] {
  if (!raw) return [];
  const ids: string[] = [];
  const re = /#([^#{}\n]+)(?:\{[^}]*\})?#/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const id = m[1].trim();
    if (!ids.includes(id)) ids.push(id);
  }
  return ids;
}

/** Extract fuse gift IDs from obtainEN string */
export function parseFuseRecipe(obtainEN: string): string[] {
  if (!obtainEN || !obtainEN.startsWith("Fuse")) return [];
  const re = /#(gift_\d+)#/g;
  const ids: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(obtainEN)) !== null) {
    ids.push(m[1]);
  }
  return ids;
}
