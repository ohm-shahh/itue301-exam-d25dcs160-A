import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NavBar = () => {
  const { token, role, customer, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? (role === 'agent' ? '/agent' : '/my-parcels') : '/'} className="wordmark">
          SwiftParcel
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {!token && (
            <Link to="/" className={isActive('/')}>
              Sign in
            </Link>
          )}

          {token && role === 'customer' && (
            <>
              <Link to="/book" className={isActive('/book')}>
                Book parcel
              </Link>
              <Link to="/my-parcels" className={isActive('/my-parcels')}>
                My parcels
              </Link>
            </>
          )}

          {token && role === 'agent' && (
            <>
              <Link to="/agent" className={isActive('/agent')}>
                Agent desk
              </Link>
              <Link to="/my-parcels" className={isActive('/my-parcels')}>
                Parcels
              </Link>
            </>
          )}

          {token && role !== 'customer' && role !== 'agent' && (
            <Link to="/my-parcels" className={isActive('/my-parcels')}>
              My parcels
            </Link>
          )}

          {token && (
            <div className="nav-user">
              <span className="nav-user-name">{customer?.name}</span>
              <button type="button" onClick={handleLogout} className="btn-outline-sm">
                Log out
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

export default NavBar;
