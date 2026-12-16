# Check-in Flow

Who may scan tickets at an event, what one scan does, and how the host follows the door live. The
code lives in `src/services/ticket.ts` unless a section says otherwise; layer rules are in
[`backend.md`](../architecture/backend.md).

---

## 1. Who may do what

Roles are per event, except the global admin. `src/policies/event.ts` decides from them, in one
table; services enforce it and pages only hide what the user cannot do.

| Action (`canAccessEvent`)        | Host | Staff | Admin |
| -------------------------------- | ---- | ----- | ----- |
| `view` (dashboard page)          | ✓    | ✓     | ✓     |
| `manage` (edit, status, tickets) | ✓    |       |       |
| `manageStaff`                    | ✓    |       |       |
| `checkIn`                        | ✓    | ✓     | ✓     |
| `viewOccupancy`                  | ✓    | ✓     | ✓     |

- **Host:** `events.hostId`. **Staff:** a row in `event_staff`. **Admin:** `user.role = "admin"`.
- The host adds staff by the email of an existing account (`addEventStaffService`); the new staff
  member gets an email with a link to the event. Staff see the event in their dashboard list with
  a "Görevli" badge.
- To anyone else the event does not exist (`getEventService` returns `null`); a page they may see
  but not use (the edit page for staff) answers 403.

## 2. One scan: `checkInTicketService`

The QR code carries only the ticket's `qrToken`. The check-in page
(`/dashboard/events/[eventId]/check-in`) sends it, or a token typed by hand, with the event id.

1. **Auth:** signed in, and `checkIn` on this event.
2. **Window:** `isCheckInOpen` — the event is published and not over (`CHECK_IN_WINDOW_HOURS` after
   its start). There is no earlier limit. Outside it the scan is refused with a message and **not
   logged**.
3. **Lookup:** the ticket by `qrToken`, only if it belongs to **this** event.
4. **Decide**, in one transaction with the log row:

| Ticket                                                         | Result         |
| -------------------------------------------------------------- | -------------- |
| Not found, another event's, or `cancelled` / `refunded`        | `invalid`      |
| Active, already checked in                                     | `already_used` |
| Active, not checked in, and the guarded update returns it      | `valid`        |
| Active, not checked in, but the guarded update returns nothing | `already_used` |

The guarded update is `SET checked_in_at = now(), checked_in_by = <user> WHERE id = … AND status =
'active' AND checked_in_at IS NULL`, so of two scans of the same code at the same moment exactly one
is `valid`.

5. **Log:** every decided scan writes a `check_in_logs` row (`eventId`, `ticketId` or `null`,
   `staffId`, `result`). Another event's ticket is logged with `ticketId = null`, so this event's
   log never points at it.
6. **Answer:** the result, plus the holder's name and ticket type for `valid` / `already_used`
   (and the first check-in time when known). Allergy and diet data never reach staff.

### On the page

- The camera reads the same code many times a second: the scanner pauses while a request runs and
  while a result is shown (2.5 s, or until tapped), and ignores the same code for 4 s.
- The result covers the camera in green, yellow or red, and the phone vibrates.
- Without a camera (permission denied, none, no https) the token can be typed under the scanner.

## 3. Live occupancy: `getEventOccupancyService`

Sold = active tickets; checked in = active tickets with `checkedInAt`, for the event and per ticket
type. The dashboard page shows it once the event is published and, while check-in is open,
refreshes every 10 s (`AutoRefresh`, only while the tab is visible). The check-in page shows
"checked in / sold" and refreshes after every scan and every 15 s, so several staff at one door
stay in step.

## 4. Edge cases

| Case                                    | What happens                                                   |
| --------------------------------------- | -------------------------------------------------------------- |
| Same code scanned on two phones at once | One `valid`, one `already_used` (guarded update)               |
| Guest shows a ticket for another event  | `invalid`, logged without a ticket id                          |
| Ticket of a refunded order              | `invalid` (status is not `active`)                             |
| Event cancelled or over                 | Scan refused, nothing logged; the page says check-in is closed |
| Staff removed while the page is open    | The next scan fails with "Etkinlik bulunamadı"                 |
| Staff email has no account              | Not added; the host is asked to have them sign in once         |
| Camera not allowed / not on https       | Message on the camera box; the token can be typed              |

## 5. Known gaps

- **No rate limit on scans** yet (week 11 security review). Tokens are 16 characters from a
  32-letter alphabet, so guessing one is not practical, but a flood of scans fills the log.
- **No offline check-in:** a scan needs the network (PWA is optional in weeks 9-10).
- **No undo** of a check-in.

## 6. Code map

| Piece                                  | File                                                           |
| -------------------------------------- | -------------------------------------------------------------- |
| Permission table                       | `src/policies/event.ts`                                        |
| Check-in window                        | `src/constants/event.ts` (`isCheckInOpen`)                     |
| Check-in and occupancy services        | `src/services/ticket.ts`                                       |
| Ticket lookup, guarded update, log row | `src/dal/ticket/{queries,mutations}.ts`                        |
| Staff add / remove, staff email        | `src/services/event.ts`, `src/emails/staff-assigned-email.tsx` |
| Server actions                         | `src/actions/ticket.ts`, `src/actions/event.ts`                |
| Check-in page (scanner, manual entry)  | `src/app/dashboard/events/[eventId]/check-in/`                 |
| Occupancy and staff sections           | `src/app/dashboard/events/[eventId]/_components/`              |
| Live refresh                           | `src/components/shared/auto-refresh.tsx`                       |
