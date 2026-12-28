/* =========================================================
   THE COMMONS — Shared Data Catalog & Seed Data
   Matches https://the-commons-eb009.web.app exactly
   ========================================================= */

window.COMMONS_CONFIG = {
  // Default false: runs 100% offline/locally with instant BroadcastChannel
  // live sync across browser tabs — ideal for ideathon showcases.
  // Set to true to connect directly to live Firebase (the-commons-eb009).
  USE_FIREBASE: false,
  ADMIN_NAME: 'Admin Support',
  ADMIN_WHATSAPP: '919876543210',
  USE_FIREBASE: false,
  ADMIN_NAME: 'Admin Support',
  ADMIN_WHATSAPP: '919876543210',
  ADMIN_EMAILS: ['prasad602088@gmail.com', 'admin@thecommons.demo'],
  ADMIN_EMAILS: ['prasad602088@gmail.com', 'admin@thecommons.demo'],
  FIREBASE: {
    apiKey: 'AIzaSyB1RHkLmAkklcuYHcT91WOpKWslbZlCXgo',
    authDomain: 'the-commons-community-service.firebaseapp.com',
    projectId: 'the-commons-community-service',
    storageBucket: 'the-commons-community-service.firebasestorage.app',
    messagingSenderId: '252957584114',
    appId: '1:252957584114:web:33c32aede5a088b4707e6b'
  },
  RECAPTCHA_SITE_KEY: '6Le4kuQtAAAAAElwgcmWy6mn-DAF1KyZ_nCm8ZSY',
  RECAPTCHA_TYPE: 'enterprise',
  AI_MODELS: ['gemini-3.8-flash', 'gemini-3.5-flash']
};

const CATEGORIES = [
  { name: 'Ladder', emoji: '🪜' },
  { name: 'Wheelchair', emoji: '🦽' },
  { name: 'Agricultural Tools', emoji: '🚜' },
  { name: 'Water Pump', emoji: '🚰' },
  { name: 'Bicycle', emoji: '🚲' },
  { name: 'Books', emoji: '📚' },
  { name: 'Tables & Chairs', emoji: '🪑' },
  { name: 'Medical Equipment', emoji: '🩺' },
  { name: 'School Supplies', emoji: '🎒' },
  { name: 'Construction Tools', emoji: '🧱' },
  { name: 'Electric Tools', emoji: '🔌' },
  { name: 'Generators', emoji: '⚡' },
  { name: 'Event & Wedding Items', emoji: '🎪' },
  { name: 'Fencing Tools', emoji: '🚧' },
  { name: 'Painting Tools', emoji: '🎨' },
  { name: 'Plumbing Tools', emoji: '🔧' },
  { name: 'Cleaning Equipment', emoji: '🧹' },
  { name: 'Farming Machines', emoji: '🌾' },
  { name: 'Sound & Lighting', emoji: '🔊' },
  { name: 'Cooking & Catering', emoji: '🍲' },
  { name: 'Party Decor', emoji: '🎈' },
  { name: 'Other', emoji: '📦' }
];

const CONDITIONS = ['New', 'Good', 'Fair', 'Worn but usable'];

const SERVICE_TYPES = [
  { name: 'Painter', emoji: '🎨', rate: 650, unit: 'day' },
  { name: 'Electrician', emoji: '⚡', rate: 800, unit: 'day' },
  { name: 'Fencing Worker', emoji: '🚧', rate: 750, unit: 'day' },
  { name: 'Plumber', emoji: '🔧', rate: 750, unit: 'day' },
  { name: 'Carpenter', emoji: '🪚', rate: 900, unit: 'day' },
  { name: 'Welder', emoji: '🧑‍🏭', rate: 1000, unit: 'day' },
  { name: 'Mason', emoji: '🧱', rate: 850, unit: 'day' },
  { name: 'Cleaning Worker', emoji: '🧹', rate: 500, unit: 'day' },
  { name: 'Event Helper', emoji: '🎪', rate: 600, unit: 'day' },
  { name: 'Generator Operator', emoji: '⚡', rate: 900, unit: 'day' },
  { name: 'Plaster Worker', emoji: '🧱', rate: 800, unit: 'day' },
  { name: 'Tile Worker', emoji: '◼️', rate: 850, unit: 'day' },
  { name: 'Roofer', emoji: '🏠', rate: 1000, unit: 'day' },
  { name: 'Gardener', emoji: '🌱', rate: 550, unit: 'day' },
  { name: 'Farm Labourer', emoji: '🌾', rate: 650, unit: 'day' },
  { name: 'Tractor Operator', emoji: '🚜', rate: 1100, unit: 'day' },
  { name: 'AC Technician', emoji: '❄️', rate: 950, unit: 'day' },
  { name: 'CCTV Technician', emoji: '📹', rate: 900, unit: 'day' },
  { name: 'Appliance Repair Worker', emoji: '🛠️', rate: 800, unit: 'day' },
  { name: 'Driver / Transport Helper', emoji: '🚚', rate: 850, unit: 'day' }
];

const OCCASIONAL_ITEMS = [
  { name: '5 KVA Generator', category: 'Generators', description: 'Generator suitable for weddings, functions and temporary power backup.', condition: 'Good', rate: 1800, rateUnit: 'day' },
  { name: '10 KVA Generator', category: 'Generators', description: 'Higher-capacity generator for marriage halls and large functions.', condition: 'Good', rate: 3000, rateUnit: 'day' },
  { name: 'Wedding Chairs (100)', category: 'Event & Wedding Items', description: 'Stackable chairs for marriages, meetings and community functions.', condition: 'Good', rate: 1200, rateUnit: 'event' },
  { name: 'Folding Tables (10)', category: 'Event & Wedding Items', description: 'Portable tables for functions, catering and exhibitions.', condition: 'Good', rate: 1000, rateUnit: 'event' },
  { name: 'Party Sound System', category: 'Sound & Lighting', description: 'Speakers and mixer for small functions and celebrations.', condition: 'Good', rate: 2200, rateUnit: 'event' },
  { name: 'LED Function Lights', category: 'Sound & Lighting', description: 'Decorative and utility lighting for events.', condition: 'Good', rate: 1500, rateUnit: 'event' },
  { name: 'Cooking Vessel Set', category: 'Cooking & Catering', description: 'Large vessels for marriage and community cooking.', condition: 'Good', rate: 1000, rateUnit: 'event' },
  { name: 'Wedding Decoration Set', category: 'Party Decor', description: 'Reusable backdrop and decoration items for functions.', condition: 'Good', rate: 1800, rateUnit: 'event' },
  { name: 'Pressure Washer', category: 'Cleaning Equipment', description: 'Useful for occasional deep cleaning of homes, halls and vehicles.', condition: 'Good', rate: 700, rateUnit: 'day' },
  { name: '20 KVA Generator', category: 'Generators', description: 'Heavy-duty backup power for large community events and halls.', condition: 'Good', rate: 4500, rateUnit: 'event' },
  { name: 'Plastic Chairs (200)', category: 'Event & Wedding Items', description: 'Large stackable chair set for village meetings and functions.', condition: 'Good', rate: 2200, rateUnit: 'event' },
  { name: 'Dining Tables (20)', category: 'Tables & Chairs', description: 'Foldable dining tables for community meals and functions.', condition: 'Good', rate: 1800, rateUnit: 'event' },
  { name: 'Commercial Gas Stove Set', category: 'Cooking & Catering', description: 'Large cooking stove setup for temporary community kitchens.', condition: 'Good', rate: 1600, rateUnit: 'event' },
  { name: 'Large Cooking Vessel Set', category: 'Cooking & Catering', description: 'Extra-large vessels for feeding large groups at events.', condition: 'Good', rate: 1800, rateUnit: 'event' },
  { name: 'Projector + Screen', category: 'Sound & Lighting', description: 'Portable projector and screen for meetings, classes and events.', condition: 'Good', rate: 1200, rateUnit: 'event' },
  { name: 'Microphone Set', category: 'Sound & Lighting', description: 'Wireless microphones and small mixer for announcements and programs.', condition: 'Good', rate: 900, rateUnit: 'event' },
  { name: 'Decorative Canopy Set', category: 'Party Decor', description: 'Reusable canopy and fabric decoration for outdoor functions.', condition: 'Good', rate: 2500, rateUnit: 'event' },
  { name: 'Community Cleaning Kit', category: 'Cleaning Equipment', description: 'Mops, buckets, brushes and other equipment for one-day cleanups.', condition: 'Good', rate: 500, rateUnit: 'day' },
  { name: 'Portable Water Tank (1000L)', category: 'Water Pump', description: 'Temporary water storage for events, worksites and community needs.', condition: 'Good', rate: 900, rateUnit: 'day' },
  { name: 'Wheelchair Ramp', category: 'Medical Equipment', description: 'Portable access ramp for temporary use at homes and community events.', condition: 'Good', rate: 600, rateUnit: 'day' }
];

const AI_KEYWORDS = [
  [['wedding', 'marriage', 'function', 'party', 'reception', 'celebration', 'birthday', 'festival', 'event', 'hall', 'kalyanam', 'shaadi', 'திருமணம்', 'கல்யாணம்', 'விழா', 'शादी', 'विवाह', 'समारोह', '200 people', '100 people', 'guests'],
  ['Event & Wedding Items', 'Tables & Chairs', 'Sound & Lighting', 'Party Decor', 'Cooking & Catering', 'Generators']],
  [['paint', 'painting', 'whitewash', 'colour', 'color', 'wall', 'பெயிண்ட்', 'வண்ணம்', 'पेंट', 'रंग'],
  ['Painter', 'Painting Tools', 'Ladder']],
  [['electric', 'wiring', 'light', 'current', 'power cut', 'current kuthu', 'மின்', 'வயரிங்', 'बिजली'],
  ['Electrician', 'Electric Tools', 'Generators']],
  [['fence', 'fencing', 'boundary', 'வேலி', 'बाड़'],
  ['Fencing Worker', 'Fencing Tools']],
  [['water', 'pump', 'tap', 'pipe', 'leak', 'plumb', 'tank', 'தண்ணீர்', 'குழாய்', 'पानी', 'पंप', 'नल'],
  ['Plumber', 'Water Pump', 'Plumbing Tools']],
  [['repair', 'fix', 'broken', 'carpent', 'wood', 'door', 'window', 'weld', 'gate', 'பழுது', 'मरम्मत'],
  ['Carpenter', 'Welder', 'Electrician', 'Plumber']],
  [['farm', 'field', 'crop', 'harvest', 'plough', 'tractor', 'irrigat', 'விவசாய', 'வயல்', 'खेत', 'किसान', 'खेती'],
  ['Agricultural Tools', 'Farming Machines', 'Water Pump', 'Tractor Operator']],
  [['clean', 'sweep', 'wash', 'dust', 'சுத்த', 'सफाई'],
  ['Cleaning Worker', 'Cleaning Equipment']],
  [['generator', 'inverter', 'backup', 'ஜெனரேட்டர்', 'जनरेटर'],
  ['Generators', 'Electric Tools', 'Generator Operator']],
  [['tomorrow', 'urgent', 'today', 'immediately'],
  ['Generators', 'Painter', 'Electrician', 'Plumber']],
  [['roof', 'height', 'climb', 'ladder', 'ஏணி', 'सीढ़ी'],
  ['Ladder', 'Painting Tools', 'Roofer']],
  [['table', 'chair', 'seat', 'நாற்காலி', 'கதிரை', 'कुर्सी', 'मेज़'],
  ['Tables & Chairs', 'Event & Wedding Items']],
  [['cook', 'food', 'catering', 'kitchen', 'biryani', 'சமையல்', 'खाना', 'रसोई'],
  ['Cooking & Catering']],
  [['sound', 'speaker', 'mic', 'dj', 'lighting', 'ஒலி', 'साउंड'],
  ['Sound & Lighting']],
  [['wheelchair', 'hospital', 'medical', 'patient', 'elder', 'first aid', 'health', 'ramp', 'மருத்துவ', 'अस्पताल'],
  ['Wheelchair', 'Medical Equipment']],
  [['book', 'school', 'study', 'student', 'exam', 'desk', 'class', 'புத்தகம்', 'किताब'],
  ['Books', 'School Supplies']],
  [['cycle', 'bicycle', 'bike', 'சைக்கிள்', 'साइकिल'],
  ['Bicycle']]
];

const DEMO_LOCATIONS = [
  { label: 'Madurai Central', lat: 9.9252, lon: 78.1198, address: 'Meenakshi Amman Area, Madurai, Tamil Nadu' },
  { label: 'Anna Nagar', lat: 9.9219, lon: 78.1415, address: 'Anna Nagar Main Rd, Madurai, Tamil Nadu' },
  { label: 'Tallakulam', lat: 9.9301, lon: 78.1112, address: 'Tallakulam, Madurai, Tamil Nadu' },
  { label: 'KK Nagar', lat: 9.9389, lon: 78.1280, address: 'KK Nagar, Madurai, Tamil Nadu' },
  { label: 'Village Hall', lat: 9.9210, lon: 78.1325, address: 'Community Village Hall, Madurai, Tamil Nadu' }
];

const ADMIN_FAQS = [
  {
    q: 'How does borrowing & returning items work?',
    a: 'Click "Request to borrow" on any available item, add your return date and address, then send. You can immediately connect with the owner via in-app Chat or WhatsApp. Once approved, the item status updates to "On loan" until the owner marks it returned.'
  },
  {
    q: 'How do WhatsApp connecting messages work?',
    a: 'Whenever you request an item, book a service worker, or register as a worker, The Commons auto-generates a formatted WhatsApp message containing all booking details, cost estimate, and a Google Maps directions link — just tap "Open WhatsApp" to send directly.'
  },
  {
    q: 'How do I get the ✓ Verified badge?',
    a: 'Submit a verification request using the Ask Admin form (select "Worker Verification" or "General Question") or register as a service worker. An admin verifies your details and turns on your ✓ Verified trust badge.'
  },
  {
    q: 'How is worker travel cost calculated?',
    a: 'Total estimate = (Daily Rate × Days) + (One-way Distance in km × Travel Rate ₹/km). You can adjust the days, km, and travel rate live inside the Request Worker modal before sending.'
  },
  {
    q: 'Is courier delivery separate from item lending?',
    a: 'Yes! Borrowers can choose Self Pickup/Return or Arrange Careful Courier. Courier fees are tracked separately in the Logistics tab with live status updates: Requested → Picked up → In transit → Delivered.'
  },
  {
    q: 'How do I switch the app to Tamil, Hindi, or another language?',
    a: 'Tap the floating blue 🌐 language pill at the bottom-right corner and choose from 20 Indian languages (Tamil, Hindi, Telugu, Kannada, Malayalam, Marathi, Bengali, and more).'
  }
];

const QUERY_CATEGORIES = [
  'General Question',
  'Borrowing / Lending Issue',
  'Worker Verification',
  'Courier / Delivery Help',
  'Safety / Dispute',
  'Feature Request / Feedback'
];

