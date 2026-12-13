import { Link } from 'react-router-dom';

export default function AccessDenied() {
  return (
    <div className="container page narrow">
      <h1>You do not have access to this page</h1>
      <p className="muted">This area is only for admins. If you think this is a mistake, contact the platform owner.</p>
      <p><Link className="btn btn-primary" to="/">Back to home</Link></p>
    </div>
  );
}
