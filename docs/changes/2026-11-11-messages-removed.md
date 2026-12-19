# Messages turned off, 2026-11-11

Branch: `claude/jarvis-improve-2026-11-10` (testing). Follows `docs/changes/2026-11-10-system-improvements.md`.

## What changed and why

The E-Practicum authors confirmed in the interview with our group that their system had **announcements only, not one-to-one messaging**. To match, Messages is turned off for every role. Announcements stay as they were:
- Practicum Coordinators announce to groups in their program (Announcements page).
- Practicum Advisers announce to their advisees.
- Everyone else receives announcements as notifications.

Our earlier E-Practicum analysis listed messaging because the thesis text mentions it. The interview overrides that, and the manuscript should say the same.

## How it works

There is one switch: `MESSAGING_ENABLED = false` in `lib/constants.ts`. Nothing was deleted: the Messages code and the stored messages stay in place, so setting the switch to `true` brings Messages back.

While it is off:

| Where | Effect |
|---|---|
| Menu (`components/layout/RoleShell.tsx`) | The Messages item is hidden for all 6 roles. |
| `/messages` (`app/messages/layout.tsx`) | Old links and bookmarks send the user to their dashboard, with "Messages are not part of the system. Use Announcements instead." |
| Sending (`sendMessage` in `app/actions.ts`) | Refused. |
| Coordinator's student page | The "Message" link next to the student's name is hidden. |
| Notifications (`components/practicum/Notifications.tsx`, `components/layout/PortalLayout.tsx`, `app/student/page.tsx`) | Old "New message from…" notifications are hidden and not counted as unread. |

No database change was needed.

## How it was tested

The tests ran on 2026-11-11, against a production build, using the demo accounts.

- No Messages item in the menu for any of the 6 roles.
- `/messages?with=…` sends every role to their own dashboard with the notice.
- The coordinator's student page has no Message link.
- The demo adviser's old "New message from Maria Coordinator" notification no longer shows.
- Every remaining menu page loads for all 6 roles, with no errors.
- `npx tsc --noEmit` passes. `npm run lint` shows 0 errors (1 old warning). `npm test` passes 11 of 11. `npm run build` compiles.
