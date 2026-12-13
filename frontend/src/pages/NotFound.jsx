import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container page narrow">
      <h1>Page not found</h1>
      <p className="muted">The address may be mistyped, or the page has moved.</p>
      <p><Link className="btn btn-primary" to="/cars">Browse cars</Link></p>
    </div>
  );
}
