import { Link } from 'react-router-dom';
import styles from './Footer.module.css';

function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.grid}>
          <div className={styles.brand}>
            <h3 className={styles.logo}>⚽ TurfBook</h3>
            <p className={styles.tagline}>Find and book the best sports turfs near you. Play your favorite sport anytime.</p>
          </div>
          <div className={styles.links}>
            <h4>Quick Links</h4>
            <Link to="/search">Explore Turfs</Link>
            <Link to="/login">Sign In</Link>
            <Link to="/register">Create Account</Link>
          </div>
          <div className={styles.links}>
            <h4>Sports</h4>
            <Link to="/search?sport=cricket">Cricket</Link>
            <Link to="/search?sport=football">Football</Link>
            <Link to="/search?sport=badminton">Badminton</Link>
            <Link to="/search?sport=tennis">Tennis</Link>
          </div>
          <div className={styles.links}>
            <h4>Support</h4>
            <a href="#">Help Center</a>
            <a href="#">Terms of Service</a>
            <a href="#">Privacy Policy</a>
            <a href="#">Contact Us</a>
          </div>
        </div>
        <div className={styles.bottom}>
          <p>&copy; {new Date().getFullYear()} TurfBook. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
