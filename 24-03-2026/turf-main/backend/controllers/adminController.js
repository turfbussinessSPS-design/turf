const supabase = require('../config/supabase');
const { asyncHandler } = require('../utils/helpers');

// @desc    Get admin dashboard stats
// @route   GET /api/admin/stats
exports.getStats = asyncHandler(async (req, res) => {
  const [
    { count: totalUsers },
    { count: totalTurfs },
    { count: totalBookings },
    { count: totalReviews },
  ] = await Promise.all([
    supabase.from('users').select('*', { count: 'exact', head: true }),
    supabase.from('turfs').select('*', { count: 'exact', head: true }),
    supabase.from('bookings').select('*', { count: 'exact', head: true }),
    supabase.from('reviews').select('*', { count: 'exact', head: true }),
  ]);

  // Total revenue from confirmed/completed bookings
  const { data: revenueRows } = await supabase
    .from('bookings')
    .select('total_amount')
    .in('status', ['confirmed', 'completed']);

  const totalRevenue = (revenueRows || []).reduce((sum, b) => sum + Number(b.total_amount), 0);

  // Bookings by status
  const { data: allStatuses } = await supabase.from('bookings').select('status');
  const bookingsByStatus = {};
  (allStatuses || []).forEach(({ status }) => {
    bookingsByStatus[status] = (bookingsByStatus[status] || 0) + 1;
  });

  // Recent bookings
  const { data: recentBookings } = await supabase
    .from('bookings')
    .select('*, turf:turf_id(id, name), user:user_id(id, name, email)')
    .order('created_at', { ascending: false })
    .limit(5);

  // Recent users
  const { data: recentUsers } = await supabase
    .from('users')
    .select('id, name, email, role, created_at')
    .order('created_at', { ascending: false })
    .limit(5);

  // Monthly revenue last 6 months
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const { data: monthlyRows } = await supabase
    .from('bookings')
    .select('total_amount, created_at')
    .in('status', ['confirmed', 'completed'])
    .gte('created_at', sixMonthsAgo.toISOString());

  const monthlyMap = {};
  (monthlyRows || []).forEach((b) => {
    const d = new Date(b.created_at);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    if (!monthlyMap[key]) monthlyMap[key] = { year: d.getFullYear(), month: d.getMonth() + 1, revenue: 0, count: 0 };
    monthlyMap[key].revenue += Number(b.total_amount);
    monthlyMap[key].count += 1;
  });
  const monthlyRevenue = Object.values(monthlyMap).sort((a, b) =>
    a.year !== b.year ? a.year - b.year : a.month - b.month
  );

  res.json({
    success: true,
    stats: {
      totalUsers: totalUsers || 0,
      totalTurfs: totalTurfs || 0,
      totalBookings: totalBookings || 0,
      totalReviews: totalReviews || 0,
      totalRevenue,
      bookingsByStatus,
      recentBookings: (recentBookings || []).map((b) => ({
        _id: b.id,
        id: b.id,
        turf: b.turf ? { _id: b.turf.id, name: b.turf.name } : null,
        user: b.user ? { _id: b.user.id, name: b.user.name, email: b.user.email } : null,
        status: b.status,
        totalAmount: b.total_amount,
        date: b.date,
        createdAt: b.created_at,
      })),
      recentUsers: (recentUsers || []).map((u) => ({ _id: u.id, ...u })),
      monthlyRevenue: monthlyRevenue.map((m) => ({ _id: { year: m.year, month: m.month }, revenue: m.revenue, count: m.count })),
    },
  });
});

// @desc    Get all users
// @route   GET /api/admin/users
exports.getUsers = asyncHandler(async (req, res) => {
  const { search, role, page = 1, limit = 20 } = req.query;

  let query = supabase
    .from('users')
    .select('id, name, email, phone, role, avatar, created_at', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (search) query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%`);
  if (role) query = query.eq('role', role);

  const skip = (Number(page) - 1) * Number(limit);
  query = query.range(skip, skip + Number(limit) - 1);

  const { data, error, count } = await query;
  if (error) throw error;

  res.json({
    success: true,
    users: (data || []).map((u) => ({ _id: u.id, ...u })),
    total: count || 0,
    totalPages: Math.ceil((count || 0) / Number(limit)),
    page: Number(page),
  });
});

// @desc    Update user role
// @route   PUT /api/admin/users/:id/role
exports.updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid role' });
  }

  const { data: user, error } = await supabase
    .from('users')
    .update({ role, updated_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .select('id, name, email, phone, role, avatar')
    .single();

  if (error || !user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  res.json({ success: true, user: { _id: user.id, ...user } });
});

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
exports.deleteUser = asyncHandler(async (req, res) => {
  const { data: user } = await supabase.from('users').select('id, role').eq('id', req.params.id).single();
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  if (user.role === 'admin') return res.status(400).json({ success: false, message: 'Cannot delete an admin user' });

  await supabase.from('users').delete().eq('id', req.params.id);
  res.json({ success: true, message: 'User deleted' });
});

// @desc    Update booking status
// @route   PUT /api/admin/bookings/:id/status
exports.updateBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status' });
  }

  const { data: booking, error } = await supabase
    .from('bookings')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .select('*, turf:turf_id(id, name, street, city), user:user_id(id, name, email, phone)')
    .single();

  if (error || !booking) {
    return res.status(404).json({ success: false, message: 'Booking not found' });
  }

  if (status === 'completed' && booking.user?.email) {
    const sendEmail = require('../utils/sendEmail');
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; margin: 0 auto;">
        <h2>Thank you for playing at ${booking.turf?.name || 'our turf'}! 🏆</h2>
        <p>Hi ${booking.user?.name || 'Player'},</p>
        <p>We hope you had a great time during your booking on <strong>${new Date(booking.date).toDateString()}</strong>.</p>
        <p>Your session has now been marked as completed.</p>
        
        <div style="margin: 30px 0; padding: 32px 24px; background-color: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb; text-align: center;">
          <h3 style="margin-top: 0; color: #1f2937; font-size: 20px;">How was your experience?</h3>
          <p style="color: #6b7280; font-size: 15px; margin-bottom: 24px;">Click the button below to rate your session and optional write a review. It only takes a few seconds!</p>
          
          <a href="${process.env.API_URL || 'http://localhost:5000'}/api/reviews/review-form?bookingId=${booking.id}&userId=${booking.user.id}&turfId=${booking.turf.id}" style="display: inline-block; background-color: #00d4aa; color: #fff; padding: 16px 36px; border-radius: 8px; font-size: 18px; font-weight: bold; text-decoration: none; box-shadow: 0 4px 6px rgba(0, 212, 170, 0.2);">
            Rate Your Experience ⭐
          </a>
        </div>
        
        <p style="text-align: center; color: #6b7280; font-size: 14px;">Thank you and visit again!<br><strong>The TurfBook Team</strong></p>
      </div>
    `;

    // Fire & forget
    sendEmail({
      to: booking.user.email,
      subject: `Thank you for visiting ${booking.turf?.name || 'TurfBook'}! Please leave a review.`,
      html: emailHtml,
    }).catch(err => console.error("Completion email error:", err));
  }

  res.json({
    success: true,
    booking: {
      _id: booking.id,
      ...booking,
      turf: booking.turf ? { _id: booking.turf.id, ...booking.turf } : null,
      user: booking.user ? { _id: booking.user.id, ...booking.user } : null,
      totalAmount: booking.total_amount,
      timeSlots: booking.time_slots,
    },
  });
});

// @desc    Get all reviews (admin)
// @route   GET /api/admin/reviews
exports.getReviews = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const { data, error, count } = await supabase
    .from('reviews')
    .select('*, user:user_id(id, name, email, avatar), turf:turf_id(id, name, street, city)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(skip, skip + Number(limit) - 1);

  if (error) throw error;

  res.json({
    success: true,
    reviews: (data || []).map((r) => ({
      _id: r.id,
      ...r,
      user: r.user ? { _id: r.user.id, ...r.user } : null,
      turf: r.turf ? { _id: r.turf.id, ...r.turf } : null,
    })),
    total: count || 0,
    totalPages: Math.ceil((count || 0) / Number(limit)),
  });
});

// @desc    Delete review (admin)
// @route   DELETE /api/admin/reviews/:id
exports.deleteReview = asyncHandler(async (req, res) => {
  const { data: review } = await supabase.from('reviews').select('id, turf_id').eq('id', req.params.id).single();
  if (!review) return res.status(404).json({ success: false, message: 'Review not found' });

  await supabase.from('reviews').delete().eq('id', req.params.id);
  await supabase.rpc('recalculate_turf_rating', { p_turf_id: review.turf_id });

  res.json({ success: true, message: 'Review deleted' });
});
