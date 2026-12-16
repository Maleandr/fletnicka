// Firebase: přihlášení e-mailem a heslem + synchronizace postupu (Firestore, dokument users/{uid}).
// Načte se jen tehdy, když js/firebase-config.js obsahuje konfiguraci.
const cfg = window.FIREBASE_CONFIG;
const Cloud = window.Cloud;
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const PUSH_DELAY = 15000; // ms – zápisy se slučují, ať se nevyčerpá limit zdarma

if (cfg) init().catch(e => {
  console.error('Firebase se nenačetl', e);
  Cloud.loadError = true;
  window.onCloudAuth(null);
});

async function init() {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(SDK + 'firebase-app.js'),
    import(SDK + 'firebase-auth.js'),
    import(SDK + 'firebase-firestore.js'),
  ]);
  const fb = initializeApp(cfg);
  const auth = A.getAuth(fb);
  auth.languageCode = 'cs';
  const db = F.getFirestore(fb);
  const ref = () => F.doc(db, 'users', auth.currentUser.uid);
  let timer = 0, dirty = false;

  // Přečte cloud, sloučí s tímto zařízením a výsledek zapíše zpět (v transakci, ať se nic nepřepíše).
  async function sync() {
    if (!auth.currentUser) return;
    clearTimeout(timer); timer = 0; dirty = false;
    try {
      await F.runTransaction(db, async tx => {
        const snap = await tx.get(ref());
        const merged = snap.exists() ? window.cloudMerge(JSON.parse(snap.data().data)) : window.cloudState();
        tx.set(ref(), { data: JSON.stringify(merged), updated: F.serverTimestamp() });
      });
      Cloud.lastSync = new Date(); Cloud.syncError = null;
    } catch (e) {
      console.warn('Synchronizace selhala', e);
      Cloud.syncError = e.code === 'unavailable' ? 'jsme offline, uložím později' : (e.code || 'chyba');
      dirty = true;
    }
  }

  Object.assign(Cloud, {
    signIn: (email, pw) => A.signInWithEmailAndPassword(auth, email, pw),
    signOut: () => A.signOut(auth),
    resetPassword: email => A.sendPasswordResetEmail(auth, email),
    push() { if (!auth.currentUser) return; dirty = true; if (!timer) timer = setTimeout(sync, PUSH_DELAY); },
    flush: () => sync(),
    // Přepíše cloud tímto zařízením (po smazání postupu)
    async overwrite() {
      if (!auth.currentUser) return;
      clearTimeout(timer); timer = 0; dirty = false;
      await F.setDoc(ref(), { data: JSON.stringify(window.cloudState()), updated: F.serverTimestamp() });
      Cloud.lastSync = new Date();
    },
  });

  // Při odchodu ze stránky dopsat, při návratu stáhnout změny z jiných zařízení.
  document.addEventListener('visibilitychange', () => {
    if (!auth.currentUser) return;
    if (document.visibilityState === 'hidden') { if (dirty) sync(); }
    else if (!Cloud.lastSync || Date.now() - Cloud.lastSync > 60000) sync();
  });

  A.onAuthStateChanged(auth, async user => {
    Cloud.user = user;
    if (user) await sync();
    window.onCloudAuth(user);
  });
}
