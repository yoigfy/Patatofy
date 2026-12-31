import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page not-found-page">
      <div className="not-found-card">
        <span className="not-found-code">404</span>
        <h1>Page not found.</h1>
        <Link to="/" className="btn btn-dark">
          <ArrowLeft size={17} aria-hidden="true" />
          Back to overview
        </Link>
      </div>
    </div>
  );
}
