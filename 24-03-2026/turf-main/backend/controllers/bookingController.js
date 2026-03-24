const supabase = require('../config/supabase');
const { asyncHandler } = require('../utils/helpers');

const mapBooking = (b) => ({
  _id: b.id,
  id: b.id,
  user: b.user ? { _id: b.user.id || b.user_id, ...b.user } : b.user_id,
  turf: b.turf ? { _id: b.turf.id || b.turf_id, ...b.turf } : b.turf_id,
  date: b.date,
  timeSlots: b.time_slots,
  playerCount: b.player_count,
  totalAmount: b.total_amount,
  status: b.status,
  paymentId: b.payment_id,
  notes: b.notes,
  createdAt: b.created_at,
  updatedAt: b.updated_at,
});

// @desc    Create a booking
// @route   POST /api/bookings
exports.createBooking = asyncHandler(async (req, res) => {
  const { turfId, date, timeSlots, playerCount, notes } = req.body;

  const { data: turf, error: turfErr } = await supabase
    .from('turfs')
    .select('id, price_per_hour, name, images, street, city, state, pincode')
    .eq('id', turfId)
    .single();

  if (turfErr || !turf) {
    return res.status(404).json({ success: false, message: 'Turf not found' });
  }

  // Check slot availability
  const { data: existing } = await supabase
    .from('bookings')
    .select('time_slots')
    .eq('turf_id', turfId)
    .eq('date', date)
    .in('status', ['confirmed', 'pending']);

  const bookedSlots = new Set();
  (existing || []).forEach((b) => (b.time_slots || []).forEach((s) => bookedSlots.add(s.start)));

  const conflictSlot = timeSlots.find((s) => bookedSlots.has(s.start));
  if (conflictSlot) {
    return res.status(400).json({
      success: false,
      message: `Slot ${conflictSlot.start} - ${conflictSlot.end} is already booked`,
    });
  }

  const totalAmount = timeSlots.length * turf.price_per_hour;

  const { data: booking, error } = await supabase
    .from('bookings')
    .insert({
      user_id: req.user.id,
      turf_id: turfId,
      date,
      time_slots: timeSlots,
      player_count: playerCount || 1,
      total_amount: totalAmount,
      notes,
    })
    .select()
    .single();

  if (error) throw error;

  const mappedBooking = mapBooking({ ...booking, turf });
  res.status(201).json({ success: true, booking: mappedBooking });
});

// @desc    Get user's bookings
// @route   GET /api/bookings/my
exports.getMyBookings = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  let query = supabase
    .from('bookings')
    .select('*, turf:turf_id(id, name, images, price_per_hour, street, city, state)', { count: 'exact' })
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);

  const skip = (Number(page) - 1) * Number(limit);
  query = query.range(skip, skip + Number(limit) - 1);

  const { data, error, count } = await query;
  if (error) throw error;

  res.json({
    success: true,
    bookings: (data || []).map(mapBooking),
    total: count || 0,
    totalPages: Math.ceil((count || 0) / Number(limit)),
  });
});

// @desc    Get single booking
// @route   GET /api/bookings/:id
exports.getBooking = asyncHandler(async (req, res) => {
  const { data: booking, error } = await supabase
    .from('bookings')
    .select('*, turf:turf_id(id, name, images, price_per_hour, street, city, state, amenities), user:user_id(id, name, email, phone)')
    .eq('id', req.params.id)
    .single();

  if (error || !booking) {
    return res.status(404).json({ success: false, message: 'Booking not found' });
  }

  const userId = booking.user?.id || booking.user_id;
  if (userId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  res.json({ success: true, booking: mapBooking(booking) });
});

// @desc    Cancel booking
// @route   PUT /api/bookings/:id/cancel
exports.cancelBooking = asyncHandler(async (req, res) => {
  const { data: booking, error } = await supabase.from('bookings').select('id, user_id, status').eq('id', req.params.id).single();
  if (error || !booking) {
    return res.status(404).json({ success: false, message: 'Booking not found' });
  }

  if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  if (booking.status === 'cancelled') {
    return res.status(400).json({ success: false, message: 'Booking already cancelled' });
  }

  const { data: updated, error: upErr } = await supabase
    .from('bookings')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .select()
    .single();

  if (upErr) throw upErr;
  res.json({ success: true, booking: mapBooking(updated) });
});

// @desc    Get all bookings (admin)
// @route   GET /api/bookings/admin/all
exports.getAllBookings = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;

  let query = supabase
    .from('bookings')
    .select('*, turf:turf_id(id, name, street, city), user:user_id(id, name, email, phone)', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);

  const skip = (Number(page) - 1) * Number(limit);
  query = query.range(skip, skip + Number(limit) - 1);

  const { data, error, count } = await query;
  if (error) throw error;

  res.json({
    success: true,
    bookings: (data || []).map(mapBooking),
    total: count || 0,
    totalPages: Math.ceil((count || 0) / Number(limit)),
  });
});
