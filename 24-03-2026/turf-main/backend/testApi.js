const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const supabase = require('./config/supabase');

async function testPost() {
  const { data: user } = await supabase.from('users').select('id').eq('email', 'admin@turfbook.com').single();
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1d' });

  try {
    const res = await axios.post('http://localhost:5000/api/turfs', {
      name: 'Test Turf API',
      description: 'Via API',
      sportTypes: ['football'],
      surfaceType: 'artificial-turf',
      address: { street: 'St', city: 'City', state: 'State', pincode: '123' },
      location: { type: 'Point', coordinates: [0, 0] },
      images: [''],
      pricePerHour: 1000,
      amenities: [],
      dimensions: { length: undefined, width: undefined },
      operatingHours: { open: '06:00', close: '23:00' },
      ownerPhone: '',
      ownerEmail: '',
      razorpayKeyId: '',
      razorpayKeySecret: ''
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('SUCCESS:', res.data);
  } catch (err) {
    if (err.response) {
      console.error('API ERROR:', err.response.data);
    } else {
      console.error('ERROR:', err.message);
    }
  }
}

testPost();
