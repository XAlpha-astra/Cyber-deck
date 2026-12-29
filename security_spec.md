# Cyber-deck Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}/tasks/{taskId}` and `/users/{userId}/preferences/{prefId}` belongs strictly to `userId` where `request.auth.uid == userId` and `data.ownerId == request.auth.uid`.
2. No document stores PII (`email`, `phone`, `address`).
3. Only authenticated users with verified emails (`request.auth.token.email_verified == true`) may perform write operations.
4. All document IDs (`userId`, `taskId`, `prefId`) match `^[a-zA-Z0-9_\-]+$` and are at most 128 characters long.
5. `prefId` is restricted to `'settings'`.
6. `ownerId` and `createdAt` are immutable on updates.
7. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
8. Shadow/ghost fields are strictly rejected via `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.
9. All string fields enforce explicit length limits, enums enforce explicit allowlists, and numeric ranges (`durationMins`, `sortOrder`, `timerMinutes`) are bounded.
10. `allow list` on tasks enforces `resource.data.ownerId == request.auth.uid` directly in the rule (no client delegation).

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated read/write**: Missing `request.auth` on `/users/u1/tasks/t1` -> DENIED.
2. **Cross-user read**: User `u2` reading `/users/u1/tasks/t1` -> DENIED.
3. **Owner spoofing on create**: User `u1` creating task with `ownerId: "u2"` -> DENIED.
4. **Unverified email write**: User `u1` with `email_verified: false` writing a task -> DENIED.
5. **Shadow/ghost field on create**: User `u1` adding `isAdmin: true` to task payload -> DENIED.
6. **Shadow/ghost field on update**: User `u1` updating task with extra field `role: "super"` -> DENIED.
7. **ID poisoning**: Document ID longer than 128 chars or containing invalid characters (`../bad`) -> DENIED.
8. **Invalid time format**: `startTime: "99:99"` or `endTime: "noon"` -> DENIED.
9. **Oversized string poisoning**: `title` of 500 chars or `notes` of 5000 chars -> DENIED.
10. **Immutable field tampering**: Changing `ownerId` or `createdAt` during update -> DENIED.
11. **Client timestamp forgery**: Setting `updatedAt` to a client-chosen past timestamp instead of `request.time` -> DENIED.
12. **Out-of-bounds number / invalid enum**: `durationMins: 99999`, `day: "Funday"`, or `category: "root"` -> DENIED.
