import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import Blocks, { anchorOf } from '../components/Blocks.jsx';
import RichText from '../components/RichText.jsx';
import { lessons } from '../lessons/index.js';
import { useStored } from '../lib/useStored.js';

export default function LessonPage() {
  const { id } = useParams();
  const [done, setDone] = useStored('done', []);
  const index = lessons.findIndex(lesson => lesson.id === id);
  const lesson = lessons[index];

  useEffect(() => {
    document.title = lesson ? `${lesson.title} · FraudGraph` : 'FraudGraph explained';
    return () => { document.title = 'FraudGraph explained'; };
  }, [lesson]);

  if (!lesson) return <article className="page"><h1>This lesson does not exist</h1><p><Link to="/">Go back to the list of lessons</Link></p></article>;

  const isDone = done.includes(id);
  const titles = lesson.blocks.filter(block => block.type === 'title').map(block => block.title);
  const previous = lessons[index - 1];
  const next = lessons[index + 1];

  return (
    <article className="page lesson" key={id}>
      <header>
        <p className="where">{lesson.step}, lesson {index + 1} of {lessons.length}, {lesson.minutes} min</p>
        <h1>{lesson.title}</h1>
        <p className="goal">{lesson.goal}</p>
        {titles.length > 2 && (
          <details className="contents">
            <summary>On this page</summary>
            <ul>{titles.map(title => (
              <li key={title}><button onClick={() => document.getElementById(anchorOf(title)).scrollIntoView({ behavior: 'smooth' })}>{title}</button></li>
            ))}</ul>
          </details>
        )}
      </header>

      <Blocks blocks={lesson.blocks} />

      <section className="questions">
        <h2>Check yourself</h2>
        <p className="muted">Answer aloud, then open the question.</p>
        {lesson.questions.map(([question, answer]) => (
          <details key={question}><summary>{question}</summary><p><RichText>{answer}</RichText></p></details>
        ))}
      </section>

      <footer className="lesson-end">
        <button className={`button ${isDone ? 'quiet' : ''}`} onClick={() => setDone(isDone ? done.filter(x => x !== id) : [...done, id])}>
          {isDone ? 'Done. Mark as not done' : 'Mark as done'}
        </button>
        <div className="neighbours">
          {previous && <Link to={`/lesson/${previous.id}`}><small>Previous</small>{previous.title}</Link>}
          {next && <Link className="next" to={`/lesson/${next.id}`}><small>Next</small>{next.title}</Link>}
        </div>
      </footer>
    </article>
  );
}
