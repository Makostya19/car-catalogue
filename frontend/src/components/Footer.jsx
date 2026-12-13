import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-row">
        <div>
          <strong>Harbor Motors</strong>
          <p>Inspected used cars from Korea, documented and ready to export.</p>
        </div>
        <nav aria-label="Footer">
          <Link to="/cars">Browse cars</Link>
          <Link to="/register">Create account</Link>
          <Link to="/login">Log in</Link>
        </nav>
      </div>
    </footer>
  );
}
