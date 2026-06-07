"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.SignUp = exports.SignIn = void 0;
var _app = require("firebase/app");
var _auth = require("firebase/auth");
var _react = require("react");
var _reactNative = require("react-native");
var _context = require("./context");
var _errors = require("./errors");
var _jsxRuntime = require("react/jsx-runtime");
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

// ─── Auth instance ────────────────────────────────────────────────────────────
function getAuthInstance() {
  if ((0, _app.getApps)().length === 0) {
    throw new Error("[FireGuard] Firebase not initialized. " + "Wrap your app with <FirebaseAuthProvider>.");
  }
  return (0, _auth.getAuth)((0, _app.getApp)());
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
      _reactNative.Linking.openURL(termsUrl).catch(() => _reactNative.Alert.alert("Error", "Could not open Terms & Conditions."));
    }
  };
  const handlePrivacy = () => {
    if (onPrivacyPress) {
      onPrivacyPress();
    } else if (privacyUrl) {
      _reactNative.Linking.openURL(privacyUrl).catch(() => _reactNative.Alert.alert("Error", "Could not open Privacy Policy."));
    }
  };

  // Show legal agreement text on sign up, simple links on sign in
  if (!isLogin) {
    return /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
      style: styles.legalContainer,
      children: /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.Text, {
        style: [styles.legalText, {
          color: t.legalColor
        }],
        children: [legalText ?? "By creating an account you agree to our ", hasTerms && /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
          style: [styles.legalLink, {
            color: linkColor
          }],
          onPress: handleTerms,
          children: termsText ?? "Terms & Conditions"
        }), hasTerms && hasPrivacy && /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
          style: {
            color: t.legalColor
          },
          children: " and "
        }), hasPrivacy && /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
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
  return /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.View, {
    style: styles.legalLinksRow,
    children: [hasTerms && /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.TouchableOpacity, {
      onPress: handleTerms,
      children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
        style: [styles.legalLink, {
          color: linkColor
        }],
        children: termsText ?? "Terms & Conditions"
      })
    }), hasTerms && hasPrivacy && /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
      style: [styles.legalDot, {
        color: t.legalColor
      }],
      children: "\xB7"
    }), hasPrivacy && /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.TouchableOpacity, {
      onPress: handlePrivacy,
      children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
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
  const [email, setEmail] = (0, _react.useState)("");
  const [password, setPassword] = (0, _react.useState)("");
  const [isLoading, setIsLoading] = (0, _react.useState)(false);
  const [mode, setMode] = (0, _react.useState)(type);
  const sendReset = (0, _context.usePasswordReset)(); // ← Consume hook here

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
      _reactNative.Alert.alert("Missing fields", "Please enter your email and password.");
      return;
    }
    if (!trimmedEmail.includes("@")) {
      _reactNative.Alert.alert("Invalid email", "Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      _reactNative.Alert.alert("Weak password", "Password must be at least 6 characters.");
      return;
    }
    setIsLoading(true);
    try {
      const auth = getAuthInstance();
      if (isLogin) {
        await (0, _auth.signInWithEmailAndPassword)(auth, trimmedEmail, password);
      } else {
        await (0, _auth.createUserWithEmailAndPassword)(auth, trimmedEmail, password);
      }
      onSuccess?.();
    } catch (e) {
      setPassword("");
      _reactNative.Alert.alert(isLogin ? "Sign In Failed" : "Registration Failed", (0, _errors.getFriendlyAuthError)(e?.code ?? ""));
    } finally {
      setIsLoading(false);
    }
  };

  // Add this logic block:
  const handleForgotPassword = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      _reactNative.Alert.alert("Email required", "Please type your email address in the input box first to request a reset link.");
      return;
    }
    try {
      await sendReset(trimmedEmail);
      _reactNative.Alert.alert("Reset Email Sent", `A password recovery link has been sent to ${trimmedEmail}.`);
    } catch (e) {
      _reactNative.Alert.alert("Reset Failed", (0, _errors.getFriendlyAuthError)(e?.code ?? ""));
    }
  };
  return /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.KeyboardAvoidingView, {
    style: [styles.flex, {
      backgroundColor: t.backgroundColor
    }],
    behavior: _reactNative.Platform.OS === "ios" ? "padding" : "height",
    children: /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.ScrollView, {
      contentContainerStyle: styles.scrollContent,
      keyboardShouldPersistTaps: "handled",
      showsVerticalScrollIndicator: false,
      children: [logo ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Image, {
        source: logo,
        style: [styles.logo, {
          width: logoWidth,
          height: logoHeight
        }],
        resizeMode: "contain",
        accessibilityLabel: appName ? `${appName} logo` : "App logo"
      }) : null, /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
        style: [styles.heading, {
          color: t.textColor
        }],
        children: heading
      }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
        style: [styles.subtitle, {
          color: t.subtextColor
        }],
        children: subtitle
      }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.TextInput, {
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
      }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.TextInput, {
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
      }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.TouchableOpacity, {
        style: [styles.button, {
          backgroundColor: t.primaryColor
        }, isLoading && styles.buttonDisabled],
        onPress: handleAuth,
        disabled: isLoading,
        activeOpacity: 0.85,
        children: isLoading ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.ActivityIndicator, {
          color: t.buttonTextColor
        }) : /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
          style: [styles.buttonText, {
            color: t.buttonTextColor
          }],
          children: buttonLabel
        })
      }), isLogin && /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.TouchableOpacity, {
        onPress: handleForgotPassword,
        style: styles.forgotPasswordContainer,
        disabled: isLoading,
        children: /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.Text, {
          style: [styles.forgotPasswordText, {
            color: t.linkColor
          }],
          children: ["Forgot Password? ", /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
            style: {
              fontWeight: "700"
            },
            children: "Reset"
          })]
        })
      }), /*#__PURE__*/(0, _jsxRuntime.jsx)(LegalLinks, {
        isLogin: isLogin,
        termsUrl: termsUrl,
        privacyUrl: privacyUrl,
        termsText: termsText,
        privacyText: privacyText,
        legalText: legalText,
        onTermsPress: onTermsPress,
        onPrivacyPress: onPrivacyPress,
        theme: t
      }), showToggle ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.TouchableOpacity, {
        style: styles.toggleButton,
        onPress: () => setMode(isLogin ? "signup" : "login"),
        disabled: isLoading,
        children: /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.Text, {
          style: [styles.toggleText, {
            color: t.subtextColor
          }],
          children: [isLogin ? "Don't have an account? " : "Already have an account? ", /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
            style: {
              color: t.linkColor,
              fontWeight: "600"
            },
            children: isLogin ? "Sign Up" : "Sign In"
          })]
        })
      }) : null, footer ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
        style: styles.footer,
        children: footer
      }) : null]
    })
  });
};

// ─── Exports ──────────────────────────────────────────────────────────────────

const SignIn = props => /*#__PURE__*/(0, _jsxRuntime.jsx)(AuthForm, {
  type: "login",
  ...props
});
exports.SignIn = SignIn;
const SignUp = props => /*#__PURE__*/(0, _jsxRuntime.jsx)(AuthForm, {
  type: "signup",
  ...props
});

// ─── Styles ───────────────────────────────────────────────────────────────────
exports.SignUp = SignUp;
const styles = _reactNative.StyleSheet.create({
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