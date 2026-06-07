"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.useStorage = exports.usePasswordReset = exports.useFirestore = exports.useAuth = exports.FirebaseAuthProvider = void 0;
var _asyncStorage = _interopRequireDefault(require("@react-native-async-storage/async-storage"));
var _app = require("firebase/app");
var _auth = require("firebase/auth");
var _firestore = require("firebase/firestore");
var _storage = require("firebase/storage");
var _react = _interopRequireWildcard(require("react"));
var _jsxRuntime = require("react/jsx-runtime");
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
function _interopRequireWildcard(e, t) { if ("function" == typeof WeakMap) var r = new WeakMap(), n = new WeakMap(); return (_interopRequireWildcard = function (e, t) { if (!t && e && e.__esModule) return e; var o, i, f = { __proto__: null, default: e }; if (null === e || "object" != typeof e && "function" != typeof e) return f; if (o = t ? n : r) { if (o.has(e)) return o.get(e); o.set(e, f); } for (const t in e) "default" !== t && {}.hasOwnProperty.call(e, t) && ((i = (o = Object.defineProperty) && Object.getOwnPropertyDescriptor(e, t)) && (i.get || i.set) ? o(f, t, i) : f[t] = e[t]); return f; })(e, t); } /**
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
const AuthContext = /*#__PURE__*/(0, _react.createContext)(undefined);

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
    role: userRole
  };
}

// ─── Role fetcher ─────────────────────────────────────────────────────────────
// 5s timeout prevents Firestore from blocking isLoaded indefinitely

async function fetchRole(db, uid, collection) {
  try {
    const snap = await Promise.race([(0, _firestore.getDoc)((0, _firestore.doc)(db, collection, uid)), new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 5000))]);
    if (snap.exists && snap.exists() && typeof snap.data().role === "string") {
      return snap.data().role;
    }
    return "user";
  } catch {
    return "user";
  }
}

// ─── Provider ─────────────────────────────────────────────────────────────────

const FirebaseAuthProvider = ({
  children,
  config,
  roleCollection = "users",
  requireEmailVerification = false,
  storageEnabled = true,
  // NEW: set false to skip Storage init
  storageBucket,
  // NEW: custom bucket e.g. "gs://my-bucket"
  onTokenError,
  onSignOut: onSignOutCallback
}) => {
  const [user, setUser] = (0, _react.useState)(null);
  const [role, setRole] = (0, _react.useState)(null);
  const [isLoaded, setIsLoaded] = (0, _react.useState)(false);

  // All refs — never in state, invisible to React DevTools
  const rawUserRef = (0, _react.useRef)(null); // raw Firebase User (has tokens)
  const configRef = (0, _react.useRef)(config); // captured once on mount
  const dbRef = (0, _react.useRef)(null); // NEW: Firestore instance
  const storageRef = (0, _react.useRef)(null); // NEW: Storage instance

  // ── Sign out ────────────────────────────────────────────────────────────────

  const handleSignOut = async () => {
    try {
      const app = (0, _app.getApps)().length > 0 ? (0, _app.getApp)() : null;
      if (app) {
        const {
          signOut
        } = await Promise.resolve().then(() => _interopRequireWildcard(require("firebase/auth")));
        await signOut((0, _auth.getAuth)(app));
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

  const sendPasswordReset = async email => {
    try {
      const app = (0, _app.getApps)().length > 0 ? (0, _app.getApp)() : null;
      if (!app) throw new Error("Firebase app not initialized");
      const auth = (0, _auth.getAuth)(app);
      await (0, _auth.sendPasswordResetEmail)(auth, email.trim());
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
      const err = error instanceof Error ? error : new Error("Token fetch failed");
      onTokenError?.(err);
      await handleSignOut();
      return null;
    }
  };

  // ── Initialize Firebase ─────────────────────────────────────────────────────

  (0, _react.useEffect)(() => {
    if (!configRef.current) {
      console.error("[FireGuard] 'config' prop is required on FirebaseAuthProvider");
      return;
    }

    // Get or create Firebase app — never duplicate
    const app = (0, _app.getApps)().length === 0 ? (0, _app.initializeApp)(configRef.current) : (0, _app.getApp)();

    // Auth — try/catch handles hot reload re-initialization
    let auth;
    try {
      auth = (0, _auth.initializeAuth)(app, {
        persistence: (0, _auth.getReactNativePersistence)(_asyncStorage.default)
      });
    } catch {
      auth = (0, _auth.getAuth)(app);
    }

    // ── Firestore ─────────────────────────────────────────────────────────────
    // Initialize once and store in ref.
    // Developers access via useAuth().db or useFirestore()
    dbRef.current = (0, _firestore.getFirestore)(app);

    // ── Storage ───────────────────────────────────────────────────────────────
    // Initialize only if enabled (default: true).
    // Developers access via useAuth().storage or useStorage()
    if (storageEnabled) {
      try {
        storageRef.current = storageBucket ? (0, _storage.getStorage)(app, storageBucket) : (0, _storage.getStorage)(app);
      } catch (e) {
        console.warn("[FireGuard] Storage initialization failed.\n" + "If you don't need Storage, pass storageEnabled={false} to suppress this warning.\n" + "Error:", e?.message);
      }
    }

    // ── Auth state listener ───────────────────────────────────────────────────
    // onIdTokenChanged fires on:
    //   - sign in / sign out
    //   - token refresh (~every hour)
    //   - server-side token revocation (onAuthStateChanged misses this)
    const unsubscribe = (0, _auth.onIdTokenChanged)(auth, async firebaseUser => {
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
      const userRole = await fetchRole(dbRef.current, firebaseUser.uid, roleCollection);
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

  return /*#__PURE__*/(0, _jsxRuntime.jsx)(AuthContext.Provider, {
    value: {
      // Auth
      user,
      isLoaded,
      role,
      getIdToken,
      signOut: handleSignOut,
      // NEW: Firebase services — no need to initialize separately
      db: dbRef.current,
      storage: storageRef.current,
      sendPasswordReset
    },
    children: children
  });
};

// ─── Hooks ────────────────────────────────────────────────────────────────────

/**
 * Main auth hook.
 * Returns: user, isLoaded, role, getIdToken, signOut, db, storage
 *
 * @example
 * const { user, role, db, storage, signOut } = useAuth();
 */
exports.FirebaseAuthProvider = FirebaseAuthProvider;
const useAuth = () => {
  const context = (0, _react.useContext)(AuthContext);
  if (!context) {
    throw new Error("[FireGuard] useAuth() must be used within <FirebaseAuthProvider>");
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
exports.useAuth = useAuth;
const useFirestore = () => {
  const {
    db
  } = useAuth();
  if (!db) {
    throw new Error("[FireGuard] useFirestore() — Firestore not initialized yet.\n" + "Make sure you call useFirestore() inside a component that renders " + "after <FirebaseAuthProvider>.");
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
exports.useFirestore = useFirestore;
const useStorage = () => {
  const {
    storage
  } = useAuth();
  if (!storage) {
    throw new Error("[FireGuard] useStorage() — Storage not initialized.\n" + "Make sure storageEnabled={true} (default) on <FirebaseAuthProvider>\n" + "and that your Firebase project has Storage enabled.");
  }
  return storage;
};

/**
 * Shortcut hook — returns sendPasswordReset method directly.
 */
exports.useStorage = useStorage;
const usePasswordReset = () => {
  const {
    sendPasswordReset
  } = useAuth();
  return sendPasswordReset;
};
exports.usePasswordReset = usePasswordReset;
//# sourceMappingURL=context.js.map