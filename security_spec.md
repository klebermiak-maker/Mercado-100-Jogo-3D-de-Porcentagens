# Security Specification — Mercado 100%

## 1. Data Invariants
1. **Owner-Isolated Player Profiles (`/players/{userId}`)**: A player profile can only be read, created, or updated by the authenticated, email-verified user whose `request.auth.uid == userId` and `incoming().uid == request.auth.uid`. No listing of `/players` is allowed.
2. **PII-Free Public Leaderboard (`/leaderboard/{userId}`)**: Leaderboard documents store only non-PII display nicknames, avatar hex colors, and bounded game scores, and strictly require `isPublic == true`. Only the verified owner (`request.auth.uid == userId`) can create or update their own leaderboard document.
3. **Strict Schema & Bounds**: Every string has explicit `.size()` bounds, IDs match `^[a-zA-Z0-9_\-]+$`, hex colors match `^#[0-9a-fA-F]{6}$`, numeric stats are bounded (e.g., `xp <= 1000000`, `accuracy <= 100`), arrays are strictly bounded (`<= 20` achievements, `<= 10` themes) with element validation, and no unknown/shadow fields are permitted.
4. **Immutability & Server Timestamps**: `uid` and `createdAt` are immutable after creation. `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
5. **Default-Deny Catch-All**: Any collection not explicitly matched is denied for all reads and writes.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing (Create Player)**: Auth user `userA` tries to create `/players/userB` with `uid: "userB"`.
2. **UID Mismatch**: Auth user `userA` creates `/players/userA` with `uid: "userB"`.
3. **Unverified Email Write**: Auth user with `email_verified: false` attempts to write `/players/userA`.
4. **Shadow Field Injection**: Valid create payload plus extra key `isAdmin: true`.
5. **Resource Poisoning (Oversized Name)**: `displayName` with 150 characters (`> 40`).
6. **ID Poisoning**: Document path `/players/bad$id!with*symbols` failing `isValidId`.
7. **Array Overflow**: `unlockedAchievements` with 25 items (`> 20`) or non-string first item.
8. **Out-of-Range Stat Poisoning**: `xp: -50` or `xp: 999999999` or `accuracy: 150`.
9. **Client Timestamp Spoofing**: `createdAt` set to a forged past timestamp instead of `request.time`.
10. **Immutable Field Tampering**: Update changing `createdAt` or `uid`.
11. **Private Leaderboard Scraping**: Creating a leaderboard entry with `isPublic: false` or listing `/players`.
12. **Cross-User Leaderboard Tampering**: `userA` attempting to update `/leaderboard/userB`.
