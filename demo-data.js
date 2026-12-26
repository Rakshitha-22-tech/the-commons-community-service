function buildInitialSeed() {
  const now = Date.now();
  const day = 86400000;
  const iso = (daysAgo) => new Date(now - daysAgo * day).toISOString();

  const resources = [
    { id: 'res-01', name: 'Aluminium Step Ladder (8ft)', category: 'Ladder', description: 'Sturdy 8-foot ladder, great for roof and painting work.', condition: 'Good', ownerName: 'Rajan K.', ownerUid: 'uid-rajan', contact: '9876543211', location: '9.9252, 78.1198', status: 'available', borrowedBy: null, dateAdded: iso(9) },
    { id: 'res-02', name: 'Manual Wheelchair', category: 'Wheelchair', description: 'Foldable wheelchair, lightly used, easy to fold into a car boot.', condition: 'Good', ownerName: 'Meena S.', ownerUid: 'uid-meena', contact: '9876543210', location: '9.9312, 78.1260', status: 'available', borrowedBy: null, dateAdded: iso(7) },
    { id: 'res-03', name: 'Diesel Water Pump', category: 'Water Pump', description: '2HP pump, useful for irrigation during dry spells.', condition: 'Fair', ownerName: 'Suresh P.', ownerUid: 'uid-suresh', contact: '9876543212', location: '9.9145, 78.1050', status: 'borrowed', borrowedBy: 'Anita R.', dateAdded: iso(14) },
    { id: 'res-04', name: "Children's Story Book Set (20 books)", category: 'Books', description: 'Illustrated story books for ages 5â€“10, great for the school holidays.', condition: 'Good', ownerName: 'Latha V.', ownerUid: 'uid-latha', contact: '9876543213', location: '9.9389, 78.1180', status: 'available', borrowedBy: null, dateAdded: iso(3) },
    { id: 'res-05', name: 'Cordless Drill Set', category: 'Electric Tools', description: '18V drill with two batteries and a bit set.', condition: 'New', ownerName: 'Rajan K.', ownerUid: 'uid-rajan', contact: '9876543211', location: '9.9252, 78.1198', status: 'available', borrowedBy: null, dateAdded: iso(1) },
    { id: 'res-06', name: 'Folding Tables (2) + Chairs (8)', category: 'Tables & Chairs', description: 'Good for community functions, weddings and study groups.', condition: 'Good', ownerName: 'Village Hall Committee', ownerUid: 'uid-hall', contact: '9876543214', location: '9.9210, 78.1325', status: 'available', borrowedBy: null, dateAdded: iso(5) },
    { id: 'res-07', name: 'Hand Sprayer (16L)', category: 'Agricultural Tools', description: 'Manual sprayer for garden and small farm use.', condition: 'Good', ownerName: 'Murugan S.', ownerUid: 'uid-murugan', contact: '9876543215', location: '9.9080, 78.1120', status: 'available', borrowedBy: null, dateAdded: iso(6) },
    { id: 'res-08', name: 'Rotary Tiller', category: 'Farming Machines', description: 'Small tiller suitable for vegetable plots and garden preparation.', condition: 'Good', ownerName: 'Farmers Group', ownerUid: 'uid-farmers', contact: '9876543216', location: '9.9020, 78.1280', status: 'available', borrowedBy: null, dateAdded: iso(8) },
    { id: 'res-09', name: 'Extension Cable 30m', category: 'Electric Tools', description: 'Heavy-duty extension cable for temporary work and events.', condition: 'Good', ownerName: 'Selvam R.', ownerUid: 'uid-selvam', contact: '9876543217', location: '9.9350, 78.1390', status: 'available', borrowedBy: null, dateAdded: iso(4) },
    { id: 'res-10', name: 'Pipe Wrench Set', category: 'Plumbing Tools', description: 'Mixed-size pipe wrench set for household plumbing repairs.', condition: 'Good', ownerName: 'Arun K.', ownerUid: 'uid-arun', contact: '9876543218', location: '9.9188, 78.1142', status: 'available', borrowedBy: null, dateAdded: iso(10) },
    { id: 'res-11', name: 'Wall Painting Roller Kit', category: 'Painting Tools', description: 'Rollers, trays and extension handle for room painting.', condition: 'Good', ownerName: 'Kannan P.', ownerUid: 'uid-kannan', contact: '9876543219', location: '9.9295, 78.1095', status: 'available', borrowedBy: null, dateAdded: iso(11) },
    { id: 'res-12', name: 'Safety Helmet Set (10)', category: 'Construction Tools', description: 'Reusable safety helmets for community construction work.', condition: 'Good', ownerName: 'Builders Association', ownerUid: 'uid-builders', contact: '9876543220', location: '9.9410, 78.1220', status: 'available', borrowedBy: null, dateAdded: iso(12) },
    { id: 'res-13', name: 'First Aid Kit â€” Community', category: 'Medical Equipment', description: 'General first-aid supplies for community programs and travel.', condition: 'New', ownerName: 'Community Health Group', ownerUid: 'uid-health', contact: '9876543221', location: '9.9268, 78.1360', status: 'available', borrowedBy: null, dateAdded: iso(13) },
    { id: 'res-14', name: 'School Desk Set (10)', category: 'School Supplies', description: 'Student desks and chairs for temporary classes and study camps.', condition: 'Good', ownerName: 'School Support Group', ownerUid: 'uid-school', contact: '9876543222', location: '9.9330, 78.1025', status: 'available', borrowedBy: null, dateAdded: iso(15) },
    { id: 'res-15', name: 'Bicycle Repair Stand', category: 'Bicycle', description: 'Basic stand and tools for community bicycle maintenance.', condition: 'Good', ownerName: 'Cycle Club', ownerUid: 'uid-cycle', contact: '9876543223', location: '9.9165, 78.1255', status: 'available', borrowedBy: null, dateAdded: iso(16) },
    ...OCCASIONAL_ITEMS.map((x, i) => ({
      ...x,
      id: 'occ-' + String(i + 1).padStart(2, '0'),
      ownerName: 'Community Sharing Pool',
      ownerUid: 'uid-pool',
      contact: '9876543210',
      location: '9.9255, 78.1195',
      status: 'available',
      borrowedBy: null,
      dateAdded: iso(i + 1),
      shareable: true
    }))
  ];

  const requests = [
    {
      id: 'req-01',
      resourceId: 'res-03',
      resourceName: 'Diesel Water Pump',
      ownerName: 'Suresh P.',
      ownerUid: 'uid-suresh',
      requesterName: 'Anita R.',
      requesterUid: 'uid-anita',
      message: 'Need it for two days for the paddy field.',
      status: 'approved',
      requestDate: iso(2),
      dueDate: new Date(now + 2 * day).toISOString().slice(0, 10),
      senderAddress: 'West Street, Melur Road, Madurai',
      courier: 'self',
      courierFee: 0
    },
    {
      id: 'req-02',
      resourceId: 'res-01',
      resourceName: 'Aluminium Step Ladder (8ft)',
      ownerName: 'Rajan K.',
      ownerUid: 'uid-rajan',
      requesterName: 'Prasad (Admin)',
      requesterUid: 'uid-admin',
      message: 'Need to hang festival lights outside the community hall tomorrow.',
      status: 'pending',
      requestDate: iso(0.5),
      dueDate: new Date(now + 3 * day).toISOString().slice(0, 10),
      senderAddress: '12 Gandhi Nagar, Madurai',
      courier: 'self',
      courierFee: 0
    },
    {
      id: 'req-03',
      resourceId: 'res-02',
      resourceName: 'Manual Wheelchair',
      ownerName: 'Meena S.',
      ownerUid: 'uid-meena',
      requesterName: 'Latha V.',
      requesterUid: 'uid-latha',
      message: 'Returned in clean condition. Thank you!',
      status: 'returned',
      requestDate: iso(6)
    }
  ];

  const serviceWorkers = [
    {
      id: 'wrk-01',
      name: 'Karthik M.',
      phone: '9876501122',
      skill: 'Electrician',
      experience: 7,
      rate: 800,
      unit: 'day',
      area: 'Madurai North',
      workLocation: '9.9362, 78.1288',
      availability: 'Available today',
      transport: 'Own vehicle',
      about: 'Licensed residential electrician for wiring, inverter setup, and event lighting.',
      registeredBy: 'Karthik M.',
      status: 'available',
      createdAt: iso(10)
    },
    {
      id: 'wrk-02',
      name: 'Senthil R.',
      phone: '9876503344',
      skill: 'Painter',
      experience: 5,
      rate: 650,
      unit: 'day',
      area: 'Anna Nagar',
      workLocation: '9.9219, 78.1415',
      availability: 'Weekdays',
      transport: 'Own vehicle',
      about: 'Interior, exterior, and quick festive wall repainting with neat finishing.',
      registeredBy: 'Senthil R.',
      status: 'available',
      createdAt: iso(6)
    },
    {
      id: 'wrk-03',
      name: 'Bala V.',
      phone: '9876505566',
      skill: 'Plumber',
      experience: 9,
      rate: 750,
      unit: 'day',
      area: 'Tallakulam',
      workLocation: '9.9301, 78.1112',
      availability: 'Available today',
      transport: 'Public transport',
      about: 'Pipe repairs, borewell pump installation, tank cleaning, and leak fixes.',
      registeredBy: 'Bala V.',
      status: 'available',
      createdAt: iso(4)
    }
  ];

  const workerRequests = [
    {
      id: 'wrq-01',
      requester: 'Prasad (Admin)',
      service: 'Electrician',
      rate: 800,
      days: 1,
      location: 'Village Hall, Madurai',
      travelKm: 4,
      travelRate: 8,
      total: 832,
      status: 'pending',
      createdAt: iso(1)
    }
  ];

  const logistics = [
    {
      id: 'log-01',
      item: 'Folding Tables (2) + Chairs (8)',
      direction: 'Lender â†’ Borrower',
      pickup: '9.9210, 78.1325',
      drop: '9.9389, 78.1180',
      fee: 150,
      status: 'Requested',
      user: 'Prasad (Admin)',
      createdAt: iso(0.4)
    }
  ];

  const reviews = [
    { id: 'rev-01', target: 'Rajan K.', from: 'Meena S.', stars: 5, text: 'Very helpful and well-maintained tools!', time: iso(8) },
    { id: 'rev-02', target: 'Meena S.', from: 'Latha V.', stars: 5, text: 'Quick response, wheelchair was spotless.', time: iso(5) },
    { id: 'rev-03', target: 'Suresh P.', from: 'Anita R.', stars: 4, text: 'Pump works well for field irrigation.', time: iso(2) },
    { id: 'rev-04', target: 'Village Hall Committee', from: 'Rajan K.', stars: 5, text: 'Reliable community event pool.', time: iso(12) }
  ];

  const verified = ['Rajan K.', 'Meena S.', 'Village Hall Committee', 'Community Sharing Pool', 'Community Health Group'];

  const messages = [
    {
      id: 'msg-01',
      from: 'Rajan K.',
      to: 'Prasad (Admin)',
      text: 'Hi! The 8ft ladder is ready for pickup anytime after 9 AM tomorrow.',
      time: iso(0.3)
    },
    {
      id: 'msg-02',
      from: 'Prasad (Admin)',
      to: 'Rajan K.',
      text: 'Thanks Rajan! I will come by around 9:30 AM and return it by evening.',
      time: iso(0.25)
    },
    {
      id: 'msg-03',
      from: 'Meena S.',
      to: 'Prasad (Admin)',
      text: 'Let me know if your team needs the wheelchair ramp for Saturdayâ€™s community camp.',
      time: iso(0.8)
    }
  ];

  const adminQueries = [
    {
      id: 'tkt-101',
      subject: 'Requesting âœ“ Verified badge for Electrician profile',
      category: 'Worker Verification',
      priority: 'high',
      reference: 'Electrician â€” Karthik M.',
      userName: 'Rajan K.',
      userEmail: 'rajan.k@example.com',
      userPhone: '9876543211',
      status: 'in-progress',
      isPublic: true,
      createdAt: iso(1.5),
      messages: [
        { id: 'qm-1', from: 'Rajan K.', isAdmin: false, text: 'Hi Admin, Karthik M. has completed 4 village jobs with great feedback. Can we verify his profile?', time: iso(1.5) },
        { id: 'qm-2', from: 'Admin Support', isAdmin: true, text: 'Thanks Rajan! We received his ID check and will confirm his verification badge shortly.', time: iso(1.2) }
      ]
    },
    {
      id: 'tkt-102',
      subject: 'Can our school borrow 100 wedding chairs for Annual Day?',
      category: 'Borrowing / Lending Issue',
      priority: 'normal',
      reference: 'Wedding Chairs (100)',
      userName: 'Meena S.',
      userEmail: 'meena.s@example.com',
      userPhone: '9876543210',
      status: 'resolved',
      isPublic: true,
      createdAt: iso(4),
      messages: [
        { id: 'qm-3', from: 'Meena S.', isAdmin: false, text: 'We are hosting a free school Annual Day program next Friday. Is community discount available for the chairs pool?', time: iso(4) },
        { id: 'qm-4', from: 'Admin Support', isAdmin: true, text: 'Yes! Educational & non-profit village events receive waived pool charges â€” only courier transport applies. Please submit a request and message us on WhatsApp.', time: iso(3.8) }
      ]
    }
  ];

  const users = [
    { uid: 'uid-admin', name: 'Prasad (Admin)', email: 'admin@thecommons.demo', password: 'password123', phone: '9876543210', role: 'admin' },
    { uid: 'uid-rajan', name: 'Rajan K.', email: 'rajan.k@example.com', password: 'password123', phone: '9876543211', role: 'member' },
    { uid: 'uid-meena', name: 'Meena S.', email: 'meena.s@example.com', password: 'password123', phone: '9876543210', role: 'member' },
    { uid: 'uid-suresh', name: 'Suresh P.', email: 'suresh.p@example.com', password: 'password123', phone: '9876543212', role: 'member' },
    { uid: 'uid-latha', name: 'Latha V.', email: 'latha.v@example.com', password: 'password123', phone: '9876543213', role: 'member' },
    { uid: 'uid-anita', name: 'Anita R.', email: 'anita.r@example.com', password: 'password123', phone: '9876543224', role: 'member' },
    { uid: 'uid-hall', name: 'Village Hall Committee', email: 'hall.committee@example.com', password: 'password123', phone: '9876543214', role: 'member' },
    { uid: 'uid-pool', name: 'Community Sharing Pool', email: 'community@example.com', password: 'password123', phone: '9876543210', role: 'member' },
    { uid: 'uid-murugan', name: 'Murugan S.', email: 'murugan@example.com', password: 'password123', phone: '9876543215', role: 'member' },
    { uid: 'uid-farmers', name: 'Farmers Group', email: 'farmers@example.com', password: 'password123', phone: '9876543216', role: 'member' },
    { uid: 'uid-selvam', name: 'Selvam R.', email: 'selvam@example.com', password: 'password123', phone: '9876543217', role: 'member' },
    { uid: 'uid-arun', name: 'Arun K.', email: 'arun@example.com', password: 'password123', phone: '9876543218', role: 'member' },
    { uid: 'uid-kannan', name: 'Kannan P.', email: 'kannan@example.com', password: 'password123', phone: '9876543219', role: 'member' },
    { uid: 'uid-builders', name: 'Builders Association', email: 'builders@example.com', password: 'password123', phone: '9876543220', role: 'member' },
    { uid: 'uid-health', name: 'Community Health Group', email: 'health@example.com', password: 'password123', phone: '9876543221', role: 'member' },
    { uid: 'uid-school', name: 'School Support Group', email: 'school@example.com', password: 'password123', phone: '9876543222', role: 'member' },
    { uid: 'uid-cycle', name: 'Cycle Club', email: 'cycle@example.com', password: 'password123', phone: '9876543223', role: 'member' }
  ];

  return { resources, requests, serviceWorkers, workerRequests, logistics, reviews, verified, messages, adminQueries, users };
}

