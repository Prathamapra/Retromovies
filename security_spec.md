# Retro Movies Security Specification

## Data Invariants
1. Public catalog entries in `/movies/{movieId}` are readable by visitors so user-submitted movies appear across the site in real time.
2. Creating, updating, or deleting a movie requires an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`).
3. Every movie document must enforce exact required/allowed keys (`hasAll` + `hasOnly`), bounded string lengths, valid 11-character `youtubeId` format, integer release year (`1930 <= year <= 2030`), owner UID match (`addedByUid == request.auth.uid`), and server timestamp (`createdAt == request.time`).
4. `addedByUid` and `createdAt` are immutable after creation. Only the original contributor or verified admin (`bhatpratham0@gmail.com`) may update or delete an entry.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated create without `request.auth` -> PERMISSION_DENIED
2. Unverified email user (`email_verified == false`) attempting create -> PERMISSION_DENIED
3. Spoofed `addedByUid` not matching `request.auth.uid` -> PERMISSION_DENIED
4. Shadow field injection (`isVerified: true` or `admin: true`) -> PERMISSION_DENIED
5. Client-forged `createdAt` timestamp not equal to `request.time` -> PERMISSION_DENIED
6. Oversized `title` (> 140 chars) or `synopsis` (> 400 chars) -> PERMISSION_DENIED
7. Invalid `youtubeId` (script injection or wrong length) -> PERMISSION_DENIED
8. Out-of-range `year` (`1800` or `2099` or string `"1999"`) -> PERMISSION_DENIED
9. Non-owner attempting to update someone else's movie -> PERMISSION_DENIED
10. Owner attempting to mutate immutable `addedByUid` or `createdAt` during update -> PERMISSION_DENIED
11. Invalid `movieId` path variable with special characters or > 128 chars -> PERMISSION_DENIED
12. Non-owner attempting to delete someone else's movie -> PERMISSION_DENIED
