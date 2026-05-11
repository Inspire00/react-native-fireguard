"use strict";

import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useAuth } from './context';

// Shown only when signed in
import { Fragment as _Fragment, jsx as _jsx } from "react/jsx-runtime";
export const SignedIn = ({
  children,
  fallback = null
}) => {
  const {
    user,
    isLoaded
  } = useAuth();
  if (!isLoaded) return /*#__PURE__*/_jsx(_Fragment, {
    children: fallback
  });
  return user ? /*#__PURE__*/_jsx(_Fragment, {
    children: children
  }) : null;
};

// Shown only when signed out
export const SignedOut = ({
  children,
  fallback = null
}) => {
  const {
    user,
    isLoaded
  } = useAuth();
  if (!isLoaded) return /*#__PURE__*/_jsx(_Fragment, {
    children: fallback
  });
  return !user ? /*#__PURE__*/_jsx(_Fragment, {
    children: children
  }) : null;
};

// Shown only while auth state is loading
export const AuthLoading = ({
  children
}) => {
  const {
    isLoaded
  } = useAuth();
  if (isLoaded) return null;
  return children ? /*#__PURE__*/_jsx(_Fragment, {
    children: children
  }) : /*#__PURE__*/_jsx(View, {
    style: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center'
    },
    children: /*#__PURE__*/_jsx(ActivityIndicator, {
      size: "large"
    })
  });
};

// FIX: renamed 'permission' prop to 'role' for clarity
// FIX: added 'condition' escape-hatch for complex permission logic
// FIX: added loadingFallback prop
export const Protect = ({
  children,
  role,
  // legacy support — maps to role
  permission,
  condition,
  fallback,
  loadingFallback = null
}) => {
  const {
    role: userRole,
    user,
    isLoaded
  } = useAuth();
  if (!isLoaded) return /*#__PURE__*/_jsx(_Fragment, {
    children: loadingFallback
  });
  if (!user) return null;

  // Custom condition takes precedence
  if (condition) {
    return condition(userRole) ? /*#__PURE__*/_jsx(_Fragment, {
      children: children
    }) : /*#__PURE__*/_jsx(_Fragment, {
      children: fallback ?? /*#__PURE__*/_jsx(Text, {
        children: "Access Denied"
      })
    });
  }

  // Role check (support both 'role' and legacy 'permission' prop)
  const roleToCheck = role ?? permission;
  if (roleToCheck) {
    const allowed = Array.isArray(roleToCheck) ? roleToCheck : [roleToCheck];
    if (!userRole || !allowed.includes(userRole)) {
      return /*#__PURE__*/_jsx(_Fragment, {
        children: fallback ?? /*#__PURE__*/_jsx(Text, {
          children: "Access Denied"
        })
      });
    }
  }
  return /*#__PURE__*/_jsx(_Fragment, {
    children: children
  });
};
//# sourceMappingURL=components.js.map