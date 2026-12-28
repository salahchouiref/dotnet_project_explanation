import { useMemo, useState } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import CodeBlock from '../components/CodeBlock.jsx';
import { explainFile } from '../data/explanations.js';
import files from '../data/files.json';
import { shortPath } from '../lib/shortPath.js';
import { lessons } from '../lessons/index.js';

export default function CodePage() {
  const path = useParams()['*'];
  const [filter, setFilter] = useState('');
  const found = files.filter(file => file.path.toLowerCase().includes(filter.toLowerCase()));
  const folders = Object.groupBy(found, file => file.path.includes('/') ? file.path.slice(0, file.path.lastIndexOf('/')) : 'Root of the project');

  return (
    <article className={`page explorer ${path ? 'file-open' : ''}`}>
      <aside>
        <h1>All the code</h1>
        <input type="search" placeholder="Filter the files" aria-label="Filter the files" value={filter} onChange={event => setFilter(event.target.value)} />
        <div className="tree">
          {Object.entries(folders).map(([folder, items]) => (
            <section key={folder}>
              <h2>{shortPath(folder)}</h2>
              <ul>{items.map(file => <li key={file.path}><NavLink to={`/code/${file.path}`}>{file.path.split('/').pop()}</NavLink></li>)}</ul>
            </section>
          ))}
          {found.length === 0 && <p className="muted">No file has this name.</p>}
        </div>
      </aside>
      {path ? <FileView path={path} /> : <Welcome />}
    </article>
  );
}

function Welcome() {
  return (
    <section className="file-view">
      <h2>Choose a file</h2>
      <p>The {files.length} files of the project are here, each with a short explanation and the lesson that uses it.</p>
      <p>To begin, read these files in this order:</p>
      <ol>
        {['Web/Program.cs', 'Web/Controllers/AccountsController.cs', 'Infrastructure/Graph/TransactionGraphRepository.cs',
          'Infrastructure/Graph/FeatureRepository.cs', 'Infrastructure/Ml/ModelTrainer.cs', 'Infrastructure/Live/TransactionProcessor.cs']
          .map(file => <li key={file}><Link to={`/code/backend/${file}`}>{file}</Link></li>)}
      </ol>
    </section>
  );
}

function FileView({ path }) {
  const known = files.some(file => file.path === path);
  const block = useMemo(() => ({ file: path, title: path.split('/').pop() }), [path]);
  const related = lessons.filter(lesson => lesson.blocks.some(b => b.file === path));

  if (!known) return <section className="file-view"><h2>This file does not exist</h2><p><Link to="/code">See all the files</Link></p></section>;
  return (
    <section className="file-view">
      <Link className="back" to="/code">All the files</Link>
      <h2>{path.split('/').pop()}</h2>
      <p>{explainFile(path)}</p>
      {related.length > 0 && (
        <p>Explained line by line in: {related.map((lesson, i) => <span key={lesson.id}>{i > 0 && ', '}<Link to={`/lesson/${lesson.id}`}>{lesson.title}</Link></span>)}</p>
      )}
      <CodeBlock key={path} block={block} />
    </section>
  );
}
