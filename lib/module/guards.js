"use strict";

import React, { useEffect, useRef } from 'react';
import { useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { useAuth } from './context';
import { Fragment as _Fragment, jsx as _jsx } from "react/jsx-runtime";
export const RouteGuard = ({
  children,
  loginRoute = '/(auth)/login',
  homeRoute = '/(tabs)',
  authSegment = '(auth)',
  adminSegment = '(admin)'
}) => {
  const {
    user,
    isLoaded,
    role
  } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // FIX: Wait for navigator to be ready before redirecting
  // Without this, router.replace() silently fails and user stays on protected screen
  const navigationState = useRootNavigationState();
  const isNavigatorReady = !!navigationState?.key;

  // FIX: Prevent redirect storms when isLoaded flips multiple times
  const isRedirectingRef = useRef(false);
  useEffect(() => {
    if (!isLoaded || !isNavigatorReady) return;
    if (isRedirectingRef.current) return;

    // FIX: Safe optional chaining — segments can be undefined on first render
    const currentSegment = segments?.[0];
    const inAuthGroup = currentSegment === authSegment;
    const inAdminGroup = currentSegment === adminSegment;
    if (!user && !inAuthGroup) {
      isRedirectingRef.current = true;
      router.replace(loginRoute);
    } else if (user && inAuthGroup) {
      isRedirectingRef.current = true;
      router.replace(homeRoute);
    } else if (user && inAdminGroup && role !== 'admin') {
      isRedirectingRef.current = true;
      router.replace(homeRoute);
    }
  }, [user, isLoaded, isNavigatorReady, segments, role, loginRoute, homeRoute, authSegment, adminSegment, router]);

  // Reset redirect flag when auth state settles
  useEffect(() => {
    isRedirectingRef.current = false;
  }, [user, role]);
  return /*#__PURE__*/_jsx(_Fragment, {
    children: children
  });
};
//# sourceMappingURL=guards.js.map