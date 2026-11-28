import { firebaseConfig } from './config.js?v=0.4.0-curriculum1';

const sdkBase = 'https://www.gstatic.com/firebasejs/13.4.0';
let servicesPromise = null;
let auth = null;
let db = null;
let authSdk = null;
let firestoreSdk = null;

export function isAccountConfigured() {
  return Boolean(firebaseConfig.apiKey.trim() && firebaseConfig.authDomain.trim() && firebaseConfig.projectId.trim() && firebaseConfig.appId.trim());
}

async function loadServices() {
  if (auth && db) return { auth, db, authSdk, firestoreSdk };
  if (servicesPromise) return servicesPromise;
  servicesPromise = (async () => {
    const [appSdk, loadedAuthSdk, loadedFirestoreSdk] = await Promise.all([
      import(sdkBase + '/firebase-app.js'),
      import(sdkBase + '/firebase-auth.js'),
      import(sdkBase + '/firebase-firestore.js'),
    ]);
    const app = appSdk.initializeApp(firebaseConfig);
    authSdk = loadedAuthSdk;
    firestoreSdk = loadedFirestoreSdk;
    auth = authSdk.getAuth(app);
    db = firestoreSdk.getFirestore(app);
    return { auth, db, authSdk, firestoreSdk };
  })();
  return servicesPromise;
}

export async function initializeAccount(onChange = () => {}) {
  if (!isAccountConfigured()) return { configured: false, user: null, error: null };
  try {
    await loadServices();
    await authSdk.setPersistence(auth, authSdk.browserLocalPersistence);
    // Aguarda o Firebase restaurar a sessão persistida antes de desenhar a conta.
    let unsubscribeInitial = () => {};
    const initialUser = await new Promise((resolve, reject) => {
      unsubscribeInitial = authSdk.onAuthStateChanged(auth, (value) => {
        unsubscribeInitial();
        resolve(value);
      }, reject);
    });
    if (initialUser) {
      try { await authSdk.reload(initialUser); } catch {}
    }
    authSdk.onAuthStateChanged(auth, (user) => window.setTimeout(() => onChange(user), 0));
    return { configured: true, user: auth.currentUser || initialUser, error: null };
  } catch (error) {
    return { configured: true, user: null, error: error.message || 'Falha ao iniciar Firebase Auth.' };
  }
}

function actionSettings() {
  return { url: new URL(location.pathname, location.origin).toString(), handleCodeInApp: false };
}

export async function createStudentAccount(email, password) {
  await loadServices();
  const credential = await authSdk.createUserWithEmailAndPassword(auth, email.trim(), password);
  try {
    await authSdk.sendEmailVerification(credential.user, actionSettings());
    return { user: credential.user, verificationSent: true, verificationError: '' };
  } catch (error) {
    return { user: credential.user, verificationSent: false, verificationError: error.message || 'Não foi possível enviar a confirmação.' };
  }
}

export async function signInAccount(email, password) {
  await loadServices();
  return authSdk.signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function sendVerificationEmail() {
  if (!auth?.currentUser) throw new Error('Entre na conta antes de reenviar a confirmação.');
  await authSdk.sendEmailVerification(auth.currentUser, actionSettings());
}

export async function refreshAccountUser() {
  if (!auth?.currentUser) return null;
  await authSdk.reload(auth.currentUser);
  return auth.currentUser;
}

export async function sendPasswordReset(email) {
  await loadServices();
  await authSdk.sendPasswordResetEmail(auth, email.trim(), actionSettings());
}

export async function signOutAccount() {
  if (!auth) throw new Error('Firebase Auth ainda não está conectado.');
  await authSdk.signOut(auth);
}

export async function loadStudentProgress(userId) {
  await loadServices();
  const reference = firestoreSdk.doc(db, 'student_progress', userId);
  const snapshot = await firestoreSdk.getDoc(reference);
  return snapshot.exists() ? snapshot.data() : null;
}

export async function saveStudentProgress(userId, snapshot) {
  await loadServices();
  const reference = firestoreSdk.doc(db, 'student_progress', userId);
  await firestoreSdk.setDoc(reference, {
    completed_lessons: snapshot.completed_lessons,
    lesson_drafts: snapshot.lesson_drafts,
    updated_at: new Date().toISOString(),
  });
}
