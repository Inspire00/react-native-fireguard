"use strict";

import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { getApps, getApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFriendlyAuthError } from './errors';

// FIX: Get auth from already-initialized app instead of pulling
// authInstance from context (which was a security issue)
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
function getAuthInstance() {
  if (getApps().length === 0) {
    throw new Error('[FireGuard] Firebase not initialized. Wrap your app with <FirebaseAuthProvider>.');
  }
  return getAuth(getApp());
}
const AuthForm = ({
  type,
  onSuccess
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const isLogin = type === 'login';
  const handleAuth = async () => {
    // FIX: Client-side validation before hitting Firebase
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      Alert.alert('Missing fields', 'Please enter your email and password.');
      return;
    }
    if (!trimmedEmail.includes('@')) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak password', 'Password must be at least 6 characters.');
      return;
    }
    setIsLoading(true);
    try {
      const auth = getAuthInstance();
      if (isLogin) {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      } else {
        await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      }
      onSuccess?.();
    } catch (e) {
      // FIX: Clear password on error — don't keep it in state
      setPassword('');
      Alert.alert(isLogin ? 'Sign In Failed' : 'Registration Failed', getFriendlyAuthError(e?.code ?? ''));
    } finally {
      setIsLoading(false);
    }
  };
  return /*#__PURE__*/_jsxs(View, {
    style: styles.container,
    children: [/*#__PURE__*/_jsx(Text, {
      style: styles.title,
      children: isLogin ? 'Welcome Back' : 'Create Account'
    }), /*#__PURE__*/_jsx(TextInput, {
      placeholder: "Email",
      value: email,
      onChangeText: setEmail,
      style: styles.input,
      autoCapitalize: "none",
      autoCorrect: false,
      keyboardType: "email-address",
      textContentType: "emailAddress",
      autoComplete: "email",
      editable: !isLoading
    }), /*#__PURE__*/_jsx(TextInput, {
      placeholder: "Password",
      value: password,
      onChangeText: setPassword,
      style: styles.input,
      secureTextEntry: true,
      textContentType: isLogin ? 'password' : 'newPassword',
      autoComplete: isLogin ? 'current-password' : 'new-password',
      editable: !isLoading
    }), /*#__PURE__*/_jsx(TouchableOpacity, {
      style: [styles.button, isLoading && styles.buttonDisabled],
      onPress: handleAuth,
      disabled: isLoading,
      activeOpacity: 0.8,
      children: isLoading ? /*#__PURE__*/_jsx(ActivityIndicator, {
        color: "#fff"
      }) : /*#__PURE__*/_jsx(Text, {
        style: styles.buttonText,
        children: isLogin ? 'Sign In' : 'Register'
      })
    })]
  });
};
export const SignIn = ({
  onSuccess
}) => /*#__PURE__*/_jsx(AuthForm, {
  type: "login",
  onSuccess: onSuccess
});
export const SignUp = ({
  onSuccess
}) => /*#__PURE__*/_jsx(AuthForm, {
  type: "signup",
  onSuccess: onSuccess
});
const styles = StyleSheet.create({
  container: {
    padding: 24,
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#fff'
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 28,
    textAlign: 'center',
    color: '#111'
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111',
    backgroundColor: '#fafafa'
  },
  button: {
    backgroundColor: '#111',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4
  },
  buttonDisabled: {
    opacity: 0.5
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  }
});
//# sourceMappingURL=screens.js.map