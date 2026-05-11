"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.SignedOut = exports.SignedIn = exports.Protect = exports.AuthLoading = void 0;
var _react = _interopRequireDefault(require("react"));
var _reactNative = require("react-native");
var _context = require("./context");
var _jsxRuntime = require("react/jsx-runtime");
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
// Shown only when signed in
const SignedIn = ({
  children,
  fallback = null
}) => {
  const {
    user,
    isLoaded
  } = (0, _context.useAuth)();
  if (!isLoaded) return /*#__PURE__*/(0, _jsxRuntime.jsx)(_jsxRuntime.Fragment, {
    children: fallback
  });
  return user ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_jsxRuntime.Fragment, {
    children: children
  }) : null;
};

// Shown only when signed out
exports.SignedIn = SignedIn;
const SignedOut = ({
  children,
  fallback = null
}) => {
  const {
    user,
    isLoaded
  } = (0, _context.useAuth)();
  if (!isLoaded) return /*#__PURE__*/(0, _jsxRuntime.jsx)(_jsxRuntime.Fragment, {
    children: fallback
  });
  return !user ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_jsxRuntime.Fragment, {
    children: children
  }) : null;
};

// Shown only while auth state is loading
exports.SignedOut = SignedOut;
const AuthLoading = ({
  children
}) => {
  const {
    isLoaded
  } = (0, _context.useAuth)();
  if (isLoaded) return null;
  return children ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_jsxRuntime.Fragment, {
    children: children
  }) : /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
    style: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center'
    },
    children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.ActivityIndicator, {
      size: "large"
    })
  });
};

// FIX: renamed 'permission' prop to 'role' for clarity
// FIX: added 'condition' escape-hatch for complex permission logic
// FIX: added loadingFallback prop
exports.AuthLoading = AuthLoading;
const Protect = ({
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
  } = (0, _context.useAuth)();
  if (!isLoaded) return /*#__PURE__*/(0, _jsxRuntime.jsx)(_jsxRuntime.Fragment, {
    children: loadingFallback
  });
  if (!user) return null;

  // Custom condition takes precedence
  if (condition) {
    return condition(userRole) ? /*#__PURE__*/(0, _jsxRuntime.jsx)(_jsxRuntime.Fragment, {
      children: children
    }) : /*#__PURE__*/(0, _jsxRuntime.jsx)(_jsxRuntime.Fragment, {
      children: fallback ?? /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
        children: "Access Denied"
      })
    });
  }

  // Role check (support both 'role' and legacy 'permission' prop)
  const roleToCheck = role ?? permission;
  if (roleToCheck) {
    const allowed = Array.isArray(roleToCheck) ? roleToCheck : [roleToCheck];
    if (!userRole || !allowed.includes(userRole)) {
      return /*#__PURE__*/(0, _jsxRuntime.jsx)(_jsxRuntime.Fragment, {
        children: fallback ?? /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
          children: "Access Denied"
        })
      });
    }
  }
  return /*#__PURE__*/(0, _jsxRuntime.jsx)(_jsxRuntime.Fragment, {
    children: children
  });
};
exports.Protect = Protect;
//# sourceMappingURL=components.js.map