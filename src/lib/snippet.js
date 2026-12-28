// Finds the lines of a code block in the real file.
// Used by the page (to show the code) and by scripts/check.mjs (to find outdated explanations).

const indentOf = line => line.length - line.trimStart().length;

/**
 * block.start: text of the first line. Without it, the block is the whole file.
 * block.end:   text of the last line. Without it, the block stops at the closing brace of the first line.
 * block.notes: [[text of a line, explanation], ...] in the order of the file.
 */
export function resolveBlock(lines, block) {
  let from = 0;
  let to = lines.length - 1;

  if (block.start) {
    from = lines.findIndex(line => line.includes(block.start));
    if (from < 0) throw new Error(`start not found: "${block.start}"`);
    to = block.end
      ? lines.findIndex((line, i) => i >= from && line.includes(block.end))
      : lines.findIndex((line, i) => i > from && /^\s*[}\]]/.test(line) && indentOf(line) === indentOf(lines[from]));
    if (to < 0) throw new Error(`end not found for: "${block.start}"`);
  }

  let search = from;
  const notes = (block.notes ?? []).map(([anchor, text]) => {
    const line = lines.findIndex((l, i) => i >= search && i <= to && l.includes(anchor));
    if (line < 0) throw new Error(`note not found (or not in order): "${anchor}"`);
    search = line + 1;
    return { line, text };
  });
  return { from, to, notes };
}
