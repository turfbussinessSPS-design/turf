import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Navbar.module.css';

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => setMenuOpen(false), [location]);

  const handleLogout = () => {
    logout();
    navigate('/');
    setMenuOpen(false);
  };

  const isActive = (path) => location.pathname === path ? styles.active : '';

  return (
    <nav className={`${styles.navbar} ${scrolled ? styles.scrolled : ''}`} id="main-navbar">
      <div className={styles.container}>
        <Link to="/" className={styles.logo}>
          <span className={styles.logoIcon}>🏟️</span>
          <span>Turf<span className={styles.highlight}>Book</span></span>
        </Link>

        <div className={styles.navLinks}>
          <Link to="/search" className={`${styles.navLink} ${isActive('/search')}`}>Explore</Link>
          {user && <Link to="/dashboard" className={`${styles.navLink} ${isActive('/dashboard')}`}>My Bookings</Link>}
          {user?.role === 'admin' && <Link to="/admin" className={`${styles.navLink} ${isActive('/admin')}`}>Admin</Link>}
        </div>

        <div className={styles.navRight}>
          {user ? (
            <div className={styles.userMenu}>
              <button className={styles.avatarBtn} onClick={() => setMenuOpen(!menuOpen)} id="user-menu-btn">
                <span className={styles.avatarCircle}>{user.name?.charAt(0).toUpperCase()}</span>
                <span className={styles.userName}>{user.name}</span>
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" style={{ opacity: 0.5 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {menuOpen && (
                <div className={styles.dropdown}>
                  <Link to="/profile" className={styles.dropItem} onClick={() => setMenuOpen(false)}>👤 Profile</Link>
                  <Link to="/dashboard" className={styles.dropItem} onClick={() => setMenuOpen(false)}>📅 My Bookings</Link>
                  {user?.role === 'admin' && <Link to="/admin" className={styles.dropItem} onClick={() => setMenuOpen(false)}>⚙️ Admin Panel</Link>}
                  <button className={styles.dropItem} onClick={handleLogout} style={{ color: '#f43f5e' }}>🚪 Logout</button>
                </div>
              )}
            </div>
          ) : (
            <div className={styles.authBtns}>
              <Link to="/login" className={styles.loginBtn}>Sign In</Link>
              <Link to="/register" className={styles.registerBtn}>Sign Up</Link>
            </div>
          )}

          <button className={styles.hamburger} onClick={() => setMenuOpen(!menuOpen)} id="mobile-menu-btn" aria-label="Toggle menu">
            <span></span><span></span><span></span>
          </button>
        </div>

        {menuOpen && (
          <div className={styles.mobileMenu}>
            <Link to="/search" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>🔍 Explore</Link>
            {user && <Link to="/dashboard" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>📅 My Bookings</Link>}
            {user?.role === 'admin' && <Link to="/admin" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>⚙️ Admin</Link>}
            {!user && <>
              <Link to="/login" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>Sign In</Link>
              <Link to="/register" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>Sign Up</Link>
            </>}
            {user && <button className={styles.mobileLink} onClick={handleLogout} style={{ color: '#f43f5e' }}>🚪 Logout</button>}
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
