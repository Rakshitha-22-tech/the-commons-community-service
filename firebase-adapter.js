/* =========================================================
   THE COMMONS — Optional Live Firebase Backend Adapter
   Matches https://the-commons-eb009.web.app (the-commons-eb009)
   Only activates when window.COMMONS_CONFIG.USE_FIREBASE = true
   ========================================================= */

(async function () {
  if (!window.COMMONS_CONFIG || !window.COMMONS_CONFIG.USE_FIREBASE) return;

  window.fbReady = new Promise((resolve) => {
    window._fbResolve = resolve;
  });

  setTimeout(() => {
    if (!window._fbOk) {
      window._fbResolve();
      const r = document.getElementById('root');
      if (r && /Opening the ledger/.test(r.textContent)) {
        r.innerHTML =
          '<div style="padding:40px;text-align:center;font-family:sans-serif">Could not connect to Firebase. Check your internet, then refresh the page (or set USE_FIREBASE: false in data.js for offline demo mode).</div>';
      }
    }
  }, 12000);

  const B10 = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const [appMod, authMod, fsMod] = await Promise.all([
    import(B10 + 'firebase-app.js'),
    import(B10 + 'firebase-auth.js'),
    import(B10 + 'firebase-firestore.js')
  ]);

  const { initializeApp } = appMod;
  const {
    getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
    signInWithEmailAndPassword, signOut, updateProfile, sendPasswordResetEmail, deleteUser
  } = authMod;
  const {
    initializeFirestore, doc, getDoc, setDoc, deleteDoc, updateDoc,
    arrayUnion, query, where, limit, getDocs, collection, onSnapshot
  } = fsMod;

  const firebaseConfig = window.COMMONS_CONFIG.FIREBASE;
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  const ADMIN_EMAILS = window.COMMONS_CONFIG.ADMIN_EMAILS;

  window.isAdmin = () => !!(auth.currentUser && ADMIN_EMAILS.includes((auth.currentUser.email || '').toLowerCase()));
  window.myEmail = () => (auth.currentUser ? auth.currentUser.email : '');
  window.currentUserUid = () => (auth.currentUser ? auth.currentUser.uid : '');
  window.notify = (title, body) => {
    toast('🔔 ' + title + (body ? ': ' + body : ''));
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body });
      }
    } catch (e) {}
  };

  const docId = (k) => k.replace(':', '_');
  const isShared = (k, s) => s || k === 'commons:features';
  const lsKey = (k) => 'commons:' + (auth.currentUser ? auth.currentUser.uid : 'anon') + ':' + k;
  const sj = (o) =>
    JSON.stringify(o, (k, v) =>
      v && typeof v === 'object' && !Array.isArray(v)
        ? Object.keys(v).sort().reduce((a, x) => ((a[x] = v[x]), a), {})
        : v
    );
  const cache = { resources: {}, requests: {} };

  async function writeCol(col, arr) {
    const me = auth.currentUser.uid;
    const ops = [];
    const ids = new Set();
    arr.forEach((it) => {
      ids.add(it.id);
      if (col === 'resources') {
        if (it.ownerUid === undefined) it.ownerUid = me;
      } else {
        if (it.requesterUid === undefined) it.requesterUid = me;
        if (it.ownerUid === undefined) it.ownerUid = window.usersByName[it.ownerName] || '';
      }
      const j = sj(it);
      if (cache[col][it.id] !== j) {
        cache[col][it.id] = j;
        ops.push(setDoc(doc(db, col, it.id), it));
      }
    });
    Object.keys(cache[col]).forEach((id) => {
      if (!ids.has(id)) {
        delete cache[col][id];
        ops.push(deleteDoc(doc(db, col, id)));
      }
    });
    try {
      await Promise.all(ops);
    } catch (e) {
      cache[col] = {};
      throw e;
    }
  }

  window.storage = {
    async get(k, shared) {
      if (k === 'resources' || k === 'requests') {
        const snap = await getDocs(collection(db, k));
        const arr = [];
        cache[k] = {};
        snap.forEach((d) => {
          arr.push(d.data());
          cache[k][d.id] = sj(d.data());
        });
        arr.sort((a, b) => (a.id < b.id ? -1 : 1));
        return { value: JSON.stringify(arr) };
      }
      if (k === 'profile:name') {
        const u = auth.currentUser;
        return u ? { value: u.displayName || u.email } : null;
      }
      if (isShared(k, shared)) {
        const s = await getDoc(doc(db, 'shared', docId(k)));
        return s.exists() ? { value: s.data().value } : null;
      }
      const v = localStorage.getItem(lsKey(k));
      return v === null ? null : { value: v };
    },
    async set(k, v, shared) {
      if (k === 'profile:name') return;
      if (k === 'resources' || k === 'requests') {
        await writeCol(k, JSON.parse(v));
        return;
      }
      if (isShared(k, shared)) {
        await setDoc(doc(db, 'shared', docId(k)), {
          value: v,
          by: auth.currentUser ? auth.currentUser.uid : null,
          at: Date.now()
        });
        return;
      }
      localStorage.setItem(lsKey(k), v);
    }
  };

  let unsub = null;
  let unsubCols = [];
  let notifReady = false;
  let unsubUsers = null;
  let unsubChats = null;
  let knownChats = new Set();
  window.usersByName = {};

  function applySnap(id, val) {
    try {
      const d = JSON.parse(val);
      if (id === 'reviews') state.reviews = d;
      else if (id === 'verified') state.verified = d;
      else if (id === 'serviceWorkers') state.registeredWorkers = d;
      else if (id === 'commons_features') {
        state.workerRequests = d.workerRequests || [];
        state.logistics = d.logistics || [];
      }
    } catch (e) {}
  }

  function listen() {
    if (!unsubCols.length) {
      ['resources', 'requests'].forEach((col) => {
        let first = true;
        unsubCols.push(
          onSnapshot(
            collection(db, col),
            (snap) => {
              const arr = [];
              const me = state.profileName;
              cache[col] = {};
              snap.forEach((d) => {
                arr.push(d.data());
                cache[col][d.id] = sj(d.data());
              });
              arr.sort((a, b) => (a.id < b.id ? -1 : 1));
              if (col === 'requests' && !first) {
                const previous = new Map(state.requests.map((x) => [x.id, x]));
                arr.forEach((x) => {
                  const before = previous.get(x.id);
                  if (!before && (x.ownerUid === auth.currentUser?.uid || x.ownerName === me) && x.requesterName !== me) {
                    notify('New borrow request', x.requesterName + ' wants ' + x.resourceName);
                  }
                  if (before && before.status !== x.status && x.requesterName === me) {
                    const labels = {
                      approved: 'Your request was approved',
                      declined: 'Your request was declined',
                      returned: 'The item was marked as returned'
                    };
                    notify(labels[x.status] || 'Request updated', x.resourceName + ' · ' + x.status);
                  }
                });
              }
              first = false;
              state[col] = arr;
              const a = document.activeElement;
              if (state.profileName && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) render();
            },
            (e) => console.error(col + ' listen', e)
          )
        );
      });
    }
    if (!unsub) {
      unsub = onSnapshot(collection(db, 'shared'), (snap) => {
        snap.docChanges().forEach((ch) => applySnap(ch.doc.id, ch.doc.data().value));
        notifReady = true;
        const a = document.activeElement;
        if (state.profileName && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) render();
      });
    }
  }

  const chatId = (a, b) => [a, b].sort().join('_');
  window.chatSend = async (msg) => {
    const me = auth.currentUser;
    const to = window.usersByName[msg.to];
    if (!me || !to) {
      toast(msg.to + ' has no account yet, so you cannot chat with them.');
      return false;
    }
    const m = { id: msg.id, from: msg.from, to: msg.to, fromUid: me.uid, text: msg.text, time: msg.time };
    const id = chatId(me.uid, to);
    const ref = doc(db, 'chats', id);
    if (knownChats.has(id)) await updateDoc(ref, { messages: arrayUnion(m) });
    else await setDoc(ref, { participants: [me.uid, to].sort(), names: { [me.uid]: msg.from, [to]: msg.to }, messages: [m] });
    return true;
  };

  function startPrivate() {
    const me = auth.currentUser;
    if (!me) return;
    if (!unsubUsers) {
      unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
        const m = {};
        snap.forEach((d) => { m[d.data().name] = d.id; });
        window.usersByName = m;
      });
    }
    if (!unsubChats) {
      unsubChats = onSnapshot(
        query(collection(db, 'chats'), where('participants', 'array-contains', me.uid)),
        (snap) => {
          knownChats = new Set(snap.docs.map((d) => d.id));
          const all = [];
          snap.forEach((d) =>
            (d.data().messages || []).forEach((x) =>
              all.push({ id: x.id, from: x.from, to: x.to, text: x.text, time: x.time })
            )
          );
          all.sort((a, b) => (a.time < b.time ? -1 : 1));
          if (notifReady) {
            const old = new Set(state.messages.map((x) => x.id));
            all
              .filter((x) => !old.has(x.id) && x.to === state.profileName && x.from !== state.profileName)
              .forEach((x) => notify('Message from ' + x.from, x.text));
          }
          state.messages = all;
          const a = document.activeElement;
          if (state.profileName && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) render();
        }
      );
    }
  }

  function stopPrivate() {
    if (unsubUsers) { unsubUsers(); unsubUsers = null; }
    if (unsubChats) { unsubChats(); unsubChats = null; }
    window.usersByName = {};
    knownChats = new Set();
  }

  window.myRole = () => (window.isAdmin() ? 'admin' : 'customer');
  window.myProfile = () => ({ name: auth.currentUser?.displayName || '', email: auth.currentUser?.email || '', role: window.myRole() });
  window.fbAuth = {
    async signUp(nameOrPayload, email, pw) {
      const p = nameOrPayload && typeof nameOrPayload === 'object' ? nameOrPayload : { name: nameOrPayload, email, password: pw };
      const name = String(p.name || '').trim();
      const em = String(p.email || '').trim();
      const pass = String(p.password || '');
      const c = await createUserWithEmailAndPassword(auth, em, pass);
      await updateProfile(c.user, { displayName: name });
      const taken = await getDocs(
        query(collection(db, 'users'), where('nameLower', '==', name.toLowerCase()))
      );
      if (!taken.empty) {
        await deleteUser(c.user);
        throw Object.assign(new Error('name-taken'), { code: 'name-taken' });
      }
      await setDoc(doc(db, 'users', c.user.uid), {
        name,
        nameLower: name.toLowerCase(),
        email: em,
        phone: String(p.phone || ''),
        role: p.role || 'customer',
        area: String(p.area || '')
      });
    },
    reset: (email) => sendPasswordResetEmail(auth, email),
    signIn: (email, pw) => signInWithEmailAndPassword(auth, email, pw),
    signOut: () => signOut(auth)
  };

  let first = true;
  onAuthStateChanged(auth, async (u) => {
    if (first) {
      first = false;
      if (u) {
        listen();
        startPrivate();
      }
      window._fbOk = true;
      window._fbResolve();
      return;
    }
    if (u) {
      state.profileName = u.displayName || u.email;
      state.favorites = await loadFavorites();
      listen();
      startPrivate();
    } else {
      if (unsub) { unsub(); unsub = null; }
      unsubCols.forEach((f) => f());
      unsubCols = [];
      stopPrivate();
      state.messages = [];
      state.profileName = null;
    }
    render();
  });
})();

