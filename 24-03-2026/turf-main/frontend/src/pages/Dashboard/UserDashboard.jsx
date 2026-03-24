import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getMyBookings, cancelBooking } from '../../services/bookingService';
import { formatPrice, formatDate, formatTime } from '../../utils/formatters';
import styles from './Dashboard.module.css';

function UserDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    loadBookings();
  }, [user, filter]);

  const loadBookings = async () => {
    try {
      const params = {};
      if (filter) params.status = filter;
      const { data } = await getMyBookings(params);
      setBookings(data.bookings || []);
    } catch (err) {
      console.error('Failed to load bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await cancelBooking(id);
      loadBookings();
    } catch (err) {
      alert(err.response?.data?.message || 'Cancel failed');
    }
  };

  const getStatusClass = (status) => {
    const map = { confirmed: styles.confirmed, pending: styles.pending, cancelled: styles.cancelled, completed: styles.completed };
    return map[status] || '';
  };

  if (!user) return null;

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.header}>
        <h1>My Bookings</h1>
        <Link to="/search" className={styles.newBooking}>+ Book a Turf</Link>
      </div>

      <div className={styles.filters}>
        {['', 'confirmed', 'pending', 'cancelled', 'completed'].map((s) => (
          <button
            key={s}
            className={`${styles.filterBtn} ${filter === s ? styles.activeFilter : ''}`}
            onClick={() => setFilter(s)}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className={styles.list}>
          {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 120, borderRadius: 12 }} />)}
        </div>
      ) : bookings.length === 0 ? (
        <div className={styles.empty}>
          <p>📅</p>
          <h3>No bookings found</h3>
          <p>Find and book your favorite turf now!</p>
          <Link to="/search" className={styles.newBooking} style={{ marginTop: 16 }}>Explore Turfs</Link>
        </div>
      ) : (
        <div className={styles.list}>
          {bookings.map((b) => (
            <div key={b._id} className={styles.bookingCard}>
              <div className={styles.bookingMain}>
                <div className={styles.bookingInfo}>
                  <h3>{b.turf?.name || 'Unknown Turf'}</h3>
                  <p className={styles.bookingMeta}>📍 {b.turf?.address?.city} · 📅 {formatDate(b.date)}</p>
                  <div className={styles.slotChips}>
                    {b.timeSlots?.map((s, i) => (
                      <span key={i} className={styles.slotChip}>{formatTime(s.start)} – {formatTime(s.end)}</span>
                    ))}
                  </div>
                </div>
                <div className={styles.bookingRight}>
                  <span className={`${styles.status} ${getStatusClass(b.status)}`}>{b.status}</span>
                  <p className={styles.bookingAmount}>{formatPrice(b.totalAmount)}</p>
                  {(b.status === 'pending' || b.status === 'confirmed') && (
                    <button className={styles.cancelBtn} onClick={() => handleCancel(b._id)}>Cancel</button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default UserDashboard;
