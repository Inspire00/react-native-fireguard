"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.RouteGuard = void 0;
var _react = _interopRequireWildcard(require("react"));
var _expoRouter = require("expo-router");
var _context = require("./context");
var _jsxRuntime = require("react/jsx-runtime");
function _interopRequireWildcard(e, t) { if ("function" == typeof WeakMap) var r = new WeakMap(), n = new WeakMap(); return (_interopRequireWildcard = function (e, t) { if (!t && e && e.__esModule) return e; var o, i, f = { __proto__: null, default: e }; if (null === e || "object" != typeof e && "function" != typeof e) return f; if (o = t ? n : r) { if (o.has(e)) return o.get(e); o.set(e, f); } for (const t in e) "default" !== t && {}.hasOwnProperty.call(e, t) && ((i = (o = Object.defineProperty) && Object.getOwnPropertyDescriptor(e, t)) && (i.get || i.set) ? o(f, t, i) : f[t] = e[t]); return f; })(e, t); }
const RouteGuard = ({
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
  } = (0, _context.useAuth)();
  const segments = (0, _expoRouter.useSegments)();
  const router = (0, _expoRouter.useRouter)();

  // FIX: Wait for navigator to be ready before redirecting
  // Without this, router.replace() silently fails and user stays on protected screen
  const navigationState = (0, _expoRouter.useRootNavigationState)();
  const isNavigatorReady = !!navigationState?.key;

  // FIX: Prevent redirect storms when isLoaded flips multiple times
  const isRedirectingRef = (0, _react.useRef)(false);
  (0, _react.useEffect)(() => {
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
  (0, _react.useEffect)(() => {
    isRedirectingRef.current = false;
  }, [user, role]);
  return /*#__PURE__*/(0, _jsxRuntime.jsx)(_jsxRuntime.Fragment, {
    children: children
  });
};
exports.RouteGuard = RouteGuard;
//# sourceMappingURL=guards.js.map