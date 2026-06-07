import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  onIdTokenChanged,
  sendPasswordResetEmail,
} from "firebase/auth";
import { doc, getDoc, getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

/**
 * context.jsx — v1.3.0
 *
 * WHAT'S NEW:
 *
 * FireGuard now initializes Firestore and Storage for you.
 * Developers no longer need to call getFirestore() or getStorage()
 * themselves — which was causing duplicate Firebase app initialization.
 *
 * NEW PROVIDER PROPS:
 *   storageEnabled   boolean   initialize Storage?          default: true
 *   storageBucket    string    custom bucket URL            default: from config
 *
 * NEW in useAuth():
 *   db               Firestore instance — use directly for reads/writes
 *   storage          Storage instance   — use directly for uploads/downloads
 *
 * NEW SHORTCUT HOOKS:
 *   useFirestore()   returns db directly
 *   useStorage()     returns storage directly
 *
 * BEFORE (what developers had to do):
 *   import { initializeApp } from 'firebase/app';
 *   import { getFirestore } from 'firebase/firestore';
 *   import { getStorage } from 'firebase/storage';
 *   const app = initializeApp(config);   // ← duplicate!
 *   const db = getFirestore(app);        // ← duplicate!
 *   const storage = getStorage(app);     // ← duplicate!
 *
 * AFTER (everything from FireGuard):
 *   const { db, storage } = useAuth();
 *   // or
 *   const db = useFirestore();
 *   const storage = useStorage();
 */

const AuthContext = createContext(undefined);

// ─── Sanitizer ────────────────────────────────────────────────────────────────
// Never expose raw Firebase User object — it contains tokens

function sanitizeUser(firebaseUser, userRole) {
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    displayName: firebaseUser.displayName,
    photoURL: firebaseUser.photoURL,
    emailVerified: firebaseUser.emailVerified,
    isAnonymous: firebaseUser.isAnonymous,
    phoneNumber: firebaseUser.phoneNumber,
    role: userRole,
  };
}

// ─── Role fetcher ─────────────────────────────────────────────────────────────
// 5s timeout prevents Firestore from blocking isLoaded indefinitely

async function fetchRole(db, uid, collection) {
  try {
    const snap = await Promise.race([
      getDoc(doc(db, collection, uid)),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), 5000),
      ),
    ]);
    if (snap.exists && snap.exists() && typeof snap.data().role === "string") {
      return snap.data().role;
    }
    return "user";
  } catch {
    return "user";
  }
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export const FirebaseAuthProvider = ({
  children,
  config,
  roleCollection = "users",
  requireEmailVerification = false,
  storageEnabled = true, // NEW: set false to skip Storage init
  storageBucket, // NEW: custom bucket e.g. "gs://my-bucket"
  onTokenError,
  onSignOut: onSignOutCallback,
}) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // All refs — never in state, invisible to React DevTools
  const rawUserRef = useRef(null); // raw Firebase User (has tokens)
  const configRef = useRef(config); // captured once on mount
  const dbRef = useRef(null); // NEW: Firestore instance
  const storageRef = useRef(null); // NEW: Storage instance

  // ── Sign out ────────────────────────────────────────────────────────────────

  const handleSignOut = async () => {
    try {
      const app = getApps().length > 0 ? getApp() : null;
      if (app) {
        const { signOut } = await import("firebase/auth");
        await signOut(getAuth(app));
      }
    } finally {
      rawUserRef.current = null;
      setUser(null);
      setRole(null);
      onSignOutCallback?.();
    }
  };

  // ─── Password reset function ───────────────────────────────────────────────
  // Exposed here for easy access in the UI, e.g. on the login screen.
  // Usage: call sendPasswordReset(email) with the user's email address.

  const sendPasswordReset = async (email) => {
    try {
      const app = getApps().length > 0 ? getApp() : null;
      if (!app) throw new Error("Firebase app not initialized");
      const auth = getAuth(app);
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw error; // Let the UI handle the specific error display
    }
  };

  // ── Get ID token ────────────────────────────────────────────────────────────

  const getIdToken = async (forceRefresh = false) => {
    if (!rawUserRef.current) return null;
    try {
      return await rawUserRef.current.getIdToken(forceRefresh);
    } catch (error) {
      const err =
        error instanceof Error ? error : new Error("Token fetch failed");
      onTokenError?.(err);
      await handleSignOut();
      return null;
    }
  };

  // ── Initialize Firebase ─────────────────────────────────────────────────────

  useEffect(() => {
    if (!configRef.current) {
      console.error(
        "[FireGuard] 'config' prop is required on FirebaseAuthProvider",
      );
      return;
    }

    // Get or create Firebase app — never duplicate
    const app =
      getApps().length === 0 ? initializeApp(configRef.current) : getApp();

    // Auth — try/catch handles hot reload re-initialization
    let auth;
    try {
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    } catch {
      auth = getAuth(app);
    }

    // ── Firestore ─────────────────────────────────────────────────────────────
    // Initialize once and store in ref.
    // Developers access via useAuth().db or useFirestore()
    dbRef.current = getFirestore(app);

    // ── Storage ───────────────────────────────────────────────────────────────
    // Initialize only if enabled (default: true).
    // Developers access via useAuth().storage or useStorage()
    if (storageEnabled) {
      try {
        storageRef.current = storageBucket
          ? getStorage(app, storageBucket)
          : getStorage(app);
      } catch (e) {
        console.warn(
          "[FireGuard] Storage initialization failed.\n" +
            "If you don't need Storage, pass storageEnabled={false} to suppress this warning.\n" +
            "Error:",
          e?.message,
        );
      }
    }

    // ── Auth state listener ───────────────────────────────────────────────────
    // onIdTokenChanged fires on:
    //   - sign in / sign out
    //   - token refresh (~every hour)
    //   - server-side token revocation (onAuthStateChanged misses this)
    const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        rawUserRef.current = null;
        setUser(null);
        setRole(null);
        setIsLoaded(true);
        return;
      }

      if (requireEmailVerification && !firebaseUser.emailVerified) {
        rawUserRef.current = null;
        setUser(null);
        setRole(null);
        setIsLoaded(true);
        return;
      }

      rawUserRef.current = firebaseUser;
      const userRole = await fetchRole(
        dbRef.current,
        firebaseUser.uid,
        roleCollection,
      );
      setRole(userRole);
      setUser(sanitizeUser(firebaseUser, userRole));
      setIsLoaded(true);
    });

    return () => {
      unsubscribe();
      rawUserRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Intentionally empty — config captured in ref on first render

  // ── Context value ───────────────────────────────────────────────────────────

  return (
    <AuthContext.Provider
      value={{
        // Auth
        user,
        isLoaded,
        role,
        getIdToken,
        signOut: handleSignOut,
        // NEW: Firebase services — no need to initialize separately
        db: dbRef.current,
        storage: storageRef.current,
        sendPasswordReset,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// ─── Hooks ────────────────────────────────────────────────────────────────────

/**
 * Main auth hook.
 * Returns: user, isLoaded, role, getIdToken, signOut, db, storage
 *
 * @example
 * const { user, role, db, storage, signOut } = useAuth();
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error(
      "[FireGuard] useAuth() must be used within <FirebaseAuthProvider>",
    );
  }
  return context;
};

/**
 * Shortcut hook — returns Firestore db instance directly.
 * Throws a clear error if called outside FirebaseAuthProvider.
 *
 * @example
 * import { useFirestore } from './context';
 * import { collection, getDocs } from 'firebase/firestore';
 *
 * const db = useFirestore();
 * const snap = await getDocs(collection(db, 'posts'));
 */
export const useFirestore = () => {
  const { db } = useAuth();
  if (!db) {
    throw new Error(
      "[FireGuard] useFirestore() — Firestore not initialized yet.\n" +
        "Make sure you call useFirestore() inside a component that renders " +
        "after <FirebaseAuthProvider>.",
    );
  }
  return db;
};

/**
 * Shortcut hook — returns Firebase Storage instance directly.
 * Throws a clear error if storage is disabled or not initialized.
 *
 * @example
 * import { useStorage } from './context';
 * import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
 *
 * const storage = useStorage();
 * const storageRef = ref(storage, 'images/photo.jpg');
 * await uploadBytes(storageRef, file);
 * const url = await getDownloadURL(storageRef);
 */
export const useStorage = () => {
  const { storage } = useAuth();
  if (!storage) {
    throw new Error(
      "[FireGuard] useStorage() — Storage not initialized.\n" +
        "Make sure storageEnabled={true} (default) on <FirebaseAuthProvider>\n" +
        "and that your Firebase project has Storage enabled.",
    );
  }
  return storage;
};

/**
 * Shortcut hook — returns sendPasswordReset method directly.
 */
export const usePasswordReset = () => {
  const { sendPasswordReset } = useAuth();
  return sendPasswordReset;
};
