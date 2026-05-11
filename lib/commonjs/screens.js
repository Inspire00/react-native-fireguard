"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.SignUp = exports.SignIn = void 0;
var _react = _interopRequireWildcard(require("react"));
var _reactNative = require("react-native");
var _app = require("firebase/app");
var _auth = require("firebase/auth");
var _errors = require("./errors");
var _jsxRuntime = require("react/jsx-runtime");
function _interopRequireWildcard(e, t) { if ("function" == typeof WeakMap) var r = new WeakMap(), n = new WeakMap(); return (_interopRequireWildcard = function (e, t) { if (!t && e && e.__esModule) return e; var o, i, f = { __proto__: null, default: e }; if (null === e || "object" != typeof e && "function" != typeof e) return f; if (o = t ? n : r) { if (o.has(e)) return o.get(e); o.set(e, f); } for (const t in e) "default" !== t && {}.hasOwnProperty.call(e, t) && ((i = (o = Object.defineProperty) && Object.getOwnPropertyDescriptor(e, t)) && (i.get || i.set) ? o(f, t, i) : f[t] = e[t]); return f; })(e, t); }
// FIX: Get auth from already-initialized app instead of pulling
// authInstance from context (which was a security issue)
function getAuthInstance() {
  if ((0, _app.getApps)().length === 0) {
    throw new Error('[FireGuard] Firebase not initialized. Wrap your app with <FirebaseAuthProvider>.');
  }
  return (0, _auth.getAuth)((0, _app.getApp)());
}
const AuthForm = ({
  type,
  onSuccess
}) => {
  const [email, setEmail] = (0, _react.useState)('');
  const [password, setPassword] = (0, _react.useState)('');
  const [isLoading, setIsLoading] = (0, _react.useState)(false);
  const isLogin = type === 'login';
  const handleAuth = async () => {
    // FIX: Client-side validation before hitting Firebase
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      _reactNative.Alert.alert('Missing fields', 'Please enter your email and password.');
      return;
    }
    if (!trimmedEmail.includes('@')) {
      _reactNative.Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      _reactNative.Alert.alert('Weak password', 'Password must be at least 6 characters.');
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
      // FIX: Clear password on error — don't keep it in state
      setPassword('');
      _reactNative.Alert.alert(isLogin ? 'Sign In Failed' : 'Registration Failed', (0, _errors.getFriendlyAuthError)(e?.code ?? ''));
    } finally {
      setIsLoading(false);
    }
  };
  return /*#__PURE__*/(0, _jsxRuntime.jsxs)(_reactNative.View, {
    style: styles.container,
    children: [/*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
      style: styles.title,
      children: isLogin ? 'Welcome Back' : 'Create Account'
    }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.TextInput, {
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
    }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.TextInput, {
      placeholder: "Password",
      value: password,
      onChangeText: setPassword,
      style: styles.input,
      secureTextEntry: true,
      textContentType: isLogin ? 'password' : 'newPassword',
      autoComplete: isLogin ? 'current-password' : 'new-password',
      editable: !isLoading
    }), /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.TouchableOpacity, {
      style: [styles.button, isLoading && styles.buttonDisabled],
      onPress: handleAuth,
      disabled: isLoading,
      activeOpacity: 0.8,
      children: isLoading ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.ActivityIndicator, {
        color: "#fff"
      }) : /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
        style: styles.buttonText,
        children: isLogin ? 'Sign In' : 'Register'
      })
    })]
  });
};
const SignIn = ({
  onSuccess
}) => /*#__PURE__*/(0, _jsxRuntime.jsx)(AuthForm, {
  type: "login",
  onSuccess: onSuccess
});
exports.SignIn = SignIn;
const SignUp = ({
  onSuccess
}) => /*#__PURE__*/(0, _jsxRuntime.jsx)(AuthForm, {
  type: "signup",
  onSuccess: onSuccess
});
exports.SignUp = SignUp;
const styles = _reactNative.StyleSheet.create({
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