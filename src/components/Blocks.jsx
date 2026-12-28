import CodeBlock from './CodeBlock.jsx';
import CopyButton from './CopyButton.jsx';
import Figure from './Figure.jsx';
import RichText from './RichText.jsx';

const BOXES = { tip: 'Good to know', warning: 'Be careful', defense: 'Say it to the jury' };

export const anchorOf = title => title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** Shows the blocks of a lesson. See src/lessons/blocks.js for the list of types. */
export default function Blocks({ blocks }) {
  return blocks.map((block, i) => <Block key={i} block={block} />);
}

function Block({ block }) {
  switch (block.type) {
    case 'title': return <h2 id={anchorOf(block.title)}>{block.title}</h2>;
    case 'text': return <p><RichText>{block.text}</RichText></p>;
    case 'list': return <ul>{block.items.map((item, i) => <li key={i}><RichText>{item}</RichText></li>)}</ul>;
    case 'steps': return (
      <ol className="steps">
        {block.items.map(([title, text]) => <li key={title}><strong>{title}</strong><RichText>{text}</RichText></li>)}
      </ol>);
    case 'table': return <Table block={block} />;
    case 'box': return (
      <aside className={`box box-${block.kind}`}>
        <strong>{BOXES[block.kind]}</strong>
        <p><RichText>{block.text}</RichText></p>
      </aside>);
    case 'plain': return (
      <figure className="code-block plain">
        <figcaption><strong>{block.title}</strong><CopyButton text={block.code} /></figcaption>
        <pre tabIndex={0}>{block.code}</pre>
      </figure>);
    case 'code': return <CodeBlock block={block} />;
    case 'figure': return <Figure name={block.name} caption={block.caption} />;
    default: throw new Error(`Unknown block: ${block.type}`);
  }
}

function Table({ block }) {
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Table">
      <table>
        <thead><tr>{block.head.map((cell, i) => <th key={i}>{cell}</th>)}</tr></thead>
        <tbody>
          {block.rows.map((row, i) => (
            <tr key={i}>{row.map((cell, j) => <td key={j}><RichText>{cell}</RichText></td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>);
}
