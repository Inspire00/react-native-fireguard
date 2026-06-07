"use strict";

/**
 * screens.jsx — v1.2.0
 *
 * Fully customizable pre-built auth screens.
 * All props are OPTIONAL — existing code works without any changes.
 *
 * NEW IN v1.2.0:
 *   termsUrl          string    URL to your Terms & Conditions page
 *   privacyUrl        string    URL to your Privacy Policy page
 *   termsText         string    Override "Terms & Conditions" label
 *   privacyText       string    Override "Privacy Policy" label
 *   legalText         string    Override the "By signing up..." prefix text
 *   onTermsPress      function  Custom handler (overrides termsUrl)
 *   onPrivacyPress    function  Custom handler (overrides privacyUrl)
 *   theme.legalColor  string    Color of the legal text  default: '#888888'
 *   theme.legalLinkColor string Color of the link text   default: primaryColor
 *
 * EXISTING PROPS (v1.1.0):
 *   appName, logo, logoWidth, logoHeight, welcomeText, subtitleText
 *   theme (primaryColor, backgroundColor, textColor, subtextColor,
 *          inputBorderColor, inputBackgroundColor, buttonTextColor, linkColor)
 *   emailPlaceholder, passwordPlaceholder, submitButtonText
 *   showToggle, footer, onSuccess
 */

import { getApp, getApps } from "firebase/app";
import { createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { useState } from "react";
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { usePasswordReset } from "./context";
import { getFriendlyAuthError } from "./errors";

// ─── Auth instance ────────────────────────────────────────────────────────────
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
function getAuthInstance() {
  if (getApps().length === 0) {
    throw new Error("[FireGuard] Firebase not initialized. " + "Wrap your app with <FirebaseAuthProvider>.");
  }
  return getAuth(getApp());
}

// ─── Default theme ────────────────────────────────────────────────────────────

const DEFAULT_THEME = {
  primaryColor: "#111111",
  backgroundColor: "#ffffff",
  textColor: "#111111",
  subtextColor: "#888888",
  inputBorderColor: "#dddddd",
  inputBackgroundColor: "#fafafa",
  buttonTextColor: "#ffffff",
  linkColor: "#007AFF",
  legalColor: "#aaaaaa",
  // legal text color
  legalLinkColor: null // defaults to primaryColor if null
};

// ─── Legal links component ────────────────────────────────────────────────────

const LegalLinks = ({
  isLogin,
  termsUrl,
  privacyUrl,
  termsText,
  privacyText,
  legalText,
  onTermsPress,
  onPrivacyPress,
  theme: t
}) => {
  // Only show on sign up by default, but show on both if both URLs provided
  // and the screen is login too (some apps want T&C on login as well)
  const hasTerms = !!(termsUrl || onTermsPress);
  const hasPrivacy = !!(privacyUrl || onPrivacyPress);
  if (!hasTerms && !hasPrivacy) return null;
  const linkColor = t.legalLinkColor ?? t.primaryColor;
  const handleTerms = () => {
    if (onTermsPress) {
      onTermsPress();
    } else if (termsUrl) {
      Linking.openURL(termsUrl).catch(() => Alert.alert("Error", "Could not open Terms & Conditions."));
    }
  };
  const handlePrivacy = () => {
    if (onPrivacyPress) {
      onPrivacyPress();
    } else if (privacyUrl) {
      Linking.openURL(privacyUrl).catch(() => Alert.alert("Error", "Could not open Privacy Policy."));
    }
  };

  // Show legal agreement text on sign up, simple links on sign in
  if (!isLogin) {
    return /*#__PURE__*/_jsx(View, {
      style: styles.legalContainer,
      children: /*#__PURE__*/_jsxs(Text, {
        style: [styles.legalText, {
          color: t.legalColor
        }],
        children: [legalText ?? "By creating an account you agree to our ", hasTerms && /*#__PURE__*/_jsx(Text, {
          style: [styles.legalLink, {
            color: linkColor
          }],
          onPress: handleTerms,
          children: termsText ?? "Terms & Conditions"
        }), hasTerms && hasPrivacy && /*#__PURE__*/_jsx(Text, {
          style: {
            color: t.legalColor
          },
          children: " and "
        }), hasPrivacy && /*#__PURE__*/_jsx(Text, {
          style: [styles.legalLink, {
            color: linkColor
          }],
          onPress: handlePrivacy,
          children: privacyText ?? "Privacy Policy"
        }), "."]
      })
    });
  }

  // On sign in — show as simple standalone links
  return /*#__PURE__*/_jsxs(View, {
    style: styles.legalLinksRow,
    children: [hasTerms && /*#__PURE__*/_jsx(TouchableOpacity, {
      onPress: handleTerms,
      children: /*#__PURE__*/_jsx(Text, {
        style: [styles.legalLink, {
          color: linkColor
        }],
        children: termsText ?? "Terms & Conditions"
      })
    }), hasTerms && hasPrivacy && /*#__PURE__*/_jsx(Text, {
      style: [styles.legalDot, {
        color: t.legalColor
      }],
      children: "\xB7"
    }), hasPrivacy && /*#__PURE__*/_jsx(TouchableOpacity, {
      onPress: handlePrivacy,
      children: /*#__PURE__*/_jsx(Text, {
        style: [styles.legalLink, {
          color: linkColor
        }],
        children: privacyText ?? "Privacy Policy"
      })
    })]
  });
};

// ─── AuthForm ─────────────────────────────────────────────────────────────────

const AuthForm = ({
  type = "login",
  onSuccess,
  // Branding
  appName,
  logo,
  logoWidth = 120,
  logoHeight = 120,
  welcomeText,
  subtitleText,
  // Colors
  theme = {},
  // Labels
  emailPlaceholder,
  passwordPlaceholder,
  submitButtonText,
  // Legal links (NEW v1.2.0)
  termsUrl,
  privacyUrl,
  termsText,
  privacyText,
  legalText,
  onTermsPress,
  onPrivacyPress,
  // UX
  showToggle = true,
  footer
}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState(type);
  const sendReset = usePasswordReset(); // ← Consume hook here

  const isLogin = mode === "login";
  const t = {
    ...DEFAULT_THEME,
    ...theme
  };
  const heading = welcomeText ?? (appName ? `Welcome to ${appName}` : isLogin ? "Welcome Back" : "Create Account");
  const subtitle = subtitleText ?? (isLogin ? "Sign in to continue" : "Sign up to get started");
  const buttonLabel = submitButtonText ?? (isLogin ? "Sign In" : "Create Account");
  const handleAuth = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      Alert.alert("Missing fields", "Please enter your email and password.");
      return;
    }
    if (!trimmedEmail.includes("@")) {
      Alert.alert("Invalid email", "Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Weak password", "Password must be at least 6 characters.");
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
      setPassword("");
      Alert.alert(isLogin ? "Sign In Failed" : "Registration Failed", getFriendlyAuthError(e?.code ?? ""));
    } finally {
      setIsLoading(false);
    }
  };

  // Add this logic block:
  const handleForgotPassword = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      Alert.alert("Email required", "Please type your email address in the input box first to request a reset link.");
      return;
    }
    try {
      await sendReset(trimmedEmail);
      Alert.alert("Reset Email Sent", `A password recovery link has been sent to ${trimmedEmail}.`);
    } catch (e) {
      Alert.alert("Reset Failed", getFriendlyAuthError(e?.code ?? ""));
    }
  };
  return /*#__PURE__*/_jsx(KeyboardAvoidingView, {
    style: [styles.flex, {
      backgroundColor: t.backgroundColor
    }],
    behavior: Platform.OS === "ios" ? "padding" : "height",
    children: /*#__PURE__*/_jsxs(ScrollView, {
      contentContainerStyle: styles.scrollContent,
      keyboardShouldPersistTaps: "handled",
      showsVerticalScrollIndicator: false,
      children: [logo ? /*#__PURE__*/_jsx(Image, {
        source: logo,
        style: [styles.logo, {
          width: logoWidth,
          height: logoHeight
        }],
        resizeMode: "contain",
        accessibilityLabel: appName ? `${appName} logo` : "App logo"
      }) : null, /*#__PURE__*/_jsx(Text, {
        style: [styles.heading, {
          color: t.textColor
        }],
        children: heading
      }), /*#__PURE__*/_jsx(Text, {
        style: [styles.subtitle, {
          color: t.subtextColor
        }],
        children: subtitle
      }), /*#__PURE__*/_jsx(TextInput, {
        placeholder: emailPlaceholder ?? "Email",
        placeholderTextColor: t.subtextColor,
        value: email,
        onChangeText: setEmail,
        style: [styles.input, {
          borderColor: t.inputBorderColor,
          backgroundColor: t.inputBackgroundColor,
          color: t.textColor
        }],
        autoCapitalize: "none",
        autoCorrect: false,
        keyboardType: "email-address",
        textContentType: "emailAddress",
        autoComplete: "email",
        editable: !isLoading
      }), /*#__PURE__*/_jsx(TextInput, {
        placeholder: passwordPlaceholder ?? "Password",
        placeholderTextColor: t.subtextColor,
        value: password,
        onChangeText: setPassword,
        style: [styles.input, {
          borderColor: t.inputBorderColor,
          backgroundColor: t.inputBackgroundColor,
          color: t.textColor
        }],
        secureTextEntry: true,
        textContentType: isLogin ? "password" : "newPassword",
        autoComplete: isLogin ? "current-password" : "new-password",
        editable: !isLoading
      }), /*#__PURE__*/_jsx(TouchableOpacity, {
        style: [styles.button, {
          backgroundColor: t.primaryColor
        }, isLoading && styles.buttonDisabled],
        onPress: handleAuth,
        disabled: isLoading,
        activeOpacity: 0.85,
        children: isLoading ? /*#__PURE__*/_jsx(ActivityIndicator, {
          color: t.buttonTextColor
        }) : /*#__PURE__*/_jsx(Text, {
          style: [styles.buttonText, {
            color: t.buttonTextColor
          }],
          children: buttonLabel
        })
      }), isLogin && /*#__PURE__*/_jsx(TouchableOpacity, {
        onPress: handleForgotPassword,
        style: styles.forgotPasswordContainer,
        disabled: isLoading,
        children: /*#__PURE__*/_jsxs(Text, {
          style: [styles.forgotPasswordText, {
            color: t.linkColor
          }],
          children: ["Forgot Password? ", /*#__PURE__*/_jsx(Text, {
            style: {
              fontWeight: "700"
            },
            children: "Reset"
          })]
        })
      }), /*#__PURE__*/_jsx(LegalLinks, {
        isLogin: isLogin,
        termsUrl: termsUrl,
        privacyUrl: privacyUrl,
        termsText: termsText,
        privacyText: privacyText,
        legalText: legalText,
        onTermsPress: onTermsPress,
        onPrivacyPress: onPrivacyPress,
        theme: t
      }), showToggle ? /*#__PURE__*/_jsx(TouchableOpacity, {
        style: styles.toggleButton,
        onPress: () => setMode(isLogin ? "signup" : "login"),
        disabled: isLoading,
        children: /*#__PURE__*/_jsxs(Text, {
          style: [styles.toggleText, {
            color: t.subtextColor
          }],
          children: [isLogin ? "Don't have an account? " : "Already have an account? ", /*#__PURE__*/_jsx(Text, {
            style: {
              color: t.linkColor,
              fontWeight: "600"
            },
            children: isLogin ? "Sign Up" : "Sign In"
          })]
        })
      }) : null, footer ? /*#__PURE__*/_jsx(View, {
        style: styles.footer,
        children: footer
      }) : null]
    })
  });
};

// ─── Exports ──────────────────────────────────────────────────────────────────

export const SignIn = props => /*#__PURE__*/_jsx(AuthForm, {
  type: "login",
  ...props
});
export const SignUp = props => /*#__PURE__*/_jsx(AuthForm, {
  type: "signup",
  ...props
});

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: {
    flex: 1
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 48
  },
  logo: {
    alignSelf: "center",
    marginBottom: 28,
    borderRadius: 16
  },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 6,
    textAlign: "center"
  },
  subtitle: {
    fontSize: 15,
    marginBottom: 36,
    textAlign: "center"
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 16,
    marginBottom: 14
  },
  button: {
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 6
  },
  buttonDisabled: {
    opacity: 0.5
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "700"
  },
  // Legal links
  legalContainer: {
    marginTop: 16,
    paddingHorizontal: 8
  },
  legalText: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18
  },
  legalLink: {
    fontSize: 12,
    fontWeight: "600",
    textDecorationLine: "underline"
  },
  legalLinksRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
    gap: 8
  },
  legalDot: {
    fontSize: 14
  },
  // Toggle
  toggleButton: {
    marginTop: 24,
    alignItems: "center"
  },
  toggleText: {
    fontSize: 14
  },
  footer: {
    marginTop: 32,
    alignItems: "center"
  },
  forgotPasswordText: {
    color: "#059669",
    fontSize: 14,
    textDecorationLine: "underline"
  },
  forgotPasswordContainer: {
    marginTop: 12,
    alignItems: "center"
  }
});
//# sourceMappingURL=screens.js.map