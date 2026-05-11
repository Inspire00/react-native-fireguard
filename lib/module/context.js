"use strict";

import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { onIdTokenChanged, initializeAuth, getAuth } from 'firebase/auth';
// FIX: Correct import path for Firebase 11 + React Native
import { getReactNativePersistence } from 'firebase/auth';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { jsx as _jsx } from "react/jsx-runtime";
const AuthContext = /*#__PURE__*/createContext(undefined);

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
    const snap = await Promise.race([getDoc(doc(db, collection, uid)), new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))]);
    if (snap.exists && snap.exists() && typeof snap.data().role === 'string') {
      return snap.data().role;
    }
    return 'user';
  } catch {
    return 'user';
  }
}
export const FirebaseAuthProvider = ({
  children,
  config,
  roleCollection = 'users',
  requireEmailVerification = false,
  onTokenError,
  onSignOut: onSignOutCallback
}) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Raw Firebase user kept in ref — never in state (invisible to DevTools)
  const rawUserRef = useRef(null);
  // Config captured once — prevents infinite re-initialization
  const configRef = useRef(config);
  const handleSignOut = async () => {
    try {
      const app = getApps().length > 0 ? getApp() : null;
      if (app) {
        const {
          signOut
        } = await import('firebase/auth');
        await signOut(getAuth(app));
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
  useEffect(() => {
    if (!configRef.current) {
      console.error("[FireGuard] 'config' prop is required on FirebaseAuthProvider");
      return;
    }

    // FIX: Guard against double initialization on hot reload
    const app = getApps().length === 0 ? initializeApp(configRef.current) : getApp();

    // FIX: Wrap in try/catch — initializeAuth throws if called twice
    let auth;
    try {
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage)
      });
    } catch {
      auth = getAuth(app);
    }
    const db = getFirestore(app);

    // FIX: onIdTokenChanged catches server-side revocations that
    // onAuthStateChanged misses
    const unsubscribe = onIdTokenChanged(auth, async firebaseUser => {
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

  return /*#__PURE__*/_jsx(AuthContext.Provider, {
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
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('[FireGuard] useAuth() must be used within <FirebaseAuthProvider>');
  }
  return context;
};
//# sourceMappingURL=context.js.map