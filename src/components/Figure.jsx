import { useState } from 'react';
import { alertSteps, clickSteps, loopSteps, networks, pipelineSteps, tables } from '../data/figures.js';
import RichText from './RichText.jsx';

const FIGURES = {
  pipeline: () => <Stepper steps={pipelineSteps} />,
  alertFlow: () => <Stepper steps={alertSteps} />,
  clickFlow: () => <Stepper steps={clickSteps} />,
  loop: () => <Stepper steps={loopSteps} loop />,
  model: () => <Network network={networks.model} />,
  ring: () => <Network network={networks.ring} />,
  mule: () => <Network network={networks.mule} />,
  structuring: () => <Network network={networks.structuring} />,
  hub: () => <Network network={networks.hub} />,
  layers: Layers,
  tables: Tables,
  featureGroups: FeatureTable,
  leak: Leak,
  comparison: Comparison,
  threshold: Threshold,
  split: Split
};

export default function Figure({ name, caption }) {
  const Content = FIGURES[name];
  return (
    <figure className={`figure figure-${name}`}>
      <Content />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

// ---- Steps to click ----

function Stepper({ steps, loop }) {
  const [current, setCurrent] = useState(0);
  const step = steps[current];
  return (
    <div className="stepper">
      <ol className={loop ? 'loop' : ''}>
        {steps.map((s, i) => (
          <li key={s.title}><button className={i === current ? 'active' : ''} aria-pressed={i === current} onClick={() => setCurrent(i)}>{s.title}</button></li>
        ))}
      </ol>
      <div className="step-detail" aria-live="polite">
        <p><RichText>{step.text}</RichText></p>
        {step.where && <p className="muted">In the code: <RichText>{step.where}</RichText></p>}
      </div>
    </div>
  );
}

// ---- Small graphs. One colour for each type of node, everywhere in the site ----

function Network({ network }) {
  const [selected, setSelected] = useState(null);
  const { width, height, nodes, links, details } = network;
  const byId = Object.fromEntries(nodes.map(node => [node.id, node]));
  const types = [...new Set(nodes.map(node => node.type))];

  return (
    <div className="network">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={network.label}>
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" /></marker>
          <marker id="arrow-risk" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" /></marker>
        </defs>
        {links.map((link, i) => <NetworkLink key={i} link={link} from={byId[link.from]} to={byId[link.to]} />)}
        {nodes.map(node => (
          <g key={node.id} className={`node ${node.type} ${selected === node.id ? 'selected' : ''}`} transform={`translate(${node.x} ${node.y})`}
            {...(details?.[node.id] && {
              role: 'button', tabIndex: 0, 'aria-label': node.name,
              onClick: () => setSelected(node.id),
              onKeyDown: event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelected(node.id); } }
            })}>
            <circle r={node.r ?? 24} />
            <text dy="0.35em">{node.name}</text>
            {node.under && <text className="under" y={(node.r ?? 24) + 16}>{node.under}</text>}
          </g>
        ))}
      </svg>
      <ul className="legend">{types.map(type => <li key={type} className={type}>{NODE_NAMES[type]}</li>)}</ul>
      {details && (
        <div className="step-detail" aria-live="polite">
          <p><RichText>{selected ? details[selected] : 'Click a node to see what it stores.'}</RichText></p>
        </div>
      )}
    </div>
  );
}

const NODE_NAMES = { risk: 'Criminal account', honest: 'Account', transaction: 'Transaction', device: 'Device', ip: 'IP address' };

function NetworkLink({ link, from, to }) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const ux = (to.x - from.x) / length;
  const uy = (to.y - from.y) / length;
  const x1 = from.x + ux * ((from.r ?? 24) + 2);
  const y1 = from.y + uy * ((from.r ?? 24) + 2);
  const x2 = to.x - ux * ((to.r ?? 24) + 4);
  const y2 = to.y - uy * ((to.r ?? 24) + 4);
  const risk = link.kind === 'risk';
  return (
    <g className={`link ${link.kind ?? ''}`}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} markerEnd={link.kind === 'uses' ? undefined : `url(#${risk ? 'arrow-risk' : 'arrow'})`} />
      {link.text && <text x={(x1 + x2) / 2 + (link.dx ?? 0)} y={(y1 + y2) / 2 + (link.dy ?? -7)}>{link.text}</text>}
    </g>
  );
}

// ---- The layers ----

function Layers() {
  return (
    <div className="layers">
      <div><strong>Web</strong><span>Controllers, Program.cs</span><small>uses the interfaces of Core</small></div>
      <div className="core"><strong>Core</strong><span>Entities, models, interfaces, simulator</span><small>depends on nothing</small></div>
      <div><strong>Infrastructure</strong><span>Neo4j, PostgreSQL, ML.NET</span><small>implements the interfaces of Core</small></div>
    </div>
  );
}

// ---- The PostgreSQL tables ----

function Tables() {
  const [name, setName] = useState('Cases');
  const table = tables.find(t => t.name === name);
  return (
    <div className="tables">
      <div className="tabs">{tables.map(t => <button key={t.name} aria-pressed={t.name === name} className={t.name === name ? 'active' : ''} onClick={() => setName(t.name)}>{t.name}</button>)}</div>
      <p><RichText>{table.text}</RichText></p>
      <ul className="columns">{table.columns.map(([column, text]) => <li key={column}><code>{column}</code><span>{text}</span></li>)}</ul>
    </div>
  );
}

// ---- Real features of two transactions (TX-0062645 and TX-0062657) ----

const FEATURES = [
  ['Known answer', 'Fraud', 'Honest', 'This is not a feature'],
  ['ReceiverAgeDays', '19.9', '98.0', 'The receiver is a young account'],
  ['ReceiverPayerCount', '4', '4', 'The same here: one feature is never enough'],
  ['ReceiverPreviousCount', '27', '13', 'Paid 27 times by only 4 accounts'],
  ['ReceiverReceiverCount', '0', '15', 'The receiver never pays anybody: strange'],
  ['AmountToSenderAverage', '1.25', '2.01', 'The honest one looks more unusual!'],
  ['PassThroughRatio', '0.90', '0', 'Sends 90 % of the money just received: a mule']
];

function FeatureTable() {
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Features of two transactions">
      <table>
        <thead><tr><th>Feature</th><th>TX-0062645</th><th>TX-0062657</th><th>What it tells</th></tr></thead>
        <tbody>{FEATURES.map(([name, fraud, honest, text]) => (
          <tr key={name}><td><code>{name}</code></td><td className="risk-text">{fraud}</td><td>{honest}</td><td>{text}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}

// ---- Data leak: the number of accounts on a phone, at a date ----

const FIRST_USES = [2, 5, 9, 16, 18, 21, 26];
const TODAY = 30;

function Leak() {
  const [day, setDay] = useState(7);
  const seen = FIRST_USES.filter(use => use <= day).length;
  return (
    <div className="leak">
      <label>The transaction arrives on day <strong>{day}</strong>
        <input type="range" min="0" max={TODAY} value={day} onChange={event => setDay(Number(event.target.value))} />
      </label>
      <div className="timeline" aria-hidden="true">
        {FIRST_USES.map(use => <i key={use} className={use <= day ? 'past' : 'future'} style={{ left: `${use / TODAY * 100}%` }} />)}
        <b style={{ left: `${day / TODAY * 100}%` }} />
      </div>
      <p className="muted">Each dot is the day when a new account used this phone for the first time.</p>
      <dl className="pair">
        <div><dt>With the date filter</dt><dd>{seen} accounts</dd><p>What the bank really knows on day {day}.</p></div>
        <div className="risk"><dt>Without the filter: a data leak</dt><dd>{FIRST_USES.length} accounts</dd><p>{seen === FIRST_USES.length ? 'Now the two are equal: nothing is in the future.' : `${FIRST_USES.length - seen} of them come from the future.`}</p></div>
      </dl>
    </div>
  );
}

// ---- With and without the graph ----

const RESULTS = [
  { name: 'Precision', basic: 93.0, graph: 99.7 },
  { name: 'Recall', basic: 90.5, graph: 97.9 }
];

function Comparison() {
  return (
    <div className="comparison">
      {RESULTS.map(result => (
        <section key={result.name}>
          <h3>{result.name}</h3>
          <Bar name="Basic (9 features)" value={result.basic} />
          <Bar name="With the graph (22)" value={result.graph} strong />
        </section>
      ))}
      <dl className="pair">
        <div><dt>Frauds missed</dt><dd>32 → 7</dd></div>
        <div><dt>False alarms</dt><dd>23 → 1</dd></div>
      </dl>
    </div>
  );
}

function Bar({ name, value, strong }) {
  return (
    <div className={`bar ${strong ? 'strong' : ''}`}>
      <span>{name}</span>
      <div><i style={{ width: `${value}%` }} /></div>
      <b>{value.toFixed(1)} %</b>
    </div>
  );
}

// ---- The threshold, with 40 invented transactions ----

const HONEST = [1, 2, 3, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 15, 17, 19, 21, 24, 26, 29, 33, 37, 42, 48, 55, 63];
const FRAUDS = [22, 34, 45, 52, 58, 66, 71, 76, 81, 85, 88, 91, 94, 97];

function Threshold() {
  const [limit, setLimit] = useState(50);
  const found = FRAUDS.filter(score => score >= limit).length;
  const falseAlarms = HONEST.filter(score => score >= limit).length;
  const percent = (part, total) => total === 0 ? 'none' : `${Math.round(part / total * 100)} %`;
  return (
    <div className="threshold">
      <label>Threshold <strong>{(limit / 100).toFixed(2)}</strong>
        <input type="range" min="1" max="99" value={limit} onChange={event => setLimit(Number(event.target.value))} />
      </label>
      <div className="scores" aria-hidden="true">
        <div className="alert-zone" style={{ left: `${limit}%` }}><span>alerts</span></div>
        {HONEST.map((score, i) => <i key={`h${i}`} className="honest" style={{ left: `${score}%`, top: `${58 + (i % 3) * 12}%` }} />)}
        {FRAUDS.map((score, i) => <i key={`f${i}`} className="fraud" style={{ left: `${score}%`, top: `${22 + (i % 2) * 12}%` }} />)}
      </div>
      <ul className="legend"><li className="risk">Fraud ({FRAUDS.length})</li><li className="honest">Honest ({HONEST.length})</li></ul>
      <dl className="pair four">
        <div><dt>Precision</dt><dd>{percent(found, found + falseAlarms)}</dd></div>
        <div><dt>Recall</dt><dd>{percent(found, FRAUDS.length)}</dd></div>
        <div><dt>Missed frauds</dt><dd>{FRAUDS.length - found}</dd></div>
        <div><dt>False alarms</dt><dd>{falseAlarms}</dd></div>
      </dl>
    </div>
  );
}

// ---- The three parts ----

function Split() {
  return (
    <div className="split">
      <div className="split-bar">
        <div style={{ flex: 70 }}><strong>Train</strong><span>70 %: learn</span></div>
        <div style={{ flex: 15 }}><strong>Valid.</strong><span>15 %</span></div>
        <div style={{ flex: 15 }}><strong>Test</strong><span>15 %</span></div>
      </div>
      <p className="muted"><span>oldest (1 September)</span><span>newest (30 October)</span></p>
    </div>
  );
}
