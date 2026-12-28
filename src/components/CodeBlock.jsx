import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveBlock } from '../lib/snippet.js';
import { shortPath } from '../lib/shortPath.js';
import { useCodeFile } from '../lib/useCodeFile.js';
import CopyButton from './CopyButton.jsx';
import RichText from './RichText.jsx';

/** Real code of the project, with numbered explanations. A note is linked to its lines. */
export default function CodeBlock({ block }) {
  const { file, error } = useCodeFile(block.file);
  const [active, setActive] = useState(null);
  const pane = useRef(null);
  const range = useMemo(() => file && resolveBlock(file.lines, block), [file, block]);

  if (error) return <p className="box box-warning">The code could not be loaded. Check your connection and reload the page.</p>;
  if (!range) return <div className="code-loading" aria-label="Loading the code" />;

  const { from, to, notes } = range;
  // A note explains its line and the next ones, until the next note
  const noteOf = line => notes.findLastIndex(note => note.line <= line);

  function select(index) {
    setActive(index === active ? null : index);
    const row = pane.current.querySelector(`[data-line="${notes[index].line}"]`);
    pane.current.scrollTo({ top: row.offsetTop - 60, behavior: 'smooth' });
  }

  return (
    <figure className={`code-block ${notes.length ? 'with-notes' : ''}`}>
      <figcaption>
        <strong>{block.title}</strong>
        <Link to={`/code/${block.file}`} title="Open the whole file">{shortPath(block.file)}</Link>
        <CopyButton text={file.lines.slice(from, to + 1).join('\n')} />
      </figcaption>
      <div className="code-body">
        <div className="code-pane" ref={pane} tabIndex={0} role="region" aria-label={`Code: ${block.title}`}>
          <CodeLines file={file} from={from} to={to} notes={notes} active={active} noteOf={noteOf} onSelect={select} />
        </div>
        {notes.length > 0 && (
          <ol className="notes">
            {notes.map((note, i) => (
              <li key={i}>
                <button className={active === i ? 'active' : ''} onClick={() => select(i)} aria-pressed={active === i}>
                  <span className="marker">{i + 1}</span>
                  <span><RichText>{note.text}</RichText></span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </figure>
  );
}

function CodeLines({ file, from, to, notes, active, noteOf, onSelect }) {
  const rows = [];
  for (let i = from; i <= to; i++) {
    const note = notes.findIndex(n => n.line === i);
    rows.push(
      <div key={i} data-line={i} className={`line ${active !== null && noteOf(i) === active ? 'lit' : ''}`}>
        <span className="gutter">
          {note >= 0 && <button className="marker" onClick={() => onSelect(note)} aria-label={`Explanation ${note + 1}`}>{note + 1}</button>}
        </span>
        <span className="number">{i + 1}</span>
        <code dangerouslySetInnerHTML={{ __html: file.html[i] || ' ' }} />
      </div>);
    if (note >= 0 && note === active) {
      rows.push(<div key={`note-${i}`} className="inline-note"><RichText>{notes[note].text}</RichText></div>);
    }
  }
  // The common indentation of the block is useless on the screen: the CSS moves the code to the left
  const indents = file.lines.slice(from, to + 1).filter(line => line.trim()).map(line => line.length - line.trimStart().length);
  return <div className="lines" style={{ '--indent': Math.min(...indents) }}>{rows}</div>;
}
