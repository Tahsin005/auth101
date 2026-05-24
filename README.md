# Authentication API Documentation

A robust Node.js/Express authentication service featuring JWTs, refresh token rotation, session management, and OTP-based email verification. The architecture follows a clean Handler-Service-Repository pattern.

---

## Endpoints & Flow

### 1. `POST /api/auth/register`
**Flow:** Receive credentials → check duplicates → hash password → create user → generate & send OTP → respond

- Validates against existing username or email, returning `409 Conflict` if found.
- Uses `bcrypt` for password hashing with 12 salt rounds, ensuring strong resistance to brute-force attacks.
- Creates an unverified user record, generates a one-time password (OTP), and stores its SHA-256 hash (suitable for short-lived, single-use tokens).
- Dispatches the raw OTP via email.
- DB or email failures are elegantly caught and return a `500 Internal Server Error`.

---

### 2. `POST /api/auth/login`
**Flow:** Find user → check verification status → validate password → create session → issue tokens → set cookie

- Compares the provided password with the stored hash using a timing-safe `bcrypt.compare`.
- On successful validation, a session document is created.
- Issues a short-lived **access token** (15 minutes) and a long-lived **refresh token** (7 days).
- The refresh token is securely delivered in an `httpOnly`, `secure`, `strict` cookie, while the access token is returned in the response body. 

---

### 3. `GET /api/auth/get-me`
**Flow:** Extract token → verify via shared helper → fetch user → respond

- Relies on a shared helper to extract and verify the access token from the `Authorization` header.
- Automatically throws a `401 Unauthorized` if the token is missing, expired, or tampered with.
- Fetches the user from the database. If the user no longer exists, it correctly handles the state by returning a `404 Not Found`.

---

### 4. `GET /api/auth/refresh-token`
**Flow:** Read cookie → verify JWT → validate session → rotate both tokens → update session → respond

- Implements a robust token rotation pattern: both the access token and refresh token are reissued on every successful call.
- The new access token embeds the `sessionId` in its payload to maintain consistency with the `login` payload.
- JWT-specific errors (`TokenExpiredError`, `JsonWebTokenError`) map to `401 Unauthorized`, while unexpected failures map to `500`.

---

### 5. `GET /api/auth/logout`
**Flow:** Read cookie → find session → revoke → clear cookie → respond

- Extracts the refresh token from the cookie and computes its hash to locate the active session.
- Revokes the targeted session in the database and clears the `.refreshToken` cookie from the client.
- Safely wrapped in a `try/catch` block to ensure DB errors result in a `500` rather than crashing the application.

---

### 6. `GET /api/auth/logout-all`
**Flow:** Read cookie → decode user ID → revoke all sessions → clear cookie → respond

- Decodes the refresh token to extract the user ID.
- Instantly revokes all active sessions for that user across all devices.
- Clears the local cookie. Identifies and catches bad tokens with a `401`, returning `500` for systemic errors.

---

### 7. `GET /api/auth/verify-email`
**Flow:** Receive OTP + email → hash OTP → find matching doc → mark user verified → delete OTPs → respond

- Takes the raw OTP, hashes it, and queries the database for a matching, valid OTP document.
- Updates the user's `verified` status. The database query uses `{ new: true }` so the updated document is returned correctly.
- Invalidates and deletes all OTPs associated with the user after successful verification.

---

## Error Handling Architecture

Every handler follows a uniform, predictable pattern for dealing with failures:

```javascript
try {
  // Execute happy path...
} catch (err) {
  // JWT errors (expired/invalid) → 401 Unauthorized
  // Custom errors with err.status  → Propagated directly (e.g., 400, 404, 409)
  // Everything else                → 500 Internal Server Error
}
```

This guarantees no unhandled promise rejections and ensures the client always receives a meaningful HTTP status code and an appropriate response shape rather than silent internal crashes.