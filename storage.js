/* =========================================================
   THE COMMONS — Enhanced Realtime Storage, Auth, Chat & AI
   - localStorage persistence + BroadcastChannel live sync
   - Cross-tab presence, typing indicators & live location sharing
   - Natural contextual responder when demoing with 1 tab open
   - WhatsApp message routing & Admin Helpdesk ticket store
   ========================================================= */

(function () {
  if (window.COMMONS_CONFIG && window.COMMONS_CONFIG.USE_FIREBASE) return;

  const DB_KEY = 'commons:localdb:v2';
  const SESSION_KEY = 'commons:session:v1';
  const CHANNEL_NAME = 'the-commons-sync-v2';
  const TAB_ID = 'tab-' + Math.random().toString(36).slice(2, 8);
  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;

  // Live peers discovered from other open browser tabs
  const livePeers = new Map(); // name -> { tabId, at, location }
  const typingPeers = new Map(); // name -> timeoutId
  window.activeTyping = {};
  window.liveLocations = {};
  window.phoneDirectory = {};

  function browserSummary() {
    try {
      const ua = String((typeof navigator !== 'undefined' && navigator.userAgent) || '');
      let b = 'Browser';
      if (ua.includes('Edg/')) b = 'Edge';
      else if (ua.includes('Chrome/')) b = 'Chrome';
      else if (ua.includes('Firefox/')) b = 'Firefox';
      else if (ua.includes('Safari/')) b = 'Safari';
      let os = '';
      if (ua.includes('Windows')) os = 'Windows';
      else if (ua.includes('Android')) os = 'Android';
      else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
      else if (ua.includes('Mac OS')) os = 'macOS';
      else if (ua.includes('Linux')) os = 'Linux';
      return os ? `${b} · ${os}` : b;
    } catch (e) {
      return 'Browser';
    }
  }

  function recordLoginLog(data, entry) {
    const logs = Array.isArray(data.loginLogs) ? data.loginLogs : [];
    const row = {
      id: 'log-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
      timestamp: new Date().toISOString(),
      event: entry.event || 'SIGN_IN',
      name: String(entry.name || 'Unknown'),
      identifier: String(entry.identifier || ''),
      role: String(entry.role || 'user'),
      method: String(entry.method || 'email'),
      status: entry.status || 'SUCCESS',
      reason: String(entry.reason || ''),
      tabId: TAB_ID,
      browser: browserSummary()
    };
    data.loginLogs = [row, ...logs].slice(0, 300);
    return row;
  }

  function readDB() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        let dirty = false;
        if (!parsed.adminQueries) {
          parsed.adminQueries = buildInitialSeed().adminQueries;
          dirty = true;
        }
        if (!Array.isArray(parsed.loginLogs)) {
          parsed.loginLogs = [];
          dirty = true;
        }
        if (dirty) writeDB(parsed, false);
        return parsed;
      }
    } catch (e) { }
    const seed = buildInitialSeed();
    if (!Array.isArray(seed.loginLogs)) seed.loginLogs = [];
    writeDB(seed, false);
    return seed;
  }

  function writeDB(db, broadcast = true) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (e) { }
    if (broadcast && bc) {
      try { bc.postMessage({ type: 'db-updated', fromTab: TAB_ID, at: Date.now() }); } catch (e) { }
    }
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSession(user) {
    try {
      if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) { }
  }

  function rebuildDirectories(db) {
    const map = {};
    const phones = {};
    const adminName = (window.COMMONS_CONFIG && window.COMMONS_CONFIG.ADMIN_NAME) || 'Admin Support';
    const adminWa = (window.COMMONS_CONFIG && window.COMMONS_CONFIG.ADMIN_WHATSAPP) || '919876543210';
    map[adminName] = 'uid-admin-support';
    phones[adminName] = adminWa;
    phones['Prasad (Admin)'] = adminWa;

    (db.users || []).forEach((u) => {
      map[u.name] = u.uid;
      if (u.phone) phones[u.name] = u.phone;
    });
    (db.resources || []).forEach((r) => {
      if (r.ownerName && r.contact && !phones[r.ownerName]) {
        const digits = String(r.contact).replace(/[^0-9]/g, '');
        if (digits.length >= 10) phones[r.ownerName] = digits;
      }
    });
    (db.serviceWorkers || []).forEach((w) => {
      if (!map[w.name]) map[w.name] = 'uid-wrk-' + w.id;
      const full = w.skill + ' — ' + w.name;
      if (!map[full]) map[full] = 'uid-wrk-' + w.id;
      if (w.phone) {
        phones[w.name] = w.phone;
        phones[full] = w.phone;
      }
    });
    if (typeof SERVICE_TYPES !== 'undefined') {
      SERVICE_TYPES.forEach((s) => {
        if (!map[s.name]) map[s.name] = 'uid-svc-' + s.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!phones[s.name]) phones[s.name] = adminWa;
      });
    }
    window.usersByName = map;
    window.phoneDirectory = phones;
  }

  function isRealTabOnline(name) {
    const peer = livePeers.get(name);
    return !!(peer && Date.now() - peer.at < 12000 && peer.tabId !== TAB_ID);
  }

  window.getOnlineTabCount = () => {
    const now = Date.now();
    let count = 1;
    for (const [k, v] of livePeers.entries()) {
      if (now - v.at > 15000) livePeers.delete(k);
      else if (v.tabId !== TAB_ID) count++;
    }
    return count;
  };
  window.isPeerRealOnline = isRealTabOnline;

  window.getDirectoryPeople = () => {
    const data = readDB();
    const adminName = (window.COMMONS_CONFIG && window.COMMONS_CONFIG.ADMIN_NAME) || 'Admin Support';
    const seen = new Set();
    const list = [];
    const add = (name, role, subtitle, phone) => {
      if (!name || seen.has(name)) return;
      seen.add(name);
      list.push({ name, role, subtitle, phone: phone || window.phoneDirectory[name] || '' });
    };
    add(adminName, 'admin', 'Official Helpdesk · Ask anything', window.COMMONS_CONFIG.ADMIN_WHATSAPP);
    (data.serviceWorkers || []).forEach((w) =>
      add(w.skill + ' — ' + w.name, 'worker', `${w.area} · ₹${w.rate}/day`, w.phone)
    );
    (data.users || []).forEach((u) => {
      if (u.name !== adminName) add(u.name, u.role === 'admin' ? 'admin' : 'member', u.role === 'admin' ? 'Community Admin' : 'Community member', u.phone);
    });
    return list;
  };

  window.setTyping = (toName) => {
    const me = getSession();
    if (!me || !bc || !toName) return;
    bc.postMessage({ type: 'typing', from: me.name, to: toName, fromTab: TAB_ID });
  };

  window.broadcastLiveLocation = (loc, address) => {
    const me = getSession();
    if (!me || !loc) return;
    window.liveLocations[me.name] = { ...loc, address: address || '', at: Date.now() };
    if (bc) {
      bc.postMessage({ type: 'live-loc', from: me.name, loc, address: address || '', fromTab: TAB_ID });
    }
  };

  function sendHeartbeat() {
    const me = getSession();
    if (!me || !bc) return;
    bc.postMessage({ type: 'heartbeat', from: me.name, tabId: TAB_ID, at: Date.now() });
  }
  setInterval(sendHeartbeat, 4000);

  let db = readDB();
  rebuildDirectories(db);

  window.isAdmin = () => {
    const u = getSession();
    if (!u) return false;
    const admins = (window.COMMONS_CONFIG && window.COMMONS_CONFIG.ADMIN_EMAILS) || [];
    return admins.includes((u.email || '').toLowerCase()) || u.role === 'admin';
  };
  window.myRole = () => {
    const u = getSession();
    if (!u) return 'user';
    if (u.role === 'admin' || window.isAdmin()) return 'admin';
    if (u.role === 'worker') return 'worker';
    if (u.role === 'volunteer') return 'volunteer';
    return 'user';
  };
  window.getAllUsers = () => {
    const data = readDB();
    return (data.users || []).map((u) => ({
      uid: u.uid,
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      role: u.role === 'member' || u.role === 'customer' ? 'user' : (u.role || 'user'),
      area: u.area || '',
      skill: u.skill || '',
      createdAt: u.createdAt || '',
      lastLoginAt: u.lastLoginAt || '',
      loginCount: Number(u.loginCount || 0)
    }));
  };
  window.getLoginLogs = () => {
    const data = readDB();
    return Array.isArray(data.loginLogs) ? data.loginLogs : [];
  };
  window.clearLoginLogs = () => {
    if (!window.isAdmin()) return false;
    const data = readDB();
    data.loginLogs = [];
    writeDB(data, true);
    if (typeof state !== 'undefined') state.loginLogs = [];
    return true;
  };
  window.getActiveSessionInfo = () => {
    const s = getSession();
    return s ? { ...s, tabId: TAB_ID, storageKey: SESSION_KEY, dbKey: DB_KEY } : null;
  };
  window.getDatabaseSnapshot = () => {
    const data = readDB();
    // Always redact passwords when rendering or exporting database views
    const safeUsers = (data.users || []).map(({ password, ...rest }) => ({
      ...rest,
      passwordStatus: password ? 'PROTECTED (masked)' : 'NOT SET'
    }));
    return {
      meta: {
        engine: 'Browser localStorage (Offline Showcase DB)',
        dbKey: DB_KEY,
        sessionKey: SESSION_KEY,
        firebaseProjectId: window.COMMONS_CONFIG?.FIREBASE?.projectId || '',
        useFirebase: !!window.COMMONS_CONFIG?.USE_FIREBASE,
        exportedAt: new Date().toISOString()
      },
      collections: {
        loginLogs: data.loginLogs || [],
        users: safeUsers,
        resources: data.resources || [],
        serviceWorkers: data.serviceWorkers || [],
        requests: data.requests || [],
        messages: data.messages || [],
        adminQueries: data.adminQueries || [],
        logistics: data.logistics || [],
        reviews: data.reviews || [],
        verified: data.verified || []
      }
    };
  };
  window.toggleWorkerAvailability = (name, nextAvail) => {
    const data = readDB();
    let updated = false;
    data.serviceWorkers = (data.serviceWorkers || []).map((w) => {
      if (w.name === name || w.registeredBy === name) {
        updated = true;
        return { ...w, availability: nextAvail, status: nextAvail === 'Busy today' ? 'busy' : 'available' };
      }
      return w;
    });
    if (updated) {
      writeDB(data, true);
      if (typeof state !== 'undefined') state.registeredWorkers = data.serviceWorkers;
    }
    const u = getSession();
    if (u) setSession({ ...u, availability: nextAvail });
    return nextAvail;
  };
  window.myProfile = () => getSession() || {};
  window.myEmail = () => (getSession() || {}).email || '';
  window.currentUserUid = () => (getSession() || {}).uid || '';
  window.myPhone = () => (getSession() || {}).phone || '';
  window.notify = (title, body) => {
    if (typeof toast === 'function') toast('🔔 ' + title + (body ? ': ' + body : ''));
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body });
      }
    } catch (e) { }
  };

  window.updateAdminWhatsApp = (num) => {
    const digits = String(num || '').replace(/[^0-9]/g, '');
    if (digits.length < 10) return false;
    const normalized = digits.length === 10 ? '91' + digits : digits;
    window.COMMONS_CONFIG.ADMIN_WHATSAPP = normalized;
    try { localStorage.setItem('commons:adminwa', normalized); } catch (e) { }
    rebuildDirectories(readDB());
    return true;
  };
  try {
    const savedWa = localStorage.getItem('commons:adminwa');
    if (savedWa) window.COMMONS_CONFIG.ADMIN_WHATSAPP = savedWa;
  } catch (e) { }

  window.resetDemoData = () => {
    const fresh = buildInitialSeed();
    writeDB(fresh, true);
    rebuildDirectories(fresh);
    syncStateFromDB(false);
    if (typeof render === 'function') render();
    if (typeof toast === 'function') toast('Demo data restored to fresh state');
  };

  function syncStateFromDB(showNotifs) {
    const latest = readDB();
    rebuildDirectories(latest);
    if (typeof state === 'undefined') return;
    const me = state.profileName;
    const myUid = window.currentUserUid();
    const adminMode = window.isAdmin();

    if (showNotifs && me) {
      const prevReqs = new Map((state.requests || []).map((x) => [x.id, x]));
      (latest.requests || []).forEach((x) => {
        const before = prevReqs.get(x.id);
        if (!before && (x.ownerUid === myUid || x.ownerName === me) && x.requesterName !== me) {
          window.notify('New borrow request', x.requesterName + ' wants ' + x.resourceName);
        }
        if (before && before.status !== x.status && x.requesterName === me) {
          const labels = {
            approved: 'Your request was approved',
            declined: 'Your request was declined',
            returned: 'The item was marked as returned'
          };
          window.notify(labels[x.status] || 'Request updated', x.resourceName + ' · ' + x.status);
        }
      });

      const oldMsgs = new Set((state.messages || []).map((m) => m.id));
      (latest.messages || []).forEach((m) => {
        if (!oldMsgs.has(m.id) && (m.to === me || (adminMode && m.to === window.COMMONS_CONFIG.ADMIN_NAME)) && m.from !== me) {
          window.notify('Message from ' + m.from, m.text.slice(0, 80));
        }
      });

      const oldTkts = new Set((state.adminQueries || []).map((t) => t.id));
      if (adminMode) {
        (latest.adminQueries || []).forEach((t) => {
          if (!oldTkts.has(t.id)) window.notify('New Ask Admin question', t.subject);
        });
      }
    }

    state.resources = latest.resources || [];
    state.requests = latest.requests || [];
    state.registeredWorkers = latest.serviceWorkers || [];
    state.workerRequests = latest.workerRequests || [];
    state.logistics = latest.logistics || [];
    state.reviews = latest.reviews || [];
    state.verified = latest.verified || [];
    state.messages = latest.messages || [];
    state.adminQueries = latest.adminQueries || [];
    state.loginLogs = latest.loginLogs || [];

    const a = document.activeElement;
    const isTypingInInput = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName);
    if (state.profileName && typeof render === 'function') {
      if (state.view === 'messages' && typeof refreshChatThreadDOM === 'function' && isTypingInInput) {
        refreshChatThreadDOM();
      } else if (!isTypingInInput) {
        render();
      }
    }
  }

  if (bc) {
    bc.onmessage = (e) => {
      const msg = e.data || {};
      if (msg.type === 'db-updated' && msg.fromTab !== TAB_ID) {
        syncStateFromDB(true);
      } else if (msg.type === 'heartbeat' && msg.tabId !== TAB_ID) {
        livePeers.set(msg.from, { tabId: msg.tabId, at: Date.now() });
      } else if (msg.type === 'typing' && msg.fromTab !== TAB_ID && typeof state !== 'undefined') {
        const me = state.profileName;
        if (msg.to === me || (window.isAdmin() && msg.to === window.COMMONS_CONFIG.ADMIN_NAME)) {
          window.activeTyping[msg.from] = true;
          clearTimeout(typingPeers.get(msg.from));
          typingPeers.set(
            msg.from,
            setTimeout(() => {
              delete window.activeTyping[msg.from];
              if (typeof refreshChatThreadDOM === 'function' && state.view === 'messages') refreshChatThreadDOM();
            }, 2500)
          );
          if (typeof refreshChatThreadDOM === 'function' && state.view === 'messages') refreshChatThreadDOM();
        }
      } else if (msg.type === 'live-loc' && msg.fromTab !== TAB_ID) {
        window.liveLocations[msg.from] = { ...msg.loc, address: msg.address || '', at: Date.now() };
        if (typeof updateOtherLivePin === 'function') updateOtherLivePin(msg.from, window.liveLocations[msg.from]);
      }
    };
  }
  window.addEventListener('storage', (e) => {
    if (e.key === DB_KEY) syncStateFromDB(true);
  });

  /* Natural contextual responder for solo ideathon showcases
     (ONLY fires if no second real browser tab is signed in as that recipient!) */
  function generateNaturalReply(recipient, text) {
    const t = String(text || '').toLowerCase();
    const adminName = (window.COMMONS_CONFIG && window.COMMONS_CONFIG.ADMIN_NAME) || 'Admin Support';
    const isAdminChat = recipient === adminName;

    if (isAdminChat) {
      if (t.includes('verify') || t.includes('badge')) {
        return 'We can verify your account right away! Share your name, phone, and area here (or submit a ticket in the "Ask Admin" tab) so an admin can review and enable your ✓ Verified badge.';
      }
      if (t.includes('whatsapp') || t.includes('phone') || t.includes('contact')) {
        return 'You can reach our Community Admin WhatsApp directly using the green WhatsApp button above — all requests also come with a pre-filled WhatsApp connect message.';
      }
      if (t.includes('courier') || t.includes('delivery')) {
        return 'For safe courier delivery, please confirm pickup address, drop address, and fragile-item notes in the Logistics tab. Our volunteer riders usually pick up within 2 hours.';
      }
      if (t.includes('damage') || t.includes('problem') || t.includes('issue') || t.includes('help')) {
        return 'Sorry to hear you ran into an issue! Please drop the item name and details here (or open a High/Urgent ticket under "Ask Admin") and we will mediate quickly.';
      }
      return 'Hi! Thanks for messaging Admin Support 🛡️. How can we help today? You can ask about borrowing rules, worker verification, courier safety, or community events.';
    }

    if (t.includes('📍') || t.includes('location') || t.includes('where') || t.includes('address')) {
      return 'Got your location! I am nearby and can coordinate handover cleanly. Tap Directions on my card if you need the route to my spot.';
    }
    if (t.includes('available') || t.includes('free') || t.includes('still')) {
      return 'Yes, it is available right now! Let me know what time works best for you and whether you prefer self pickup or courier.';
    }
    if (t.includes('price') || t.includes('rate') || t.includes('cost') || t.includes('charge') || t.includes('₹')) {
      return 'The listed rate is fair and negotiable for community/school events. Tell me how many days you need and I will confirm the best total.';
    }
    if (t.includes('when') || t.includes('time') || t.includes('pickup') || t.includes('tomorrow') || t.includes('today')) {
      return 'Anytime between 9:00 AM and 7:30 PM works great for me. Feel free to send a formal request or ping me on WhatsApp when you start!';
    }
    if (t.includes('thank') || t.includes('ok') || t.includes('sure') || t.includes('great')) {
      return 'You are welcome! Happy to help our community. Let me know once you reach or need anything else. 😊';
    }
    if (t.includes('vanakkam') || t.includes('வணக்கம்') || /[\u0B80-\u0BFF]/.test(text)) {
      return 'வணக்கம்! கிடைக்கும் நிலையில் உள்ளது. எப்போது வேண்டும் என்று சொல்லுங்கள், நான் தயார் செய்து வைக்கிறேன்.';
    }
    if (t.includes('namaste') || t.includes('नमस्ते') || /[\u0900-\u097F]/.test(text)) {
      return 'नमस्ते! जी हाँ, यह उपलब्ध है। आप किस समय लेना चाहते हैं, बताइए।';
    }
    if (t.includes('borrow request') || t.includes('worker request')) {
      return 'Received your request! I am reviewing the details now and will confirm shortly. You can also tap "Open WhatsApp" for instant coordination.';
    }
    return `Got your message! I'm available to coordinate pickup, condition details, or timing. Feel free to share your preferred time or click WhatsApp above to connect directly.`;
  }

  function scheduleDemoReply(recipient, senderName, text, isTicket) {
    if (recipient === senderName) return;
    if (isRealTabOnline(recipient)) return; // real human tab is online — don't auto-reply!
    const adminName = (window.COMMONS_CONFIG && window.COMMONS_CONFIG.ADMIN_NAME) || 'Admin Support';
    if (recipient === adminName && window.isAdmin()) return;

    // Show natural typing indicator after 450ms
    if (!isTicket) {
      setTimeout(() => {
        window.activeTyping[recipient] = true;
        if (typeof refreshChatThreadDOM === 'function' && state.view === 'messages') refreshChatThreadDOM();
      }, 400);

      setTimeout(() => {
        delete window.activeTyping[recipient];
        const reply = {
          id: 'msg-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          from: recipient,
          to: senderName,
          text: generateNaturalReply(recipient, text),
          time: new Date().toISOString(),
          read: state.view === 'messages' && state.currentChat === recipient,
          status: 'read'
        };
        const data = readDB();
        data.messages = [...(data.messages || []), reply];
        writeDB(data, true);
        if (typeof state !== 'undefined') {
          state.messages = data.messages;
          if (state.view === 'messages' && state.currentChat === recipient && typeof refreshChatThreadDOM === 'function') {
            refreshChatThreadDOM();
          } else {
            window.notify('Reply from ' + recipient, reply.text.slice(0, 60));
            if (typeof render === 'function') {
              const a = document.activeElement;
              if (!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) render();
            }
          }
        }
      }, 1500);
    }
  }

  const lsKey = (k) => 'commons:' + (window.currentUserUid() || 'anon') + ':' + k;

  window.storage = {
    async get(k, shared) {
      const data = readDB();
      if (k === 'profile:name') {
        const u = getSession();
        return u ? { value: u.name } : null;
      }
      if (k === 'resources') return { value: JSON.stringify(data.resources || []) };
      if (k === 'requests') return { value: JSON.stringify(data.requests || []) };
      if (k === 'serviceWorkers') return { value: JSON.stringify(data.serviceWorkers || []) };
      if (k === 'reviews') return { value: JSON.stringify(data.reviews || []) };
      if (k === 'verified') return { value: JSON.stringify(data.verified || []) };
      if (k === 'messages') return { value: JSON.stringify(data.messages || []) };
      if (k === 'adminQueries') return { value: JSON.stringify(data.adminQueries || []) };
      if (k === 'commons:features') {
        return {
          value: JSON.stringify({
            workerRequests: data.workerRequests || [],
            logistics: data.logistics || []
          })
        };
      }
      if (shared) return data[k] !== undefined ? { value: JSON.stringify(data[k]) } : null;
      const v = localStorage.getItem(lsKey(k));
      return v === null ? null : { value: v };
    },

    async set(k, v, shared) {
      if (k === 'profile:name') return;
      if (shared || ['resources', 'requests', 'serviceWorkers', 'reviews', 'verified', 'messages', 'adminQueries', 'commons:features'].includes(k)) {
        const data = readDB();
        const parsed = typeof v === 'string' ? JSON.parse(v) : v;
        if (k === 'resources') data.resources = parsed;
        else if (k === 'requests') data.requests = parsed;
        else if (k === 'serviceWorkers') data.serviceWorkers = parsed;
        else if (k === 'reviews') data.reviews = parsed;
        else if (k === 'verified') data.verified = parsed;
        else if (k === 'messages') data.messages = parsed;
        else if (k === 'adminQueries') data.adminQueries = parsed;
        else if (k === 'commons:features') {
          data.workerRequests = parsed.workerRequests || [];
          data.logistics = parsed.logistics || [];
        } else data[k] = parsed;
        rebuildDirectories(data);
        writeDB(data, true);
        return;
      }
      localStorage.setItem(lsKey(k), v);
    }
  };

  window.chatSend = async (msg, opts = {}) => {
    const me = getSession();
    if (!me) return false;
    const data = readDB();
    const record = {
      id: msg.id,
      from: msg.from,
      to: msg.to,
      fromUid: me.uid,
      text: msg.text,
      time: msg.time,
      type: msg.type || 'text',
      meta: msg.meta || null,
      read: false,
      status: 'delivered'
    };
    data.messages = [...(data.messages || []), record];
    writeDB(data, true);
    if (!opts.skipAutoReply) {
      scheduleDemoReply(msg.to, msg.from, msg.text, false);
    }
    return true;
  };

  window.markThreadRead = (otherName) => {
    const me = getSession();
    if (!me || !otherName) return;
    const data = readDB();
    let changed = false;
    const adminName = (window.COMMONS_CONFIG && window.COMMONS_CONFIG.ADMIN_NAME) || 'Admin Support';
    data.messages = (data.messages || []).map((m) => {
      const toMe = m.to === me.name || (window.isAdmin() && m.to === adminName);
      if (toMe && m.from === otherName && !m.read) {
        changed = true;
        return { ...m, read: true, status: 'read' };
      }
      return m;
    });
    if (changed) {
      writeDB(data, true);
      if (typeof state !== 'undefined') state.messages = data.messages;
    }
  };

  window.fbAuth = {
    async signUp(nameOrPayload, email, pw, phone) {
      const p = (nameOrPayload && typeof nameOrPayload === 'object')
        ? nameOrPayload
        : { name: nameOrPayload, email, password: pw, phone, role: 'customer' };

      const cleanName = String(p.name || '').trim();
      const cleanEmail = String(p.email || '').trim().toLowerCase();
      const cleanPw = String(p.password || '');
      const cleanPhone = String(p.phone || '').replace(/[^0-9]/g, '');
      let role = String(p.role || 'user').toLowerCase();
      if (role === 'customer' || role === 'member') role = 'user';
      if (!['user', 'worker', 'admin', 'volunteer'].includes(role)) role = 'user';

      if (!cleanName) throw Object.assign(new Error('missing-name'), { code: 'missing-name' });
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        throw Object.assign(new Error('invalid-email'), { code: 'auth/invalid-email' });
      }
      if (!cleanPw || cleanPw.length < 6) {
        throw Object.assign(new Error('weak-password'), { code: 'auth/weak-password' });
      }
      if (cleanPhone && cleanPhone.length < 10) {
        throw Object.assign(new Error('invalid-phone'), { code: 'invalid-phone' });
      }
      if (role === 'admin') {
        throw Object.assign(
          new Error('not-admin'),
          { code: 'not-admin' }
        );
      }

      const data = readDB();
      if ((data.users || []).some((u) => u.email.toLowerCase() === cleanEmail)) {
        throw Object.assign(new Error('email-already-in-use'), { code: 'auth/email-already-in-use' });
      }
      if ((data.users || []).some((u) => u.name.toLowerCase() === cleanName.toLowerCase())) {
        throw Object.assign(new Error('name-taken'), { code: 'name-taken' });
      }

      const uid = 'uid-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const user = {
        uid,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password: cleanPw,
        role,
        area: String(p.area || '').trim(),
        address: String(p.address || '').trim(),
        interests: Array.isArray(p.interests) ? p.interests : [],
        organization: String(p.organization || '').trim(),
        designation: String(p.designation || '').trim(),
        skill: String(p.skill || '').trim(),
        about: String(p.about || '').trim(),
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        loginCount: 1
      };

      data.users = [...(data.users || []), user];
      recordLoginLog(data, {
        event: 'SIGN_UP',
        name: user.name,
        identifier: user.email,
        role: user.role,
        method: 'registration-form',
        status: 'SUCCESS',
        reason: role === 'worker' ? 'New worker registered' : 'New account created'
      });

      // Auto-register WORKER in the live serviceWorkers directory!
      let createdWorker = null;
      if (role === 'worker' && p.skill) {
        createdWorker = {
          id: 'wrk-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
          name: cleanName,
          phone: cleanPhone || '9876543210',
          skill: p.skill,
          experience: Math.max(0, Number(p.experience || 1)),
          rate: Math.max(100, Number(p.rate || 650)),
          unit: 'day',
          area: String(p.area || 'Local Area').trim(),
          workLocation: String(p.workLocation || p.area || '9.9252, 78.1198').trim(),
          availability: p.availability || 'Available today',
          transport: p.transport || 'Own vehicle',
          about: String(p.about || `${p.skill} available via The Commons`).trim(),
          registeredBy: cleanName,
          status: 'available',
          createdAt: new Date().toISOString()
        };
        data.serviceWorkers = [createdWorker, ...(data.serviceWorkers || [])];
      }

      // If ADMIN provided a community WhatsApp number, save it
      if (role === 'admin' && p.adminWhatsApp) {
        window.updateAdminWhatsApp(p.adminWhatsApp);
      }

      writeDB(data, true);
      rebuildDirectories(data);

      const sessionUser = {
        uid: user.uid,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        area: user.area,
        address: user.address,
        organization: user.organization,
        designation: user.designation,
        skill: user.skill
      };
      setSession(sessionUser);
      sendHeartbeat();
      await onAuthChanged(sessionUser);
      return { user: sessionUser, worker: createdWorker };
    },

    async signIn(emailOrPhone, pw, options = {}) {
      const identRaw = String(emailOrPhone || '').trim();
      const identLower = identRaw.toLowerCase();
      const identDigits = identRaw.replace(/[^0-9]/g, '');
      const data = readDB();
      const user = (data.users || []).find((u) => {
        const uDigits = String(u.phone || '').replace(/[^0-9]/g, '');
        const matchId = u.email.toLowerCase() === identLower || (identDigits.length >= 10 && uDigits.endsWith(identDigits.slice(-10)));
        return matchId && u.password === pw;
      });
      if (!user) {
        recordLoginLog(data, {
          event: 'LOGIN_FAILED',
          name: options.displayName || 'Unregistered / Wrong Pwd',
          identifier: identRaw,
          role: options.asRole || 'user',
          method: identDigits.length >= 10 && !identRaw.includes('@') ? 'phone' : 'email',
          status: 'FAILED',
          reason: 'Invalid email/phone or password'
        });
        writeDB(data, true);
        throw Object.assign(new Error('invalid-credential'), { code: 'auth/invalid-credential' });
      }

      const storedRole = (user.role === 'member' || user.role === 'customer' || !user.role) ? 'user' : user.role;
      let chosenRole = String(options.asRole || storedRole).toLowerCase();
      if (chosenRole === 'customer') chosenRole = 'user';

      if (chosenRole === 'admin' && storedRole !== 'admin') {
        const admins = (window.COMMONS_CONFIG && window.COMMONS_CONFIG.ADMIN_EMAILS) || [];
        if (!admins.includes(user.email.toLowerCase())) {
          recordLoginLog(data, {
            event: 'LOGIN_FAILED',
            name: user.name,
            identifier: user.email,
            role: 'admin',
            method: identDigits.length >= 10 && !identRaw.includes('@') ? 'phone' : 'email',
            status: 'FAILED',
            reason: 'Unauthorized Admin portal attempt'
          });
          writeDB(data, true);
          throw Object.assign(new Error('not-admin'), { code: 'not-admin' });
        }
      }

      const finalRole = ['user', 'worker', 'admin', 'volunteer'].includes(chosenRole) ? chosenRole : storedRole;
      const loginAt = new Date().toISOString();
      data.users = (data.users || []).map((u) =>
        u.uid === user.uid ? { ...u, lastLoginAt: loginAt, loginCount: Number(u.loginCount || 0) + 1 } : u
      );
      recordLoginLog(data, {
        event: 'SIGN_IN',
        name: options.displayName && String(options.displayName).trim() ? String(options.displayName).trim() : user.name,
        identifier: user.email,
        role: finalRole,
        method: identDigits.length >= 10 && !identRaw.includes('@') ? 'phone' : 'email',
        status: 'SUCCESS',
        reason: `Entered ${finalRole} portal`
      });
      writeDB(data, true);
      const sessionUser = {
        uid: user.uid,
        name: options.displayName && String(options.displayName).trim() ? String(options.displayName).trim() : user.name,
        email: user.email,
        phone: user.phone || (identDigits.length >= 10 ? identDigits : ''),
        role: finalRole,
        area: user.area || '',
        address: user.address || '',
        organization: user.organization || '',
        designation: user.designation || '',
        skill: user.skill || ''
      };
      setSession(sessionUser);
      sendHeartbeat();
      await onAuthChanged(sessionUser);
      return sessionUser;
    },

    async demoSignIn(role) {
      if (window.COMMONS_CONFIG?.USE_FIREBASE === true) {
        throw new Error('Demo login is available only in offline showcase mode.');
      }

      const data = readDB();
      let r = String(role || 'user').toLowerCase();
      if (r === 'customer') r = 'user';
      let user;
      if (r === 'admin') {
        user = (data.users || []).find((u) => u.email === 'admin@thecommons.demo') || data.users[0];
        if (user) user = { ...user, role: 'admin' };
      } else if (r === 'worker') {
        const wrk = (data.serviceWorkers || [])[0];
        user = {
          uid: 'uid-wrk-' + (wrk ? wrk.id : 'demo'),
          name: wrk ? wrk.name : 'Karthik M.',
          email: 'karthik.worker@thecommons.demo',
          phone: wrk ? wrk.phone : '9876501122',
          role: 'worker',
          area: wrk ? wrk.area : 'Madurai North',
          skill: wrk ? wrk.skill : 'Electrician',
          availability: wrk ? wrk.availability : 'Available today'
        };
      } else if (r === 'volunteer') {
        user = {
          uid: 'uid-vol-demo',
          name: 'Surya V. (Volunteer)',
          email: 'volunteer@thecommons.demo',
          phone: '9876509988',
          role: 'volunteer',
          area: 'Madurai Central'
        };
      } else {
        user = (data.users || []).find((u) => u.email === 'rajan.k@example.com') || data.users[1];
        if (user) user = { ...user, role: 'user' };
      }
      if (!user) return;
      const loginAt = new Date().toISOString();
      data.users = (data.users || []).map((u) =>
        u.uid === user.uid ? { ...u, lastLoginAt: loginAt, loginCount: Number(u.loginCount || 0) + 1 } : u
      );
      recordLoginLog(data, {
        event: 'DEMO_LOGIN',
        name: user.name,
        identifier: user.email,
        role: user.role,
        method: 'one-click-demo',
        status: 'SUCCESS',
        reason: `Showcase login as ${user.role}`
      });
      writeDB(data, true);
      setSession({
        uid: user.uid,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        role: user.role,
        area: user.area || '',
        address: user.address || '',
        skill: user.skill || '',
        availability: user.availability || 'Available today'
      });
      sendHeartbeat();
      await onAuthChanged(user);
      return user;
    },

    async reset(email) {
      const cleanEmail = (email || '').trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        throw Object.assign(new Error('invalid-email'), { code: 'auth/invalid-email' });
      }
      return true;
    },

    async signOut() {
      const prev = getSession();
      if (prev) {
        const data = readDB();
        recordLoginLog(data, {
          event: 'SIGN_OUT',
          name: prev.name,
          identifier: prev.email || prev.phone || '',
          role: prev.role || 'user',
          method: 'session',
          status: 'SUCCESS',
          reason: 'Signed out cleanly'
        });
        writeDB(data, true);
      }
      setSession(null);
      if (typeof state !== 'undefined') {
        state.profileName = null;
        state.modalResource = null;
        state.modalService = null;
        state.modalWhatsApp = null;
      }
      if (typeof render === 'function') render();
    }
  };

  async function onAuthChanged(user) {
    if (typeof state === 'undefined') return;
    state.profileName = user.name;
    if (typeof loadFavorites === 'function') state.favorites = await loadFavorites();
    syncStateFromDB(false);
    if (typeof render === 'function') render();
  }

  /* Smart local AI search (multilingual EN / TA / HI) */
  window.aiWarm = () => { };
  window.aiAsk = async (query, cats) => {
    await new Promise((r) => setTimeout(r, 240));
    const q = (query || '').trim();
    const picks = (typeof aiRecommendations === 'function' ? aiRecommendations(q) : [])
      .filter((c) => cats.includes(c))
      .slice(0, 5);
    const ql = q.toLowerCase();
    let answer;
    if (/[\u0B80-\u0BFF]/.test(q)) {
      answer = picks.length
        ? `உங்கள் தேவைக்கு ஏற்ற பிரிவுகள்: ${picks.join(', ')}. கீழே உள்ள விருப்பங்களைத் தேர்வு செய்யவும்.`
        : 'பொருட்களைத் தேட மேலே உள்ள வகைகளைப் பயன்படுத்தவும்.';
    } else if (/[\u0900-\u097F]/.test(q)) {
      answer = picks.length
        ? `आपकी ज़रूरत के लिए ये श्रेणियाँ सबसे अच्छी हैं: ${picks.join(', ')}।`
        : 'उपलब्ध संसाधन देखने के लिए नीचे दी गई श्रेणियाँ चुनें।';
    } else if (picks.length) {
      if (ql.includes('wedding') || ql.includes('marriage') || ql.includes('function')) {
        answer = `For your event, check out ${picks.slice(0, 4).join(', ')} from the Community Sharing Pool.`;
      } else {
        answer = `Best matches for "${q}": ${picks.join(', ')}. Tap any chip below to filter instantly.`;
      }
    } else {
      answer = `No exact category match for "${q}". Try keywords like wedding, ladder, painter, water pump, wheelchair, or generator.`;
    }
    return { categories: picks, answer };
  };

  window._fbOk = true;
  window.fbReady = Promise.resolve();
})();
