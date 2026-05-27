---
name: Expo mobile API setup
description: How the pixel-banking-mobile Expo app connects to the Python FastAPI backend — token storage, API utility pattern, and key decisions.
---

## Pattern

The mobile app does NOT use `@workspace/api-client-react` (the generated hooks). Instead it has a self-contained `lib/api.ts` with:
- A module-level `tokenGetter: () => string | null` function reference
- `setTokenGetter(fn)` exported so the AuthProvider can register its token getter
- `apiFetch<T>(path, options?)` that calls `tokenGetter()` before every request and injects `Authorization: Bearer <token>`
- All React Query hooks defined locally (useDashboard, useAccounts, etc.)

**Why:** The Expo app's auth lifecycle (AsyncStorage-backed, ref-based) differs from the web app's localStorage pattern. Wiring @workspace/api-client-react's `setAuthTokenGetter` was possible but would also pull in the full generated client as a workspace dep; the local pattern is simpler and self-contained.

## AuthProvider

`context/auth.tsx` keeps the token in both React state (for re-renders) and a `useRef` (for synchronous reads by the tokenGetter). On mount it hydrates from AsyncStorage.

## Base URL

`process.env.EXPO_PUBLIC_DOMAIN` is injected by the workflow dev script as `$REPLIT_DEV_DOMAIN`. In `apiFetch`, the base is `https://${EXPO_PUBLIC_DOMAIN}`.

**How to apply:** If adding new API endpoints to the mobile app, add a hook to `lib/api.ts`. Do not create separate fetch utilities or use `@workspace/api-client-react` — keep everything in that one file.
