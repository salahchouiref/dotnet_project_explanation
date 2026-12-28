// Shows `code`, **bold**, *italic* and [links](url) of a text.
const PATTERN = /(`[^`]+`|\*\*.+?\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)]+\))/g;

export default function RichText({ children }) {
  return children.split(PATTERN).map((part, i) => {
    if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**')) return <strong key={i}><RichText>{part.slice(2, -2)}</RichText></strong>;
    if (/^\*[^*\s].*\*$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) return <a key={i} href={link[2]}>{link[1]}</a>;
    return part;
  });
}
