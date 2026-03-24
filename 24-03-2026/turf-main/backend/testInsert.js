require('dotenv').config();
const supabase = require('./config/supabase');

async function testInsert() {
  const adminId = 'a123-something'; // We need the correct admin UUID, but we can just fetch it first.
  const { data: user } = await supabase.from('users').select('id').eq('email', 'admin@turfbook.com').single();
  
  if (!user) {
    console.log('No user found');
    return;
  }

  const insert = {
    name: 'Test Turf',
    description: 'A test turf',
    sport_types: ['football'],
    surface_type: 'artificial-turf',
    street: 'Test Street',
    city: 'Test City',
    state: 'Test State',
    pincode: '123456',
    images: [],
    price_per_hour: 1500,
    amenities: [],
    dim_length: null,
    dim_width: null,
    operating_open: '06:00',
    operating_close: '23:00',
    lat: 10.0,
    lng: 10.0,
    owner_id: user.id,
    owner_phone: '',
    owner_email: '',
    razorpay_key_id: '',
    razorpay_key_secret: '',
  };

  const { data, error } = await supabase.from('turfs').insert(insert).select().single();
  
  if (error) {
    console.error('Insert error:', error);
  } else {
    console.log('Insert success:', data.id);
  }
}

testInsert();
