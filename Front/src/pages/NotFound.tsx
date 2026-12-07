import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { usePageTitle } from '../lib/usePageTitle';

export default function NotFound() {
  usePageTitle('Page not found');

  return (
    <div className="center-screen">
      <div className="empty">
        <Logo />
        <h1 className="not-found-title">Page not found</h1>
        <p>The page you’re looking for doesn’t exist or has moved.</p>
        <Link to="/" className="btn btn-primary">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
