/* =========================================================
   THE COMMONS â€” Shared Data Catalog & Seed Data
   Matches https://the-commons-eb009.web.app exactly
   ========================================================= */

window.COMMONS_CONFIG = {
  // Default false: runs 100% offline/locally with instant BroadcastChannel
  // live sync across browser tabs â€” ideal for ideathon showcases.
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
  { name: 'Ladder', emoji: 'ðŸªœ' },
  { name: 'Wheelchair', emoji: 'ðŸ¦½' },
  { name: 'Agricultural Tools', emoji: 'ðŸšœ' },
  { name: 'Water Pump', emoji: 'ðŸš°' },
  { name: 'Bicycle', emoji: 'ðŸš²' },
  { name: 'Books', emoji: 'ðŸ“š' },
  { name: 'Tables & Chairs', emoji: 'ðŸª‘' },
  { name: 'Medical Equipment', emoji: 'ðŸ©º' },
  { name: 'School Supplies', emoji: 'ðŸŽ’' },
  { name: 'Construction Tools', emoji: 'ðŸ§±' },
  { name: 'Electric Tools', emoji: 'ðŸ”Œ' },
  { name: 'Generators', emoji: 'âš¡' },
  { name: 'Event & Wedding Items', emoji: 'ðŸŽª' },
  { name: 'Fencing Tools', emoji: 'ðŸš§' },
  { name: 'Painting Tools', emoji: 'ðŸŽ¨' },
  { name: 'Plumbing Tools', emoji: 'ðŸ”§' },
  { name: 'Cleaning Equipment', emoji: 'ðŸ§¹' },
  { name: 'Farming Machines', emoji: 'ðŸŒ¾' },
  { name: 'Sound & Lighting', emoji: 'ðŸ”Š' },
  { name: 'Cooking & Catering', emoji: 'ðŸ²' },
  { name: 'Party Decor', emoji: 'ðŸŽˆ' },
  { name: 'Other', emoji: 'ðŸ“¦' }
];

const CONDITIONS = ['New', 'Good', 'Fair', 'Worn but usable'];

const SERVICE_TYPES = [
  { name: 'Painter', emoji: 'ðŸŽ¨', rate: 650, unit: 'day' },
  { name: 'Electrician', emoji: 'âš¡', rate: 800, unit: 'day' },
  { name: 'Fencing Worker', emoji: 'ðŸš§', rate: 750, unit: 'day' },
  { name: 'Plumber', emoji: 'ðŸ”§', rate: 750, unit: 'day' },
  { name: 'Carpenter', emoji: 'ðŸªš', rate: 900, unit: 'day' },
  { name: 'Welder', emoji: 'ðŸ§‘â€ðŸ­', rate: 1000, unit: 'day' },
  { name: 'Mason', emoji: 'ðŸ§±', rate: 850, unit: 'day' },
  { name: 'Cleaning Worker', emoji: 'ðŸ§¹', rate: 500, unit: 'day' },
  { name: 'Event Helper', emoji: 'ðŸŽª', rate: 600, unit: 'day' },
  { name: 'Generator Operator', emoji: 'âš¡', rate: 900, unit: 'day' },
  { name: 'Plaster Worker', emoji: 'ðŸ§±', rate: 800, unit: 'day' },
  { name: 'Tile Worker', emoji: 'â—¼ï¸', rate: 850, unit: 'day' },
  { name: 'Roofer', emoji: 'ðŸ ', rate: 1000, unit: 'day' },
  { name: 'Gardener', emoji: 'ðŸŒ±', rate: 550, unit: 'day' },
  { name: 'Farm Labourer', emoji: 'ðŸŒ¾', rate: 650, unit: 'day' },
  { name: 'Tractor Operator', emoji: 'ðŸšœ', rate: 1100, unit: 'day' },
  { name: 'AC Technician', emoji: 'â„ï¸', rate: 950, unit: 'day' },
  { name: 'CCTV Technician', emoji: 'ðŸ“¹', rate: 900, unit: 'day' },
  { name: 'Appliance Repair Worker', emoji: 'ðŸ› ï¸', rate: 800, unit: 'day' },
  { name: 'Driver / Transport Helper', emoji: 'ðŸšš', rate: 850, unit: 'day' }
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
  [['wedding', 'marriage', 'function', 'party', 'reception', 'celebration', 'birthday', 'festival', 'event', 'hall', 'kalyanam', 'shaadi', 'à®¤à®¿à®°à¯à®®à®£à®®à¯', 'à®•à®²à¯à®¯à®¾à®£à®®à¯', 'à®µà®¿à®´à®¾', 'à¤¶à¤¾à¤¦à¥€', 'à¤µà¤¿à¤µà¤¾à¤¹', 'à¤¸à¤®à¤¾à¤°à¥‹à¤¹', '200 people', '100 people', 'guests'],
  ['Event & Wedding Items', 'Tables & Chairs', 'Sound & Lighting', 'Party Decor', 'Cooking & Catering', 'Generators']],
  [['paint', 'painting', 'whitewash', 'colour', 'color', 'wall', 'à®ªà¯†à®¯à®¿à®£à¯à®Ÿà¯', 'à®µà®£à¯à®£à®®à¯', 'à¤ªà¥‡à¤‚à¤Ÿ', 'à¤°à¤‚à¤—'],
  ['Painter', 'Painting Tools', 'Ladder']],
  [['electric', 'wiring', 'light', 'current', 'power cut', 'current kuthu', 'à®®à®¿à®©à¯', 'à®µà®¯à®°à®¿à®™à¯', 'à¤¬à¤¿à¤œà¤²à¥€'],
  ['Electrician', 'Electric Tools', 'Generators']],
  [['fence', 'fencing', 'boundary', 'à®µà¯‡à®²à®¿', 'à¤¬à¤¾à¤¡à¤¼'],
  ['Fencing Worker', 'Fencing Tools']],
  [['water', 'pump', 'tap', 'pipe', 'leak', 'plumb', 'tank', 'à®¤à®£à¯à®£à¯€à®°à¯', 'à®•à¯à®´à®¾à®¯à¯', 'à¤ªà¤¾à¤¨à¥€', 'à¤ªà¤‚à¤ª', 'à¤¨à¤²'],
  ['Plumber', 'Water Pump', 'Plumbing Tools']],
  [['repair', 'fix', 'broken', 'carpent', 'wood', 'door', 'window', 'weld', 'gate', 'à®ªà®´à¯à®¤à¯', 'à¤®à¤°à¤®à¥à¤®à¤¤'],
  ['Carpenter', 'Welder', 'Electrician', 'Plumber']],
  [['farm', 'field', 'crop', 'harvest', 'plough', 'tractor', 'irrigat', 'à®µà®¿à®µà®šà®¾à®¯', 'à®µà®¯à®²à¯', 'à¤–à¥‡à¤¤', 'à¤•à¤¿à¤¸à¤¾à¤¨', 'à¤–à¥‡à¤¤à¥€'],
  ['Agricultural Tools', 'Farming Machines', 'Water Pump', 'Tractor Operator']],
  [['clean', 'sweep', 'wash', 'dust', 'à®šà¯à®¤à¯à®¤', 'à¤¸à¤«à¤¾à¤ˆ'],
  ['Cleaning Worker', 'Cleaning Equipment']],
  [['generator', 'inverter', 'backup', 'à®œà¯†à®©à®°à¯‡à®Ÿà¯à®Ÿà®°à¯', 'à¤œà¤¨à¤°à¥‡à¤Ÿà¤°'],
  ['Generators', 'Electric Tools', 'Generator Operator']],
  [['tomorrow', 'urgent', 'today', 'immediately'],
  ['Generators', 'Painter', 'Electrician', 'Plumber']],
  [['roof', 'height', 'climb', 'ladder', 'à®à®£à®¿', 'à¤¸à¥€à¤¢à¤¼à¥€'],
  ['Ladder', 'Painting Tools', 'Roofer']],
  [['table', 'chair', 'seat', 'à®¨à®¾à®±à¯à®•à®¾à®²à®¿', 'à®•à®¤à®¿à®°à¯ˆ', 'à¤•à¥à¤°à¥à¤¸à¥€', 'à¤®à¥‡à¤œà¤¼'],
  ['Tables & Chairs', 'Event & Wedding Items']],
  [['cook', 'food', 'catering', 'kitchen', 'biryani', 'à®šà®®à¯ˆà®¯à®²à¯', 'à¤–à¤¾à¤¨à¤¾', 'à¤°à¤¸à¥‹à¤ˆ'],
  ['Cooking & Catering']],
  [['sound', 'speaker', 'mic', 'dj', 'lighting', 'à®’à®²à®¿', 'à¤¸à¤¾à¤‰à¤‚à¤¡'],
  ['Sound & Lighting']],
  [['wheelchair', 'hospital', 'medical', 'patient', 'elder', 'first aid', 'health', 'ramp', 'à®®à®°à¯à®¤à¯à®¤à¯à®µ', 'à¤…à¤¸à¥à¤ªà¤¤à¤¾à¤²'],
  ['Wheelchair', 'Medical Equipment']],
  [['book', 'school', 'study', 'student', 'exam', 'desk', 'class', 'à®ªà¯à®¤à¯à®¤à®•à®®à¯', 'à¤•à¤¿à¤¤à¤¾à¤¬'],
  ['Books', 'School Supplies']],
  [['cycle', 'bicycle', 'bike', 'à®šà¯ˆà®•à¯à®•à®¿à®³à¯', 'à¤¸à¤¾à¤‡à¤•à¤¿à¤²'],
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
    a: 'Whenever you request an item, book a service worker, or register as a worker, The Commons auto-generates a formatted WhatsApp message containing all booking details, cost estimate, and a Google Maps directions link â€” just tap "Open WhatsApp" to send directly.'
  },
  {
    q: 'How do I get the âœ“ Verified badge?',
    a: 'Submit a verification request using the Ask Admin form (select "Worker Verification" or "General Question") or register as a service worker. An admin verifies your details and turns on your âœ“ Verified trust badge.'
  },
  {
    q: 'How is worker travel cost calculated?',
    a: 'Total estimate = (Daily Rate Ã— Days) + (One-way Distance in km Ã— Travel Rate â‚¹/km). You can adjust the days, km, and travel rate live inside the Request Worker modal before sending.'
  },
  {
    q: 'Is courier delivery separate from item lending?',
    a: 'Yes! Borrowers can choose Self Pickup/Return or Arrange Careful Courier. Courier fees are tracked separately in the Logistics tab with live status updates: Requested â†’ Picked up â†’ In transit â†’ Delivered.'
  },
  {
    q: 'How do I switch the app to Tamil, Hindi, or another language?',
    a: 'Tap the floating blue ðŸŒ language pill at the bottom-right corner and choose from 20 Indian languages (Tamil, Hindi, Telugu, Kannada, Malayalam, Marathi, Bengali, and more).'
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

