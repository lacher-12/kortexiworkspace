import { FirebaseApp, FirebaseOptions, getApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  OAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  BillingCycle,
  ChatMessage,
  Conversation,
  ThemeMode,
  UserPreferences,
  VipEntitlement,
  WorkspaceMode,
} from '../types/kortex';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/presentations.readonly',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/forms.body',
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/chat.spaces.readonly',
  'https://www.googleapis.com/auth/chat.messages',
  'https://www.googleapis.com/auth/meetings.space.created',
  'https://www.googleapis.com/auth/contacts.readonly',
];

function createAuthInstance(firebaseApp: FirebaseApp): Auth {
  try {
    const instance = initializeAuth(firebaseApp, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
    instance.useDeviceLanguage();
    return instance;
  } catch {
    const instance = getAuth(firebaseApp);
    instance.useDeviceLanguage();
    return instance;
  }
}

function initializeFirebase() {
  const rawConfig = import.meta.env.VITE_FIREBASE_CONFIG;
  if (!rawConfig) return null;

  try {
    const { firestoreDatabaseId, ...config } = JSON.parse(rawConfig) as FirebaseOptions & {
      firestoreDatabaseId?: string;
    };
    if (!config.apiKey || !config.authDomain || !config.projectId || !config.appId) {
      throw new Error('Incomplete Firebase configuration.');
    }

    const app = getApps().length > 0 ? getApp() : initializeApp(config);
    const db = firestoreDatabaseId ? getFirestore(app, firestoreDatabaseId) : getFirestore(app);
    return { auth: createAuthInstance(app), db };
  } catch {
    console.warn('Firebase could not be initialized. Guest access is still available.');
    return null;
  }
}

const firebase = initializeFirebase();
const auth = firebase?.auth;

function requireAuth(): Auth {
  if (!auth) throw new Error('Account sign-in is unavailable. You can continue as a guest.');
  return auth;
}

const googleWorkspaceProvider = new GoogleAuthProvider();
for (const scope of WORKSPACE_SCOPES) {
  googleWorkspaceProvider.addScope(scope);
}
googleWorkspaceProvider.setCustomParameters({
  prompt: 'select_account',
});

const basicGoogleProvider = new GoogleAuthProvider();
basicGoogleProvider.addScope('profile');
basicGoogleProvider.addScope('email');
basicGoogleProvider.setCustomParameters({
  prompt: 'select_account',
});

const appleProvider = new OAuthProvider('apple.com');
appleProvider.addScope('email');
appleProvider.addScope('name');

export function isPopupAuthError(error: unknown): boolean {
  const errObj = error as { code?: string; message?: string };
  const code = errObj?.code || '';
  const msg = errObj?.message || '';
  return (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    code === 'auth/popup-blocked' ||
    code === 'auth/unauthorized-domain' ||
    /popup-closed-by-user|cancelled-popup-request|popup-blocked|unauthorized-domain/i.test(msg)
  );
}

export function formatFirebaseAuthError(error: unknown, fallback = 'Authentication failed.'): string {
  const errObj = error as { code?: string; message?: string };
  const code = errObj?.code || '';
  const msg = errObj?.message || '';

  if (code === 'auth/popup-closed-by-user' || msg.includes('auth/popup-closed-by-user')) {
    return 'The sign-in popup was closed before completing. Try standard Google Sign-In below, or continue with Apple iCloud, Email, or Guest.';
  }
  if (code === 'auth/cancelled-popup-request' || msg.includes('auth/cancelled-popup-request')) {
    return 'A sign-in popup was already open and superseded. Please click Sign in once and complete the popup.';
  }
  if (code === 'auth/popup-blocked' || msg.includes('auth/popup-blocked')) {
    return 'Sign-in popup was blocked by your browser. Allow popups for this site or use Apple iCloud, Email, or Guest below.';
  }
  if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
    return `This domain (${typeof window !== 'undefined' ? window.location.hostname : 'preview'}) is not allowlisted in Firebase Auth Authorized Domains. Use Apple iCloud, Email, or Guest, or add this domain in Firebase Console.`;
  }
  if (code === 'auth/operation-not-allowed' || msg.includes('auth/operation-not-allowed')) {
    return 'This provider is not enabled yet in Firebase Console (Authentication → Sign-in method). You can still connect via standard Google Sign-In, iCloud Email, or Guest.';
  }
  if (
    code === 'auth/account-exists-with-different-credential' ||
    msg.includes('auth/account-exists-with-different-credential')
  ) {
    return 'An account already exists with this email under another sign-in provider. Sign in with your original method first.';
  }
  if (code === 'auth/network-request-failed' || msg.includes('auth/network-request-failed')) {
    return 'Network error while contacting Firebase Authentication. Check your internet connection and retry.';
  }
  if (
    code === 'auth/internal-error' ||
    code === 'auth/invalid-api-key' ||
    msg.includes('auth/internal-error') ||
    msg.includes('auth/invalid-api-key')
  ) {
    return 'Firebase Authentication configuration error. Please verify your Firebase setup and authorized domains.';
  }
  if (code === 'auth/user-disabled' || msg.includes('auth/user-disabled')) {
    return 'This account has been disabled in Firebase Authentication.';
  }
  if (code === 'auth/invalid-credential' || msg.includes('auth/invalid-credential')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (code === 'auth/email-already-in-use' || msg.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Switch to Sign In instead.';
  }
  if (code === 'auth/weak-password' || msg.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters long.';
  }
  return msg || fallback;
}

// Strict in-memory token storage (never persisted to localStorage/sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;
let activePopupPromise: Promise<{ user: User; accessToken: string | null }> | null = null;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  const db = firebase?.db;
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function getInMemoryWorkspaceToken(): string | null {
  return cachedAccessToken;
}

export function clearInMemoryWorkspaceToken(): void {
  cachedAccessToken = null;
}

export function subscribeAuth(
  onUserChanged: (user: User | null, accessToken: string | null, authReady: boolean) => void
) {
  if (!auth) {
    onUserChanged(null, null, true);
    return () => {};
  }
  return onAuthStateChanged(
    auth,
    (user) => {
      if (!user && !isSigningIn) {
        cachedAccessToken = null;
      }
      onUserChanged(user, cachedAccessToken, true);
    },
    (error) => {
      console.error('Auth listener error:', formatFirebaseAuthError(error));
      onUserChanged(null, null, true);
    }
  );
}

async function runPopupSignIn(
  provider: GoogleAuthProvider | OAuthProvider,
  fallbackMessage: string
): Promise<{ user: User; accessToken: string | null }> {
  if (activePopupPromise) {
    return activePopupPromise;
  }
  const popupAuth = requireAuth();

  activePopupPromise = (async () => {
    try {
      isSigningIn = true;
      const result = await signInWithPopup(popupAuth, provider, browserPopupRedirectResolver);
      let accessToken: string | null = null;
      if (provider instanceof GoogleAuthProvider) {
        const credential = GoogleAuthProvider.credentialFromResult(result);
        accessToken = credential?.accessToken ?? null;
        cachedAccessToken = accessToken;
      }
      return { user: result.user, accessToken };
    } catch (error) {
      throw new Error(formatFirebaseAuthError(error, fallbackMessage));
    } finally {
      isSigningIn = false;
      activePopupPromise = null;
    }
  })();

  return activePopupPromise;
}

export async function signInWithGoogleWorkspace(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  return runPopupSignIn(
    googleWorkspaceProvider,
    'Google Workspace Sign-In could not be completed.'
  );
}

export async function signInWithBasicGoogle(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  return runPopupSignIn(basicGoogleProvider, 'Google Sign-In could not be completed.');
}

export async function signInWithAppleOAuth(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  return runPopupSignIn(appleProvider, 'Apple Sign-In could not be completed.');
}

export async function signUpWithEmailAccount(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const emailAuth = requireAuth();
  try {
    const cred = await createUserWithEmailAndPassword(emailAuth, email.trim(), password);
    if (displayName.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 120) });
    }
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Non-blocking if email verification quota is reached
    }
    return cred.user;
  } catch (error) {
    throw new Error(formatFirebaseAuthError(error, 'Could not create account.'));
  }
}

export async function signInWithEmailAccount(email: string, password: string): Promise<User> {
  const emailAuth = requireAuth();
  try {
    const cred = await signInWithEmailAndPassword(emailAuth, email.trim(), password);
    return cred.user;
  } catch (error) {
    throw new Error(formatFirebaseAuthError(error, 'Sign in failed.'));
  }
}

export async function signOutAccount(): Promise<void> {
  cachedAccessToken = null;
  if (auth) await signOut(auth);
}

function canWriteFirestore(user: User | null): user is User {
  return Boolean(user && user.emailVerified);
}

export async function syncUserProfileToFirestore(
  user: User,
  prefs: UserPreferences,
  vip: VipEntitlement,
  acceptedTerms: boolean
): Promise<void> {
  const db = firebase?.db;
  if (!db || !canWriteFirestore(user)) return;
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const existingSnap = await getDoc(ref);
    const payload = {
      uid: user.uid,
      email: (user.email || 'user@kortex.local').slice(0, 254),
      displayName: (user.displayName || user.email?.split('@')[0] || 'Kortex User').slice(0, 120),
      theme: prefs.theme,
      vipCategory: vip.isActive ? vip.category : 'none',
      vipPlanName: (vip.planName || 'Free Explorer').slice(0, 80),
      storageLabel: (vip.storageLabel || '5 GB').slice(0, 24),
      billingCycle: vip.billingCycle,
      ...(vip.cardLast4 ? { cardLast4: vip.cardLast4.slice(0, 4) } : {}),
      iCloudSyncEnabled: Boolean(prefs.iCloudSyncEnabled),
      tvModeEnabled: Boolean(prefs.tvModeEnabled),
      enterpriseChatEnabled: Boolean(prefs.enterpriseChatEnabled),
      locationEnabled: Boolean(prefs.locationEnabled),
      acceptedTerms: Boolean(acceptedTerms),
      updatedAt: serverTimestamp(),
    };

    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function loadUserProfileFromFirestore(user: User): Promise<{
  theme?: ThemeMode;
  acceptedTerms?: boolean;
  vip?: Partial<VipEntitlement>;
  prefs?: Partial<UserPreferences>;
} | null> {
  const db = firebase?.db;
  if (!db || !canWriteFirestore(user)) return null;
  const userPath = `users/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const vipCategory = data.vipCategory as 'none' | 'personal' | 'school' | 'office';
    return {
      theme: data.theme as ThemeMode,
      acceptedTerms: Boolean(data.acceptedTerms),
      vip: {
        isActive: vipCategory !== 'none',
        category: vipCategory,
        planName: data.vipPlanName,
        storageLabel: data.storageLabel,
        billingCycle: data.billingCycle as BillingCycle,
        cardLast4: data.cardLast4,
      },
      prefs: {
        theme: data.theme as ThemeMode,
        iCloudSyncEnabled: Boolean(data.iCloudSyncEnabled),
        tvModeEnabled: Boolean(data.tvModeEnabled),
        enterpriseChatEnabled: Boolean(data.enterpriseChatEnabled),
        locationEnabled: Boolean(data.locationEnabled),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function loadConversationsFromFirestore(user: User): Promise<Conversation[]> {
  const db = firebase?.db;
  if (!db || !canWriteFirestore(user)) return [];
  const convPath = `users/${user.uid}/conversations`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'conversations'),
      where('ownerId', '==', user.uid),
      orderBy('updatedAt', 'desc'),
      limit(25)
    );
    const convSnap = await getDocs(q);
    const conversations: Conversation[] = [];

    for (const docSnap of convSnap.docs) {
      const c = docSnap.data();
      const msgPath = `users/${user.uid}/conversations/${docSnap.id}/messages`;
      let messages: ChatMessage[] = [];
      try {
        const msgQ = query(
          collection(db, 'users', user.uid, 'conversations', docSnap.id, 'messages'),
          where('ownerId', '==', user.uid),
          orderBy('createdAt', 'asc'),
          limit(50)
        );
        const msgSnap = await getDocs(msgQ);
        messages = msgSnap.docs.map((mDoc) => {
          const m = mDoc.data();
          return {
            id: m.id,
            role: m.role,
            content: m.content,
            mode: m.mode as WorkspaceMode,
            createdAt:
              m.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, msgPath);
      }

      conversations.push({
        id: c.id,
        title: c.title,
        mode: c.mode as WorkspaceMode,
        createdAt: c.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        updatedAt: c.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        messages,
      });
    }
    return conversations;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, convPath);
  }
}

export async function saveConversationAndMessageToFirestore(
  user: User,
  conversation: Conversation,
  newMessages: ChatMessage[]
): Promise<void> {
  const db = firebase?.db;
  if (!db || !canWriteFirestore(user)) return;
  const safeConvId = conversation.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const convRef = doc(db, 'users', user.uid, 'conversations', safeConvId);
  const convPath = `users/${user.uid}/conversations/${safeConvId}`;

  try {
    const existingConv = await getDoc(convRef);
    if (!existingConv.exists()) {
      await setDoc(convRef, {
        id: safeConvId,
        ownerId: user.uid,
        title: (conversation.title || 'New Conversation').slice(0, 160),
        mode: conversation.mode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(convRef, {
        title: (conversation.title || 'New Conversation').slice(0, 160),
        mode: conversation.mode,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, convPath);
  }

  for (const msg of newMessages) {
    const safeMsgId = msg.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
    const msgRef = doc(db, 'users', user.uid, 'conversations', safeConvId, 'messages', safeMsgId);
    const msgPath = `${convPath}/messages/${safeMsgId}`;
    try {
      await setDoc(msgRef, {
        id: safeMsgId,
        ownerId: user.uid,
        conversationId: safeConvId,
        role: msg.role,
        content: msg.content.slice(0, 32000),
        mode: msg.mode,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, msgPath);
    }
  }
}

export async function deleteConversationInFirestore(
  user: User,
  conversation: Conversation
): Promise<void> {
  const db = firebase?.db;
  if (!db || !canWriteFirestore(user)) return;
  const safeConvId = conversation.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  for (const msg of conversation.messages) {
    const safeMsgId = msg.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
    try {
      await deleteDoc(
        doc(db, 'users', user.uid, 'conversations', safeConvId, 'messages', safeMsgId)
      );
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `users/${user.uid}/conversations/${safeConvId}/messages/${safeMsgId}`
      );
    }
  }
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'conversations', safeConvId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `users/${user.uid}/conversations/${safeConvId}`
    );
  }
}

export async function clearUserConversationsInFirestore(
  user: User,
  conversations: Conversation[]
): Promise<void> {
  if (!canWriteFirestore(user)) return;
  for (const conv of conversations) {
    await deleteConversationInFirestore(user, conv);
  }
}
