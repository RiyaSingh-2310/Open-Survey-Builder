# API Documentation

Base path: `/api` (except `/health` and static `/uploads/avatars/*`).

Auth: `Authorization: Bearer <jwt>` unless marked public. JWTs expire in 24h (single access token; no refresh-token store).

## System

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | public | Liveness |
| GET | `/api/system/capabilities` | public | Feature flags / capability matrix |

## Auth

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | public | Create account (first user becomes admin) |
| POST | `/api/auth/login` | public | Login → `{ token, user }` |
| POST | `/api/auth/request-reset` | public | Request password reset email |
| POST | `/api/auth/reset-password` | public | Reset password with token |
| GET | `/api/auth/profile` | JWT | Current user |
| PUT | `/api/auth/profile` | JWT | Update profile |
| POST | `/api/auth/password` | JWT | Change password |
| GET | `/api/auth/export` | JWT | Export account data |
| DELETE | `/api/auth/profile` | JWT | Delete account |
| GET | `/api/auth/admin/pending` | admin JWT | Pending approvals |
| PUT | `/api/auth/admin/profiles/:id` | admin JWT | Approve/reject user |

## Folders

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/folders` | JWT | List folders |
| POST | `/api/folders` | JWT | Create folder |
| PUT | `/api/folders/:id` | JWT | Update folder |
| DELETE | `/api/folders/:id` | JWT | Delete folder |

## Surveys

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/surveys` | JWT | List surveys |
| POST | `/api/surveys` | JWT | Create survey |
| GET | `/api/surveys/:id` | JWT | Get survey |
| PUT | `/api/surveys/:id` | JWT | Update survey |
| DELETE | `/api/surveys/:id` | JWT | Delete survey |
| GET | `/api/surveys/public/:publicCode` | optional | Published survey payload |
| POST | `/api/surveys/public/:publicCode/access` | public | Unlock password-gated form |
| POST | `/api/surveys/public/:publicCode/insights` | public | Track insight event |
| POST | `/api/surveys/respond` | optional | Submit / upsert response |
| POST | `/api/surveys/response-session` | optional | Start partial response session |
| GET | `/api/surveys/response-session/:id` | optional | Get response session |
| GET | `/api/surveys/:id/responses` | JWT | List responses |
| DELETE | `/api/surveys/:id/responses` | JWT | Soft/hard delete responses |
| GET | `/api/surveys/:id/revisions` | JWT | Version history |
| POST | `/api/surveys/:id/revisions/:revisionId/restore` | JWT | Restore revision |
| GET | `/api/surveys/:id/insights` | JWT | Analytics aggregates |
| GET | `/api/surveys/:surveyId/recordings` | JWT | List recordings |
| POST | `/api/surveys/recordings/upload` | optional | Upload recording (multipart) |
| GET | `/api/surveys/recordings/:id/file` | JWT/session | Stream recording |
| DELETE | `/api/surveys/recordings/:id` | JWT | Delete recording |

## Teams

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/teams` | JWT | List teams |
| POST | `/api/teams` | JWT | Create team |
| PUT | `/api/teams/:id` | JWT | Update team |
| DELETE | `/api/teams/:id` | JWT | Delete team |
| GET | `/api/teams/:id/members` | JWT | List members |
| PUT | `/api/teams/:id/members/:memberId` | JWT | Update role |
| DELETE | `/api/teams/:id/members/:memberId` | JWT | Remove member |
| POST | `/api/teams/:id/invitations` | JWT | Invite |
| GET | `/api/teams/:id/invitations` | JWT | List team invitations |
| GET | `/api/invitations` | JWT | Invitations for current user |
| POST | `/api/invitations/:id/accept` | JWT | Accept |
| POST | `/api/invitations/:id/reject` | JWT | Reject |

## Uploads

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/upload` | JWT | Avatar upload |
| GET | `/uploads/avatars/*` | public | Static avatar files |

## Notes

- Custom domain controller code exists under `server/src/controllers/custom-domains.ts` but is **not mounted** in `app.ts` in the upstream project; the README endpoints for `/custom-domains` are not live until wired.
- CSV export is performed on the frontend from response payloads returned by the API.
