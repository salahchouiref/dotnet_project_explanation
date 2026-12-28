import { Link } from 'react-router-dom';
import Figure from '../components/Figure.jsx';
import endpoints from '../data/api.json';
import files from '../data/files.json';
import { lessons, steps } from '../lessons/index.js';
import { useStored } from '../lib/useStored.js';

export default function HomePage() {
  const [done] = useStored('done', []);
  const next = lessons.find(lesson => !done.includes(lesson.id));
  const questions = lessons.reduce((sum, lesson) => sum + lesson.questions.length, 0);

  return (
    <article className="page home">
      <header className="hero">
        <div>
          <h1>Fraud is a pattern of links. Here is how we find it.</h1>
          <p>Every step of the FraudGraph project, explained with its real code: the graph, the databases, the machine learning and the API.</p>
          <div className="actions">
            <Link className="button" to={next ? `/lesson/${next.id}` : '/review'}>
              {!next ? 'Review the questions' : done.length ? `Continue: ${next.title}` : 'Start the first lesson'}
            </Link>
            <Link className="button quiet" to="/review">Prepare the defense</Link>
          </div>
        </div>
        <Figure name="ring" />
      </header>

      <dl className="facts">
        <div><dt>Lessons</dt><dd>{lessons.length}</dd></div>
        <div><dt>Files explained</dt><dd>{files.length}</dd></div>
        <div><dt>Endpoints</dt><dd>{endpoints.length}</dd></div>
        <div><dt>Review questions</dt><dd>{questions}</dd></div>
      </dl>

      <h2>The steps of the project</h2>
      <ol className="path">
        {steps.map(step => (
          <li key={step.name}>
            <h3>{step.name}</h3>
            <ul>
              {step.lessons.map(lesson => (
                <li key={lesson.id}>
                  <Link to={`/lesson/${lesson.id}`} className={done.includes(lesson.id) ? 'done' : ''}>
                    <strong>{lesson.title}</strong>
                    <span>{lesson.goal}</span>
                    <small>{done.includes(lesson.id) ? 'Done' : `${lesson.minutes} min`}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <p className="muted">Still to come in the project: the graph views in Angular (S10), then the cases, the model page and the release (S11).</p>
    </article>
  );
}
