import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import endpoints from '../data/api.json';
import { explainFile } from '../data/explanations.js';
import files from '../data/files.json';
import { lessons } from '../lessons/index.js';

const plain = text => text.replace(/[`*]|\]\([^)]*\)|\[/g, '');

// Everything that can be found: titles first, then the texts
const entries = [
  ...lessons.map(l => ({ kind: 'Lesson', title: l.title, text: l.goal, to: `/lesson/${l.id}` })),
  ...lessons.flatMap(l => l.questions.map(([q, a]) => ({ kind: 'Question', title: q, text: a, to: `/lesson/${l.id}` }))),
  ...files.map(f => ({ kind: 'File', title: f.path.split('/').pop(), text: explainFile(f.path) ?? f.path, to: `/code/${f.path}` })),
  ...endpoints.map(e => ({ kind: 'Endpoint', title: `${e.method} ${e.path}`, text: e.summary, to: `/api?q=${encodeURIComponent(e.path)}` })),
  ...lessons.flatMap(l => l.blocks.flatMap(b => [b.text, ...(b.items ?? []).flat(), ...(b.rows ?? []).map(row => row.join(': ')), ...(b.notes ?? []).map(n => n[1])])
    .filter(Boolean).map(text => ({ kind: 'In a lesson', title: l.title, text: plain(text), to: `/lesson/${l.id}` })))
];

export default function Search({ onClose }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const dialog = useRef(null);
  const navigate = useNavigate();

  useEffect(() => { dialog.current.showModal(); }, []);

  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return entries.filter(e => e.kind === 'Lesson');
    const all = text => words.every(word => text.toLowerCase().includes(word));
    return [...entries.filter(e => all(e.title)), ...entries.filter(e => !all(e.title) && all(`${e.title} ${e.text}`))].slice(0, 30);
  }, [query]);

  function open(entry) {
    navigate(entry.to);
    onClose();
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowDown') { event.preventDefault(); setSelected(Math.min(selected + 1, results.length - 1)); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setSelected(Math.max(selected - 1, 0)); }
    if (event.key === 'Enter' && results[selected]) { event.preventDefault(); open(results[selected]); }
  }

  return (
    <dialog className="search" ref={dialog} onClose={onClose} onClick={event => event.target === dialog.current && onClose()} aria-label="Search">
      <input type="search" autoFocus placeholder="Search a lesson, a file, a word…" aria-label="Search" value={query}
        onChange={event => { setQuery(event.target.value); setSelected(0); }} onKeyDown={onKeyDown} />
      <ul>
        {results.map((entry, i) => (
          <li key={i}>
            <button className={i === selected ? 'selected' : ''} onClick={() => open(entry)}
              ref={element => { if (i === selected) element?.scrollIntoView({ block: 'nearest' }); }}>
              <span className="kind">{entry.kind}</span>
              <strong>{entry.title}</strong>
              <span className="extract">{entry.text}</span>
            </button>
          </li>
        ))}
      </ul>
      {results.length === 0 && <p className="empty">Nothing found for “{query}”. Try one simple word, such as “ring” or “threshold”.</p>}
    </dialog>
  );
}
