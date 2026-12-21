# Security Specification — AAS Animal Anomaly Reporting

## 1. Data Invariants

Collection: `/reports/{reportId}` (top-level public civic sightings collection; no private user profiles, emails, or phone numbers are stored here).

1. **Read access**: Anyone (signed in or visitor) can `get` and `list` documents in `/reports` because citizen animal sighting reports are intentionally public.
2. **Document ID hardening**: Single-document operations (`get`, `create`, `update`, `delete`) require `reportId` to match `^[a-zA-Z0-9_-]+$` and be at most 128 characters.
3. **Strict schema & bounds**: Every `create` and `update` must pass `isValidReport(incoming())` checking exact allowed/required keys (`hasAll` + `hasOnly`), exact types, string lengths (`title` 3..120, `animalType` 2..50, `description` 5..300, `address` 1..250, `reporterName` 1..100, `reporterId` 1..128), valid enums (`anomalyType`, `status`), valid coordinates (`-90 <= lat <= 90`, `-180 <= lng <= 180`), and `photo` either empty string or JPEG data URL `<= 550000` bytes.
4. **Citizen creation integrity**: A signed-in, email-verified user creating any non-sample report must set `reporterId == request.auth.uid`, `status == 'New'`, and `createdAt == request.time`.
5. **Sample report seeding**: The 8 fixed sample IDs (`rep-01`..`rep-08`) may only be created once (`!exists(...)`) by a signed-in, email-verified user with `reporterId == 'sample-seed'` and `createdAt == request.time`. Because `reporterId` is `'sample-seed'`, no citizen can later edit or delete sample reports.
6. **Reporter-only edit & delete while `New`**:
   - `update`: Only allowed when `isSignedIn() && request.auth.token.email_verified == true && existing().reporterId == request.auth.uid && existing().status == 'New'`. Only the editable fields (`title`, `animalType`, `anomalyType`, `description`, `photo`, `address`, `lat`, `lng`, `urgency`) may change; `status`, `reporterId`, `reporterName`, `createdAt`, and status timestamps are immutable.
   - `delete`: Only allowed when `isSignedIn() && request.auth.token.email_verified == true && existing().reporterId == request.auth.uid && existing().status == 'New'`.
7. **Reporter-only rating when `Resolved`**: Only the reporter can write `rating` (int 1..5) and `feedback` (string <= 200) on their own report when `existing().status == 'Resolved'`.
8. **Admin-only handling & server-enforced status timestamps**: Only the verified admin (`vratisingh1@gmail.com`, `email_verified == true`) can update `status`, `assignedTeam`, `handlingNote`, and the transition timestamp matching the new status (`assignedAt` for `Assigned`, `inProgressAt` for `In progress`, `resolvedAt` for `Resolved`). Every status timestamp written on create (for sample docs) or update must equal `request.time`. Non-sample citizen creates cannot set `assignedAt`, `inProgressAt`, or `resolvedAt`.
9. **No PII stored**: `address` represents the public street/landmark where the animal was spotted (never a reporter's home address). Emails and phone numbers are never stored in `/reports`.
10. **One-time 'I saw this too' confirmation & atomic counter**: Each verified signed-in user can confirm a report at most once via `/reports/{reportId}/confirmations/{request.auth.uid}`. Creating that document and incrementing `/reports/{reportId}.seenCount` by exactly `1` must happen atomically in the same batch (`existsAfter` / `getAfter`). Confirmation documents cannot be listed, read by other users, updated, or deleted.
11. **Public comments with owner-only delete**: Anyone can read (`get` / `list`) `/reports/{reportId}/comments/{commentId}`. Only verified signed-in users can `create` comments when the parent report exists, with `authorId == request.auth.uid`, `text` length `1..200`, `authorName` length `1..100`, and `createdAt == request.time`. Updates are denied (`allow update: if false`). Users can `delete` only their own comments (`existing().authorId == request.auth.uid`).

## 2. The "Dirty Dozen" Attack Payloads

1. **Unauthenticated Create**: Anonymous client calls `setDoc(doc(db, 'reports', 'atk-01'), validReport)` -> `PERMISSION_DENIED`.
2. **Unverified Email Create**: Token with `email_verified: false` tries to create a report -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: Signed-in user `alice` creates report with `reporterId: 'bob'` -> `PERMISSION_DENIED`.
4. **Status Shortcutting on Create**: Signed-in user `alice` creates citizen report `atk-04` with `status: 'Resolved'` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field on Create**: Payload includes extra field `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Description / Comment Overflow**: Payload has `description` of 301+ characters or comment `text` of 201+ characters -> `PERMISSION_DENIED`.
7. **Invalid Photo Type / Poisoning**: Payload sets `photo: 'javascript:alert(1)'` or `photo` > 550000 chars -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Creating document with 200-char ID or invalid characters `../admin` -> `PERMISSION_DENIED`.
9. **Spoofed Client Timestamp**: Creating report with `createdAt: Timestamp(2020-01-01)`, comment with spoofed `createdAt`, or updating status with `assignedAt: Timestamp(2020-01-01)` instead of `request.time` -> `PERMISSION_DENIED`.
10. **Cross-User Update / Delete**: Signed-in user `bob` attempts to edit `alice`'s `New` report or delete `alice`'s comment -> `PERMISSION_DENIED`.
11. **Terminal / Locked Status Edit**: Owner `alice` tries to edit or delete her report after its `status` is `'Assigned'`, `'In progress'`, or `'Resolved'` -> `PERMISSION_DENIED`.
12. **Immutable / Privileged Field Tampering on Update**: Owner `alice` tries to change `status`, `reporterId`, `createdAt`, `assignedAt`, `inProgressAt`, `resolvedAt`, or forge `seenCount` without a paired confirmation -> `PERMISSION_DENIED`.

## 3. Red Team Audit Notes

- Shadow update test: blocked by `hasOnly` on `create` AND `affectedKeys().hasOnly(...)` on every `update` branch.
- Email spoofing test: all write gates verify `request.auth.token.email_verified == true`; `isAdmin()` requires both `email_verified == true` and exact admin email match.
- PII isolation test: `/reports` and `/comments` store zero emails, phones, or private user fields. Confirmation docs cannot be listed (`allow list: if false`) and can only be `get` by `userId == request.auth.uid`.
- Value poisoning test: `isValidReport(incoming())` and `isValidComment(incoming())` validate exact allowed keys, types, and length bounds.
- Comment ownership & orphan test: creating a comment requires `exists(parent report)`, `authorId == request.auth.uid`, and `createdAt == request.time`; updates are forbidden; only `existing().authorId == request.auth.uid` can delete.
- Double-confirmation & counter-inflation test:
  - Creating a report forbids presetting `seenCount`.
  - Creating a confirmation requires `!exists(.../confirmations/{userId})`, `userId == request.auth.uid`, and `getAfter(parent).data.seenCount == old + 1`.
  - Incrementing `seenCount` requires `!exists(.../confirmations/{uid})`, `existsAfter(.../confirmations/{uid})`, `affectedKeys().hasOnly(['seenCount'])`, and `incoming().seenCount == old + 1`.
  - `allow update, delete: if false` on confirmation docs guarantees confirmations are strictly one-time and immutable.
- Status timestamp spoofing test:
  - Citizen `create` forbids `assignedAt`, `inProgressAt`, `resolvedAt`.
  - Sample `create` allows `assignedAt`, `inProgressAt`, `resolvedAt` only when equal to `request.time`.
  - Admin `update` allows updating team/note without touching timestamps, OR changing status to `Assigned` / `In progress` / `Resolved` ONLY when setting that exact matching timestamp to `request.time` (other timestamps remain untouched).
- Sample ID hijack test: `isSampleId(reportId)` allows `create` only with `reporterId == 'sample-seed'` and `!exists(...)`.



