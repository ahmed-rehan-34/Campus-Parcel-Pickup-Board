# Parcel Board API

The client and API share an origin. Paths below are relative to that origin, for example `http://127.0.0.1:3000`. Signed-in requests carry the `parcel_session` cookie. Include `X-Parcel-Request: 1` on every `POST`, `PATCH`, `PUT` and `DELETE`. Requests with a JSON body use `Content-Type: application/json`.

| Method and route | Access | Successful response |
| --- | --- | --- |
| `POST /api/auth/login` | Anyone | `200` with `{ user }` and a session cookie |
| `GET /api/auth/me` | Signed in | `200` with `{ user }` |
| `POST /api/auth/logout` | Anyone | `204`, clears and revokes the session cookie |
| `GET /api/parcels?q=&status=all&pickup=all` | Staff or parcel owner | `200` with `{ parcels }`, plus `expectingPickup` for staff |
| `GET /api/parcels/:id` | Staff or parcel owner | `200` with `{ parcel }` |
| `POST /api/parcels` | Staff | `201` with `{ id, message }` and a `Location` header |
| `PATCH /api/parcels/:id` | Staff | `200` with `{ message }` |
| `DELETE /api/parcels/:id` | Staff | `204`, keeps activity history |
| `POST /api/parcels/:id/notify` | Staff | `200` with `{ message }` |
| `POST /api/parcels/:id/collect` | Staff | `200` with `{ message }` |
| `POST /api/parcels/:id/return` | Staff | `200` with `{ message }` |
| `PUT /api/parcels/:id/pickup-plan` | Student who owns the parcel | `200` with `{ message }` |
| `GET /api/staff/students` | Staff | `200` with `{ students }` containing student IDs and display names |
| `GET /api/staff/activity` | Staff | `200` with `{ events }` containing the latest 100 events |

Parcel IDs use the form `P-001`. Search matches substrings of recipient name, student ID or tracking number. Valid statuses are `all`, `arrived`, `notified`, `unclaimed`, `collected` and `returned`. Staff can use `pickup=today` to combine the pickup plan with search or a status filter.

Login takes `{ "username": "staff", "password": "YOUR_DEMO_PASSWORD" }`. Create and edit accept the same fields:

```json
{
  "studentId": "2024-099",
  "recipient": "Demo Student",
  "courier": "TCS",
  "tracking": "DEMO-103",
  "note": "Small envelope"
}
```

`note` is optional. Arrived parcels can be edited, deleted or marked notified. Collection requires a Notified or Unclaimed parcel and `{ "code": "ABC123" }` using the actual six-character pickup code. Returning requires Unclaimed status. A student can send `{ "planned": true }` or `{ "planned": false }` for a Notified or Unclaimed parcel they own. Notify, return and logout take no body.

Errors return a `message`. Validation and tracking conflicts may also return a `fields` object containing field-level messages.

| Status | Meaning |
| --- | --- |
| `400` | Malformed JSON or array body |
| `401` | Missing or expired session, or invalid sign-in credentials |
| `403` | Missing request header or disallowed role |
| `404` | Missing parcel, parcel belongs to a different student, or unknown API route |
| `409` | Duplicate tracking number or invalid status transition |
| `413` | Request body exceeds the size limit |
| `422` | Invalid fields, filters or pickup code |
| `429` | Too many login or pickup attempts in the current minute |
| `500` | Server error |
