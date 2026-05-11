"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.sanitizedAuthError = exports.getFriendlyAuthError = void 0;
// FIX: user-not-found and wrong-password return the SAME message
// to prevent email enumeration attacks (OWASP recommendation)
const AUTH_ERROR_MESSAGES = {
  'auth/invalid-email': 'That email address is not valid.',
  'auth/user-disabled': 'This account has been disabled. Please contact support.',
  // FIX: Both map to same message — attacker can't tell if email exists
  'auth/user-not-found': 'Invalid email or password.',
  'auth/wrong-password': 'Invalid email or password.',
  'auth/invalid-credential': 'Invalid email or password.',
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/network-request-failed': 'Network error. Please check your connection.',
  'auth/too-many-requests': 'Too many attempts. Please try again later.',
  'auth/requires-recent-login': 'Please sign in again to continue.',
  'auth/operation-not-allowed': 'This sign-in method is not enabled.'
};
const GENERIC_ERROR = 'An unexpected error occurred. Please try again.';
const getFriendlyAuthError = errorCode => AUTH_ERROR_MESSAGES[errorCode] ?? GENERIC_ERROR;

// Accepts raw caught error object — safer than accessing e.code manually
exports.getFriendlyAuthError = getFriendlyAuthError;
const sanitizedAuthError = error => {
  if (error !== null && typeof error === 'object' && typeof error.code === 'string') {
    return getFriendlyAuthError(error.code);
  }
  return GENERIC_ERROR;
};
exports.sanitizedAuthError = sanitizedAuthError;
//# sourceMappingURL=errors.js.map