import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui';

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" subtitle="That address does not exist on this site." />
      <Link to="/" className="text-accent hover:underline">← Back to the championship</Link>
    </>
  );
}
