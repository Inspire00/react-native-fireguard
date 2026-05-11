import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useAuth } from './context';

// Shown only when signed in
export const SignedIn = ({ children, fallback = null }) => {
  const { user, isLoaded } = useAuth();
  if (!isLoaded) return <>{fallback}</>;
  return user ? <>{children}</> : null;
};

// Shown only when signed out
export const SignedOut = ({ children, fallback = null }) => {
  const { user, isLoaded } = useAuth();
  if (!isLoaded) return <>{fallback}</>;
  return !user ? <>{children}</> : null;
};

// Shown only while auth state is loading
export const AuthLoading = ({ children }) => {
  const { isLoaded } = useAuth();
  if (isLoaded) return null;
  return children ? (
    <>{children}</>
  ) : (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="large" />
    </View>
  );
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
  loadingFallback = null,
}) => {
  const { role: userRole, user, isLoaded } = useAuth();

  if (!isLoaded) return <>{loadingFallback}</>;
  if (!user) return null;

  // Custom condition takes precedence
  if (condition) {
    return condition(userRole)
      ? <>{children}</>
      : <>{fallback ?? <Text>Access Denied</Text>}</>;
  }

  // Role check (support both 'role' and legacy 'permission' prop)
  const roleToCheck = role ?? permission;
  if (roleToCheck) {
    const allowed = Array.isArray(roleToCheck) ? roleToCheck : [roleToCheck];
    if (!userRole || !allowed.includes(userRole)) {
      return <>{fallback ?? <Text>Access Denied</Text>}</>;
    }
  }

  return <>{children}</>;
};
