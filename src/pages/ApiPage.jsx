import { useSearchParams } from 'react-router-dom';
import endpoints from '../data/api.json';

export default function ApiPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const found = endpoints.filter(e => `${e.method} ${e.path} ${e.summary}`.toLowerCase().includes(query.toLowerCase()));
  const groups = Object.groupBy(found, endpoint => endpoint.group);

  return (
    <article className="page">
      <h1>The API</h1>
      <p>The {endpoints.length} endpoints, copied from Swagger. To try them, start the project and open <code>http://localhost:5080/swagger</code>.</p>
      <input className="filter" type="search" placeholder="Filter: alerts, POST, rings…" aria-label="Filter the endpoints" value={query}
        onChange={event => setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })} />
      {Object.entries(groups).map(([group, items]) => (
        <section key={group}>
          <h2>{group}</h2>
          {items.map(endpoint => <Endpoint key={endpoint.method + endpoint.path} endpoint={endpoint} open={found.length === 1} />)}
        </section>
      ))}
      {found.length === 0 && <p className="muted">No endpoint matches “{query}”.</p>}
    </article>
  );
}

function Endpoint({ endpoint, open }) {
  return (
    <details className="endpoint" open={open}>
      <summary>
        <span className={`method ${endpoint.method.toLowerCase()}`}>{endpoint.method}</span>
        <code>{endpoint.path}</code>
        <span>{endpoint.summary}</span>
      </summary>
      <div>
        {endpoint.remarks && <p>{endpoint.remarks}</p>}
        {endpoint.body && <p>Body: <code>{endpoint.body}</code></p>}
        {endpoint.parameters.length > 0 && (
          <ul>{endpoint.parameters.map(p => (
            <li key={p.name}><code>{p.name}</code> {p.text}{p.default !== undefined && <> Default: <code>{String(p.default)}</code>.</>}</li>
          ))}</ul>
        )}
        <ul className="responses">{endpoint.responses.map(r => (
          <li key={r.code}><strong className={`code-${r.code[0]}`}>{r.code}</strong> {r.text} {r.type && <code>{r.type}</code>}</li>
        ))}</ul>
      </div>
    </details>
  );
}
