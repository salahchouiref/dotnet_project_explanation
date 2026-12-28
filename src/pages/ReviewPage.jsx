import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import RichText from '../components/RichText.jsx';
import { lessons, steps } from '../lessons/index.js';
import { useStored } from '../lib/useStored.js';

const cards = lessons.flatMap(lesson => lesson.questions.map(([question, answer]) => ({ question, answer, lesson })));

export default function ReviewPage() {
  const [known, setKnown] = useStored('known', []);
  const [step, setStep] = useState('');
  const [shuffled, setShuffled] = useState(false);
  const [position, setPosition] = useState(0);
  const [open, setOpen] = useState(false);

  const inStep = cards.filter(card => !step || card.lesson.step === step);
  const order = useMemo(() => new Map(cards.map(card => [card.question, Math.random()])), [shuffled]);
  let waiting = inStep.filter(card => !known.includes(card.question));
  if (shuffled) waiting = waiting.toSorted((a, b) => order.get(a.question) - order.get(b.question));
  const card = waiting[position % Math.max(1, waiting.length)];
  const knownCount = inStep.length - waiting.length;

  function next(isKnown) {
    setOpen(false);
    if (isKnown) setKnown([...known, card.question]); // the card leaves the list, so the next one takes its place
    else setPosition((position + 1) % waiting.length);
  }
  function restart() {
    setKnown(known.filter(question => !inStep.some(c => c.question === question)));
    setPosition(0);
    setOpen(false);
  }

  return (
    <article className="page review">
      <h1>Review questions</h1>
      <p>The questions that a jury can ask. Answer aloud, then compare.</p>
      <div className="review-options">
        <label>Part <select value={step} onChange={event => { setStep(event.target.value); setPosition(0); setOpen(false); }}>
          <option value="">All the project</option>
          {steps.map(s => <option key={s.name}>{s.name}</option>)}
        </select></label>
        <label><input type="checkbox" checked={shuffled} onChange={event => { setShuffled(event.target.checked); setPosition(0); setOpen(false); }} /> Mixed order</label>
      </div>
      <div className="progress"><span>{knownCount} of {inStep.length} known</span><progress max={inStep.length} value={knownCount} /></div>

      {card ? (
        <section className="card" aria-live="polite">
          <Link to={`/lesson/${card.lesson.id}`}>{card.lesson.title}</Link>
          <h2>{card.question}</h2>
          {open ? (
            <>
              <p><RichText>{card.answer}</RichText></p>
              <div className="actions">
                <button className="button" onClick={() => next(true)}>I knew it</button>
                <button className="button quiet" onClick={() => next(false)}>Ask me again later</button>
              </div>
            </>
          ) : <button className="button" onClick={() => setOpen(true)}>Show the answer</button>}
        </section>
      ) : (
        <section className="card"><h2>You know all the questions of this part.</h2><button className="button" onClick={restart}>Start again</button></section>
      )}
      {card && knownCount > 0 && <button className="link-button" onClick={restart}>Start this part again</button>}
    </article>
  );
}
