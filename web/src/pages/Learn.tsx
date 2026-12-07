import { Link } from 'react-router-dom';
import { PageHeader, Panel } from '../components/ui';
import { GLOSSARY, GUIDE } from '../content/glossary';

export default function Learn() {
  return (
    <>
      <PageHeader title="Learn" subtitle="How to read Formula 1 data, and what the words mean." />
      <Panel title="How to compare two laps in five steps">
        <ol className="grid gap-3 md:grid-cols-2">
          {GUIDE.map((g) => (
            <li key={g.title} className="rounded-lg border border-line p-3">
              <div className="text-sm font-semibold">{g.title}</div>
              <p className="mt-1 text-sm text-muted">{g.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm">
          Ready? <Link to="/analysis" className="text-accent hover:underline">Open the analysis dashboard →</Link>
        </p>
      </Panel>
      <Panel title="Glossary" className="mt-4">
        <dl className="grid gap-x-8 gap-y-3 md:grid-cols-2">
          {GLOSSARY.map((g) => (
            <div key={g.term}>
              <dt className="text-sm font-semibold">{g.term}</dt>
              <dd className="text-sm text-muted">{g.meaning}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </>
  );
}
