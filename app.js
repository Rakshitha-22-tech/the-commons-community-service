/* =========================================================
   THE COMMONS — Official Community Sharing Web App
   Strong Showcase Edition:
   - Live GPS + Interactive Pin Picker + Distance Sorting
   - Real-Time Natural Chat + Typing Indicators + Location Sharing
   - WhatsApp Connecting Messages on Items, Workers & Registrations
   - Full Ask Admin Helpdesk, Threaded Tickets, FAQs & Community Q&A
   ========================================================= */

let state = {
  profileName: null,
  view: 'browse',
  resources: [],
  requests: [],
  search: '',
  category: 'All',
  modalResource: null,
  modalService: null,
  modalProfile: false,
  modalReview: null,
  modalWhatsApp: null,
  nameDraft: '',
  loading: true,
  favorites: [],
  showFavoritesOnly: false,
  sort: 'newest',
  editingId: null,
  _formCategory: null,
  _formImage: null,
  serviceType: 'All',
  location: null,
  locAddress: '',
  locSource: '', // 'gps' | 'manual' | 'demo'
  locBusy: false,
  myAddress: (() => { try { return localStorage.getItem('commons:myaddr') || ''; } catch (e) { return ''; } })(),
  aiQuery: '',
  aiResult: null,
  aiBusy: false,
  registeredWorkers: [],
  registerSkill: null,
  workerRequests: [],
  messages: [],
  currentChat: 'Admin Support',
  chatFilter: '',
  logistics: [],
  reviews: [],
  verified: [],
  adminQueries: [],
  adminFilter: 'all',
  adminTab: 'tickets', // 'tickets' | 'faq'
  openFaqIdx: 0,
  mapFilter: 'all',
  mapPos: null,
  authMode: 'login', // 'login' | 'register'
  authRole: 'user', // 'user' | 'worker' | 'admin' | 'volunteer'
  authShowPw: false,
  authInterests: [],
  authDraft: {},
  loginLogs: [],
  dbTab: 'logs', // 'logs' | 'accounts' | 'collections' | 'credentials'
  dbCollection: 'loginLogs',
  dbSearch: '',
  dbEventFilter: 'ALL'
};

const $ = (sel) => document.querySelector(sel);
const root = () => document.getElementById('root');
const ADMIN_NAME = () => (window.COMMONS_CONFIG && window.COMMONS_CONFIG.ADMIN_NAME) || 'Admin Support';
const ADMIN_WA = () => (window.COMMONS_CONFIG && window.COMMONS_CONFIG.ADMIN_WHATSAPP) || '919876543210';

const esc = (s) =>
  String(s || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
const jsArg = (v) => esc(JSON.stringify(v));
const genId = (prefix = '') => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const catEmoji = (name) => (CATEGORIES.find((c) => c.name === name) || { emoji: '📦' }).emoji;
const initials = (name) =>
  (name || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const isRecent = (date) => date && Date.now() - new Date(date).getTime() < 7 * 86400000;

/* ---------------- Phone & WhatsApp Helpers ---------------- */
function normalizeWaNumber(raw) {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.length === 10) return '91' + digits; // India default
  return digits;
}
function lookupPhone(nameOrContact) {
  const direct = normalizeWaNumber(nameOrContact);
  if (direct.length >= 10) return direct;
  if (window.phoneDirectory && window.phoneDirectory[nameOrContact]) {
    const dir = normalizeWaNumber(window.phoneDirectory[nameOrContact]);
    if (dir.length >= 10) return dir;
  }
  return '';
}
function buildWaUrl(phone, text) {
  const num = normalizeWaNumber(phone);
  const enc = encodeURIComponent(String(text || ''));
  return num.length >= 10 ? `https://wa.me/${num}?text=${enc}` : `https://wa.me/?text=${enc}`;
}
function mapLinkFor(loc) {
  if (!loc) return '';
  const val = typeof loc === 'object' ? `${loc.lat},${loc.lon}` : String(loc).trim();
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(val)}&travelmode=driving`;
}
const contactHref = (value) => {
  const num = normalizeWaNumber(value);
  return num.length >= 10 ? 'https://wa.me/' + num : '';
};

function openWhatsAppModal({ title, recipientName, phone, message, chatTarget, note }) {
  const resolvedPhone = lookupPhone(phone) || lookupPhone(recipientName) || ADMIN_WA();
  state.modalWhatsApp = {
    title: title || 'Send WhatsApp Notification',
    recipientName: recipientName || 'Community Member',
    phone: resolvedPhone,
    message: message || '',
    chatTarget: chatTarget || '',
    note: note || 'Tap below to open WhatsApp with your pre-filled message and connect instantly.'
  };
  render();
}

/* ---------------- Toasts ---------------- */
function toast(msg) {
  const stack = document.getElementById('toastStack') || document.body;
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  stack.appendChild(t);
  while (stack.classList && stack.classList.contains('toast-stack') && stack.children.length > 3) {
    stack.firstChild.remove();
  }
  setTimeout(() => t.remove(), 2900);
}

/* ---------------- Distance Helpers ---------------- */
function parseLatLon(t) {
  const m = String(t || '').match(/^\s*(-?\d{1,3}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (!m) return null;
  const lat = +m[1], lon = +m[2];
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}
function haversineKm(a, b) {
  if (!a || !b) return null;
  const R = 6371;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLa = toRad(b.lat - a.lat), dLo = toRad(b.lon - a.lon);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function itemDistanceKm(loc) {
  if (!state.location || !loc) return null;
  const coords = typeof loc === 'object' ? loc : parseLatLon(loc);
  return coords ? haversineKm(state.location, coords) : null;
}
function formatDist(km) {
  if (km == null) return '';
  return km < 1 ? `${Math.round(km * 1000)} m away` : `${km.toFixed(1)} km away`;
}

/* ---------------- Unread Counters ---------------- */
function unreadMessagesCount() {
  if (!state.profileName) return 0;
  const adminMode = window.isAdmin();
  const aName = ADMIN_NAME();
  return (state.messages || []).filter((m) => {
    const toMe = m.to === state.profileName || (adminMode && m.to === aName);
    return toMe && m.from !== state.profileName && !m.read;
  }).length;
}
function unreadFromPerson(name) {
  const adminMode = window.isAdmin();
  const aName = ADMIN_NAME();
  return (state.messages || []).filter((m) => {
    const toMe = m.to === state.profileName || (adminMode && m.to === aName);
    return toMe && m.from === name && !m.read;
  }).length;
}
function openAdminQueriesCount() {
  return (state.adminQueries || []).filter((t) => t.status !== 'resolved').length;
}

/* ---------------- Storage Helpers ---------------- */
async function loadProfile() {
  try {
    const r = await window.storage.get('profile:name', false);
    return r ? r.value : null;
  } catch (e) { return null; }
}
async function loadFavorites() {
  try {
    const r = await window.storage.get('profile:favorites', false);
    return r ? JSON.parse(r.value) : [];
  } catch (e) { return []; }
}
async function saveFavorites(arr) {
  state.favorites = arr;
  try { await window.storage.set('profile:favorites', JSON.stringify(arr), false); } catch (e) { }
}
async function loadShared() {
  let resources = [], requests = [];
  try {
    const r = await window.storage.get('resources', true);
    resources = r ? JSON.parse(r.value) : [];
  } catch (e) { resources = []; }
  try {
    const r = await window.storage.get('requests', true);
    requests = r ? JSON.parse(r.value) : [];
  } catch (e) { requests = []; }
  return { resources, requests };
}
async function saveResources(arr) {
  state.resources = arr;
  try { await window.storage.set('resources', JSON.stringify(arr), true); }
  catch (e) { toast('Could not save — try again'); }
}
async function saveRequests(arr) {
  state.requests = arr;
  try { await window.storage.set('requests', JSON.stringify(arr), true); }
  catch (e) { toast('Could not save — try again'); }
}
async function saveAdminQueries(arr) {
  state.adminQueries = arr;
  try { await window.storage.set('adminQueries', JSON.stringify(arr), true); }
  catch (e) { toast('Could not save query — try again'); }
}
async function persistFeatures() {
  try {
    await window.storage.set('commons:features', JSON.stringify({
      workerRequests: state.workerRequests,
      logistics: state.logistics
    }), true);
  } catch (e) { }
}

/* ---------------- AI Keyword Matcher ---------------- */
function aiRecommendations(query) {
  const q = (query || '').toLowerCase().trim();
  if (q.length < 2) return [];
  const valid = new Set([...CATEGORIES.map((c) => c.name), ...SERVICE_TYPES.map((x) => x.name)]);
  const score = new Map();
  const add = (name, w) => { if (valid.has(name)) score.set(name, (score.get(name) || 0) + w); };

  for (const [words, picks] of AI_KEYWORDS) {
    let hit = 0;
    for (const w of words) if (q.includes(w)) hit++;
    if (hit) picks.forEach((c, i) => add(c, hit * 10 - i));
  }
  const tokens = q.split(/[^a-z0-9\u0900-\u097F\u0B80-\u0BFF&]+/).filter((t) => t.length >= 3);
  for (const name of valid) {
    const n = name.toLowerCase();
    if (q.includes(n)) add(name, 30);
    else if (tokens.some((t) => n.includes(t))) add(name, 12);
  }
  return [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x[0]);
}

/* ---------------- Auth Helpers & Trust ---------------- */
function authError(e) {
  const c = (e && e.code) || '';
  if (c.includes('missing-name')) return 'Please enter your full name.';
  if (c.includes('invalid-phone')) return 'Please enter a valid 10-digit WhatsApp / mobile number.';
  if (c.includes('invalid-admin-code')) return 'Invalid Admin access code. Please contact the authorized administrator.';
  if (c.includes('not-admin')) return 'This account does not have Admin access. Please contact the authorized administrator.';
  if (c.includes('name-taken')) return 'That name is already used. Please choose a different name.';
  if (c.includes('invalid-email')) return 'That email address is not valid.';
  if (c.includes('weak-password')) return 'Password must be at least 6 characters.';
  if (c.includes('email-already-in-use')) return 'This email already has an account. Switch to Sign In.';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) {
    return 'Incorrect email/phone or password. Please try again.';
  }
  if (c.includes('network')) return 'No internet connection.';
  return 'Something went wrong. Please try again.';
}

function ratingOf(name) {
  const l = (state.reviews || []).filter((x) => x.target === name);
  return l.length ? { avg: l.reduce((a, x) => a + x.stars, 0) / l.length, n: l.length } : null;
}

function trustBadge(name) {
  const r = ratingOf(name);
  const v = (state.verified || []).includes(name);
  return (
    (v ? '<span title="Verified by admin" style="color:var(--success);font-weight:700">✓ Verified</span> ' : '') +
    (r
      ? `<span style="color:var(--warning);font-weight:700">★ ${r.avg.toFixed(1)}</span> <span style="color:var(--muted)">(${r.n})</span>`
      : '<span style="color:var(--muted)">No ratings yet</span>')
  );
}

/* ---------------- Fast Surgical Search Helper ---------------- */
let _searchDebounce = null;
function scheduleBrowseRefresh() {
  clearTimeout(_searchDebounce);
  _searchDebounce = setTimeout(() => {
    if (state.view === 'browse') render();
  }, 120);
}

/* ---------------- User Actions ---------------- */
function homeViewForRole(role) {
  if (role === 'admin') return 'dashboard';
  if (role === 'worker') return 'workerHome';
  if (role === 'volunteer') return 'logistics';
  return 'browse';
}

function captureAuthDraft() {
  const d = { ...(state.authDraft || {}) };
  ['authName', 'authPhone', 'authEmail', 'authPass', 'authArea', 'authAddress', 'authSkill', 'authExp', 'authRate', 'authWorkLoc', 'authAvail', 'authTransport', 'authAbout', 'authOrg', 'authDesig', 'authAdminCode', 'authAdminWa', 'authVehicle', 'authHours'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) d[id] = el.value;
  });
  state.authDraft = d;
}

window.actions = {
  setAuthMode(mode) {
    captureAuthDraft();
    state.authMode = mode;
    render();
  },
  setAuthRole(role) {
    captureAuthDraft();
    state.authRole = role === 'customer' ? 'user' : role;
    render();
  },
  toggleAuthPw() {
    captureAuthDraft();
    state.authShowPw = !state.authShowPw;
    render();
  },
  toggleAuthInterest(label) {
    captureAuthDraft();
    const list = state.authInterests || [];
    state.authInterests = list.includes(label) ? list.filter((x) => x !== label) : [...list, label];
    render();
  },
  toggleMyAvailability() {
    const prof = window.myProfile ? window.myProfile() : {};
    const cur = prof.availability || 'Available today';
    const next = cur === 'Busy today' ? 'Available today' : 'Busy today';
    if (window.toggleWorkerAvailability) window.toggleWorkerAvailability(state.profileName, next);
    toast(`Status updated: ${next}`);
    render();
  },
  async signIn() {
    captureAuthDraft();
    const m = $('#authMsg');
    if (m) { m.className = 'auth-err'; m.textContent = ''; }
    const email = ($('#authEmail')?.value || '').trim();
    const phone = ($('#authPhone')?.value || '').trim();
    const name = ($('#authName')?.value || '').trim();
    const pass = $('#authPass')?.value || '';
    const ident = email || phone;
    if (!ident) { if (m) m.textContent = 'Please enter your registered email address or phone number.'; return; }
    try {
      const user = await window.fbAuth.signIn(ident, pass, { asRole: state.authRole || 'user', displayName: name });
      const role = user && user.role ? user.role : (window.myRole ? window.myRole() : 'user');
      state.view = homeViewForRole(role);
      state.authDraft = {};
      toast(`Welcome back, ${state.profileName} (${role.toUpperCase()})`);
      render();
    } catch (e) {
      if (m) m.textContent = authError(e);
    }
  },
  async signUp(ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    captureAuthDraft();
    const m = $('#authMsg');
    if (m) { m.className = 'auth-err'; m.textContent = ''; }
    const role = (state.authRole === 'customer' ? 'user' : state.authRole) || 'user';
    const d = state.authDraft;
    const terms = document.getElementById('authTerms');
    if (terms && !terms.checked) {
      if (m) m.textContent = 'Please accept the community trust guidelines to continue.';
      return;
    }
    const name = String(d.authName || '').trim();
    const phone = String(d.authPhone || '').trim();
    const email = String(d.authEmail || '').trim();
    const password = String(d.authPass || '');
    const area = String(d.authArea || '').trim();

    if (!name) { if (m) m.textContent = 'Please enter your full name.'; return; }
    if (!phone || phone.replace(/[^0-9]/g, '').length < 10) {
      if (m) m.textContent = 'Please enter a valid 10-digit WhatsApp / mobile number.';
      return;
    }
    if (!area) { if (m) m.textContent = 'Please enter your village, area, or city.'; return; }
    if (role === 'worker' && !d.authSkill) {
      if (m) m.textContent = 'Please select your primary skill / service.';
      return;
    }
    if (role === 'admin' && !String(d.authOrg || '').trim()) {
      if (m) m.textContent = 'Please enter your community / organization / ward name.';
      return;
    }

    try {
      const payload = {
        name,
        phone,
        email,
        password,
        role,
        area,
        address: String(d.authAddress || '').trim(),
        interests: state.authInterests || [],
        skill: d.authSkill || 'Electrician',
        experience: Number(d.authExp || 1),
        rate: Number(d.authRate || 650),
        workLocation: String(d.authWorkLoc || area || '').trim(),
        availability: d.authAvail || 'Available today',
        transport: d.authTransport || d.authVehicle || 'Own vehicle',
        about: String(d.authAbout || d.authHours || '').trim(),
        organization: String(d.authOrg || '').trim(),
        designation: String(d.authDesig || '').trim(),
        adminCode: String(d.authAdminCode || '').trim(),
        adminWhatsApp: String(d.authAdminWa || '').trim()
      };
      await window.fbAuth.signUp(payload);
      state.profileName = name;
      state.authDraft = {};
      state.authInterests = [];
      if (area) state.myAddress = payload.address || area;
      state.view = homeViewForRole(role);

      if (role === 'worker') {
        toast(`Welcome ${name}! Your Worker Portal is ready.`);
        const waText =
          `👷 *The Commons — New Worker Account Registered*\n` +
          `• Name: ${name}\n` +
          `• Skill: ${payload.skill}\n` +
          `• Experience: ${payload.experience} year(s)\n` +
          `• Daily Rate: ₹${payload.rate.toLocaleString('en-IN')}/day\n` +
          `• Area: ${area}\n` +
          `• Phone: ${phone}\n` +
          `• Availability: ${payload.availability}\n` +
          (payload.workLocation ? `• Map: ${mapLinkFor(payload.workLocation)}\n` : '') +
          `\nPlease review & enable my ✓ Verified badge!`;
        openWhatsAppModal({
          title: 'Send Worker Registration to Admin',
          recipientName: ADMIN_NAME(),
          phone: ADMIN_WA(),
          message: waText,
          chatTarget: ADMIN_NAME(),
          note: 'Your worker account and live service card are ready! Send this WhatsApp message to Admin for quick verification.'
        });
      } else if (role === 'admin') {
        toast(`Admin Console ready for ${payload.organization || name}!`);
        render();
      } else if (role === 'volunteer') {
        toast(`Welcome ${name}! Your Volunteer Delivery Hub is ready.`);
        render();
      } else {
        toast(`Welcome to The Commons, ${name}!`);
        render();
      }
    } catch (e) {
      if (m) m.textContent = authError(e);
    }
  },
  async demoLogin(role) {
    if (window.fbAuth.demoSignIn) {
      const r = role === 'customer' ? 'user' : role;
      await window.fbAuth.demoSignIn(r);
      state.view = homeViewForRole(r);
      state.authDraft = {};
      const label = r === 'admin' ? 'Admin Console' : r === 'worker' ? 'Worker Portal (Karthik M.)' : r === 'volunteer' ? 'Volunteer Hub' : 'User Portal (Rajan K.)';
      toast(`Signed in: ${label}`);
      render();
    }
  },
  setDbTab(t) { state.dbTab = t; render(); },
  setDbCollection(c) { state.dbCollection = c; render(); },
  setDbSearch(v) { state.dbSearch = v; render(); },
  setDbEventFilter(v) { state.dbEventFilter = v; render(); },
  refreshDatabase() {
    if (window.getLoginLogs) state.loginLogs = window.getLoginLogs();
    toast('Database refreshed live');
    render();
  },
  copyDbKey(key) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(key).then(() => toast('Copied: ' + key)).catch(() => toast(key));
    } else {
      toast(key);
    }
  },
  exportLoginLogsCSV() {
    const logs = window.getLoginLogs ? window.getLoginLogs() : (state.loginLogs || []);
    const rows = [['Timestamp', 'Event', 'Name', 'Identifier (Email/Phone)', 'Role', 'Method', 'Status', 'Reason', 'Tab ID', 'Browser']];
    logs.forEach((l) =>
      rows.push([l.timestamp, l.event, l.name, l.identifier, l.role, l.method, l.status, l.reason, l.tabId, l.browser])
    );
    const csv = rows.map((r) => r.map((v) => '"' + String(v || '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'the-commons-login-logs.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('Exported Login Logs CSV');
  },
  exportFullDBJson() {
    const snap = window.getDatabaseSnapshot ? window.getDatabaseSnapshot() : { resources: state.resources, requests: state.requests };
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'the-commons-database-snapshot.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('Exported Database JSON (passwords redacted)');
  },
  clearLoginLogs() {
    if (!window.isAdmin()) return;
    if (!confirm('Clear login audit log entries from the local database?')) return;
    if (window.clearLoginLogs) window.clearLoginLogs();
    toast('Login logs cleared');
    render();
  },
  async forgot() {
    const m = $('#authMsg');
    const e = $('#authEmail')?.value.trim();
    if (!e) {
      if (m) { m.className = 'auth-err'; m.textContent = 'Type your email above first.'; }
      return;
    }
    try {
      await window.fbAuth.reset(e);
      if (m) {
        m.className = 'auth-err ok';
        m.textContent = window.COMMONS_CONFIG.USE_FIREBASE
          ? 'Password reset email sent. Check your inbox and spam.'
          : 'Demo mode: use admin@thecommons.demo / password123, rajan.k@example.com / password123, or create a new account.';
      }
    } catch (x) {
      if (m) { m.className = 'auth-err'; m.textContent = authError(x); }
    }
  },
  async enableNotifs() {
    if (!('Notification' in window)) {
      toast('Notifications are not supported in this browser');
      return;
    }
    const p = await Notification.requestPermission();
    toast(p === 'granted' ? 'Notifications enabled' : 'Notifications blocked');
  },
  profile() { state.modalProfile = true; render(); },
  closeProfile() { state.modalProfile = false; render(); },
  saveAdminWa() {
    const val = $('#adminWaInput')?.value.trim();
    if (window.updateAdminWhatsApp && window.updateAdminWhatsApp(val)) {
      toast('Admin WhatsApp number updated!');
      render();
    } else {
      toast('Enter a valid 10–12 digit WhatsApp number');
    }
  },
  resetDemo() {
    if (!confirm('Reset all demo resources, requests, chats, tickets, and workers back to initial showcase data?')) return;
    if (window.resetDemoData) window.resetDemoData();
    state.modalProfile = false;
    render();
  },
  closeWhatsApp() { state.modalWhatsApp = null; render(); },
  launchWhatsApp() {
    const mw = state.modalWhatsApp;
    if (!mw) return;
    const customPhone = $('#waPhoneInput')?.value.trim() || mw.phone;
    const customMsg = $('#waMsgInput')?.value || mw.message;
    const url = buildWaUrl(customPhone, customMsg);
    window.open(url, '_blank', 'noopener,noreferrer');
    toast('Opening WhatsApp…');
  },
  copyWhatsAppMsg() {
    const text = $('#waMsgInput')?.value || (state.modalWhatsApp && state.modalWhatsApp.message) || '';
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => toast('Message copied! Ready to paste in WhatsApp.')).catch(() => toast('Could not copy'));
    } else {
      toast('Select and copy the message text manually');
    }
  },
  goToChatFromWa() {
    const target = state.modalWhatsApp && state.modalWhatsApp.chatTarget;
    state.modalWhatsApp = null;
    if (target) {
      state.currentChat = target;
      if (window.markThreadRead) window.markThreadRead(target);
      state.view = 'messages';
    }
    render();
    scrollChatBottom();
  },
  openStatusWhatsApp(reqId) {
    const q = state.requests.find((x) => x.id === reqId);
    if (!q) return;
    const phone = lookupPhone(q.requesterName) || ADMIN_WA();
    const statusText = {
      approved: `APPROVED ✅ — You can arrange pickup/delivery now.`,
      declined: `DECLINED — Sorry, it isn't available right now.`,
      returned: `RETURNED 🎉 — Thank you for returning it in good condition!`
    }[q.status] || q.status.toUpperCase();
    const msg =
      `Hello ${q.requesterName},\n\n` +
      `Update from *The Commons* on your request:\n` +
      `• Item: ${q.resourceName || q.serviceName}\n` +
      `• Status: ${statusText}\n` +
      `• Owner: ${q.ownerName || state.profileName}\n` +
      (q.dueDate ? `• Due date: ${q.dueDate}\n` : '') +
      `\nLet's coordinate smoothly here on WhatsApp!`;
    openWhatsAppModal({
      title: `Notify ${q.requesterName} on WhatsApp`,
      recipientName: q.requesterName,
      phone,
      message: msg,
      chatTarget: q.requesterName
    });
  },
  openCourierWhatsApp(logId) {
    const l = state.logistics.find((x) => x.id === logId);
    if (!l) return;
    const msg =
      `🚚 *The Commons — Courier Dispatch*\n` +
      `• Item: ${l.item}\n` +
      `• Route: ${l.direction}\n` +
      `• Pickup: ${l.pickup}\n  ${mapLinkFor(l.pickup)}\n` +
      `• Drop: ${l.drop}\n  ${mapLinkFor(l.drop)}\n` +
      `• Fee: ₹${Number(l.fee || 0).toLocaleString('en-IN')}\n` +
      `• Status: ${l.status}`;
    openWhatsAppModal({
      title: 'Share Courier Details on WhatsApp',
      recipientName: 'Delivery Volunteer / Admin',
      phone: ADMIN_WA(),
      message: msg,
      chatTarget: ADMIN_NAME()
    });
  },
  rateOwner(id) {
    const r = state.resources.find((x) => x.id === id);
    if (!r) return;
    if (r.ownerName === state.profileName) { toast('You cannot rate yourself'); return; }
    state.modalReview = { ownerName: r.ownerName, resourceName: r.name, stars: 5 };
    render();
  },
  closeReview() { state.modalReview = null; render(); },
  async submitReview() {
    const mr = state.modalReview;
    if (!mr) return;
    const stars = Math.min(5, Math.max(1, parseInt($('#revStars')?.value || 5, 10)));
    const text = ($('#revText')?.value || '').trim().slice(0, 200);
    const list = state.reviews.filter((x) => !(x.target === mr.ownerName && x.from === state.profileName));
    list.push({ id: genId('rev-'), target: mr.ownerName, from: state.profileName, stars, text, time: new Date().toISOString() });
    state.reviews = list;
    state.modalReview = null;
    try {
      await window.storage.set('reviews', JSON.stringify(list), true);
      toast('Thanks for your review!');
    } catch (e) { toast('Could not save review'); }
    render();
  },
  async toggleVerify(name) {
    if (!window.isAdmin()) return;
    const l = state.verified.includes(name) ? state.verified.filter((n) => n !== name) : [...state.verified, name];
    state.verified = l;
    try {
      await window.storage.set('verified', JSON.stringify(l), true);
      toast(l.includes(name) ? name + ' verified ✓' : name + ' unverified');
    } catch (e) { toast('Only the admin can verify users'); }
    render();
  },
  async switchUser() { await window.fbAuth.signOut(); },
  setView(v) {
    state.view = v;
    state.modalResource = null;
    state.modalService = null;
    if (v === 'messages' && state.currentChat && window.markThreadRead) {
      window.markThreadRead(state.currentChat);
    }
    if (v !== 'add') {
      state.editingId = null;
      state._formCategory = null;
      state._formImage = null;
    }
    render();
    if (v === 'messages') scrollChatBottom();
  },
  setSearch(v) {
    state.search = v;
    scheduleBrowseRefresh();
  },
  setCategory(c) { state.category = c; render(); },
  setSort(v) { state.sort = v; render(); },
  setServiceType(v) { state.serviceType = v; render(); },
  setAiQuery(v) {
    state.aiQuery = v;
    state.search = v;
    state.aiResult = null;
    scheduleBrowseRefresh();
    clearTimeout(window._aiT);
    window._aiT = setTimeout(() => {
      const q = (state.aiQuery || '').trim();
      if (q.length >= 4 && !state.aiBusy && !state.aiResult && !aiRecommendations(q).length) {
        actions.askAI(true);
      }
    }, 750);
  },
  async askAI(silent) {
    const q = (state.aiQuery || '').trim();
    if (!q || state.aiBusy) return;
    if (!window.aiAsk) { toast('AI is not ready yet'); return; }
    state.aiBusy = true;
    render();
    try {
      const names = [...CATEGORIES.map((c) => c.name), ...SERVICE_TYPES.map((s) => s.name)];
      state.aiResult = await window.aiAsk(q, names);
    } catch (e) {
      state.aiResult = null;
      if (!silent) toast('Could not run AI search — showing quick suggestions');
    }
    state.aiBusy = false;
    render();
  },
  applyRecommendation(cat) {
    if (SERVICE_TYPES.some((s) => s.name === cat)) {
      state.serviceType = cat;
      state.view = 'workers';
    } else {
      state.category = cat;
      state.view = 'browse';
    }
    render();
  },

  /* -------- Live Location Actions -------- */
  useLocation() { state.mapPos = null; startLiveLocation(true); },
  setPresetLocation(idx) {
    const p = DEMO_LOCATIONS[idx];
    if (!p) return;
    state.location = { lat: p.lat, lon: p.lon, acc: 15 };
    state.locAddress = p.address;
    state.locSource = 'demo';
    state.myAddress = p.address;
    state.mapPos = null;
    try { localStorage.setItem('commons:myaddr', p.address); } catch (e) { }
    if (window.broadcastLiveLocation) window.broadcastLiveLocation(state.location, p.address);
    toast(`📍 Location set to ${p.label} — distances updated!`);
    render();
  },
  async findManualLocation(inputId) {
    const val = document.getElementById(inputId)?.value.trim();
    if (!val) { toast('Enter a town, street, or coordinates'); return; }
    toast('Searching location…');
    const pos = await geocodeText(val);
    if (!pos) { toast('Could not find that address. Try a nearby landmark or preset.'); return; }
    state.location = { lat: pos.lat, lon: pos.lon, acc: 25 };
    state.locAddress = val;
    state.locSource = 'manual';
    state.myAddress = val;
    state.mapPos = null;
    try { localStorage.setItem('commons:myaddr', val); } catch (e) { }
    if (window.broadcastLiveLocation) window.broadcastLiveLocation(state.location, val);
    toast('📍 Location updated — distances calculated!');
    render();
  },
  saveCurrentAsAddress() {
    if (!state.location) { toast('Turn on live location or pick a pin first'); return; }
    state.myAddress = state.locAddress || `${state.location.lat.toFixed(6)}, ${state.location.lon.toFixed(6)}`;
    try { localStorage.setItem('commons:myaddr', state.myAddress); } catch (e) { }
    toast('Saved as your address');
    render();
  },
  fillAddressFromGPS(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    if (state.location) {
      input.value = state.locAddress || `${state.location.lat.toFixed(5)}, ${state.location.lon.toFixed(5)}`;
      input.dataset.lat = state.location.lat;
      input.dataset.lon = state.location.lon;
      toast('Added your active location');
      return;
    }
    if (!navigator.geolocation) { toast('Location not supported — pick a preset on the Map tab'); return; }
    toast('Finding your GPS location…');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude, lon = pos.coords.longitude;
        input.value = await reverseGeocode(lat, lon);
        input.dataset.lat = lat;
        input.dataset.lon = lon;
        applyCurrentPosition(pos, false);
        toast('Current GPS address added');
      },
      () => toast('GPS unavailable — try selecting a preset on the Map tab'),
      { enableHighAccuracy: false, timeout: 10000 }
    );
  },

  /* -------- Worker Request + WhatsApp -------- */
  openService(id) {
    const base = SERVICE_TYPES.find((x) => x.name === id);
    const registered = state.registeredWorkers.find((x) => x.id === id);
    const s = registered
      ? { ...registered, name: registered.skill + ' — ' + registered.name, emoji: '👷', unit: 'day', travelRate: 8, phone: registered.phone }
      : { ...base, phone: ADMIN_WA() };
    if (!s) return;
    state.modalService = s;
    render();
  },
  updateServiceEstimate() {
    const s = state.modalService;
    if (!s) return;
    const days = Math.max(1, Number($('#svcDays')?.value || 1));
    const km = Math.max(0, Number($('#svcKm')?.value || 0));
    const travelRate = Math.max(0, Number($('#svcTravelRate')?.value || 8));
    const total = Number(s.rate) * days + km * travelRate;
    const el = $('#svcEstimateVal');
    if (el) el.textContent = '₹' + total.toLocaleString('en-IN');
  },
  closeService() { state.modalService = null; render(); },
  async requestService() {
    const s = state.modalService;
    if (!s) return;
    const days = Math.max(1, Number($('#svcDays')?.value || 1));
    const km = Math.max(0, Number($('#svcKm')?.value || 0));
    const travelRate = Math.max(0, Number($('#svcTravelRate')?.value || 8));
    const location = ($('#svcLocation')?.value || '').trim() || state.myAddress || 'To be confirmed';
    const note = ($('#svcNote')?.value || '').trim();
    const total = Number(s.rate) * days + km * travelRate;
    const targetPhone = s.phone || lookupPhone(s.name) || ADMIN_WA();

    state.requests = [
      ...state.requests,
      {
        id: genId('sreq-'),
        type: 'service',
        serviceName: s.name,
        workerPhone: targetPhone,
        requesterName: state.profileName,
        requesterUid: window.currentUserUid(),
        status: 'pending',
        days,
        km,
        travelRate,
        location,
        note,
        total,
        requestDate: new Date().toISOString()
      }
    ];
    await saveRequests(state.requests);

    // Also drop a natural request summary into in-app chat!
    if (window.chatSend) {
      const cardMsg = {
        id: genId('msg-'),
        from: state.profileName,
        to: s.name,
        text: `👷 Worker Request: ${s.name}\n• Duration: ${days} day(s)\n• Job Location: ${location}\n• Travel: ${km} km (₹${travelRate}/km)\n• Estimated Total: ₹${total.toLocaleString('en-IN')}${note ? `\n• Notes: ${note}` : ''}`,
        type: 'system-card',
        time: new Date().toISOString()
      };
      await window.chatSend(cardMsg, { skipAutoReply: false });
      state.messages = [...state.messages, cardMsg];
    }

    state.modalService = null;
    toast(`Worker request sent · estimated ₹${total.toLocaleString('en-IN')}`);

    // Pop WhatsApp connect modal immediately!
    const waText =
      `Hello ${s.name},\n\n` +
      `New job booking via *The Commons*:\n` +
      `• Customer: ${state.profileName}\n` +
      `• Days needed: ${days}\n` +
      `• Estimated total: ₹${total.toLocaleString('en-IN')} (₹${s.rate}/day + ${km} km travel)\n` +
      `• Job location: ${location}\n` +
      (location !== 'To be confirmed' ? `• Directions: ${mapLinkFor(location)}\n` : '') +
      (note ? `• Details: ${note}\n` : '') +
      `\nPlease reply to confirm your availability!`;
    openWhatsAppModal({
      title: `Connect with ${s.name} on WhatsApp`,
      recipientName: s.name,
      phone: targetPhone,
      message: waText,
      chatTarget: s.name,
      note: 'Your booking is saved AND posted to in-app Chat. Send this WhatsApp message to reach the worker immediately!'
    });
  },

  /* -------- Natural Chat Actions -------- */
  openChat(n) {
    state.currentChat = n;
    state.view = 'messages';
    if (window.markThreadRead) window.markThreadRead(n);
    render();
    scrollChatBottom();
  },
  setChatFilter(v) {
    state.chatFilter = v;
    render();
  },
  onChatTyping() {
    if (window.setTyping && state.currentChat) window.setTyping(state.currentChat);
  },
  sendQuickReply(text) {
    const x = $('#chatInput');
    if (x) { x.value = text; actions.sendChat(); }
  },
  sendChat() {
    const x = $('#chatInput');
    const text = (x?.value || '').trim();
    if (!text || !state.currentChat) return;
    const msg = {
      id: genId('msg-'),
      from: state.profileName,
      to: state.currentChat,
      text: text.slice(0, 1000),
      type: 'text',
      time: new Date().toISOString(),
      status: 'delivered'
    };
    x.value = '';
    state.messages = [...state.messages, msg];
    refreshChatThreadDOM();
    window.chatSend(msg).catch(() => toast('Could not send message'));
  },
  sendLocationInChat() {
    if (!state.currentChat) return;
    if (!state.location) {
      toast('Turning on location… or pick a preset on the Map tab');
      startLiveLocation(false);
      return;
    }
    const addr = state.locAddress || `${state.location.lat.toFixed(5)}, ${state.location.lon.toFixed(5)}`;
    const link = mapLinkFor(state.location);
    const msg = {
      id: genId('msg-'),
      from: state.profileName,
      to: state.currentChat,
      text: `📍 Live Location Shared: ${addr}`,
      type: 'loc-bubble',
      meta: { lat: state.location.lat, lon: state.location.lon, addr, link },
      time: new Date().toISOString(),
      status: 'delivered'
    };
    state.messages = [...state.messages, msg];
    refreshChatThreadDOM();
    window.chatSend(msg).catch(() => toast('Could not send location'));
    toast('📍 Location pin sent in chat!');
  },
  chatWhatsApp() {
    if (!state.currentChat) return;
    const phone = lookupPhone(state.currentChat) || ADMIN_WA();
    const msg = `Hi ${state.currentChat}, I'm ${state.profileName} messaging you from *The Commons* community app regarding a shared item/service.`;
    openWhatsAppModal({
      title: `Continue with ${state.currentChat} on WhatsApp`,
      recipientName: state.currentChat,
      phone,
      message: msg,
      chatTarget: state.currentChat
    });
  },

  /* -------- Ask Admin Helpdesk Actions -------- */
  setAdminFilter(f) { state.adminFilter = f; render(); },
  setAdminTab(t) { state.adminTab = t; render(); },
  toggleFaq(i) { state.openFaqIdx = state.openFaqIdx === i ? -1 : i; render(); },
  async submitAdminQuery(ev) {
    ev.preventDefault();
    const subject = $('#aqSubject')?.value.trim();
    const category = $('#aqCategory')?.value || 'General Question';
    const priority = $('#aqPriority')?.value || 'normal';
    const reference = $('#aqRef')?.value || '';
    const userPhone = $('#aqPhone')?.value.trim() || window.myPhone() || '';
    const text = $('#aqMessage')?.value.trim();
    const isPublic = $('#aqPublic')?.checked ?? false;
    if (!subject || !text) { toast('Please add a subject and your question'); return; }

    const ticket = {
      id: 'tkt-' + Math.floor(1000 + Math.random() * 9000),
      subject,
      category,
      priority,
      reference,
      userName: state.profileName,
      userEmail: window.myEmail(),
      userPhone,
      status: 'open',
      isPublic,
      createdAt: new Date().toISOString(),
      messages: [
        { id: genId('qm-'), from: state.profileName, isAdmin: window.isAdmin(), text, time: new Date().toISOString() }
      ]
    };
    const next = [ticket, ...(state.adminQueries || [])];
    await saveAdminQueries(next);
    toast(`Question submitted (#${ticket.id})!`);

    // Realistic auto-acknowledgement when demoing as a member solo
    if (!window.isAdmin() && !(window.getOnlineTabCount && window.getOnlineTabCount() > 1)) {
      setTimeout(async () => {
        const autoReply = {
          id: genId('qm-'),
          from: ADMIN_NAME(),
          isAdmin: true,
          text: `Thanks ${state.profileName}! We received your ${category.toLowerCase()} (#${ticket.id}). An admin will review this shortly. For urgent help, tap "Send to Admin WhatsApp".`,
          time: new Date().toISOString()
        };
        const updated = (state.adminQueries || []).map((t) =>
          t.id === ticket.id ? { ...t, status: 'in-progress', messages: [...t.messages, autoReply] } : t
        );
        await saveAdminQueries(updated);
        window.notify('Admin Support replied', `#${ticket.id}: ${subject}`);
        if (state.view === 'askAdmin') render();
      }, 1300);
    }

    if ($('#aqSubject')) $('#aqSubject').value = '';
    if ($('#aqMessage')) $('#aqMessage').value = '';
    render();
  },
  async replyAdminQuery(ticketId, presetText) {
    const input = document.getElementById('reply-' + ticketId);
    const text = (presetText || input?.value || '').trim();
    if (!text) return;
    const isAdmin = window.isAdmin();
    const msg = {
      id: genId('qm-'),
      from: isAdmin ? ADMIN_NAME() : state.profileName,
      isAdmin,
      text,
      time: new Date().toISOString()
    };
    const updated = (state.adminQueries || []).map((t) => {
      if (t.id !== ticketId) return t;
      return {
        ...t,
        status: isAdmin && t.status === 'open' ? 'in-progress' : t.status,
        messages: [...t.messages, msg]
      };
    });
    if (input) input.value = '';
    await saveAdminQueries(updated);
    toast(isAdmin ? 'Admin reply posted!' : 'Reply sent to Admin!');
    render();
  },
  async setTicketStatus(ticketId, status) {
    const updated = (state.adminQueries || []).map((t) => (t.id === ticketId ? { ...t, status } : t));
    await saveAdminQueries(updated);
    toast(`Ticket marked as ${status.replace('-', ' ')}`);
    render();
  },
  whatsappTicket(ticketId) {
    const t = (state.adminQueries || []).find((x) => x.id === ticketId);
    if (!t) return;
    const toMember = window.isAdmin() && t.userName !== state.profileName;
    const targetPhone = toMember ? (t.userPhone || lookupPhone(t.userName) || ADMIN_WA()) : ADMIN_WA();
    const targetName = toMember ? t.userName : ADMIN_NAME();
    const latest = t.messages[t.messages.length - 1];
    const msg =
      `🛡️ *The Commons — Helpdesk Ticket #${t.id}*\n` +
      `• Subject: ${t.subject}\n` +
      `• Category: ${t.category} | Priority: ${t.priority.toUpperCase()}\n` +
      `• Status: ${t.status.toUpperCase()}\n` +
      (t.reference ? `• Related item/worker: ${t.reference}\n` : '') +
      `• Latest message (${latest.from}): "${latest.text}"\n\n` +
      `Following up directly on WhatsApp!`;
    openWhatsAppModal({
      title: `WhatsApp ${targetName} (Ticket #${t.id})`,
      recipientName: targetName,
      phone: targetPhone,
      message: msg,
      chatTarget: ADMIN_NAME()
    });
  },
  whatsappNewQuery() {
    const subject = $('#aqSubject')?.value.trim() || 'Question for Admin';
    const cat = $('#aqCategory')?.value || 'General Question';
    const body = $('#aqMessage')?.value.trim() || 'Hi Admin, I have a question regarding The Commons platform.';
    const msg =
      `🛡️ *The Commons — Question for Admin*\n` +
      `• From: ${state.profileName}\n` +
      `• Category: ${cat}\n` +
      `• Subject: ${subject}\n\n` +
      `${body}`;
    openWhatsAppModal({
      title: 'Ask Admin Directly on WhatsApp',
      recipientName: ADMIN_NAME(),
      phone: ADMIN_WA(),
      message: msg,
      chatTarget: ADMIN_NAME()
    });
  },

  /* -------- Logistics -------- */
  createCourier(name, direction) {
    const pickup = $('#courierPickup')?.value.trim() || prompt('Pickup location', state.myAddress || '') || '';
    const drop = $('#courierDrop')?.value.trim() || prompt('Delivery location', '') || '';
    const fee = Number($('#courierFee')?.value || prompt('Courier charge (₹)', 100) || 0);
    if (!pickup || !drop) { toast('Please provide pickup and delivery locations'); return; }
    const entry = {
      id: genId('log-'),
      item: name,
      direction,
      pickup,
      drop,
      fee,
      status: 'Requested',
      user: state.profileName,
      createdAt: new Date().toISOString()
    };
    state.logistics.unshift(entry);
    persistFeatures();
    toast('Courier request created');
    state.view = 'logistics';
    actions.openCourierWhatsApp(entry.id);
  },
  advanceCourier(id) {
    const order = ['Requested', 'Picked up', 'In transit', 'Delivered'];
    state.logistics = state.logistics.map((l) => {
      if (l.id !== id) return l;
      const next = order[Math.min(order.length - 1, order.indexOf(l.status) + 1)] || 'Delivered';
      return { ...l, status: next };
    });
    persistFeatures();
    toast('Delivery status updated');
    render();
  },
  openMap(location) {
    if (!location) { toast('No location has been added yet'); return; }
    window.open(mapLinkFor(location), '_blank', 'noopener,noreferrer');
  },
  openContact(contact, name) {
    const phone = lookupPhone(contact) || lookupPhone(name);
    if (phone) {
      openWhatsAppModal({
        title: `Connect on WhatsApp`,
        recipientName: name || 'Community Member',
        phone,
        message: `Hi ${name || ''}, I'm ${state.profileName} contacting you from *The Commons* app!`,
        chatTarget: name || ''
      });
    } else {
      actions.openChat(String(name || contact || ADMIN_NAME()));
    }
  },
  setCurrentLocationField(inputId) {
    if (state.location) {
      const input = document.getElementById(inputId);
      if (input) input.value = `${state.location.lat.toFixed(6)}, ${state.location.lon.toFixed(6)}`;
      toast('Active location inserted');
      return;
    }
    if (!navigator.geolocation) { toast('Location not supported on this device'); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const input = document.getElementById(inputId);
        if (input) input.value = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        applyCurrentPosition(pos, false);
        toast('Current GPS location added');
      },
      () => toast('GPS unavailable — pick a preset location in the Map tab'),
      { enableHighAccuracy: false, timeout: 10000 }
    );
  },

  /* -------- Service Worker Registration + WhatsApp Connect -------- */
  setRegisterSkill(v) { state.registerSkill = v; render(); },
  async registerServiceWorker() {
    const name = $('#workerName')?.value.trim();
    const phone = $('#workerPhone')?.value.trim();
    const skill = state.registerSkill || $('#workerSkill')?.value;
    const experience = Math.max(0, Number($('#workerExperience')?.value || 0));
    const rate = Math.max(0, Number($('#workerRate')?.value || 0));
    const area = $('#workerArea')?.value.trim();
    const workLocation = $('#workerLocation')?.value.trim();
    const availability = $('#workerAvailability')?.value;
    const transport = $('#workerTransport')?.value;
    const about = $('#workerAbout')?.value.trim();
    if (!name || !phone || !skill || !rate || !area || !workLocation) {
      toast('Please complete the required worker details (including choosing a skill)');
      return;
    }
    const worker = {
      id: genId('wrk-'),
      name, phone, skill, experience, rate, unit: 'day',
      area, workLocation, availability, transport, about,
      registeredBy: state.profileName,
      status: 'available',
      createdAt: new Date().toISOString()
    };
    state.registeredWorkers = [worker, ...state.registeredWorkers];
    try { await window.storage.set('serviceWorkers', JSON.stringify(state.registeredWorkers), true); } catch (e) { }

    // Notify Admin Support in-app
    if (window.chatSend) {
      const regMsg = {
        id: genId('msg-'),
        from: state.profileName,
        to: ADMIN_NAME(),
        text: `👷 New Worker Registration: ${name} (${skill}) · ₹${rate}/day · ${area} · 📞 ${phone}`,
        type: 'system-card',
        time: new Date().toISOString()
      };
      await window.chatSend(regMsg, { skipAutoReply: true });
      state.messages = [...state.messages, regMsg];
    }

    state.registerSkill = null;
    toast('Service worker registered!');
    state.view = 'workers';

    // Immediately show WhatsApp connect message to Admin!
    const waText =
      `👷 *The Commons — New Service Worker Registration*\n` +
      `• Name: ${name}\n` +
      `• Skill: ${skill}\n` +
      `• Experience: ${experience} year(s)\n` +
      `• Daily Rate: ₹${rate.toLocaleString('en-IN')}/day\n` +
      `• Service Area: ${area}\n` +
      `• Availability: ${availability}\n` +
      `• Transport: ${transport}\n` +
      `• Worker Phone: ${phone}\n` +
      `• Work Location: ${workLocation}\n` +
      `• Directions: ${mapLinkFor(workLocation)}\n` +
      (about ? `• About: ${about}\n` : '') +
      `\nPlease approve and add the ✓ Verified badge when ready!`;

    openWhatsAppModal({
      title: 'Send Registration on WhatsApp',
      recipientName: ADMIN_NAME(),
      phone: ADMIN_WA(),
      message: waText,
      chatTarget: ADMIN_NAME(),
      note: 'Your worker profile is now live! Send this pre-filled WhatsApp message to the Admin for quick onboarding & verification.'
    });
  },
  unregisterServiceWorker(id) {
    if (!confirm('Remove this service worker registration?')) return;
    state.registeredWorkers = state.registeredWorkers.filter((w) => w.id !== id);
    window.storage.set('serviceWorkers', JSON.stringify(state.registeredWorkers), true).catch(() => { });
    toast('Worker registration removed');
    render();
  },

  /* -------- Favorites, Resources & Borrow Request + WhatsApp -------- */
  async toggleFavorite(id) {
    const has = state.favorites.includes(id);
    const arr = has ? state.favorites.filter((f) => f !== id) : [...state.favorites, id];
    await saveFavorites(arr);
    render();
  },
  toggleFavoritesOnly() { state.showFavoritesOnly = !state.showFavoritesOnly; render(); },
  editResource(id) {
    const r = state.resources.find((x) => x.id === id);
    if (!r) return;
    state.editingId = id;
    state._formCategory = r.category;
    state._formImage = r.image || null;
    state.view = 'add';
    render();
  },
  onPhotoSelected(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const max = 640;
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      state._formImage = c.toDataURL('image/jpeg', 0.65);
      URL.revokeObjectURL(img.src);
      render();
    };
    img.onerror = () => toast('Could not read that photo');
    img.src = URL.createObjectURL(file);
  },
  clearPhoto() { state._formImage = null; render(); },
  exportCSV() {
    const rows = [['Name', 'Category', 'Condition', 'Owner', 'Contact', 'Status', 'Borrowed By', 'Location', 'Date Added']];
    state.resources.forEach((r) =>
      rows.push([r.name, r.category, r.condition || '', r.ownerName, r.contact || '', r.status, r.borrowedBy || '', r.location || '', r.dateAdded])
    );
    const csv = rows.map((row) => row.map((v) => '"' + String(v || '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'the-commons-resources.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('Exported CSV file');
  },
  openRequest(id) { state.modalResource = state.resources.find((r) => r.id === id); render(); },
  closeModal() { state.modalResource = null; render(); },
  async sendRequest() {
    const res = state.modalResource;
    if (!res) return;
    const msg = $('#reqMsg') ? $('#reqMsg').value.trim() : '';
    const due = $('#reqDue') ? $('#reqDue').value : '';
    const addrEl = $('#reqAddr');
    const senderAddress = addrEl ? addrEl.value.trim() : '';
    const senderCoords = addrEl && addrEl.dataset.lat ? { lat: +addrEl.dataset.lat, lon: +addrEl.dataset.lon } : null;
    const courier = $('#reqCourier') ? $('#reqCourier').value : 'self';
    const courierFee = Number($('#reqCourierFee')?.value || 0);
    if (senderAddress) {
      state.myAddress = senderAddress;
      try { localStorage.setItem('commons:myaddr', senderAddress); } catch (e) { }
    }

    const reqs = [
      ...state.requests,
      {
        id: genId('req-'),
        resourceId: res.id,
        resourceName: res.name,
        ownerName: res.ownerName,
        ownerContact: res.contact || '',
        requesterName: state.profileName,
        requesterUid: window.currentUserUid(),
        ownerUid: res.ownerUid || (window.usersByName && window.usersByName[res.ownerName]) || '',
        message: msg,
        status: 'pending',
        requestDate: new Date().toISOString(),
        dueDate: due || null,
        senderAddress,
        senderCoords,
        courier,
        courierFee
      }
    ];
    await saveRequests(reqs);

    // Post an automatic message card into the owner's in-app Chat thread!
    if (window.chatSend) {
      const chatCard = {
        id: genId('msg-'),
        from: state.profileName,
        to: res.ownerName,
        text: `📦 Borrow Request: ${res.name}\n• Needed back by: ${due || 'Flexible'}\n• Delivery: ${courier === 'courier' ? `Courier (₹${courierFee})` : 'Self pickup/return'}\n${senderAddress ? `• Address: ${senderAddress}\n` : ''}${msg ? `• Note: "${msg}"` : ''}`,
        type: 'system-card',
        time: new Date().toISOString()
      };
      await window.chatSend(chatCard, { skipAutoReply: false });
      state.messages = [...state.messages, chatCard];
    }

    state.modalResource = null;
    toast('Request sent to ' + res.ownerName);

    // Immediately show WhatsApp Connect modal!
    const ownerPhone = lookupPhone(res.contact) || lookupPhone(res.ownerName) || ADMIN_WA();
    const waText =
      `Hello ${res.ownerName},\n\n` +
      `New borrow request on *The Commons*:\n` +
      `• Item: ${res.name}\n` +
      `• Borrower: ${state.profileName}\n` +
      `• Needed back by: ${due || 'To be discussed'}\n` +
      `• Delivery: ${courier === 'courier' ? `Careful Courier (₹${courierFee})` : 'Self pickup / return'}\n` +
      (senderAddress ? `• Borrower Address: ${senderAddress}\n` : '') +
      (senderCoords ? `• Location Link: ${mapLinkFor(senderCoords)}\n` : (senderAddress ? `• Map Search: ${mapLinkFor(senderAddress)}\n` : '')) +
      (msg ? `• Message: "${msg}"\n` : '') +
      `\nPlease reply here or approve in The Commons app!`;

    openWhatsAppModal({
      title: `Send Request to ${res.ownerName} on WhatsApp`,
      recipientName: res.ownerName,
      phone: ownerPhone,
      message: waText,
      chatTarget: res.ownerName,
      note: 'Your borrow request is saved AND sent to the owner in-app Chat. Tap below to also notify them directly on WhatsApp!'
    });
  },
  async approve(reqId) {
    const reqs = state.requests.map((r) => (r.id === reqId ? { ...r, status: 'approved' } : r));
    const target = reqs.find((r) => r.id === reqId);
    const resArr = state.resources.map((r) =>
      target && r.id === target.resourceId ? { ...r, status: 'borrowed', borrowedBy: target.requesterName } : r
    );
    await saveRequests(reqs);
    await saveResources(resArr);
    toast('Request approved ✅');
    render();
  },
  async decline(reqId) {
    await saveRequests(state.requests.map((r) => (r.id === reqId ? { ...r, status: 'declined' } : r)));
    toast('Request declined');
    render();
  },
  async markReturned(reqId) {
    const req = state.requests.find((r) => r.id === reqId);
    const reqs = state.requests.map((r) => (r.id === reqId ? { ...r, status: 'returned' } : r));
    const resArr = state.resources.map((r) =>
      req && r.id === req.resourceId ? { ...r, status: 'available', borrowedBy: null } : r
    );
    await saveRequests(reqs);
    await saveResources(resArr);
    toast('Marked as returned — thank you!');
    render();
  },
  async removeResource(id) {
    if (!confirm('Remove this resource from the Commons?')) return;
    await saveResources(state.resources.filter((r) => r.id !== id));
    toast('Resource removed');
    render();
  },
  selectCatOpt(name) { state._formCategory = name; render(); },
  async submitResource(ev) {
    ev.preventDefault();
    const name = $('#f_name').value.trim();
    const category = state._formCategory || 'Other';
    const description = $('#f_desc').value.trim();
    const condition = $('#f_cond').value;
    const contact = $('#f_contact').value.trim();
    const location = $('#f_location').value.trim();
    const image = state._formImage || null;
    if (!location) { toast('Please add the item location'); return; }
    if (!name) { toast('Please enter a resource name'); return; }

    if (state.editingId) {
      const arr = state.resources.map((r) =>
        r.id === state.editingId ? { ...r, name, category, description, condition, contact, location, image } : r
      );
      await saveResources(arr);
      toast('Resource updated');
    } else {
      const item = {
        id: genId('res-'),
        name, category, description, condition, contact, location, image,
        ownerName: state.profileName,
        ownerUid: window.currentUserUid(),
        status: 'available',
        borrowedBy: null,
        dateAdded: new Date().toISOString()
      };
      await saveResources([item, ...state.resources]);
      toast('Resource added to the Commons!');
    }
    state._formCategory = null;
    state._formImage = null;
    state.editingId = null;
    state.view = 'browse';
    render();
  }
};

/* ---------------- Views ---------------- */
function roleDisplayName(role) {
  if (role === 'admin') return 'Admin';
  if (role === 'worker') return 'Worker';
  if (role === 'volunteer') return 'Volunteer';
  return 'User';
}

function header() {
  if (!state.profileName) return '';
  const unreadChat = unreadMessagesCount();
  const openTickets = openAdminQueriesCount();
  const peers = window.getOnlineTabCount ? window.getOnlineTabCount() : 1;
  const role = window.myRole ? window.myRole() : 'user';
  const roleLabel = roleDisplayName(role);
  const subtitle = role === 'admin'
    ? 'Administration & Governance Console'
    : role === 'worker'
      ? 'Service Provider Portal · Jobs & Earnings'
      : role === 'volunteer'
        ? 'Logistics & Delivery Partner Hub'
        : 'Official Community Member Portal';

  let tabsHtml;
  if (role === 'admin') {
    tabsHtml = `
      ${tabBtn('dashboard', 'Overview')}
      ${tabBtn('database', '🗄️ Database & Logs')}
      ${tabBtn('askAdmin', '🛡️ Ask Admin', openTickets)}
      ${tabBtn('requests', 'Requests')}
      ${tabBtn('browse', 'Resources')}
      ${tabBtn('workers', 'Workers')}
      ${tabBtn('map', state.location ? '<span class="tab-dot"></span>Map' : 'Map')}
      ${tabBtn('messages', 'Chat', unreadChat)}
      ${tabBtn('logistics', 'Logistics')}
      ${tabBtn('add', 'Share')}
      ${tabBtn('activity', 'Activity')}`;
  } else if (role === 'worker') {
    tabsHtml = `
      ${tabBtn('workerHome', '👷 My Jobs')}
      ${tabBtn('workers', 'Workers')}
      ${tabBtn('map', state.location ? '<span class="tab-dot"></span>Map' : 'Map')}
      ${tabBtn('messages', 'Chat', unreadChat)}
      ${tabBtn('browse', 'Resources')}
      ${tabBtn('registerWorker', 'My Service Card')}
      ${tabBtn('askAdmin', '🛡️ Ask Admin')}
      ${tabBtn('activity', 'Activity')}`;
  } else if (role === 'volunteer') {
    tabsHtml = `
      ${tabBtn('logistics', '🚚 Delivery Hub')}
      ${tabBtn('map', state.location ? '<span class="tab-dot"></span>Map' : 'Map')}
      ${tabBtn('requests', 'Requests')}
      ${tabBtn('messages', 'Chat', unreadChat)}
      ${tabBtn('browse', 'Resources')}
      ${tabBtn('workers', 'Workers')}
      ${tabBtn('askAdmin', '🛡️ Ask Admin')}`;
  } else {
    tabsHtml = `
      ${tabBtn('browse', 'Resources')}
      ${tabBtn('workers', 'Workers')}
      ${tabBtn('map', state.location ? '<span class="tab-dot"></span>Map' : 'Map')}
      ${tabBtn('requests', 'Requests')}
      ${tabBtn('messages', 'Chat', unreadChat)}
      ${tabBtn('logistics', 'Logistics')}
      ${tabBtn('add', 'Share')}
      ${tabBtn('registerWorker', 'Become a Worker')}
      ${tabBtn('activity', 'Activity')}
      ${tabBtn('askAdmin', '🛡️ Ask Admin')}`;
  }

  return `
    <div class="topbar">
      <div class="brand">
        <div class="brand-mark">C</div>
        <div class="brand-text">
          <h1>The Commons</h1>
          <div class="tagline">${subtitle}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        ${peers > 1 ? `<span class="sync-pill"><span class="tab-dot"></span>Live Sync · ${peers} tabs</span>` : ''}
        <div class="userchip">
          <div class="av">${esc(initials(state.profileName))}</div>
          <strong>${esc(state.profileName)}</strong>
          <span class="role-badge ${role}">${roleLabel}</span>
          <button class="switch" onclick="actions.profile()">profile</button>
          <button class="switch" onclick="actions.enableNotifs()" title="Enable notifications">🔔</button>
          <button class="switch" onclick="actions.switchUser()">sign out</button>
        </div>
      </div>
    </div>
    <div class="tabs">${tabsHtml}</div>`;
}

function tabBtn(id, label, badgeCount) {
  const badge = badgeCount > 0 ? `<span class="tab-badge">${badgeCount}</span>` : '';
  return `<button class="${state.view === id ? 'active' : ''}" onclick="actions.setView('${id}')">${label}${badge}</button>`;
}

function gateView() {
  const showDemo = !(window.COMMONS_CONFIG && window.COMMONS_CONFIG.USE_FIREBASE);
  const mode = state.authMode || 'login';
  const role = (state.authRole === 'customer' ? 'user' : state.authRole) || 'user';
  const d = state.authDraft || {};
  const pwType = state.authShowPw ? 'text' : 'password';
  const interests = ['Borrowing tools', 'Event / Wedding items', 'Hiring workers', 'Sharing my items'];
  const roleMeta = {
    user: { em: '👤', title: 'User', sub: 'Borrow & share items', portal: 'Community Member Portal', desc: 'Blue member interface to borrow items, hire nearby workers, track requests, and chat live.' },
    worker: { em: '👷', title: 'Worker', sub: 'Offer skills & jobs', portal: 'Service Provider Portal', desc: 'Emerald worker workspace with My Jobs dashboard, availability toggle, rates & WhatsApp bookings.' },
    admin: { em: '🛡️', title: 'Admin', sub: 'Manage & verify', portal: 'Administration Console', desc: 'Indigo governance console with analytics, Helpdesk ticket queue & member verification.' },
    volunteer: { em: '🚚', title: 'Volunteer', sub: 'Delivery & support', portal: 'Delivery Partner Hub', desc: 'Teal logistics hub to coordinate pickups, drops, route directions & WhatsApp dispatch.' }
  };
  const submitLabel = mode === 'login'
    ? `Sign In as ${roleMeta[role].title}`
    : role === 'worker'
      ? 'Sign Up & Launch Worker Portal'
      : role === 'admin'
        ? 'Sign Up & Launch Admin Console'
        : role === 'volunteer'
          ? 'Sign Up & Launch Delivery Hub'
          : 'Create Account & Enter Portal';

  const roleSpecificFields = role === 'worker'
    ? `
      <div class="auth-section-title worker">👷 Worker Service Details</div>
      <div class="auth-2col">
        <div class="field">
          <label>Primary Skill / Service *</label>
          <select id="authSkill" required>
            <option value="">Select your skill…</option>
            ${SERVICE_TYPES.map((s) => `<option value="${esc(s.name)}" ${d.authSkill === s.name ? 'selected' : ''}>${s.emoji} ${esc(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Experience (years) *</label>
          <input id="authExp" type="number" min="0" value="${esc(d.authExp || '2')}" required>
        </div>
      </div>
      <div class="auth-2col">
        <div class="field">
          <label>Daily Rate (₹/day) *</label>
          <input id="authRate" type="number" min="100" value="${esc(d.authRate || '750')}" required>
        </div>
        <div class="field">
          <label>Availability</label>
          <select id="authAvail">
            ${['Available today', 'Weekdays', 'Weekends', 'By appointment'].map((a) => `<option ${d.authAvail === a ? 'selected' : ''}>${a}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="auth-2col">
        <div class="field">
          <label>Transport</label>
          <select id="authTransport">
            ${['Own vehicle', 'Public transport', 'Customer pickup', 'Not required'].map((t) => `<option ${d.authTransport === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Work Location / Landmark</label>
          <div style="display:flex;gap:5px">
            <input id="authWorkLoc" style="flex:1" placeholder="Area or lat, lon" value="${esc(d.authWorkLoc || '')}">
            <button type="button" class="btn-outline" style="padding:8px 10px" onclick="actions.fillAddressFromGPS('authWorkLoc')" title="Use GPS">⌖</button>
          </div>
        </div>
      </div>
      <div class="field">
        <label>Short Bio / Work Experience</label>
        <textarea id="authAbout" placeholder="e.g. Residential wiring, event lighting, fast home repairs…">${esc(d.authAbout || '')}</textarea>
      </div>`
    : role === 'admin'
      ? `
      <div class="auth-section-title admin">🛡️ Official Admin Verification</div>
      <div class="auth-hint-box">
  <strong>Authorized Admin Access Only</strong> — Admin registration requires approval from the platform administrator.
</div>
      <div class="auth-2col">
        <div class="field">
          <label>Organization / Ward Name *</label>
          <input id="authOrg" placeholder="e.g. Madurai North Ward" value="${esc(d.authOrg || '')}" required>
        </div>
        <div class="field">
          <label>Designation / Title</label>
          <input id="authDesig" placeholder="e.g. Community Coordinator" value="${esc(d.authDesig || '')}">
        </div>
      </div>
      <div class="auth-2col">
        <div class="field">
          <label>Admin Access Code *</label>
          <input id="authAdminCode" placeholder="Enter passcode" value="${esc(d.authAdminCode || '')}" required>
        </div>
        <div class="field">
          <label>Community WhatsApp Hotline</label>
          <input id="authAdminWa" type="tel" placeholder="919876543210" value="${esc(d.authAdminWa || '')}">
        </div>
      </div>`
      : role === 'volunteer'
        ? `
      <div class="auth-section-title" style="color:#0f766e">🚚 Delivery &amp; Volunteer Details</div>
      <div class="auth-2col">
        <div class="field">
          <label>Preferred Vehicle / Mode</label>
          <select id="authVehicle">
            ${['Two-wheeler', 'Auto / Mini-van', 'Bicycle', 'On foot (nearby)'].map((v) => `<option ${d.authVehicle === v ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Available Hours</label>
          <input id="authHours" placeholder="e.g. 9 AM – 6 PM" value="${esc(d.authHours || '')}">
        </div>
      </div>`
        : `
      <div class="auth-section-title">👤 Member Preferences (Optional)</div>
      <div class="field">
        <label>Pickup / Delivery Address</label>
        <div style="display:flex;gap:6px">
          <input id="authAddress" style="flex:1" placeholder="Door no., street, landmark, village" value="${esc(d.authAddress || '')}">
          <button type="button" class="btn-outline" style="padding:8px 11px" onclick="actions.fillAddressFromGPS('authAddress')" title="Use GPS">⌖ GPS</button>
        </div>
      </div>
      <div class="field">
        <label>How do you plan to use The Commons?</label>
        <div class="interest-row">
          ${interests.map((it) => `<button type="button" class="interest-chip ${(state.authInterests || []).includes(it) ? 'sel' : ''}" onclick="actions.toggleAuthInterest(${jsArg(it)})">${esc(it)}</button>`).join('')}
        </div>
      </div>`;

  const roleCards = ['user', 'worker', 'admin', 'volunteer'].map((r) => `
    <button type="button" class="role-card ${r} ${role === r ? 'active' : ''}" onclick="actions.setAuthRole('${r}')">
      <span class="rc-em">${roleMeta[r].em}</span>
      <span class="rc-title">${roleMeta[r].title}</span>
      <span class="rc-sub">${roleMeta[r].sub}</span>
    </button>`).join('');

  return `
    <div class="official-topbar">
      <div class="official-brand">
        <div class="brand-mark">C</div>
        <div>
          <div class="ob-title">The Commons</div>
          <div class="ob-sub">Official Community Resource &amp; Service Sharing Portal</div>
        </div>
      </div>
      <div class="official-status-pill"><span class="dot"></span> Portal Online · 21 Languages Supported</div>
    </div>

    <div class="official-auth-layout">
      <aside class="official-info-panel">
        <div class="oi-eyebrow">Personalized Role Experience</div>
        <h2>Choose your portal view when signing in</h2>
        <p>Every registered role opens a tailored interface designed around what you actually do on The Commons. Click any portal below to preview and select it.</p>
        <div class="portal-preview-list">
          ${['user', 'worker', 'admin', 'volunteer'].map((r) => `
            <div class="portal-preview-item ${r} ${role === r ? 'selected' : ''}" onclick="actions.setAuthRole('${r}')">
              <div class="ppi-ic">${roleMeta[r].em}</div>
              <div>
                <strong>${roleMeta[r].portal}</strong>
                <span>${roleMeta[r].desc}</span>
              </div>
            </div>`).join('')}
        </div>
        <div class="official-trust-foot">
          <div>🔒 Verified community directory &amp; role-based access</div>
          <div>💬 Built-in live chat, GPS directions &amp; WhatsApp connect</div>
          <div>🛡️ Direct Admin Helpdesk for questions &amp; disputes</div>
        </div>
      </aside>

      <section class="official-auth-card">
        <div class="auth-mode-tabs">
          <button type="button" class="${mode === 'login' ? 'active' : ''}" onclick="actions.setAuthMode('login')">Sign In</button>
          <button type="button" class="${mode === 'register' ? 'active' : ''}" onclick="actions.setAuthMode('register')">Create Account / Sign Up</button>
        </div>

        ${mode === 'login' ? `
          <h3>Official Sign In</h3>
          <p class="auth-sub">Select your role and enter your account details to continue.</p>
          <div class="role-grid-4">${roleCards}</div>
          <div class="role-section-note">
            <span>Entering as: <strong>${roleMeta[role].em} ${roleMeta[role].portal}</strong></span>
            <span class="role-badge ${role}">${roleMeta[role].title}</span>
          </div>
          <form onsubmit="event.preventDefault();actions.signIn()">
            <div class="field">
              <label>Full Name (Optional)</label>
              <input id="authName" type="text" placeholder="Your display name" value="${esc(d.authName || '')}">
            </div>
            <div class="auth-2col">
              <div class="field">
                <label>Email Address *</label>
                <input id="authEmail" type="email" placeholder="you@example.com" value="${esc(d.authEmail || '')}">
              </div>
              <div class="field">
                <label>Phone / WhatsApp</label>
                <input id="authPhone" type="tel" placeholder="9876543210" value="${esc(d.authPhone || '')}">
              </div>
            </div>
            <div class="field">
              <label>Password *</label>
              <div class="pw-wrap">
                <input id="authPass" type="${pwType}" required placeholder="Enter your password" value="${esc(d.authPass || '')}">
                <button type="button" class="pw-eye" onclick="actions.toggleAuthPw()" title="Show/hide password">${state.authShowPw ? '🙈' : '👁'}</button>
              </div>
            </div>
            <div id="authMsg" class="auth-err"></div>
            <button type="submit" class="btn-submit-role ${role}">${submitLabel}</button>
          </form>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;font-size:12.5px;flex-wrap:wrap;gap:8px">
            <button type="button" class="switch" onclick="actions.forgot()">Forgot password?</button>
            <button type="button" class="switch" style="color:var(--primary);font-weight:700" onclick="actions.setAuthMode('register')">Create Account / Sign Up →</button>
          </div>
          ${showDemo ? `
            <div class="quick-demo-footer">
              <div class="qdf-lbl">Quick Showcase Entry (No Password Needed)</div>
              <div class="quick-demo-row">
                <button type="button" onclick="actions.demoLogin('user')">👤 User</button>
                <button type="button" onclick="actions.demoLogin('worker')">👷 Worker</button>
                <button type="button" onclick="actions.demoLogin('admin')">🛡️ Admin</button>
                <button type="button" onclick="actions.demoLogin('volunteer')">🚚 Volunteer</button>
              </div>
            </div>` : ''}
        ` : `
          <h3>Create Account / Sign Up</h3>
          <p class="auth-sub">Register as a User, Worker, Admin, or Volunteer to unlock your tailored workspace.</p>
          <div class="role-grid-4">${roleCards}</div>
          <form onsubmit="actions.signUp(event)">
            <div class="auth-2col">
              <div class="field">
                <label>Full Name *</label>
                <input id="authName" type="text" required placeholder="e.g. Rakshitha S." value="${esc(d.authName || '')}">
              </div>
              <div class="field">
                <label>Phone / WhatsApp *</label>
                <input id="authPhone" type="tel" required placeholder="9876543210" value="${esc(d.authPhone || '')}">
              </div>
            </div>
            <div class="auth-2col">
              <div class="field">
                <label>Email Address *</label>
                <input id="authEmail" type="email" required placeholder="you@example.com" value="${esc(d.authEmail || '')}">
              </div>
              <div class="field">
                <label>Password (min 6 chars) *</label>
                <div class="pw-wrap">
                  <input id="authPass" type="${pwType}" required minlength="6" placeholder="Create password" value="${esc(d.authPass || '')}">
                  <button type="button" class="pw-eye" onclick="actions.toggleAuthPw()" title="Show/hide password">${state.authShowPw ? '🙈' : '👁'}</button>
                </div>
              </div>
            </div>
            <div class="field">
              <label>Village / Area / City *</label>
              <input id="authArea" type="text" required placeholder="e.g. Anna Nagar, Madurai" value="${esc(d.authArea || '')}">
            </div>

            ${roleSpecificFields}

            <label class="auth-check">
              <input type="checkbox" id="authTerms" checked required>
              <span>I agree to The Commons official community guidelines (honest listings, safe handovers, and respectful communication).</span>
            </label>
            <div id="authMsg" class="auth-err"></div>
            <button type="submit" class="btn-submit-role ${role}">${submitLabel}</button>
          </form>
          <div style="text-align:center;margin-top:12px;font-size:12.5px">
            <button type="button" class="switch" onclick="actions.setAuthMode('login')">Already registered? Sign In →</button>
          </div>
        `}
      </section>
    </div>`;
}

function locationBanner() {
  const active = !!state.location;
  const srcLabel = state.locSource === 'gps' ? 'Live GPS active' : state.locSource === 'demo' ? 'Preset area active' : 'Manual location active';
  return `
    <div class="loc-banner ${active ? 'live' : ''}">
      <div class="loc-info">
        ${active
      ? `<strong><span class="tab-dot"></span>${srcLabel}</strong>${state.location.acc ? ` <span class="muted">(±${Math.round(state.location.acc)} m)</span>` : ''}<div class="loc-sub">📍 ${esc(state.locAddress || `${state.location.lat.toFixed(5)}, ${state.location.lon.toFixed(5)}`)}</div>`
      : `<strong>📍 Turn on location to see exact distances & nearby pins</strong><div class="loc-sub">Use real GPS or pick a quick area preset below (great for indoor demos).</div>`
    }
        <div class="loc-preset-row">
          ${DEMO_LOCATIONS.map((p, i) => `<button type="button" class="loc-preset" onclick="actions.setPresetLocation(${i})">${esc(p.label)}</button>`).join('')}
        </div>
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap">
        <button class="btn-primary" style="font-size:12px;padding:9px 12px" onclick="actions.useLocation()">${state.locBusy ? 'Locating…' : '⌖ Live GPS'}</button>
        ${active ? `<button class="btn-outline" style="font-size:12px;padding:9px 12px" onclick="actions.setView('map')">🗺 View Map</button>` : ''}
      </div>
    </div>`;
}

function serviceCard(s) {
  const distKm = s.distanceKm != null ? s.distanceKm : itemDistanceKm(s.workLocation);
  const phone = lookupPhone(s.phone) || lookupPhone(s.name) || ADMIN_WA();
  return `
    <div class="card service-card">
      <div class="top-row">
        <div>
          <div class="emoji">${s.emoji}</div>
          <h3>${esc(s.name)}</h3>
          <div class="cat">${esc(s.area ? 'Registered · ' + s.area : 'Service worker')}${distKm != null ? `<span class="dist-pill">📏 ${formatDist(distKm)}</span>` : ''}</div>
        </div>
        <span class="stamp available">Available</span>
      </div>
      <div class="desc">${esc(s.description || 'Local skilled worker')}</div>
      <div class="meta-line">
        <span>Rate: <strong>₹${Number(s.rate || 0).toLocaleString('en-IN')}/${esc(s.unit || 'day')}</strong></span>
        <span>Travel: ₹${Number(s.travelRate || 0).toLocaleString('en-IN')}/km</span>
      </div>
      <div class="actions">
        <button class="btn-small" onclick="actions.openService(${jsArg(s.id)})">Request</button>
        <button class="btn-outline" onclick="actions.openChat(${jsArg(s.name)})">💬 Chat</button>
        <button class="btn-wa-outline" onclick="actions.openContact(${jsArg(phone)}, ${jsArg(s.name)})">WhatsApp</button>
        ${s.workLocation ? `<button class="btn-outline" onclick="actions.openMap(${jsArg(s.workLocation)})">🗺 Map</button>` : ''}
      </div>
    </div>`;
}

function resourceCard(r) {
  const isOwner = r.ownerName === state.profileName;
  const isAvailable = r.status === 'available';
  const isFav = state.favorites.includes(r.id);
  const distKm = itemDistanceKm(r.location);
  let btn;
  if (isOwner || window.isAdmin()) {
    btn = `<button class="btn-small" onclick="actions.editResource(${jsArg(r.id)})">Edit</button><button class="btn-ghost" onclick="actions.removeResource(${jsArg(r.id)})">Remove</button>`;
  } else if (isAvailable) {
    btn = `<button class="btn-small" onclick="actions.openRequest(${jsArg(r.id)})">Request to borrow</button>`;
  } else {
    btn = '<button class="btn-small" disabled>Currently on loan</button>';
  }
  if (!isOwner) {
    btn += `<button class="btn-ghost" onclick="actions.rateOwner(${jsArg(r.id)})">⭐ Rate</button>`;
    if (window.isAdmin()) {
      btn += `<button class="btn-outline" onclick="actions.toggleVerify(${jsArg(r.ownerName)})">${state.verified.includes(r.ownerName) ? 'Unverify' : '✓ Verify'}</button>`;
    }
  }
  const thumb = r.image
    ? `<img src="${r.image}" alt="${esc(r.name)}" style="width:100%;height:110px;object-fit:cover;border-radius:8px;margin-bottom:4px;">`
    : `<div class="emoji">${catEmoji(r.category)}</div>`;
  const ownerPhone = lookupPhone(r.contact) || lookupPhone(r.ownerName);

  return `
    <div class="card">
      <button class="fav-btn" onclick="actions.toggleFavorite(${jsArg(r.id)})"
        title="${isFav ? 'Remove from favorites' : 'Save to favorites'}"
        style="color:${isFav ? 'var(--accent)' : 'var(--line)'};">★</button>
      <div class="top-row">
        <div style="flex:1;">
          ${thumb}
          <h3>${esc(r.name)}</h3>
          <div class="cat">${esc(r.category)}${isRecent(r.dateAdded) ? ' <span class="recent-badge">New</span>' : ''}${distKm != null ? `<span class="dist-pill">📏 ${formatDist(distKm)}</span>` : ''}</div>
          <div class="cat" style="margin-top:3px">by ${esc(r.ownerName)} · ${trustBadge(r.ownerName)}</div>
        </div>
        <span class="stamp ${isAvailable ? 'available' : 'loan'}">${isAvailable ? 'Available' : 'On loan'}</span>
      </div>
      <div class="desc">${esc(r.description) || 'No description provided.'}</div>
      <div class="meta-line">
        <span>${r.rate ? `<strong>₹${Number(r.rate).toLocaleString('en-IN')}/${esc(r.rateUnit || 'day')}</strong>` : `Owner: <strong>${esc(r.ownerName)}</strong>`}</span>
        <span>Condition: ${esc(r.condition || '—')}</span>
      </div>
      <div class="location-line">📍 ${esc(r.location || 'Location not added')}</div>
      <div class="actions">
        ${btn}
        <button class="btn-outline" onclick="actions.openChat(${jsArg(r.ownerName)})">💬 Chat</button>
        ${ownerPhone ? `<button class="btn-wa-outline" onclick="actions.openContact(${jsArg(ownerPhone)}, ${jsArg(r.ownerName)})">WhatsApp</button>` : ''}
        <button class="btn-outline" onclick="actions.createCourier(${jsArg(r.name)}, 'Borrower → Lender')">🚚 Courier</button>
        ${r.location ? `<button class="btn-outline" onclick="actions.openMap(${jsArg(r.location)})">🗺 Map</button>` : ''}
      </div>
    </div>`;
}

function browseView() {
  const term = state.search.toLowerCase();
  let list = state.resources.filter(
    (r) =>
      !r.shareable &&
      (state.category === 'All' || r.category === state.category) &&
      (!state.showFavoritesOnly || state.favorites.includes(r.id)) &&
      (r.name.toLowerCase().includes(term) ||
        (r.description || '').toLowerCase().includes(term) ||
        (r.ownerName || '').toLowerCase().includes(term) ||
        (r.category || '').toLowerCase().includes(term))
  );
  if (state.sort === 'nearest' && state.location) {
    list = [...list].sort((a, b) => (itemDistanceKm(a.location) ?? 9999) - (itemDistanceKm(b.location) ?? 9999));
  } else if (state.sort === 'newest') {
    list = [...list].sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));
  } else if (state.sort === 'oldest') {
    list = [...list].sort((a, b) => new Date(a.dateAdded) - new Date(b.dateAdded));
  } else if (state.sort === 'name') {
    list = [...list].sort((a, b) => a.name.localeCompare(b.name));
  }

  const chips = ['All', ...CATEGORIES.map((c) => c.name)];
  const recommendations =
    state.aiResult && state.aiResult.categories.length ? state.aiResult.categories : aiRecommendations(state.aiQuery);
  const baseWorkers = SERVICE_TYPES
    .filter((s) => state.serviceType === 'All' || s.name === state.serviceType)
    .map((s) => ({ ...s, id: s.name, travelRate: 8 }));
  const registered = state.registeredWorkers
    .filter((w) => state.serviceType === 'All' || w.skill === state.serviceType)
    .map((w) => ({
      ...w,
      id: w.id,
      name: w.skill + ' — ' + w.name,
      emoji: '👷',
      description: w.about || 'Registered community service worker',
      travelRate: 8,
      unit: 'day',
      distanceKm: itemDistanceKm(w.workLocation)
    }))
    .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  const workers = [...registered, ...baseWorkers];
  const occasional = state.resources.filter(
    (r) =>
      r.shareable &&
      (state.category === 'All' || r.category === state.category) &&
      (!state.showFavoritesOnly || state.favorites.includes(r.id)) &&
      (r.name.toLowerCase().includes(term) || (r.description || '').toLowerCase().includes(term))
  );

  const role = window.myRole ? window.myRole() : 'user';
  const userBanner = role === 'user' ? `
    <div class="portal-banner user">
      <div>
        <div class="pb-eyebrow">Official Member Portal</div>
        <h2>Welcome, ${esc(state.profileName)}</h2>
        <p>Borrow tools &amp; event sets from neighbors, book verified local workers, or ask the Admin team anytime.</p>
      </div>
      <div class="portal-banner-actions">
        <button class="pb-btn solid" onclick="actions.setView('workers')">👷 Hire a Worker</button>
        <button class="pb-btn" onclick="actions.setView('add')">+ Share an Item</button>
        <button class="pb-btn" onclick="actions.setView('askAdmin')">🛡️ Ask Admin</button>
      </div>
    </div>` : '';

  return `
    ${userBanner}
    ${locationBanner()}
    <div class="ai-bar">
      <div class="ai-title">✨ AI Search & Recommendations</div>
      <div class="ai-row">
        <input id="aiQueryInput" placeholder="Tell me what you need, e.g. things for my daughter's wedding…"
          value="${esc(state.aiQuery)}"
          oninput="actions.setAiQuery(this.value)"
          onkeydown="if(event.key==='Enter') actions.askAI()">
        <button class="btn-small" style="flex:0 0 auto;" onclick="actions.askAI()" ${state.aiBusy ? 'disabled' : ''}>
          ${state.aiBusy ? 'Thinking…' : '✨ Ask AI'}
        </button>
        <button class="btn-outline" style="flex:0 0 auto;" onclick="actions.setView('askAdmin')">🛡️ Ask Admin</button>
      </div>
      ${state.aiResult && state.aiResult.answer ? `<div class="ai-answer">🤖 ${esc(state.aiResult.answer)}</div>` : ''}
      ${recommendations.length ? `<div class="ai-suggestions">${recommendations.map((c) => `<button class="chip" onclick="actions.applyRecommendation(${jsArg(c)})">${catEmoji(c)} ${esc(c)}</button>`).join('')}</div>` : ''}
    </div>
    <div class="controls">
      <div class="search-box">
        <input id="browseSearchInput" placeholder="Search resources, owners, descriptions…" value="${esc(state.search)}" oninput="actions.setSearch(this.value)">
      </div>
      <select onchange="actions.setSort(this.value)" style="padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;font-family:inherit;font-size:13px;background:var(--paper);">
        <option value="newest" ${state.sort === 'newest' ? 'selected' : ''}>Newest first</option>
        <option value="nearest" ${state.sort === 'nearest' ? 'selected' : ''}>Nearest to me</option>
        <option value="oldest" ${state.sort === 'oldest' ? 'selected' : ''}>Oldest first</option>
        <option value="name" ${state.sort === 'name' ? 'selected' : ''}>Name A–Z</option>
      </select>
      <button class="chip ${state.showFavoritesOnly ? 'active' : ''}" style="border-radius:10px;" onclick="actions.toggleFavoritesOnly()">★ Favorites only</button>
    </div>
    <div class="service-toolbar">
      <strong>👷 Local Service Workers</strong>
      <select onchange="actions.setServiceType(this.value)">
        <option value="All">All workers</option>
        ${SERVICE_TYPES.map((s) => `<option ${state.serviceType === s.name ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
      </select>
      <span class="location-note">${state.location ? '📍 Sorted by nearest registered worker' : '📍 Turn on location for distance badges'}</span>
    </div>
    <div class="grid service-grid">${workers.map(serviceCard).join('')}</div>
    ${occasional.length ? `<h2 class="section-title" style="margin-top:26px;">🎪 Occasional & Event Resources</h2><div class="grid" style="margin-bottom:24px;">${occasional.map(resourceCard).join('')}</div>` : ''}
    <h2 class="section-title" style="margin-top:18px;">🧰 Community Shared Resources</h2>
    <div class="chip-row">
      ${chips.map((c) => `<span class="chip ${state.category === c ? 'active' : ''}" onclick="actions.setCategory(${jsArg(c)})">${c === 'All' ? 'All' : catEmoji(c) + ' ' + esc(c)}</span>`).join('')}
    </div>
    ${list.length ? `<div class="grid">${list.map(resourceCard).join('')}</div>` : '<div class="empty"><div class="e-emoji">🗄️</div>No resources match yet.<br>Be the first to share one.</div>'}
  `;
}

function registerWorkerView() {
  const skills = SERVICE_TYPES;
  const mine = state.registeredWorkers.filter((w) => w.registeredBy === state.profileName || window.isAdmin());
  return `
    <div class="service-register-card">
      <h2>Register as a Service Worker</h2>
      <div class="worker-note">Offer your skills through The Commons. After submitting, a pre-filled <strong>WhatsApp notification</strong> is generated automatically to connect you with the Admin for fast verification!</div>
      <form onsubmit="event.preventDefault();actions.registerServiceWorker()">
        <div class="register-grid">
          <div class="field"><label>Worker name *</label><input id="workerName" required placeholder="Your full name"></div>
          <div class="field"><label>WhatsApp / phone *</label><input id="workerPhone" required placeholder="e.g. 9876543210"></div>
        </div>
        <div class="field">
          <label>Service / skill *</label>
          <div class="register-options">
            ${skills.map((s) => `<button type="button" class="register-option ${state.registerSkill === s.name ? 'sel' : ''}" onclick="actions.setRegisterSkill(${jsArg(s.name)})">${s.emoji} ${esc(s.name)}</button>`).join('')}
          </div>
          <input type="hidden" id="workerSkill" value="${esc(state.registerSkill || '')}">
        </div>
        <div class="register-grid">
          <div class="field"><label>Experience (years)</label><input id="workerExperience" type="number" min="0" value="1"></div>
          <div class="field"><label>Daily rate (₹) *</label><input id="workerRate" type="number" min="1" value="650" required></div>
          <div class="field"><label>Service area *</label><input id="workerArea" required placeholder="e.g. Madurai North"></div>
          <div class="field">
            <label>Work location *</label>
            <div class="form-row">
              <input id="workerLocation" required placeholder="Address, landmark, or lat, lon" value="${state.location ? `${state.location.lat.toFixed(5)}, ${state.location.lon.toFixed(5)}` : ''}">
              <button type="button" class="btn-outline" onclick="actions.setCurrentLocationField('workerLocation')">⌖ Use current</button>
            </div>
          </div>
          <div class="field">
            <label>Availability</label>
            <select id="workerAvailability">
              <option>Available today</option>
              <option>Weekdays</option>
              <option>Weekends</option>
              <option>By appointment</option>
            </select>
          </div>
          <div class="field">
            <label>Transport</label>
            <select id="workerTransport">
              <option>Own vehicle</option>
              <option>Public transport</option>
              <option>Customer pickup</option>
              <option>Not required</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label>About your service</label>
          <textarea id="workerAbout" placeholder="Describe your skills, work types and anything customers should know."></textarea>
        </div>
        <button class="btn-primary" type="submit">Register & Connect on WhatsApp →</button>
      </form>
    </div>
    ${mine.length ? `
      <h2 class="section-title" style="margin-top:30px;">👷 Registered service workers</h2>
      <div class="grid">
        ${mine.map((w) => `
          <div class="card">
            <div class="top-row">
              <div><div class="emoji">👷</div><h3>${esc(w.skill)}</h3><div class="cat">${esc(w.name)} · 📞 ${esc(w.phone)}</div></div>
              <span class="stamp available">Active</span>
            </div>
            <div class="desc">${esc(w.about || 'Community service worker')}</div>
            <div class="meta-line"><span>₹${Number(w.rate).toLocaleString('en-IN')}/day</span><span>${esc(w.area)}</span></div>
            <div class="location-line">📍 ${esc(w.workLocation || w.area)}</div>
            <div class="actions">
              <button class="btn-wa-outline" onclick="actions.openContact(${jsArg(w.phone)}, ${jsArg(w.name)})">WhatsApp</button>
              <button class="btn-ghost" onclick="actions.unregisterServiceWorker(${jsArg(w.id)})">Remove</button>
              ${w.workLocation ? `<button class="btn-outline" onclick="actions.openMap(${jsArg(w.workLocation)})">🗺 Map</button>` : ''}
            </div>
          </div>`).join('')}
      </div>` : ''}
  `;
}

function workersView() {
  const base = SERVICE_TYPES
    .filter((s) => state.serviceType === 'All' || s.name === state.serviceType)
    .map((s) => ({
      ...s,
      id: s.name,
      description: 'Request this worker for a local job and instantly connect via in-app Chat or WhatsApp.',
      unit: 'day',
      travelRate: 8
    }));
  const registered = state.registeredWorkers
    .filter((w) => state.serviceType === 'All' || w.skill === state.serviceType)
    .map((w) => ({
      ...w,
      id: w.id,
      name: w.skill + ' — ' + w.name,
      emoji: '👷',
      description: w.about || 'Registered community service worker',
      unit: 'day',
      travelRate: 8,
      distanceKm: itemDistanceKm(w.workLocation)
    }))
    .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  const all = [...registered, ...base];
  const role = window.myRole ? window.myRole() : 'user';
  const userBanner = role === 'user' ? `
    <div class="portal-banner user">
      <div>
        <div class="pb-eyebrow">Official Member Portal</div>
        <h2>Welcome, ${esc(state.profileName)}</h2>
        <p>Borrow tools &amp; event sets from neighbors, book verified local workers, or ask the Admin team anytime.</p>
      </div>
      <div class="portal-banner-actions">
        <button class="pb-btn solid" onclick="actions.setView('workers')">👷 Hire a Worker</button>
        <button class="pb-btn" onclick="actions.setView('add')">+ Share an Item</button>
        <button class="pb-btn" onclick="actions.setView('askAdmin')">🛡️ Ask Admin</button>
      </div>
    </div>` : '';

  return `
    ${userBanner}
    ${locationBanner()}
    <div class="page-head">
      <div>
        <div class="eyebrow">LOCAL SERVICES</div>
        <h2>Workers</h2>
        <p class="muted">Find local skilled workers, see distances, chat live, and send WhatsApp booking messages.</p>
      </div>
      <button class="btn-primary" onclick="actions.setView('registerWorker')">+ Register as Worker</button>
    </div>
    <div class="service-toolbar">
      <span>Filter service</span>
      <select onchange="actions.setServiceType(this.value)">
        <option value="All">All services</option>
        ${SERVICE_TYPES.map((x) => `<option ${state.serviceType === x.name ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}
      </select>
    </div>
    <div class="grid">
      ${all.map((s) => {
    const phone = lookupPhone(s.phone) || lookupPhone(s.name) || ADMIN_WA();
    return `
          <div class="card">
            <div class="top-row">
              <div>
                <div class="emoji">${s.emoji}</div>
                <h3>${esc(s.name)}</h3>
                <div class="cat">${esc(s.area ? 'Registered · ' + s.area + ' · ' + s.experience + ' yrs exp' : 'Service worker')}${s.distanceKm != null ? `<span class="dist-pill">📏 ${formatDist(s.distanceKm)}</span>` : ''}</div>
              </div>
              <span class="stamp available">${esc(s.availability || 'Available')}</span>
            </div>
            <div class="desc">${esc(s.description)}</div>
            <div class="meta-line"><span>Base rate</span><b>₹${Number(s.rate || 0).toLocaleString('en-IN')}/day</b></div>
            ${s.workLocation ? `<div class="location-line">📍 ${esc(s.workLocation)}</div>` : ''}
            <div class="actions">
              <button class="btn-primary" onclick="actions.openService(${jsArg(s.id)})">Request</button>
              <button class="btn-outline" onclick="actions.openChat(${jsArg(s.name)})">💬 Chat</button>
              <button class="btn-wa-outline" onclick="actions.openContact(${jsArg(phone)}, ${jsArg(s.name)})">WhatsApp</button>
              ${s.workLocation ? `<button class="btn-outline" onclick="actions.openMap(${jsArg(s.workLocation)})">🗺 Map</button>` : ''}
            </div>
          </div>`;
  }).join('') || '<div class="empty">No workers found.</div>'}
    </div>`;
}

function requestsView() {
  const meUid = window.currentUserUid();
  const mine = state.workerRequests || [];
  const incoming = state.requests.filter(
    (q) => q.type !== 'service' && (q.ownerUid === meUid || q.ownerName === state.profileName || window.isAdmin()) && q.requesterName !== state.profileName
  );
  const outgoing = state.requests.filter(
    (q) => q.type !== 'service' && (q.requesterUid === meUid || q.requesterName === state.profileName)
  );
  const serviceMine = state.requests.filter(
    (q) => q.type === 'service' && (q.requesterUid === meUid || q.requesterName === state.profileName || window.isAdmin())
  );
  const statusLabel = (status) => ({ pending: 'Pending', approved: 'Approved', declined: 'Declined', returned: 'Returned' }[status] || status || 'Pending');
  const statusClass = (status) => (['approved', 'declined', 'returned'].includes(status) ? status : 'pending');

  return `
    <div class="page-head">
      <div>
        <div class="eyebrow">REQUEST CENTRE</div>
        <h2>Requests</h2>
        <p class="muted">Track borrow & worker requests and send instant WhatsApp updates with one click.</p>
      </div>
    </div>
    <div class="panel">
      <h3>📨 Requests you sent to borrow items</h3>
      ${outgoing.length ? outgoing.map((q) => `
        <div class="list-card">
          <div>
            <b>${esc(q.resourceName || 'Shared resource')}</b>
            <div class="muted">Owner: ${esc(q.ownerName || 'Community member')} · Sent ${q.requestDate ? new Date(q.requestDate).toLocaleString() : 'recently'}</div>
            <div class="muted">${esc(q.message || 'No message added')}</div>
            ${q.dueDate ? `<div class="muted">Needed until: ${esc(q.dueDate)}</div>` : ''}
            <div class="actions" style="margin-top:8px">
              <button class="btn-outline" onclick="actions.openChat(${jsArg(q.ownerName || ADMIN_NAME())})">💬 Chat Owner</button>
              <button class="btn-wa-outline" onclick="actions.openContact(${jsArg(q.ownerContact || q.ownerName)}, ${jsArg(q.ownerName)})">WhatsApp Owner</button>
            </div>
          </div>
          <div class="right">
            <span class="status-pill ${statusClass(q.status)}">${statusLabel(q.status)}</span>
            ${q.status === 'approved' ? '<div class="muted" style="margin-top:4px">Approved! Ready for pickup.</div>' : ''}
            ${q.status === 'declined' ? '<div class="muted" style="margin-top:4px">Owner declined.</div>' : ''}
            ${q.status === 'returned' ? '<div class="muted" style="margin-top:4px">Complete.</div>' : ''}
          </div>
        </div>`).join('') : '<div class="muted">You have not sent any borrowing requests yet.</div>'}
    </div>
    <div class="panel">
      <h3>📥 Borrow requests for your resources${window.isAdmin() ? ' (Admin View)' : ''}</h3>
      ${incoming.length ? incoming.map((q) => `
        <div class="list-card">
          <div>
            <b>${esc(q.resourceName)}</b>
            <div class="muted">From ${esc(q.requesterName)} → Owner: ${esc(q.ownerName)} · ${esc(q.message || 'No message')}</div>
            ${q.senderAddress ? `<div class="location-line">📍 Sender address: ${esc(q.senderAddress)}</div>` : ''}
            ${q.courier === 'courier' ? `<div class="muted">🚚 Courier requested · ₹${q.courierFee || 0}</div>` : ''}
            <div class="actions" style="margin-top:8px">
              <button class="btn-wa-outline" onclick="actions.openStatusWhatsApp(${jsArg(q.id)})">WhatsApp Update</button>
              <button class="btn-outline" onclick="actions.openChat(${jsArg(q.requesterName)})">💬 Chat</button>
              ${q.senderAddress ? `<button class="btn-outline" onclick="actions.openMap(${jsArg(q.senderCoords || q.senderAddress)})">🗺 Directions</button>` : ''}
            </div>
          </div>
          <div class="right">
            <span class="status-pill ${statusClass(q.status)}">${statusLabel(q.status)}</span>
            <div class="actions">
              ${q.status === 'pending' ? `<button class="btn-primary" onclick="actions.approve(${jsArg(q.id)})">Approve</button><button class="btn-danger" onclick="actions.decline(${jsArg(q.id)})">Decline</button>` : ''}
              ${q.status === 'approved' ? `<button class="btn-outline" onclick="actions.markReturned(${jsArg(q.id)})">Mark returned</button>` : ''}
            </div>
          </div>
        </div>`).join('') : '<div class="muted">No incoming borrow requests.</div>'}
    </div>
    <div class="panel">
      <h3>👷 Worker service requests</h3>
      ${serviceMine.length ? serviceMine.map((q) => `
        <div class="list-card">
          <div>
            <b>${esc(q.serviceName || q.service || 'Service request')}</b>
            <div class="muted">${q.days || 1} day(s) · 📍 ${esc(q.location || 'Location not added')} · ${q.km || q.travelKm || 0} km travel</div>
            <div class="actions" style="margin-top:8px">
              <button class="btn-wa-outline" onclick="actions.openContact(${jsArg(q.workerPhone || q.serviceName)}, ${jsArg(q.serviceName || 'Worker')})">WhatsApp Worker</button>
              <button class="btn-outline" onclick="actions.openChat(${jsArg(q.serviceName || ADMIN_NAME())})">💬 Chat Worker</button>
            </div>
          </div>
          <div class="right">
            <div><b>₹${Number(q.total || 0).toLocaleString('en-IN')}</b></div>
            <span class="status-pill ${statusClass(q.status)}">${statusLabel(q.status)}</span>
          </div>
        </div>`).join('') : '<div class="muted">No worker service requests yet.</div>'}
    </div>
    ${mine.length ? `
    <div class="panel">
      <h3>🧰 Additional worker requests</h3>
      ${mine.map((q) => `
        <div class="list-card">
          <div><b>${esc(q.service)}</b><div class="muted">${q.days} day(s) · 📍 ${esc(q.location)} · ${q.travelKm} km travel</div></div>
          <div class="right"><div><b>₹${Number(q.total).toLocaleString('en-IN')}</b></div><span class="status-pill ${statusClass(q.status)}">${statusLabel(q.status)}</span></div>
        </div>`).join('')}
    </div>` : ''}`;
}

/* ---------------- Enhanced Real-Time Chatbox ---------------- */
function getThreadMessages(otherName) {
  const adminMode = window.isAdmin();
  const aName = ADMIN_NAME();
  return (state.messages || []).filter((m) => {
    const me = state.profileName;
    if (otherName === aName) {
      return (m.from === me && m.to === aName) || (m.from === aName && m.to === me);
    }
    if (adminMode) {
      return (
        ((m.from === me || m.from === aName) && m.to === otherName) ||
        (m.from === otherName && (m.to === me || m.to === aName))
      );
    }
    return (m.from === me && m.to === otherName) || (m.from === otherName && m.to === me);
  });
}

function renderChatMessagesHTML(otherName) {
  const msgs = getThreadMessages(otherName);
  const typing = !!(window.activeTyping && window.activeTyping[otherName]);
  if (!msgs.length && !typing) {
    return `<div class="empty" style="padding:40px 14px"><div class="e-emoji">${otherName === ADMIN_NAME() ? '🛡️' : '💬'}</div>Start a natural conversation with <b>${esc(otherName)}</b>.<br><span style="font-size:12px">Tap a quick reply below or type your message!</span></div>`;
  }
  const bubbles = msgs.map((m) => {
    const isMine = m.from === state.profileName || (window.isAdmin() && otherName !== ADMIN_NAME() && m.from === ADMIN_NAME());
    const tStr = m.time ? new Date(m.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
    const tick = isMine ? `<span class="${m.status === 'read' ? 'tick-read' : ''}">${m.status === 'read' ? '✓✓' : '✓✓'}</span>` : '';
    if (m.type === 'loc-bubble' && m.meta) {
      return `
        <div class="bubble-v2 loc-bubble ${isMine ? 'mine' : ''}">
          <div><b>📍 Shared Live Location</b></div>
          <div style="font-size:12px;color:var(--ink-soft)">${esc(m.meta.addr)}</div>
          <a class="btn-outline" style="margin-top:4px;font-size:11.5px;padding:6px 9px;text-align:center;text-decoration:none" href="${esc(m.meta.link)}" target="_blank" rel="noopener">🗺 Open Google Maps Directions</a>
          <div class="bubble-foot"><span>${esc(tStr)}</span>${tick}</div>
        </div>`;
    }
    const cls = m.type === 'system-card' ? 'system-card' : (isMine ? 'mine' : '');
    return `
      <div class="bubble-v2 ${cls}">
        <div style="white-space:pre-wrap">${esc(m.text)}</div>
        <div class="bubble-foot"><span>${esc(m.from)} · ${esc(tStr)}</span>${tick}</div>
      </div>`;
  }).join('');

  const typingHTML = typing
    ? `<div class="typing-bubble"><span>${esc(otherName)} is typing</span><span class="typing-dots"><span></span><span></span><span></span></span></div>`
    : '';
  return bubbles + typingHTML;
}

function scrollChatBottom() {
  setTimeout(() => {
    const cb = document.getElementById('chatBodyV2');
    if (cb) cb.scrollTop = cb.scrollHeight;
  }, 20);
}

function refreshChatThreadDOM() {
  const cb = document.getElementById('chatBodyV2');
  if (cb && state.currentChat) {
    cb.innerHTML = renderChatMessagesHTML(state.currentChat);
    cb.scrollTop = cb.scrollHeight;
  }
}

function messagesView() {
  const aName = ADMIN_NAME();
  const dir = window.getDirectoryPeople ? window.getDirectoryPeople() : [];
  const q = (state.chatFilter || '').toLowerCase();

  // Merge active conversations + full directory so user can message ANYONE anytime
  const recentSet = new Set();
  (state.messages || []).forEach((m) => {
    if (m.from === state.profileName || m.to === state.profileName || (window.isAdmin() && (m.to === aName || m.from === aName))) {
      const other = m.from === state.profileName || (window.isAdmin() && m.from === aName) ? m.to : m.from;
      if (other && other !== state.profileName) recentSet.add(other);
    }
  });
  if (state.currentChat && state.currentChat !== state.profileName) recentSet.add(state.currentChat);

  const byName = new Map(dir.map((p) => [p.name, p]));
  const allRows = [];
  const seen = new Set();
  const pushRow = (name) => {
    if (!name || name === state.profileName || seen.has(name)) return;
    if (q && !name.toLowerCase().includes(q)) return;
    seen.add(name);
    const meta = byName.get(name) || { name, role: name === aName ? 'admin' : 'member', subtitle: 'Community member' };
    const thread = getThreadMessages(name);
    const last = thread[thread.length - 1];
    allRows.push({
      ...meta,
      unread: unreadFromPerson(name),
      lastText: last ? last.text.replace(/\n/g, ' ') : meta.subtitle,
      lastTime: last ? last.time : '',
      isRecent: recentSet.has(name),
      isOnline: name === aName || (window.isPeerRealOnline && window.isPeerRealOnline(name)) || true
    });
  };

  // Pin Admin Support first, then recent chats, then workers & members
  pushRow(aName);
  [...recentSet].forEach(pushRow);
  dir.filter((p) => p.role === 'worker').forEach((p) => pushRow(p.name));
  dir.filter((p) => p.role !== 'worker').forEach((p) => pushRow(p.name));

  const renderPerson = (p) => `
    <button class="chat-person-v2 ${p.name === aName ? 'admin-pin' : ''} ${state.currentChat === p.name ? 'active' : ''}" onclick="actions.openChat(${jsArg(p.name)})">
      <div class="chat-av ${p.role === 'admin' ? 'admin' : p.role === 'worker' ? 'worker' : ''}">
        ${p.role === 'admin' ? '🛡️' : esc(initials(p.name))}
        ${p.isOnline ? '<span class="online-dot"></span>' : ''}
      </div>
      <div class="chat-meta-col">
        <div class="chat-name-row">
          <b>${esc(p.name)}</b>
          ${p.unread > 0 ? `<span class="tab-badge">${p.unread}</span>` : `<span class="chat-time">${p.lastTime ? new Date(p.lastTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>`}
        </div>
        <div class="chat-preview">${esc(p.lastText || '')}</div>
      </div>
    </button>`;

  const target = state.currentChat;
  const targetMeta = byName.get(target) || { role: target === aName ? 'admin' : 'member' };
  const isRealPeer = window.isPeerRealOnline && window.isPeerRealOnline(target);
  const quickReplies = target === aName
    ? ['How do I get verified?', 'Need courier help', 'Report an issue', 'WhatsApp Admin number?']
    : ['Is it still available?', 'When can I pick it up?', 'What is the best rate?', 'Share exact location', 'Thank you!'];

  return `
    <div class="page-head">
      <div>
        <div class="eyebrow">REAL-TIME MESSAGING</div>
        <h2>Chat</h2>
        <p class="muted">Talk naturally with owners, workers, or Admin Support — share live locations or switch straight to WhatsApp.</p>
      </div>
      <button class="btn-outline" onclick="actions.setView('askAdmin')">🛡️ Open Ask Admin Helpdesk</button>
    </div>
    <div class="chat-shell-v2">
      <div class="chat-sidebar">
        <div class="chat-sidebar-head">
          <input placeholder="Search people, workers, Admin…" value="${esc(state.chatFilter)}" oninput="actions.setChatFilter(this.value)">
        </div>
        <div class="chat-sidebar-list">
          ${allRows.map(renderPerson).join('') || '<div class="muted" style="padding:14px">No matching members found.</div>'}
        </div>
      </div>
      <div class="chat-window-v2">
        ${target ? `
          <div class="chat-header">
            <div class="chat-header-left">
              <div class="chat-av ${targetMeta.role === 'admin' ? 'admin' : targetMeta.role === 'worker' ? 'worker' : ''}">
                ${targetMeta.role === 'admin' ? '🛡️' : esc(initials(target))}
                <span class="online-dot"></span>
              </div>
              <div>
                <div style="font-weight:800;font-size:14.5px">${esc(target)}</div>
                <div style="font-size:11px;color:#15803d;font-weight:600">${isRealPeer ? '● Live browser tab connected' : (target === aName ? '● Admin Helpdesk online' : '● Active · responds naturally')}</div>
              </div>
            </div>
            <div class="chat-header-actions">
              <button class="btn-wa-outline" onclick="actions.chatWhatsApp()">WhatsApp</button>
              <button class="btn-outline" style="font-size:12px;padding:7px 10px" onclick="actions.sendLocationInChat()">📍 Send Location</button>
            </div>
          </div>
          <div id="chatBodyV2" class="chat-body-v2">${renderChatMessagesHTML(target)}</div>
          <div class="quick-replies">
            ${quickReplies.map((q) => `<button type="button" class="qr-chip" onclick="actions.sendQuickReply(${jsArg(q)})">${esc(q)}</button>`).join('')}
          </div>
          <div class="compose-v2">
            <button type="button" class="icon-btn" title="Share my live location" onclick="actions.sendLocationInChat()">📍</button>
            <input id="chatInput" placeholder="Write a message to ${esc(target)}…"
              oninput="actions.onChatTyping()"
              onkeydown="if(event.key==='Enter') actions.sendChat()">
            <button class="btn-primary" onclick="actions.sendChat()">Send</button>
          </div>
        ` : '<div class="empty" style="margin:auto">Select a conversation on the left.</div>'}
      </div>
    </div>`;
}

/* ---------------- Strong Ask Admin / Helpdesk View ---------------- */
function askAdminView() {
  const isAdmin = window.isAdmin();
  const tickets = state.adminQueries || [];
  const filtered = tickets.filter((t) => {
    const allowed = isAdmin || t.userName === state.profileName || t.isPublic;
    if (!allowed) return false;
    if (state.adminFilter === 'all') return true;
    return t.status === state.adminFilter;
  });
  const openCnt = tickets.filter((t) => t.status === 'open').length;
  const progCnt = tickets.filter((t) => t.status === 'in-progress').length;
  const resCnt = tickets.filter((t) => t.status === 'resolved').length;
  const refOptions = [
    ...state.resources.slice(0, 20).map((r) => r.name),
    ...state.registeredWorkers.map((w) => w.skill + ' — ' + w.name)
  ];
  const canned = [
    'We received your question and are checking it now.',
    'Approved! Your ✓ Verified badge is now active.',
    'Please message us on WhatsApp so we can coordinate quickly.'
  ];

  return `
    <div class="page-head">
      <div>
        <div class="eyebrow">${isAdmin ? 'ADMIN HELPDESK CONSOLE' : 'COMMUNITY SUPPORT'}</div>
        <h2>🛡️ Ask Admin & Helpdesk</h2>
        <p class="muted">Ask questions about borrowing, verification, safety, or workers — get tracked Admin replies & instant WhatsApp escalation.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn-outline" onclick="actions.openChat(${jsArg(ADMIN_NAME())})">💬 Live Chat with Admin</button>
        <button class="btn-wa" onclick="actions.whatsappNewQuery()">WhatsApp Admin</button>
      </div>
    </div>

    <div class="stat-grid" style="margin-bottom:18px">
      <div class="stat-card"><div class="num">${tickets.length}</div><div class="lbl">Total Questions</div></div>
      <div class="stat-card"><div class="num" style="color:var(--warning)">${openCnt}</div><div class="lbl">Open</div></div>
      <div class="stat-card"><div class="num" style="color:var(--primary)">${progCnt}</div><div class="lbl">In Progress</div></div>
      <div class="stat-card"><div class="num" style="color:var(--success)">${resCnt}</div><div class="lbl">Resolved</div></div>
    </div>

    <div class="helpdesk-grid">
      <div>
        <div class="panel">
          <h3>📝 Ask a Question / Raise a Ticket</h3>
          <form onsubmit="actions.submitAdminQuery(event)">
            <div class="field">
              <label>Subject *</label>
              <input id="aqSubject" required placeholder="e.g. Need help verifying my worker profile">
            </div>
            <div class="register-grid">
              <div class="field">
                <label>Category</label>
                <select id="aqCategory">${QUERY_CATEGORIES.map((c) => `<option>${esc(c)}</option>`).join('')}</select>
              </div>
              <div class="field">
                <label>Priority</label>
                <select id="aqPriority">
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div class="field">
              <label>Related Item / Worker (optional)</label>
              <select id="aqRef">
                <option value="">— None —</option>
                ${refOptions.map((n) => `<option>${esc(n)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Your WhatsApp / Phone (optional)</label>
              <input id="aqPhone" type="tel" placeholder="98765xxxxx" value="${esc(window.myPhone ? window.myPhone() : '')}">
            </div>
            <div class="field">
              <label>Your Question / Details *</label>
              <textarea id="aqMessage" required placeholder="Describe clearly what you need help with…"></textarea>
            </div>
            <label style="display:flex;align-items:center;gap:7px;font-size:12px;color:var(--muted);margin-bottom:12px;cursor:pointer">
              <input type="checkbox" id="aqPublic" checked style="width:auto">
              Show in Community Q&A (helps other members too)
            </label>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn-primary" type="submit" style="flex:1">Submit to Admin</button>
              <button type="button" class="btn-wa-outline" onclick="actions.whatsappNewQuery()">Send via WhatsApp</button>
            </div>
          </form>
        </div>

        <div class="panel">
          <h3>❓ Instant FAQ Answers</h3>
          <div class="faq-list">
            ${ADMIN_FAQS.map((f, i) => `
              <div class="faq-item">
                <button type="button" class="faq-q" onclick="actions.toggleFaq(${i})">
                  <span>${esc(f.q)}</span><span>${state.openFaqIdx === i ? '−' : '+'}</span>
                </button>
                ${state.openFaqIdx === i ? `<div class="faq-a">${esc(f.a)}</div>` : ''}
              </div>`).join('')}
          </div>
        </div>
      </div>

      <div>
        <div class="service-toolbar" style="margin-bottom:12px">
          <strong>${isAdmin ? 'Admin Support Queue' : 'Your Questions & Community Q&A'}</strong>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-left:auto">
            ${['all', 'open', 'in-progress', 'resolved'].map((f) => `
              <span class="chip ${state.adminFilter === f ? 'active' : ''}" onclick="actions.setAdminFilter(${jsArg(f)})">
                ${f === 'all' ? 'All' : f.replace('-', ' ')}
              </span>`).join('')}
          </div>
        </div>
        ${filtered.map((t) => `
          <div class="ticket-card priority-${esc(t.priority)}">
            <div class="ticket-head">
              <div>
                <div style="font-weight:800;font-size:14.5px">#${esc(t.id)} · ${esc(t.subject)}</div>
                <div class="muted" style="margin-top:2px">Asked by <b>${esc(t.userName)}</b> · ${new Date(t.createdAt).toLocaleString()}${t.reference ? ` · Ref: ${esc(t.reference)}` : ''}</div>
                <div class="ticket-badges">
                  <span class="t-badge ${esc(t.status)}">${esc(t.status.replace('-', ' '))}</span>
                  <span class="t-badge ${esc(t.priority)}">${esc(t.priority)} priority</span>
                  <span class="t-badge normal">${esc(t.category)}</span>
                </div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button class="btn-wa-outline" onclick="actions.whatsappTicket(${jsArg(t.id)})">WhatsApp</button>
                ${isAdmin && t.status !== 'resolved' ? `<button class="btn-small" style="font-size:11px;padding:7px 10px" onclick="actions.setTicketStatus(${jsArg(t.id)}, 'resolved')">✓ Resolve</button>` : ''}
                ${isAdmin && t.status === 'resolved' ? `<button class="btn-outline" style="font-size:11px;padding:7px 10px" onclick="actions.setTicketStatus(${jsArg(t.id)}, 'open')">Reopen</button>` : ''}
                ${isAdmin && t.userName !== state.profileName ? `<button class="btn-outline" style="font-size:11px;padding:7px 10px" onclick="actions.toggleVerify(${jsArg(t.userName)})">${state.verified.includes(t.userName) ? 'Unverify' : '✓ Verify User'}</button>` : ''}
              </div>
            </div>
            <div class="ticket-thread">
              ${(t.messages || []).map((m) => `
                <div class="ticket-msg ${m.isAdmin ? 'admin-reply' : ''}">
                  <small>${m.isAdmin ? '🛡️ ' : '👤 '}${esc(m.from)} · ${new Date(m.time).toLocaleString()}</small>
                  ${esc(m.text)}
                </div>`).join('')}
            </div>
            <div class="ticket-reply-row">
              <input id="reply-${esc(t.id)}" placeholder="${isAdmin ? 'Write official Admin reply…' : 'Add a follow-up message…'}"
                onkeydown="if(event.key==='Enter') actions.replyAdminQuery(${jsArg(t.id)})">
              <button class="btn-primary" style="padding:8px 13px;font-size:12px" onclick="actions.replyAdminQuery(${jsArg(t.id)})">Reply</button>
            </div>
            ${isAdmin ? `
              <div class="canned-row">
                ${canned.map((c) => `<button type="button" class="qr-chip" onclick="actions.replyAdminQuery(${jsArg(t.id)}, ${jsArg(c)})">+ ${esc(c.slice(0, 32))}…</button>`).join('')}
              </div>` : ''}
          </div>`).join('') || '<div class="empty"><div class="e-emoji">🛡️</div>No questions in this filter yet.</div>'}
      </div>
    </div>`;
}

function workerHomeView() {
  const prof = window.myProfile ? window.myProfile() : {};
  const myCard = state.registeredWorkers.find((w) => w.name === state.profileName || w.registeredBy === state.profileName);
  const avail = (myCard && myCard.availability) || prof.availability || 'Available today';
  const isAvail = avail !== 'Busy today';
  const jobReqs = state.requests.filter((q) => q.type === 'service');
  const myJobs = jobReqs.filter((q) => !myCard || (q.serviceName || '').toLowerCase().includes((myCard.skill || '').toLowerCase()) || (q.serviceName || '').includes(state.profileName));
  const estEarnings = myJobs.reduce((sum, q) => sum + Number(q.total || 0), 0);

  return `
    <div class="portal-banner worker">
      <div>
        <div class="pb-eyebrow">Service Provider Portal</div>
        <h2>👷 ${esc(state.profileName)}${myCard ? ` · ${esc(myCard.skill)}` : ''}</h2>
        <p>Manage your incoming job bookings, toggle availability live, and connect directly with customers via Chat &amp; WhatsApp.</p>
      </div>
      <div class="portal-banner-actions">
        <button class="worker-avail-toggle ${isAvail ? 'on' : 'off'}" onclick="actions.toggleMyAvailability()">
          ${isAvail ? '● Available Today' : '○ Busy Today'}
        </button>
        <button class="pb-btn solid" onclick="actions.setView('messages')">💬 Customer Chat</button>
        <button class="pb-btn" onclick="actions.setView('registerWorker')">Edit Service Card</button>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card"><div class="num" style="color:#047857">${myJobs.length}</div><div class="lbl">Matching Job Requests</div></div>
      <div class="stat-card"><div class="num" style="color:#047857">₹${estEarnings.toLocaleString('en-IN')}</div><div class="lbl">Estimated Job Value</div></div>
      <div class="stat-card"><div class="num" style="color:#047857">₹${myCard ? Number(myCard.rate).toLocaleString('en-IN') : 750}</div><div class="lbl">Daily Rate</div></div>
      <div class="stat-card"><div class="num" style="color:#047857">${isAvail ? 'Open' : 'Paused'}</div><div class="lbl">Booking Status</div></div>
    </div>

    <div class="panel">
      <h3>📋 Incoming Customer Job Requests</h3>
      ${myJobs.length ? myJobs.map((q) => `
        <div class="list-card">
          <div>
            <b>${esc(q.serviceName || 'Service Request')}</b>
            <div class="muted">Customer: <b>${esc(q.requesterName || 'Member')}</b> · ${q.days || 1} day(s) · 📍 ${esc(q.location || 'To be confirmed')} · ${q.km || 0} km travel</div>
            ${q.note ? `<div class="muted">"${esc(q.note)}"</div>` : ''}
            <div class="actions" style="margin-top:8px">
              <button class="btn-wa-outline" onclick="actions.openContact(${jsArg(q.requesterName)}, ${jsArg(q.requesterName)})">WhatsApp Customer</button>
              <button class="btn-outline" onclick="actions.openChat(${jsArg(q.requesterName || ADMIN_NAME())})">💬 Chat</button>
              ${q.location && q.location !== 'To be confirmed' ? `<button class="btn-outline" onclick="actions.openMap(${jsArg(q.location)})">🗺 Route</button>` : ''}
            </div>
          </div>
          <div class="right">
            <div><b>₹${Number(q.total || 0).toLocaleString('en-IN')}</b></div>
            <span class="status-pill ${q.status || 'pending'}">${esc(q.status || 'pending')}</span>
          </div>
        </div>`).join('') : '<div class="muted">No job requests yet — toggle your status to Available and share your card with neighbors!</div>'}
    </div>

    ${myCard ? `
      <div class="panel">
        <h3>🪪 Your Live Service Listing</h3>
        <div class="muted" style="line-height:1.7">
          <strong>Skill:</strong> ${esc(myCard.skill)} · <strong>Experience:</strong> ${esc(myCard.experience)} year(s)<br>
          <strong>Service Area:</strong> ${esc(myCard.area)} · <strong>Transport:</strong> ${esc(myCard.transport || 'Own vehicle')}<br>
          <strong>Contact:</strong> ${esc(myCard.phone)} · <strong>Status:</strong> ${esc(myCard.availability)}
        </div>
      </div>` : `
      <div class="panel">
        <h3>Complete your public Worker Card</h3>
        <p class="muted">Publish your skill, daily rate, and GPS location so customers nearby can book you directly.</p>
        <button class="btn-primary" onclick="actions.setView('registerWorker')">+ Create Service Card</button>
      </div>`}`;
}

function logisticsView() {
  const role = window.myRole ? window.myRole() : 'user';
  const volBanner = role === 'volunteer' ? `
    <div class="portal-banner volunteer">
      <div>
        <div class="pb-eyebrow">Delivery Partner Hub</div>
        <h2>🚚 Welcome, ${esc(state.profileName)}</h2>
        <p>Coordinate safe pickups and drops across the community, update live delivery status, and share dispatch routes on WhatsApp.</p>
      </div>
      <div class="portal-banner-actions">
        <button class="pb-btn solid" onclick="actions.setView('map')">🗺 Open Route Map</button>
        <button class="pb-btn" onclick="actions.setView('messages')">💬 Dispatch Chat</button>
      </div>
    </div>` : '';
  return `
    ${volBanner}
    <div class="page-head">
      <div>
        <div class="eyebrow">SAFE DELIVERY</div>
        <h2>Logistics & Courier</h2>
        <p class="muted">Arrange careful pickup and delivery, then send route details on WhatsApp.</p>
      </div>
    </div>
    <div class="notice">Courier charge is separate from the resource charge. Confirm fragile-item handling, pickup and drop locations before dispatch.</div>
    <div class="panel">
      <h3>New courier request</h3>
      <div class="form-row">
        <input id="courierItem" placeholder="Item name">
        <select id="courierDir">
          <option>Borrower → Lender</option>
          <option>Lender → Borrower</option>
        </select>
        <input id="courierPickup" placeholder="Pickup location">
        <button class="btn-outline" style="flex:0 0 auto" onclick="actions.setCurrentLocationField('courierPickup')" title="Use current location">⌖</button>
        <input id="courierDrop" placeholder="Delivery location">
        <button class="btn-outline" style="flex:0 0 auto" onclick="actions.setCurrentLocationField('courierDrop')" title="Use current location">⌖</button>
        <input id="courierFee" type="number" min="0" placeholder="Courier charge ₹" style="max-width:160px">
        <button class="btn-primary" onclick="actions.createCourier($('#courierItem').value||'Shared item', $('#courierDir').value)">Create</button>
      </div>
    </div>
    ${state.logistics.map((l) => `
      <div class="list-card">
        <div>
          <b>🚚 ${esc(l.item)}</b>
          <div class="muted">${esc(l.direction)} · 📍 ${esc(l.pickup)} → 📍 ${esc(l.drop)}</div>
          <div class="actions" style="margin-top:6px;">
            <button class="btn-wa-outline" onclick="actions.openCourierWhatsApp(${jsArg(l.id)})">WhatsApp Dispatch</button>
            <button class="btn-outline" onclick="actions.openMap(${jsArg(l.pickup)})">🗺 Pickup</button>
            <button class="btn-outline" onclick="actions.openMap(${jsArg(l.drop)})">🗺 Delivery</button>
            ${l.status !== 'Delivered' ? `<button class="btn-primary" onclick="actions.advanceCourier(${jsArg(l.id)})">Update status</button>` : ''}
          </div>
        </div>
        <div class="right">
          <div><b>₹${Number(l.fee || 0).toLocaleString('en-IN')}</b></div>
          <div class="status">${esc(l.status)}</div>
        </div>
      </div>`).join('') || '<div class="empty"><div class="e-emoji">🚚</div>No courier requests yet.</div>'}
  `;
}

function addView() {
  const selected = state._formCategory || null;
  const editing = state.editingId ? state.resources.find((r) => r.id === state.editingId) : null;
  const img = state._formImage;
  return `
    <div class="form-card">
      <h2>${editing ? 'Edit resource' : 'Share a resource'}</h2>
      <form onsubmit="actions.submitResource(event)">
        <div class="field"><label>Resource name</label><input id="f_name" placeholder="e.g. Extension ladder, 6ft" value="${editing ? esc(editing.name) : ''}" required></div>
        <div class="field">
          <label>Category</label>
          <div class="cat-grid">
            ${CATEGORIES.map((c) => `<div class="cat-opt ${selected === c.name ? 'sel' : ''}" onclick="actions.selectCatOpt(${jsArg(c.name)})"><span class="em">${c.emoji}</span>${esc(c.name)}</div>`).join('')}
          </div>
        </div>
        <div class="field"><label>Description</label><textarea id="f_desc" placeholder="Condition details, size, how to use it…">${editing ? esc(editing.description) : ''}</textarea></div>
        <div class="field">
          <label>Condition</label>
          <select id="f_cond">${CONDITIONS.map((c) => `<option ${editing && editing.condition === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        </div>
        <div class="field"><label>WhatsApp / Contact (phone or email)</label><input id="f_contact" placeholder="e.g. 9876543210" value="${editing ? esc(editing.contact || '') : ''}"></div>
        <div class="field">
          <label>Item location *</label>
          <div class="form-row">
            <input id="f_location" placeholder="Address, landmark, or latitude, longitude" value="${editing ? esc(editing.location || '') : (state.location ? `${state.location.lat.toFixed(5)}, ${state.location.lon.toFixed(5)}` : '')}" required>
            <button type="button" class="btn-outline" onclick="actions.setCurrentLocationField('f_location')">⌖ Use current location</button>
          </div>
          <div class="muted" style="margin-top:6px;">This location powers live distances, map pins, and turn-by-turn directions.</div>
        </div>
        <div class="field">
          <label>Photo (optional)</label>
          ${img ? `<div style="margin-bottom:8px;"><img src="${img}" style="max-width:160px;border-radius:8px;display:block;margin-bottom:6px;"><button type="button" class="btn-ghost" onclick="actions.clearPhoto()">Remove photo</button></div>` : ''}
          <input type="file" accept="image/*" onchange="actions.onPhotoSelected(this)">
        </div>
        <button class="btn-primary" type="submit">${editing ? 'Save changes' : 'Add to the Commons'}</button>
      </form>
    </div>`;
}

function activityView() {
  const mine = state.resources.filter((r) => r.ownerName === state.profileName);
  const myReqs = state.requests.filter((r) => r.requesterName === state.profileName);
  const reqsFor = (id) => state.requests.filter((r) => r.resourceId === id && r.status !== 'declined');

  const ownedBlocks = mine.length
    ? mine.map((r) => {
      const rs = reqsFor(r.id);
      return `
          <div class="activity-block">
            <div class="row1">
              <div>
                <span class="title">${catEmoji(r.category)} ${esc(r.name)}</span>
                <div class="sub">${esc(r.category)} · ${r.status === 'available' ? 'Available' : 'On loan to ' + esc(r.borrowedBy || '')}</div>
                ${r.location ? `<div class="map-actions"><button class="btn-outline" style="font-size:12px;padding:6px 10px" onclick="actions.openMap(${jsArg(r.location)})">🗺 Directions</button></div>` : ''}
              </div>
              <span class="stamp ${r.status === 'available' ? 'available' : 'loan'}">${r.status === 'available' ? 'Available' : 'On loan'}</span>
            </div>
            ${rs.filter((x) => x.status === 'pending').map((x) => `
              <div class="req-msg">Request from <strong>${esc(x.requesterName)}</strong>${x.message ? ': "' + esc(x.message) + '"' : ''}
                <div class="req-actions">
                  <button class="btn-small" style="flex:none;padding:7px 14px;" onclick="actions.approve(${jsArg(x.id)})">Approve</button>
                  <button class="btn-wa-outline" onclick="actions.openStatusWhatsApp(${jsArg(x.id)})">WhatsApp</button>
                  <button class="btn-ghost" onclick="actions.decline(${jsArg(x.id)})">Decline</button>
                </div>
              </div>`).join('')}
            ${rs.filter((x) => x.status === 'approved').map((x) => {
        const overdue = x.dueDate && new Date(x.dueDate) < new Date();
        return `
                <div class="req-msg">On loan to <strong>${esc(x.requesterName)}</strong> since ${new Date(x.requestDate).toLocaleDateString()}
                  ${x.dueDate ? ` · due back ${new Date(x.dueDate).toLocaleDateString()}${overdue ? ' <span style="color:var(--accent2);font-weight:700;">(overdue)</span>' : ''}` : ''}
                  <div class="req-actions">
                    <button class="btn-small" style="flex:none;padding:7px 14px;" onclick="actions.markReturned(${jsArg(x.id)})">Mark returned</button>
                    <button class="btn-wa-outline" onclick="actions.openStatusWhatsApp(${jsArg(x.id)})">WhatsApp Reminder</button>
                  </div>
                </div>`;
      }).join('')}
          </div>`;
    }).join('')
    : '<div class="empty" style="padding:30px;">You haven\'t shared any resources yet.</div>';

  const reqBlocks = myReqs.length
    ? myReqs.map((x) => `
        <div class="activity-block">
          <div class="row1">
            <div>
              <span class="title">${esc(x.resourceName || x.serviceName || 'Request')}</span>
              <div class="sub">${x.ownerName ? 'Owner: ' + esc(x.ownerName) + ' · ' : ''}Requested ${new Date(x.requestDate).toLocaleDateString()}${x.dueDate ? ' · due back ' + new Date(x.dueDate).toLocaleDateString() : ''}</div>
            </div>
            <span class="status-pill ${x.status}">${esc(x.status)}</span>
          </div>
          ${x.message ? `<div class="req-msg">"${esc(x.message)}"</div>` : ''}
        </div>`).join('')
    : '<div class="empty" style="padding:30px;">You haven\'t requested anything yet.</div>';

  return `
    <h2 class="section-title">📋 Resources you've shared</h2>
    ${ownedBlocks}
    <h2 class="section-title" style="margin-top:30px;">🤝 Your requests</h2>
    ${reqBlocks}`;
}

function dashboardView() {
  const role = window.myRole ? window.myRole() : 'user';
  const total = state.resources.length;
  const available = state.resources.filter((r) => r.status === 'available').length;
  const onLoan = state.resources.filter((r) => r.status === 'borrowed').length;
  const completed = state.requests.filter((r) => r.status === 'returned').length;
  const openTickets = openAdminQueriesCount();
  const counts = {};
  state.resources.forEach((r) => (counts[r.category] = (counts[r.category] || 0) + 1));
  const maxC = Math.max(1, ...Object.values(counts));
  const bars = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, n]) => `
      <div class="bar-row">
        <div class="bl">${catEmoji(cat)} ${esc(cat)}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${(n / maxC) * 100}%"></div></div>
        <div class="bn">${n}</div>
      </div>`)
    .join('') || '<p style="color:var(--ink-soft)">No resources listed yet.</p>';

  const allUsers = window.getAllUsers ? window.getAllUsers() : [];
  const adminBanner = role === 'admin' ? `
    <div class="portal-banner admin">
      <div>
        <div class="pb-eyebrow">Official Administration Console</div>
        <h2>🛡️ Governance Overview · ${esc(state.profileName)}</h2>
        <p>Monitor community resources, resolve Ask Admin tickets, verify trusted members &amp; workers, and export ledger reports.</p>
      </div>
      <div class="portal-banner-actions">
        <button class="pb-btn solid" onclick="actions.setView('database')">🗄️ Live Login DB (${(window.getLoginLogs ? window.getLoginLogs() : state.loginLogs || []).length})</button>
        <button class="pb-btn" onclick="actions.setView('askAdmin')">🛡️ Helpdesk (${openTickets} open)</button>
        <button class="pb-btn" onclick="actions.setView('requests')">Approvals</button>
        <button class="pb-btn" onclick="actions.exportCSV()">⬇ Export CSV</button>
      </div>
    </div>` : '';

  const memberDirHtml = role === 'admin' ? `
    <div class="panel" style="margin-top:18px">
      <h3>👥 Member &amp; Worker Verification Directory (${allUsers.length})</h3>
      <div style="margin-top:8px">
        ${allUsers.map((u) => {
    const isVer = state.verified.includes(u.name);
    return `
            <div class="member-dir-row">
              <div class="member-dir-info">
                <div class="av">${esc(initials(u.name))}</div>
                <div>
                  <div style="font-weight:700;font-size:13px">${esc(u.name)} ${isVer ? '<span style="color:var(--success);font-size:11px">✓ Verified</span>' : ''}</div>
                  <div class="muted">${esc(u.email)}${u.phone ? ' · 📞 ' + esc(u.phone) : ''}${u.area ? ' · ' + esc(u.area) : ''}</div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <span class="role-badge ${u.role}">${roleDisplayName(u.role)}</span>
                <button class="btn-outline" style="font-size:11px;padding:6px 10px" onclick="actions.toggleVerify(${jsArg(u.name)})">${isVer ? 'Unverify' : '✓ Verify'}</button>
                <button class="btn-outline" style="font-size:11px;padding:6px 10px" onclick="actions.openChat(${jsArg(u.name)})">Chat</button>
              </div>
            </div>`;
  }).join('')}
      </div>
    </div>` : '';

  return `
    ${adminBanner}
    <div class="page-head">
      <div>
        <div class="eyebrow">COMMUNITY IMPACT</div>
        <h2>Overview</h2>
        <p class="muted">Real-time snapshot of shared resources, loans, workers, support queries and exchanges.</p>
      </div>
      <button class="btn-primary" onclick="actions.exportCSV()">⬇ Export data (CSV)</button>
    </div>
    <div class="stat-grid">
      <div class="stat-card"><div class="num">${total}</div><div class="lbl">Resources listed</div></div>
      <div class="stat-card"><div class="num">${available}</div><div class="lbl">Available now</div></div>
      <div class="stat-card"><div class="num">${onLoan}</div><div class="lbl">Currently on loan</div></div>
      <div class="stat-card"><div class="num">${completed}</div><div class="lbl">Exchanges completed</div></div>
      <div class="stat-card"><div class="num">${state.registeredWorkers.length}</div><div class="lbl">Registered workers</div></div>
      <div class="stat-card"><div class="num">${(state.adminQueries || []).length}</div><div class="lbl">Admin Q&amp;A tickets</div></div>
    </div>
    <div class="chart-card">
      <h2 class="section-title">By category</h2>
      ${bars}
    </div>
    ${memberDirHtml}
    <div class="nav-hint">Tip: Open two browser tabs side-by-side to showcase live real-time sync, chat typing indicators, and instant request updates!</div>`;
}

/* ---------------- Modals ---------------- */
function modalView() {
  if (state.modalWhatsApp) {
    const mw = state.modalWhatsApp;
    return `
      <div class="overlay" onclick="if(event.target===this) actions.closeWhatsApp()">
        <div class="modal">
          <div class="wa-header-badge">💬 WhatsApp Connect Ready</div>
          <h3>${esc(mw.title)}</h3>
          <p class="muted" style="margin-top:-6px">${esc(mw.note)}</p>
          <div class="field">
            <label>Recipient WhatsApp number (with country code)</label>
            <input id="waPhoneInput" value="${esc(mw.phone)}" placeholder="e.g. 919876543210">
          </div>
          <div class="field">
            <label>Pre-filled WhatsApp message (editable)</label>
            <textarea id="waMsgInput" style="min-height:150px;font-size:12.5px;background:#f0fdf4;border-color:#86efac;color:#14532d">${esc(mw.message)}</textarea>
          </div>
          <div class="modal-actions" style="flex-wrap:wrap">
            <button class="btn-wa" style="flex:1;min-width:170px" onclick="actions.launchWhatsApp()">💬 Open WhatsApp & Send</button>
            <button class="btn-outline" onclick="actions.copyWhatsAppMsg()">📋 Copy</button>
            ${mw.chatTarget ? `<button class="btn-outline" onclick="actions.goToChatFromWa()">Open Chat</button>` : ''}
            <button class="btn-outline" onclick="actions.closeWhatsApp()">Close</button>
          </div>
        </div>
      </div>`;
  }

  if (state.modalProfile) {
    const r = ratingOf(state.profileName);
    const v = state.verified.includes(state.profileName);
    const prof = window.myProfile ? window.myProfile() : {};
    const role = window.myRole ? window.myRole() : 'user';
    const roleLabel = roleDisplayName(role);
    return `
      <div class="overlay" onclick="if(event.target===this) actions.closeProfile()">
        <div class="modal">
          <h3>👤 Profile &amp; Settings</h3>
          <div class="activity-block" style="box-shadow:none;margin:10px 0 14px">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <div style="font-size:17px;font-weight:800">${esc(state.profileName)}</div>
              <span class="role-badge ${role}">${roleLabel}</span>
              ${v ? '<span style="color:var(--success);font-size:12px;font-weight:700">✓ Verified</span>' : ''}
            </div>
            <div class="muted" style="margin-top:4px">${esc(window.myEmail())}${prof.phone ? ' · 📞 ' + esc(prof.phone) : ''}</div>
            <div style="margin-top:10px;font-size:13px;line-height:1.6">
              ${prof.area ? `<strong>Area:</strong> ${esc(prof.area)}<br>` : ''}
              ${prof.skill ? `<strong>Primary Skill:</strong> ${esc(prof.skill)}<br>` : ''}
              ${prof.organization ? `<strong>Organization:</strong> ${esc(prof.organization)}${prof.designation ? ' (' + esc(prof.designation) + ')' : ''}<br>` : ''}
              <strong>Rating:</strong> ${r ? `★ ${r.avg.toFixed(1)} (${r.n} reviews)` : 'No ratings yet'}<br>
              <strong>Mode:</strong> ${window.COMMONS_CONFIG.USE_FIREBASE ? 'Live Firebase (the-commons-eb009)' : 'Local Realtime Showcase (BroadcastChannel)'}
            </div>
          </div>
          ${window.isAdmin() ? `
            <div class="field">
              <label>Community Admin WhatsApp Number</label>
              <div class="form-row">
                <input id="adminWaInput" value="${esc(ADMIN_WA())}" placeholder="919876543210">
                <button class="btn-outline" onclick="actions.saveAdminWa()">Save</button>
              </div>
              <div class="muted" style="margin-top:4px">All worker registrations & Ask Admin WhatsApp buttons send here.</div>
            </div>` : ''}
          <div class="modal-actions" style="flex-wrap:wrap">
            ${!window.COMMONS_CONFIG.USE_FIREBASE ? '<button class="btn-danger" onclick="actions.resetDemo()">↺ Reset demo data</button>' : ''}
            <button class="btn-primary" style="flex:1" onclick="actions.closeProfile()">Done</button>
          </div>
        </div>
      </div>`;
  }

  if (state.modalReview) {
    const mr = state.modalReview;
    return `
      <div class="overlay" onclick="if(event.target===this) actions.closeReview()">
        <div class="modal">
          <h3>⭐ Rate ${esc(mr.ownerName)}</h3>
          <p class="muted">Resource: ${esc(mr.resourceName)}</p>
          <div class="field">
            <label>Rating (1–5 stars)</label>
            <select id="revStars">
              <option value="5">★★★★★ — 5 (Excellent)</option>
              <option value="4">★★★★ — 4 (Good)</option>
              <option value="3">★★★ — 3 (Okay)</option>
              <option value="2">★★ — 2 (Fair)</option>
              <option value="1">★ — 1 (Poor)</option>
            </select>
          </div>
          <div class="field">
            <label>Short comment (optional)</label>
            <textarea id="revText" maxlength="200" placeholder="Share your experience borrowing from this member…"></textarea>
          </div>
          <div class="modal-actions">
            <button class="btn-outline" onclick="actions.closeReview()">Cancel</button>
            <button class="btn-primary" style="flex:1" onclick="actions.submitReview()">Submit review</button>
          </div>
        </div>
      </div>`;
  }

  if (state.modalService) {
    const s = state.modalService;
    return `
      <div class="overlay" onclick="if(event.target===this) actions.closeService()">
        <div class="modal">
          <h3>${s.emoji} ${esc(s.name)} request</h3>
          <p style="color:var(--ink-soft);font-size:13.5px;">Base rate: <strong>₹${Number(s.rate).toLocaleString('en-IN')}/${esc(s.unit)}</strong> · Sends to Chat & WhatsApp</p>
          <div class="field"><label>Number of days</label><input id="svcDays" type="number" min="1" value="1" oninput="actions.updateServiceEstimate()"></div>
          <div class="field"><label>Travel distance (one way, km)</label><input id="svcKm" type="number" min="0" value="0" oninput="actions.updateServiceEstimate()"></div>
          <div class="field"><label>Travel expense rate (₹/km)</label><input id="svcTravelRate" type="number" min="0" value="8" oninput="actions.updateServiceEstimate()"></div>
          <div class="field">
            <label>Job location</label>
            <div style="display:flex;gap:6px">
              <input id="svcLocation" style="flex:1" placeholder="Address or landmark" value="${esc(state.myAddress)}">
              <button type="button" class="btn-outline" onclick="actions.fillAddressFromGPS('svcLocation')">⌖</button>
            </div>
          </div>
          <div class="field"><label>Job details (optional)</label><textarea id="svcNote" placeholder="Briefly describe the work needed…"></textarea></div>
          <div class="estimate-box">
            <span>Estimated total charge</span>
            <strong id="svcEstimateVal">₹${Number(s.rate).toLocaleString('en-IN')}</strong>
          </div>
          <div class="modal-actions">
            <button class="btn-outline" onclick="actions.closeService()">Cancel</button>
            <button class="btn-wa" style="flex:1;" onclick="actions.requestService()">Book & Connect WhatsApp</button>
          </div>
        </div>
      </div>`;
  }

  if (!state.modalResource) return '';
  const r = state.modalResource;
  return `
    <div class="overlay" onclick="if(event.target===this) actions.closeModal()">
      <div class="modal">
        <h3>${catEmoji(r.category)} Request: ${esc(r.name)}</h3>
        <p style="color:var(--ink-soft);font-size:13.5px;margin-top:-6px;">Owner: <strong>${esc(r.ownerName)}</strong> · Auto-generates Chat + WhatsApp connect</p>
        <div class="field"><label>Message to owner (optional)</label><textarea id="reqMsg" placeholder="What do you need it for, and for how long?"></textarea></div>
        <div class="field"><label>Needed back by (optional)</label><input type="date" id="reqDue"></div>
        <div class="field">
          <label>Your address (sender) — the owner will see this</label>
          <div style="display:flex;gap:6px">
            <input id="reqAddr" style="flex:1" placeholder="House no., street, village, district" value="${esc(state.myAddress)}">
            <button type="button" class="btn-outline" onclick="actions.fillAddressFromGPS('reqAddr')">⌖ Current</button>
          </div>
        </div>
        <div class="field">
          <label>Delivery</label>
          <select id="reqCourier">
            <option value="self">Self pickup / return</option>
            <option value="courier">Arrange careful courier</option>
          </select>
        </div>
        <div class="field"><label>Courier charge (₹)</label><input type="number" min="0" id="reqCourierFee" value="0"></div>
        <div class="modal-actions">
          <button class="btn-outline" onclick="actions.closeModal()">Cancel</button>
          <button class="btn-wa" style="flex:1;" onclick="actions.sendRequest()">Send & Connect WhatsApp</button>
        </div>
      </div>
    </div>`;
}

/* ---------------- Map (Live GPS + Interactive Pin Picker + Cross-tab Pins) ---------------- */
let mapObj = null, mapToken = 0, geoQueue = Promise.resolve(), liveWatch = null, youMarker = null, lastRevAt = 0, lastRevPos = null;
const peerMarkers = new Map();
const revCache = {};

async function reverseGeocode(lat, lon) {
  const k = lat.toFixed(4) + ',' + lon.toFixed(4);
  if (revCache[k]) return revCache[k];
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=18&lat=${lat}&lon=${lon}`);
    const j = await r.json();
    if (j && j.display_name) { revCache[k] = j.display_name; return j.display_name; }
  } catch (e) { }
  return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}

function distM(a, b) {
  const R = 6371000, t = (x) => (x * Math.PI) / 180;
  const dLa = t(b.lat - a.lat), dLo = t(b.lon - a.lon);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function updateLocText() {
  const el = document.getElementById('myLocText');
  if (!el) return;
  if (!state.location) {
    el.textContent = 'Location is off. Tap “Live GPS”, select a preset area, or click anywhere on the map to drop your pin.';
    return;
  }
  const acc = state.location.acc ? ` (±${Math.round(state.location.acc)} m)` : '';
  const tag = state.locSource === 'gps' ? '🟢 Live GPS' : state.locSource === 'demo' ? '🔵 Preset area' : '📍 Manual pin';
  el.textContent = `${tag}: ` + (state.locAddress || `${state.location.lat.toFixed(5)}, ${state.location.lon.toFixed(5)}`) + acc;
}

function addYouMarker(map) {
  const icon = L.divIcon({
    html: '<div style="width:18px;height:18px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,.28)"></div>',
    className: '',
    iconSize: [18, 18],
    iconAnchor: [9, 9]
  });
  return L.marker([state.location.lat, state.location.lon], { icon })
    .addTo(map)
    .bindPopup(() => '📍 <b>You are here</b><br>' + esc(state.locAddress || 'Finding address…'));
}

function updateOtherLivePin(name, info) {
  if (!mapObj || typeof L === 'undefined' || !info || name === state.profileName) return;
  if (peerMarkers.has(name)) {
    peerMarkers.get(name).setLatLng([info.lat, info.lon]);
  } else {
    const icon = L.divIcon({
      html: `<div style="padding:3px 7px;background:#16a34a;color:#fff;border:2px solid #fff;border-radius:999px;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 3px 8px rgba(0,0,0,.25)">● ${esc(name.split(' ')[0])}</div>`,
      className: '',
      iconAnchor: [20, 12]
    });
    const m = L.marker([info.lat, info.lon], { icon })
      .addTo(mapObj)
      .bindPopup(`<b>🟢 ${esc(name)} (Live)</b><br>${esc(info.address || `${info.lat.toFixed(5)}, ${info.lon.toFixed(5)}`)}`);
    peerMarkers.set(name, m);
  }
}

function applyCurrentPosition(pos, centreMap) {
  const here = { lat: pos.coords.latitude, lon: pos.coords.longitude, acc: pos.coords.accuracy };
  state.location = here;
  state.locSource = 'gps';
  state.locBusy = false;
  if (window.broadcastLiveLocation) window.broadcastLiveLocation(here, state.locAddress);
  if (mapObj && typeof L !== 'undefined') {
    if (youMarker) youMarker.setLatLng([here.lat, here.lon]);
    else youMarker = addYouMarker(mapObj);
    if (centreMap) mapObj.setView([here.lat, here.lon], here.acc <= 100 ? 15 : here.acc <= 500 ? 14 : 12);
  }
  if (Date.now() - lastRevAt > 12000 && (!lastRevPos || distM(lastRevPos, here) > 30)) {
    lastRevAt = Date.now();
    lastRevPos = here;
    reverseGeocode(here.lat, here.lon).then((address) => {
      state.locAddress = address;
      if (window.broadcastLiveLocation) window.broadcastLiveLocation(here, address);
      updateLocText();
      if (state.view !== 'map') render();
    });
  }
  updateLocText();
}

function startLiveLocation(centre) {
  if (!navigator.geolocation) {
    toast('Browser GPS unavailable — choose a quick area preset or tap the map!');
    state.locBusy = false;
    return;
  }
  state.locBusy = true;
  if (state.view === 'browse' || state.view === 'workers') render();

  const onFailFallback = () => {
    // Second try with lower accuracy (works far better indoors & on Windows laptops!)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyCurrentPosition(pos, centre);
        toast('📍 Location detected (network fix)!');
        render();
      },
      (err) => {
        state.locBusy = false;
        toast(
          err && err.code === 1
            ? 'Location blocked — tap a preset location below or click directly on the Map!'
            : 'GPS timed out indoors — pick a quick area preset below or click on the Map!'
        );
        render();
      },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 10000 }
    );
  };

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      applyCurrentPosition(pos, centre);
      toast('🟢 Live GPS location enabled!');
      render();
    },
    onFailFallback,
    { enableHighAccuracy: true, maximumAge: 15000, timeout: 8000 }
  );

  if (liveWatch !== null) return;
  liveWatch = navigator.geolocation.watchPosition(
    (pos) => applyCurrentPosition(pos, false),
    () => { liveWatch = null; },
    { enableHighAccuracy: false, maximumAge: 30000, timeout: 15000 }
  );
}

const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
function geoCacheGet() { try { return JSON.parse(localStorage.getItem('commons:geo') || '{}'); } catch (e) { return {}; } }
function geoCacheSet(c) { try { localStorage.setItem('commons:geo', JSON.stringify(c)); } catch (e) { } }
function geocodeText(text) {
  const key = String(text || '').trim().toLowerCase();
  const direct = parseLatLon(key);
  if (direct) return Promise.resolve(direct);
  const cache = geoCacheGet();
  if (key in cache) return Promise.resolve(cache[key]);
  const job = geoQueue.then(async () => {
    try {
      const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=' + encodeURIComponent(text));
      const j = await r.json();
      const res = j && j[0] ? { lat: +j[0].lat, lon: +j[0].lon } : null;
      const c = geoCacheGet();
      c[key] = res;
      geoCacheSet(c);
      return res;
    } catch (e) { return null; }
  });
  geoQueue = job.then(() => sleepMs(900), () => sleepMs(900));
  return job;
}

function mapItems() {
  const f = state.mapFilter || 'all';
  const items = [];
  if (f !== 'resources') {
    (state.registeredWorkers || []).forEach((w) => {
      if (w.workLocation) {
        items.push({
          emoji: '👷',
          title: (w.skill || 'Worker') + ' — ' + (w.name || ''),
          sub: '₹' + Number(w.rate || 0).toLocaleString('en-IN') + '/day · ' + (w.availability || 'Available'),
          loc: w.workLocation,
          phone: w.phone,
          chatName: (w.skill || 'Worker') + ' — ' + (w.name || '')
        });
      }
    });
  }
  if (f !== 'workers') {
    (state.resources || []).forEach((r) => {
      if (r.location) {
        items.push({
          emoji: catEmoji(r.category),
          title: r.name,
          sub: (r.category || '') + ' · ' + (r.status === 'available' ? 'Available' : 'On loan'),
          loc: r.location,
          phone: r.contact,
          chatName: r.ownerName
        });
      }
    });
  }
  return items;
}

function setMapFilter(v) { state.mapFilter = v; state.mapPos = null; render(); }

function mapView() {
  const f = state.mapFilter || 'all';
  return `
    <div class="page-head">
      <div>
        <div class="eyebrow">NEARBY & LIVE TRACKING</div>
        <h2>Interactive Map</h2>
        <p class="muted">Click anywhere on the map to drop/move your live pin, or tap any marker for distance, Chat, WhatsApp & directions.</p>
      </div>
      <button class="btn-primary" onclick="actions.useLocation()">⌖ Live GPS</button>
    </div>
    <div class="panel" style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div>
          <b>📍 Your current location</b>
          <div id="myLocText" class="muted" style="margin:4px 0"></div>
        </div>
        <div class="map-actions">
          <button class="btn-outline" style="font-size:12px" onclick="actions.saveCurrentAsAddress()">💾 Save address</button>
          <select onchange="setMapFilter(this.value)" style="padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:#fff;font-size:12px">
            <option value="all" ${f === 'all' ? 'selected' : ''}>Show: Workers & Resources</option>
            <option value="workers" ${f === 'workers' ? 'selected' : ''}>Workers only</option>
            <option value="resources" ${f === 'resources' ? 'selected' : ''}>Resources only</option>
          </select>
        </div>
      </div>
      <div class="form-row" style="margin-top:10px">
        <input id="manualLocInput" placeholder="Search area / landmark (e.g. Madurai Anna Nagar, Chennai, Coimbatore)…">
        <button class="btn-outline" onclick="actions.findManualLocation('manualLocInput')">Find & Set Pin</button>
      </div>
      <div class="loc-preset-row">
        <span class="muted" style="align-self:center;font-size:11px;font-weight:700">Quick demo pins:</span>
        ${DEMO_LOCATIONS.map((p, i) => `<button type="button" class="loc-preset" onclick="actions.setPresetLocation(${i})">${esc(p.label)}</button>`).join('')}
      </div>
      ${state.myAddress ? `<div class="location-line" style="margin-top:8px">🏠 Saved address: <b>${esc(state.myAddress)}</b></div>` : ''}
    </div>
    <div id="mapStatus" class="muted" style="margin:6px 0">Loading map…</div>
    <div id="commonsMap" style="height:500px;border-radius:14px;border:1px solid var(--line);overflow:hidden;background:#e5e7eb"></div>`;
}

async function waitForLeaflet(maxMs = 3500) {
  const start = Date.now();
  while (typeof L === 'undefined' && Date.now() - start < maxMs) {
    await sleepMs(120);
  }
  return typeof L !== 'undefined';
}

async function initMap() {
  const el = document.getElementById('commonsMap');
  if (!el) return;
  const st = () => document.getElementById('mapStatus');
  const items = mapItems();
  updateLocText();

  const hasL = await waitForLeaflet(3500);
  if (!document.getElementById('commonsMap') || state.view !== 'map') return;

  if (!hasL) {
    if (st()) st().textContent = 'Interactive map tiles need internet — showing live distance pin directory below.';
    el.style.height = 'auto';
    el.innerHTML = `
      <div class="map-fallback">
        <div style="font-size:32px;margin-bottom:6px">🗺️</div>
        <strong>Offline Pin Directory (${items.length} locations)</strong>
        <div class="muted">Connect to internet to load OpenStreetMap tiles. Directions & distances still work!</div>
        <div class="map-fallback-grid">
          ${items.slice(0, 20).map((it) => {
      const d = itemDistanceKm(it.loc);
      return `
              <div class="map-fallback-pin">
                <b>${it.emoji} ${esc(it.title)}</b>
                <div class="muted">${esc(it.sub)} ${d != null ? `<span class="dist-pill">${formatDist(d)}</span>` : ''}</div>
                <div class="muted" style="margin-top:4px">📍 ${esc(typeof it.loc === 'string' ? it.loc : `${it.loc.lat},${it.loc.lon}`)}</div>
              </div>`;
    }).join('')}
        </div>
      </div>`;
    return;
  }

  const token = ++mapToken;
  peerMarkers.clear();
  try { if (mapObj) mapObj.remove(); } catch (e) { }
  const v = state.mapPos;
  const start = v ? [v.lat, v.lon] : state.location ? [state.location.lat, state.location.lon] : [9.9252, 78.1198];
  const map = (mapObj = L.map(el).setView(start, v ? v.zoom : state.location ? 13 : 12));
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors'
  }).addTo(map);
  setTimeout(() => { try { map.invalidateSize(); } catch (e) { } }, 180);

  map.on('moveend', () => {
    const c = map.getCenter();
    state.mapPos = { lat: c.lat, lon: c.lng, zoom: map.getZoom() };
  });

  // Allow clicking anywhere on the map to drop/move live pin!
  map.on('click', async (ev) => {
    const { lat, lng } = ev.latlng;
    state.location = { lat, lon: lng, acc: 10 };
    state.locSource = 'manual';
    if (youMarker) youMarker.setLatLng([lat, lng]);
    else youMarker = addYouMarker(map);
    state.locAddress = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    updateLocText();
    toast('📍 Pin moved! Updating address & distances…');
    const addr = await reverseGeocode(lat, lng);
    state.locAddress = addr;
    state.myAddress = addr;
    try { localStorage.setItem('commons:myaddr', addr); } catch (e) { }
    if (window.broadcastLiveLocation) window.broadcastLiveLocation(state.location, addr);
    updateLocText();
  });

  const pts = [];
  youMarker = null;
  if (state.location) {
    youMarker = addYouMarker(map);
    pts.push([state.location.lat, state.location.lon]);
  }
  // Show other live browser tabs on the map!
  Object.entries(window.liveLocations || {}).forEach(([name, info]) => {
    if (name !== state.profileName) updateOtherLivePin(name, info);
  });

  let placed = 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const pos = it.loc && typeof it.loc === 'object' ? it.loc : await geocodeText(it.loc);
    if (token !== mapToken) return;
    if (!pos) continue;
    placed++;
    pts.push([pos.lat, pos.lon]);
    const distKm = state.location ? haversineKm(state.location, pos) : null;
    const icon = L.divIcon({
      html: `<div style="font-size:24px;line-height:1;filter:drop-shadow(0 2px 3px rgba(0,0,0,.3))">${it.emoji}</div>`,
      className: '',
      iconSize: [28, 28],
      iconAnchor: [14, 24],
      popupAnchor: [0, -24]
    });
    L.marker([pos.lat, pos.lon], { icon })
      .addTo(map)
      .bindPopup(
        `<b>${esc(it.title)}</b><br>${esc(it.sub)}` +
        (distKm != null ? `<br><span style="color:#0e7490;font-weight:700">📏 ${formatDist(distKm)}</span>` : '') +
        `<br><div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">` +
        `<a href="${esc(mapLinkFor(pos))}" target="_blank" rel="noopener">🗺 Directions</a>` +
        (it.chatName ? ` · <a href="#" onclick="event.preventDefault();actions.openChat(${jsArg(it.chatName)})">💬 Chat</a>` : '') +
        `</div>`
      );
  }
  if (token !== mapToken) return;
  if (pts.length && !state.mapPos) map.fitBounds(pts, { padding: [36, 36], maxZoom: 14 });
  if (st()) st().textContent = `${placed} of ${items.length} pins placed · Tip: Click anywhere on the map to set your live pin.`;
}

/* ---------------- Render & Focus Preservation ---------------- */
function render() {
  const a = document.activeElement, r = root();
  let keep = null;
  if (a && r && r.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'file') {
    const all = [...r.querySelectorAll('input,textarea,select')];
    let s0 = null, s1 = null;
    try { s0 = a.selectionStart; s1 = a.selectionEnd; } catch (e) { }
    keep = { i: all.indexOf(a), ph: a.getAttribute('placeholder'), id: a.id, s0, s1 };
  }
  renderInner();
  if (keep) {
    const all = [...r.querySelectorAll('input,textarea,select')];
    let el = keep.id ? r.querySelector('#' + CSS.escape(keep.id)) : null;
    if (!el && keep.ph) el = all.find((x) => x.getAttribute('placeholder') === keep.ph);
    if (!el) el = all[keep.i];
    if (el) {
      el.focus();
      try { if (keep.s0 !== null) el.setSelectionRange(keep.s0, keep.s1); } catch (e) { }
    }
  }
}

function databaseView() {
  if (!window.isAdmin()) {
    return `
      <div class="panel" style="max-width:560px;margin:24px auto;text-align:center">
        <div style="font-size:38px;margin-bottom:8px">🔒</div>
        <h2>Admin Access Required</h2>
        <p class="muted">Live login logs and database records are restricted to verified Administrators.</p>
        <button class="btn-primary" style="margin-top:12px" onclick="actions.setView('browse')">Return to Home</button>
      </div>`;
  }

  const useFb = !!(window.COMMONS_CONFIG && window.COMMONS_CONFIG.USE_FIREBASE);
  const fbProject = window.COMMONS_CONFIG?.FIREBASE?.projectId || 'the-commons-community-service';
  const snap = window.getDatabaseSnapshot ? window.getDatabaseSnapshot() : { meta: {}, collections: {} };
  const cols = snap.collections || {};
  const logs = window.getLoginLogs ? window.getLoginLogs() : (state.loginLogs || []);
  const users = window.getAllUsers ? window.getAllUsers() : [];
  const activeSession = window.getActiveSessionInfo ? window.getActiveSessionInfo() : null;
  const tab = state.dbTab || 'logs';
  const q = (state.dbSearch || '').toLowerCase().trim();
  const evFilter = state.dbEventFilter || 'ALL';

  const successCnt = logs.filter((l) => l.status === 'SUCCESS' && ['SIGN_IN', 'SIGN_UP', 'DEMO_LOGIN'].includes(l.event)).length;
  const failedCnt = logs.filter((l) => l.status === 'FAILED').length;
  const signupCnt = logs.filter((l) => l.event === 'SIGN_UP').length;

  const filteredLogs = logs.filter((l) => {
    if (evFilter !== 'ALL' && l.event !== evFilter) return false;
    if (!q) return true;
    return [l.name, l.identifier, l.role, l.event, l.reason, l.browser, l.tabId].some((v) =>
      String(v || '').toLowerCase().includes(q)
    );
  });

  const filteredUsers = users.filter((u) => {
    if (!q) return true;
    return [u.uid, u.name, u.email, u.phone, u.role, u.area, u.skill].some((v) =>
      String(v || '').toLowerCase().includes(q)
    );
  });

  const colNames = Object.keys(cols);
  const selCol = cols[state.dbCollection] !== undefined ? state.dbCollection : (colNames[0] || 'loginLogs');
  const selData = cols[selCol] || [];

  let tabBody = '';
  if (tab === 'logs') {
    tabBody = `
      <div class="db-toolbar">
        <input id="dbSearchInput" placeholder="Search logs by name, email, role, status, browser…" value="${esc(state.dbSearch)}" oninput="actions.setDbSearch(this.value)">
        <select onchange="actions.setDbEventFilter(this.value)" style="padding:10px 11px;border:1px solid var(--line);border-radius:9px;background:#fff;font-size:12.5px">
          ${['ALL', 'SIGN_IN', 'SIGN_UP', 'DEMO_LOGIN', 'SIGN_OUT', 'LOGIN_FAILED'].map((ev) => `<option value="${ev}" ${evFilter === ev ? 'selected' : ''}>${ev === 'ALL' ? 'All Events' : ev}</option>`).join('')}
        </select>
        <button class="btn-outline" onclick="actions.exportLoginLogsCSV()">⬇ Export Logs CSV</button>
        <button class="btn-danger" onclick="actions.clearLoginLogs()">Clear Logs</button>
      </div>
      <div class="db-table-wrap">
        <table class="db-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Event</th>
              <th>User</th>
              <th>Email / Phone</th>
              <th>Role</th>
              <th>Method</th>
              <th>Status</th>
              <th>Notes / Device</th>
            </tr>
          </thead>
          <tbody>
            ${filteredLogs.length ? filteredLogs.map((l) => `
              <tr>
                <td class="db-mono">${esc(new Date(l.timestamp).toLocaleString())}</td>
                <td><span class="event-pill ${esc(l.event)}">${esc(l.event)}</span></td>
                <td><b>${esc(l.name)}</b></td>
                <td class="db-mono">${esc(l.identifier || '—')}</td>
                <td><span class="role-badge ${esc(l.role)}">${esc(roleDisplayName(l.role))}</span></td>
                <td class="db-mono">${esc(l.method || '—')}</td>
                <td><span class="${l.status === 'SUCCESS' ? 'status-dot-ok' : 'status-dot-fail'}">${l.status === 'SUCCESS' ? '● SUCCESS' : '● FAILED'}</span></td>
                <td style="font-size:11.5px;color:var(--muted)">${esc(l.reason || '')}<div class="db-mono">${esc(l.browser || '')} · ${esc(l.tabId || '')}</div></td>
              </tr>`).join('') : `
              <tr><td colspan="8" style="text-align:center;padding:34px;color:var(--muted)">No login events recorded yet. Sign out and sign in (or open a 2nd tab) to watch live logs appear in real time!</td></tr>`}
          </tbody>
        </table>
      </div>`;
  } else if (tab === 'accounts') {
    tabBody = `
      <div class="db-toolbar">
        <input id="dbSearchInput" placeholder="Search registered accounts by name, email, phone, role, area…" value="${esc(state.dbSearch)}" oninput="actions.setDbSearch(this.value)">
        <button class="btn-outline" onclick="actions.exportFullDBJson()">⬇ Export DB JSON</button>
      </div>
      <div class="db-table-wrap">
        <table class="db-table">
          <thead>
            <tr>
              <th>UID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Area / Skill</th>
              <th>Password</th>
              <th>Logins</th>
              <th>Last Login</th>
              <th>Verified</th>
            </tr>
          </thead>
          <tbody>
            ${filteredUsers.map((u) => {
              const isVer = state.verified.includes(u.name);
              return `
                <tr>
                  <td class="db-mono">${esc(u.uid)}</td>
                  <td><b>${esc(u.name)}</b></td>
                  <td class="db-mono">${esc(u.email)}</td>
                  <td class="db-mono">${esc(u.phone || '—')}</td>
                  <td><span class="role-badge ${esc(u.role)}">${esc(roleDisplayName(u.role))}</span></td>
                  <td style="font-size:12px">${esc(u.area || '—')}${u.skill ? `<div class="muted">${esc(u.skill)}</div>` : ''}</td>
                  <td><span class="status-pill returned" style="font-size:9.5px">🔒 Masked</span></td>
                  <td><b>${Number(u.loginCount || 0)}</b></td>
                  <td class="db-mono">${u.lastLoginAt ? esc(new Date(u.lastLoginAt).toLocaleString()) : '—'}</td>
                  <td><button class="btn-outline" style="font-size:11px;padding:4px 9px" onclick="actions.toggleVerify(${jsArg(u.name)})">${isVer ? '✓ Verified' : 'Verify'}</button></td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      <div class="nav-hint">Security note: Passwords are masked inside the Admin Database Viewer so real credentials are never exposed on screen during presentations.</div>`;
  } else if (tab === 'collections') {
    tabBody = `
      <div class="db-toolbar" style="justify-content:space-between">
        <span class="muted">Click any collection below to inspect its live JSON documents stored in <code>commons:localdb:v2</code>.</span>
        <button class="btn-primary" onclick="actions.exportFullDBJson()">⬇ Export Full Database (JSON)</button>
      </div>
      <div class="db-col-grid">
        ${colNames.map((c) => `
          <button type="button" class="db-col-card ${selCol === c ? 'active' : ''}" onclick="actions.setDbCollection(${jsArg(c)})">
            <div class="dc-cnt">${Array.isArray(cols[c]) ? cols[c].length : 0}</div>
            <div class="dc-name">${esc(c)}</div>
          </button>`).join('')}
      </div>
      <div class="panel" style="padding:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap">
          <strong>Collection: <code>${esc(selCol)}</code> (${Array.isArray(selData) ? selData.length : 0} records)</strong>
          <button class="btn-outline" style="font-size:11.5px;padding:6px 10px" onclick="actions.refreshDatabase()">↻ Refresh Live</button>
        </div>
        <pre class="json-viewer">${esc(JSON.stringify(selData, null, 2))}</pre>
      </div>`;
  } else {
    tabBody = `
      <div class="db-source-grid">
        <div class="cred-card">
          <h3>Active Runtime Database</h3>
          <div class="cred-kv"><span>Mode</span><code>${useFb ? 'Firebase Cloud' : 'Local Offline Showcase DB'}</code></div>
          <div class="cred-kv"><span>Browser Storage Key</span><code>${esc(snap.meta?.dbKey || 'commons:localdb:v2')}</code></div>
          <div class="cred-kv"><span>Active Session Key</span><code>${esc(snap.meta?.sessionKey || 'commons:session:v1')}</code></div>
          <div class="cred-kv"><span>Live Sync Engine</span><code>BroadcastChannel + localStorage</code></div>
          <div class="cred-kv"><span>Current Tab ID</span><code>${esc(activeSession?.tabId || '—')}</code></div>
          <div class="cred-kv"><span>Total Records</span><code>${Object.values(cols).reduce((s, a) => s + (Array.isArray(a) ? a.length : 0), 0)}</code></div>
          <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn-outline" style="font-size:12px" onclick="actions.copyDbKey('commons:localdb:v2')">Copy DB Key</button>
            <button class="btn-outline" style="font-size:12px" onclick="actions.exportFullDBJson()">⬇ Download JSON</button>
          </div>
        </div>

        <div class="cred-card">
          <h3>Firebase Cloud Configuration</h3>
          <div class="cred-kv"><span>Project ID</span><code>${esc(fbProject)}</code></div>
          <div class="cred-kv"><span>Auth Domain</span><code>${esc(window.COMMONS_CONFIG?.FIREBASE?.authDomain || '')}</code></div>
          <div class="cred-kv"><span>USE_FIREBASE flag</span><code>${String(useFb)}</code></div>
          <div class="cred-kv"><span>Firestore Rules</span><code>firestore.rules (locked by default)</code></div>
          <div class="cred-kv"><span>Cloud Functions</span><code>functions/index.js (asia-south1)</code></div>
          <div class="muted" style="margin-top:10px;line-height:1.5">
            In production cloud mode, login users &amp; timestamps live in <b>Firebase Console → Authentication → Users</b> and collections live in <b>Firestore Database</b> under project <code>${esc(fbProject)}</code>.
          </div>
        </div>

        <div class="cred-card">
          <h3>Showcase Demo Credentials</h3>
          <p class="muted" style="margin-top:0">Use these accounts to demonstrate role-based logins live in front of faculty:</p>
          <div class="cred-kv"><span>Admin Email</span><code>admin@thecommons.demo</code></div>
          <div class="cred-kv"><span>Admin Password</span><code>password123</code></div>
          <div class="cred-kv"><span>User Email</span><code>rajan.k@example.com</code></div>
          <div class="cred-kv"><span>User Phone</span><code>9876543211</code></div>
          <div class="cred-kv"><span>User Password</span><code>password123</code></div>
          <div class="muted" style="margin-top:10px">Tip: New accounts created via <b>Create Account / Sign Up</b> appear immediately under <b>Registered Accounts</b> &amp; <b>Live Login Logs</b>.</div>
        </div>

        <div class="cred-card">
          <h3>How to Show Faculty in Chrome DevTools</h3>
          <ol style="margin:6px 0 0;padding-left:18px;font-size:12.5px;color:var(--ink-soft);line-height:1.7">
            <li>Press <b><code>F12</code></b> (or Right-click → Inspect) in your browser.</li>
            <li>Open the <b>Application</b> tab → <b>Local Storage</b> → <code>http://localhost:3000</code>.</li>
            <li>Click key <b><code>commons:localdb:v2</code></b> to view the raw database JSON (including <code>users</code> and <code>loginLogs</code>).</li>
            <li>Click key <b><code>commons:session:v1</code></b> to verify who is currently signed in.</li>
            <li>Open a <b>second browser tab</b>, sign in as a different user, and watch the log appear live here!</li>
          </ol>
        </div>
      </div>`;
  }

  return `
    <div class="portal-banner admin">
      <div>
        <div class="pb-eyebrow">Admin Audit &amp; Storage Inspector</div>
        <h2>🗄️ Database &amp; Live Login Logs</h2>
        <p>Live record of every Sign In, Sign Up, Sign Out, and failed attempt — plus registered accounts, database collections, and storage details for faculty review.</p>
      </div>
      <div class="portal-banner-actions">
        <button class="pb-btn solid" onclick="actions.refreshDatabase()">↻ Refresh Live</button>
        <button class="pb-btn" onclick="actions.exportLoginLogsCSV()">⬇ Logs CSV</button>
        <button class="pb-btn" onclick="actions.exportFullDBJson()">⬇ Full DB JSON</button>
      </div>
    </div>

    <div class="stat-grid" style="margin-bottom:16px">
      <div class="stat-card"><div class="num">${users.length}</div><div class="lbl">Registered Accounts</div></div>
      <div class="stat-card"><div class="num" style="color:#15803d">${successCnt}</div><div class="lbl">Successful Logins</div></div>
      <div class="stat-card"><div class="num" style="color:#1d4ed8">${signupCnt}</div><div class="lbl">New Sign Ups</div></div>
      <div class="stat-card"><div class="num" style="color:#b91c1c">${failedCnt}</div><div class="lbl">Failed Attempts</div></div>
      <div class="stat-card"><div class="num">${colNames.length}</div><div class="lbl">DB Collections</div></div>
    </div>

    <div class="db-subtabs">
      <button type="button" class="${tab === 'logs' ? 'active' : ''}" onclick="actions.setDbTab('logs')">📡 Live Login Logs (${logs.length})</button>
      <button type="button" class="${tab === 'accounts' ? 'active' : ''}" onclick="actions.setDbTab('accounts')">👥 Registered Accounts (${users.length})</button>
      <button type="button" class="${tab === 'collections' ? 'active' : ''}" onclick="actions.setDbTab('collections')">🗂️ Collections &amp; JSON</button>
      <button type="button" class="${tab === 'credentials' ? 'active' : ''}" onclick="actions.setDbTab('credentials')">🔑 DB Location &amp; Credentials</button>
    </div>

    ${tabBody}`;
}

function renderInner() {
  if (!state.profileName) {
    if (document.body) document.body.className = 'auth-page';
    root().innerHTML = gateView();
    return;
  }
  const activeRole = window.myRole ? window.myRole() : 'user';
  if (document.body) document.body.className = 'role-' + activeRole;
  let body = '';
  if (state.view === 'browse') body = browseView();
  else if (state.view === 'workerHome') body = workerHomeView();
  else if (state.view === 'workers') body = workersView();
  else if (state.view === 'map') body = mapView();
  else if (state.view === 'requests') body = requestsView();
  else if (state.view === 'messages') body = messagesView();
  else if (state.view === 'askAdmin') body = askAdminView();
  else if (state.view === 'logistics') body = logisticsView();
  else if (state.view === 'add') body = addView();
  else if (state.view === 'registerWorker') body = registerWorkerView();
  else if (state.view === 'activity') body = activityView();
  else if (state.view === 'dashboard') body = dashboardView();
  else if (state.view === 'database') body = databaseView();

  root().innerHTML = `
    ${header()}
    <div class="view">${body}</div>
    ${modalView()}
    <footer>The Commons · ${roleDisplayName(activeRole)} Portal · community sharing platform</footer>`;
  if (state.view === 'map') setTimeout(initMap, 0);
}

/* ---------------- Bootstrap ---------------- */
(async function init() {
  await window.fbReady;
  const [name, shared, favs] = await Promise.all([loadProfile(), loadShared(), loadFavorites()]);
  state.profileName = name;
  if (name && window.myRole) {
    state.view = homeViewForRole(window.myRole());
  }
  state.resources = shared.resources;
  state.requests = shared.requests;
  state.favorites = favs;
  try {
    const wr = await window.storage.get('serviceWorkers', true);
    state.registeredWorkers = wr ? JSON.parse(wr.value) : [];
  } catch (e) { state.registeredWorkers = []; }
  try {
    const rv = await window.storage.get('reviews', true);
    state.reviews = rv ? JSON.parse(rv.value) : [];
  } catch (e) { state.reviews = []; }
  try {
    const vf = await window.storage.get('verified', true);
    state.verified = vf ? JSON.parse(vf.value) : [];
  } catch (e) { state.verified = []; }
  try {
    const ms = await window.storage.get('messages', true);
    state.messages = ms ? JSON.parse(ms.value) : [];
  } catch (e) { state.messages = []; }
  try {
    const aq = await window.storage.get('adminQueries', true);
    state.adminQueries = aq ? JSON.parse(aq.value) : [];
  } catch (e) { state.adminQueries = []; }
  if (window.getLoginLogs) {
    state.loginLogs = window.getLoginLogs();
  }
  try {
    const fx = await window.storage.get('commons:features', true);
    if (fx) {
      const d = JSON.parse(fx.value);
      state.workerRequests = d.workerRequests || [];
      state.logistics = d.logistics || [];
    }
  } catch (e) { }
  render();
})();
