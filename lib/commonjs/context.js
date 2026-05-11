"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.useAuth = exports.FirebaseAuthProvider = void 0;
var _react = _interopRequireWildcard(require("react"));
var _app = require("firebase/app");
var _auth = require("firebase/auth");
var _firestore = require("firebase/firestore");
var _asyncStorage = _interopRequireDefault(require("@react-native-async-storage/async-storage"));
var _jsxRuntime = require("react/jsx-runtime");
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
function _interopRequireWildcard(e, t) { if ("function" == typeof WeakMap) var r = new WeakMap(), n = new WeakMap(); return (_interopRequireWildcard = function (e, t) { if (!t && e && e.__esModule) return e; var o, i, f = { __proto__: null, default: e }; if (null === e || "object" != typeof e && "function" != typeof e) return f; if (o = t ? n : r) { if (o.has(e)) return o.get(e); o.set(e, f); } for (const t in e) "default" !== t && {}.hasOwnProperty.call(e, t) && ((i = (o = Object.defineProperty) && Object.getOwnPropertyDescriptor(e, t)) && (i.get || i.set) ? o(f, t, i) : f[t] = e[t]); return f; })(e, t); } // FIX: Correct import path for Firebase 11 + React Native
const AuthContext = /*#__PURE__*/(0, _react.createContext)(undefined);

// Sanitize user — never expose raw Firebase User object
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

// Fetch role with 5s timeout so a slow Firestore never blocks isLoaded
async function fetchRole(db, uid, collection) {
  try {
    const snap = await Promise.race([(0, _firestore.getDoc)((0, _firestore.doc)(db, collection, uid)), new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))]);
    if (snap.exists && snap.exists() && typeof snap.data().role === 'string') {
      return snap.data().role;
    }
    return 'user';
  } catch {
    return 'user';
  }
}
const FirebaseAuthProvider = ({
  children,
  config,
  roleCollection = 'users',
  requireEmailVerification = false,
  onTokenError,
  onSignOut: onSignOutCallback
}) => {
  const [user, setUser] = (0, _react.useState)(null);
  const [role, setRole] = (0, _react.useState)(null);
  const [isLoaded, setIsLoaded] = (0, _react.useState)(false);

  // Raw Firebase user kept in ref — never in state (invisible to DevTools)
  const rawUserRef = (0, _react.useRef)(null);
  // Config captured once — prevents infinite re-initialization
  const configRef = (0, _react.useRef)(config);
  const handleSignOut = async () => {
    try {
      const app = (0, _app.getApps)().length > 0 ? (0, _app.getApp)() : null;
      if (app) {
        const {
          signOut
        } = await Promise.resolve().then(() => _interopRequireWildcard(require('firebase/auth')));
        await signOut((0, _auth.getAuth)(app));
      }
    } finally {
      rawUserRef.current = null;
      setUser(null);
      setRole(null);
      onSignOutCallback?.();
    }
  };
  const getIdToken = async (forceRefresh = false) => {
    if (!rawUserRef.current) return null;
    try {
      return await rawUserRef.current.getIdToken(forceRefresh);
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Token fetch failed');
      onTokenError?.(err);
      await handleSignOut();
      return null;
    }
  };
  (0, _react.useEffect)(() => {
    if (!configRef.current) {
      console.error("[FireGuard] 'config' prop is required on FirebaseAuthProvider");
      return;
    }

    // FIX: Guard against double initialization on hot reload
    const app = (0, _app.getApps)().length === 0 ? (0, _app.initializeApp)(configRef.current) : (0, _app.getApp)();

    // FIX: Wrap in try/catch — initializeAuth throws if called twice
    let auth;
    try {
      auth = (0, _auth.initializeAuth)(app, {
        persistence: (0, _auth.getReactNativePersistence)(_asyncStorage.default)
      });
    } catch {
      auth = (0, _auth.getAuth)(app);
    }
    const db = (0, _firestore.getFirestore)(app);

    // FIX: onIdTokenChanged catches server-side revocations that
    // onAuthStateChanged misses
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
      const userRole = await fetchRole(db, firebaseUser.uid, roleCollection);
      setRole(userRole);
      setUser(sanitizeUser(firebaseUser, userRole));
      setIsLoaded(true);
    });
    return () => {
      unsubscribe();
      rawUserRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty — config captured in ref on first render

  return /*#__PURE__*/(0, _jsxRuntime.jsx)(AuthContext.Provider, {
    value: {
      user,
      isLoaded,
      role,
      getIdToken,
      signOut: handleSignOut
    },
    children: children
  });
};
exports.FirebaseAuthProvider = FirebaseAuthProvider;
const useAuth = () => {
  const context = (0, _react.useContext)(AuthContext);
  if (!context) {
    throw new Error('[FireGuard] useAuth() must be used within <FirebaseAuthProvider>');
  }
  return context;
};
exports.useAuth = useAuth;
//# sourceMappingURL=context.js.map