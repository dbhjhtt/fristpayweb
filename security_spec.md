# First Pay Security Specification

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: `/users/{userId}` documents contain PII (`email`, `phone`, `nagadNumber`, `bkashNumber`) and can only be read (`get`) by the owning user (`request.auth.uid == userId`) or a verified admin. Non-admins cannot `list` `/users`.
2. **No Self-Assigned Admin Roles**: On `/users/{userId}` creation, non-admin users MUST set `role == 'user'`, `status == 'active'`, `balanceBdt == 0`, and `usdtBalance == 0`. Updates to `role`, `status`, `balanceBdt`, `usdtBalance`, `uid`, `email`, and `createdAt` are forbidden for non-admins.
3. **Email Verification Gate**: Admin checks based on the bootstrapped runtime admin email (`sabbir2020sal@gmail.com`) MUST verify `request.auth.token.email_verified == true`. All authenticated writes require `request.auth.token.email_verified == true`.
4. **Transaction State Integrity**: Users may only create `/transactions/{txId}` with `userId == request.auth.uid`, `type in ['buy', 'sell']`, and `status == 'pending'`. Only verified admins may update a transaction from `pending` to `approved` or `rejected`. Terminal states (`approved`, `rejected`) cannot be altered by non-admins.
5. **Query-Level Security**: `allow list` on `/transactions`, `/referrals`, and `/rewardClaims` strictly evaluates `resource.data` against `request.auth.uid` (unless `isAdmin()`), never trusting client-side filters alone.
6. **Strict Schema & Bounds**: Every string field checks `.size()` bounds, every document ID checks `^[a-zA-Z0-9_\-]+$`, and every `create`/`update` enforces `hasAll`/`hasOnly` or `affectedKeys().hasOnly(...)` with `isValid[Entity](incoming())`.
7. **Temporal Integrity**: `createdAt` is immutable and must equal `request.time` on creation; `updatedAt` must equal `request.time` on creation and update.
8. **Public Non-PII Catalogs**: `/tasks`, `/tutorials`, `/banners`, `/settings/app`, and `/announcements` contain no PII; reads are permitted for rendering the app, while writes require `isAdmin()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on Signup**: Create `/users/u1` with `{ role: "admin", balanceBdt: 999999 }` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Profile Update**: Update `/users/u1` with `{ displayName: "Ali", isVerified: true }` -> `PERMISSION_DENIED`.
3. **Balance Forgery on Profile Update**: Update `/users/u1` with `{ balanceBdt: 50000, updatedAt: SERVER }` -> `PERMISSION_DENIED`.
4. **Email Spoofing Admin Bypass**: Token with `email: "sabbir2020sal@gmail.com"` and `email_verified: false` writing `/settings/app` -> `PERMISSION_DENIED`.
5. **Cross-User PII Read**: Authenticated user `u2` calling `get('/users/u1')` -> `PERMISSION_DENIED`.
6. **Unbounded User Scraping**: Authenticated user `u2` calling `list('/users')` -> `PERMISSION_DENIED`.
7. **Self-Approved Deposit Transaction**: User `u1` creating `/transactions/tx1` with `{ type: "buy", status: "approved", amountBdt: 12000 }` -> `PERMISSION_DENIED`.
8. **Cross-User Transaction Creation**: User `u1` creating `/transactions/tx2` with `{ userId: "u2", type: "buy", status: "pending" }` -> `PERMISSION_DENIED`.
9. **Terminal State Flip**: User `u1` updating `/transactions/tx1` from `status: "rejected"` to `status: "approved"` -> `PERMISSION_DENIED`.
10. **ID Poisoning**: User `u1` creating `/transactions/../../bad$id` or 200-char ID -> `PERMISSION_DENIED`.
11. **Value Poisoning on Settings**: Non-admin updating `/settings/app` `{ buyRateBdt: 1 }` -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: User `u1` creating `/rewardClaims/c1` with backdated `createdAt` -> `PERMISSION_DENIED`.
