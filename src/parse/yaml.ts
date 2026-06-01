/**
 * A small, dependency-free YAML parser covering the subset used by OpenAPI
 * documents: nested block mappings and sequences, scalars (plain/quoted),
 * booleans/numbers/null, comments, blank lines, and basic block scalars
 * (`|` and `>`). It is intentionally not a full YAML 1.2 implementation —
 * flow collections (`{a: 1}`, `[1, 2]`) are also supported for convenience.
 *
 * Throws a descriptive Error on malformed indentation.
 */

export type YamlValue =
  | string
  | number
  | boolean
  | null
  | YamlValue[]
  | { [key: string]: YamlValue };

interface Line {
  indent: number;
  content: string;
  raw: string;
  number: number;
}

function tokenizeLines(input: string): Line[] {
  const out: Line[] = [];
  const rawLines = input.split(/\r?\n/);
  rawLines.forEach((raw, i) => {
    // Strip comments that aren't inside quotes.
    const stripped = stripComment(raw);
    if (stripped.trim() === "") return;
    const indent = stripped.length - stripped.trimStart().length;
    out.push({ indent, content: stripped.trim(), raw, number: i + 1 });
  });
  return out;
}

function stripComment(line: string): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'" && !inDouble) inSingle = !inSingle;
    else if (c === '"' && !inSingle) inDouble = !inDouble;
    else if (c === "#" && !inSingle && !inDouble) {
      // A comment needs whitespace before it (or start of line).
      if (i === 0 || /\s/.test(line[i - 1] ?? "")) return line.slice(0, i);
    }
  }
  return line;
}

export function parseYaml(input: string): YamlValue {
  const lines = tokenizeLines(stripDocMarkers(input));
  if (lines.length === 0) return null;
  const [value] = parseBlock(lines, 0, lines[0]!.indent);
  return value;
}

function stripDocMarkers(input: string): string {
  return input.replace(/^%.*$/gm, "").replace(/^---\s*$/gm, "").replace(/^\.\.\.\s*$/gm, "");
}

/** Parse a block at a given indent level starting at index `start`. */
function parseBlock(lines: Line[], start: number, indent: number): [YamlValue, number] {
  const first = lines[start]!;
  if (first.content.startsWith("- ")) {
    return parseSequence(lines, start, indent);
  }
  return parseMapping(lines, start, indent);
}

function parseSequence(lines: Line[], start: number, indent: number): [YamlValue[], number] {
  const items: YamlValue[] = [];
  let i = start;
  while (i < lines.length) {
    const line = lines[i]!;
    if (line.indent < indent) break;
    if (line.indent > indent) {
      throw new Error(`unexpected indentation at line ${line.number}`);
    }
    if (!line.content.startsWith("-")) break;

    const afterDash = line.content.slice(1).trim();
    if (afterDash === "") {
      // Nested block on following lines.
      const next = lines[i + 1];
      if (next && next.indent > indent) {
        const [val, consumed] = parseBlock(lines, i + 1, next.indent);
        items.push(val);
        i = consumed;
      } else {
        items.push(null);
        i++;
      }
    } else if (isKeyValue(afterDash)) {
      // "- key: value" — an inline mapping that may continue on deeper lines.
      const syntheticIndent = line.indent + 2;
      const synthetic: Line[] = [
        { ...line, content: afterDash, indent: syntheticIndent },
        ...lines.slice(i + 1),
      ];
      const [val, consumed] = parseMapping(synthetic, 0, syntheticIndent);
      items.push(val);
      i = i + 1 + (consumed - 1);
    } else {
      items.push(parseScalar(afterDash));
      i++;
    }
  }
  return [items, i];
}

function parseMapping(lines: Line[], start: number, indent: number): [YamlValue, number] {
  const map: { [key: string]: YamlValue } = {};
  let i = start;
  while (i < lines.length) {
    const line = lines[i]!;
    if (line.indent < indent) break;
    if (line.indent > indent) {
      throw new Error(`unexpected indentation at line ${line.number}`);
    }
    if (line.content.startsWith("- ")) break;

    const { key, rest } = splitKey(line.content, line.number);
    if (rest === "") {
      // Value is a nested block, a block scalar, or empty.
      const next = lines[i + 1];
      if (next && next.indent > indent) {
        const [val, consumed] = parseBlock(lines, i + 1, next.indent);
        map[key] = val;
        i = consumed;
      } else {
        map[key] = null;
        i++;
      }
    } else if (rest === "|" || rest === ">" || rest === "|-" || rest === ">-") {
      const [text, consumed] = parseBlockScalar(lines, i + 1, indent, rest);
      map[key] = text;
      i = consumed;
    } else {
      map[key] = parseScalar(rest);
      i++;
    }
  }
  return [map, i];
}

function parseBlockScalar(
  lines: Line[],
  start: number,
  parentIndent: number,
  style: string,
): [string, number] {
  const collected: string[] = [];
  let i = start;
  let blockIndent = -1;
  while (i < lines.length) {
    const line = lines[i]!;
    if (line.indent <= parentIndent) break;
    if (blockIndent === -1) blockIndent = line.indent;
    collected.push(line.raw.slice(blockIndent));
    i++;
  }
  const joiner = style.startsWith(">") ? " " : "\n";
  let text = collected.join(joiner);
  if (style.endsWith("-")) text = text.replace(/\s+$/, "");
  return [text, i];
}

function isKeyValue(s: string): boolean {
  try {
    splitKey(s, 0);
    return true;
  } catch {
    return false;
  }
}

function splitKey(content: string, lineNo: number): { key: string; rest: string } {
  // Handle quoted keys.
  if (content.startsWith('"') || content.startsWith("'")) {
    const quote = content[0]!;
    let i = 1;
    let key = "";
    while (i < content.length && content[i] !== quote) {
      key += content[i];
      i++;
    }
    const after = content.slice(i + 1).trim();
    if (!after.startsWith(":")) throw new Error(`expected ':' after key at line ${lineNo}`);
    return { key, rest: after.slice(1).trim() };
  }
  const idx = findColon(content);
  if (idx === -1) throw new Error(`expected 'key: value' at line ${lineNo}: "${content}"`);
  return { key: content.slice(0, idx).trim(), rest: content.slice(idx + 1).trim() };
}

/** Find the colon that separates key from value (first ': ' or trailing ':'). */
function findColon(s: string): number {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "'" && !inDouble) inSingle = !inSingle;
    else if (c === '"' && !inSingle) inDouble = !inDouble;
    else if (c === ":" && !inSingle && !inDouble) {
      const next = s[i + 1];
      if (next === undefined || next === " " || next === "\t") return i;
    }
  }
  return -1;
}

export function parseScalar(raw: string): YamlValue {
  const s = raw.trim();
  if (s === "") return null;

  // Flow collections.
  if (s.startsWith("[") && s.endsWith("]")) return parseFlowSeq(s);
  if (s.startsWith("{") && s.endsWith("}")) return parseFlowMap(s);

  // Quoted strings.
  if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
    return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, "\n").replace(/\\t/g, "\t");
  }
  if (s.startsWith("'") && s.endsWith("'") && s.length >= 2) {
    return s.slice(1, -1).replace(/''/g, "'");
  }

  // Keywords.
  if (s === "true" || s === "True") return true;
  if (s === "false" || s === "False") return false;
  if (s === "null" || s === "~" || s === "Null") return null;

  // Numbers.
  if (/^[+-]?\d+$/.test(s)) return parseInt(s, 10);
  if (/^[+-]?(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?$/.test(s)) return Number(s);

  return s;
}

function parseFlowSeq(s: string): YamlValue[] {
  const inner = s.slice(1, -1).trim();
  if (inner === "") return [];
  return splitFlow(inner).map((part) => parseScalar(part.trim()));
}

function parseFlowMap(s: string): { [key: string]: YamlValue } {
  const inner = s.slice(1, -1).trim();
  const map: { [key: string]: YamlValue } = {};
  if (inner === "") return map;
  for (const part of splitFlow(inner)) {
    const idx = findColon(part);
    if (idx === -1) continue;
    const key = parseScalar(part.slice(0, idx).trim());
    map[String(key)] = parseScalar(part.slice(idx + 1).trim());
  }
  return map;
}

/** Split a flow collection body on commas not inside nested brackets/quotes. */
function splitFlow(s: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let current = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (c === "'" && !inDouble) inSingle = !inSingle;
    else if (c === '"' && !inSingle) inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (c === "[" || c === "{") depth++;
      else if (c === "]" || c === "}") depth--;
      else if (c === "," && depth === 0) {
        parts.push(current);
        current = "";
        continue;
      }
    }
    current += c;
  }
  if (current.trim() !== "") parts.push(current);
  return parts;
}
