# Manager Assignments API

All endpoints use `/api/v1`, require a valid access token, and require role `MANAGER`.

## GET `/manager/technicians/eligible`

Returns active technician accounts sorted by workload, then full name.

## POST `/manager/requests/:id/assignments`

Assigns an `InReview` request to a technician and moves it to `Assigned`.
The server writes `request_assignments` and `status_history` in the same transaction.

Request body:

```json
{
  "technicianId": 2,
  "assignmentNote": "Please address before EOD"
}
```

Main errors: `TECHNICIAN_NOT_ELIGIBLE`, `REQUEST_NOT_ASSIGNABLE`, `ACTIVE_ASSIGNMENT_CONFLICT`.

## POST `/manager/requests/:id/reassign`

Closes the current active assignment, creates a new active assignment, and moves the request back to `Assigned`.
Valid current statuses are `Assigned`, `InProgress`, and `OnHold`.

Request body:

```json
{
  "technicianId": 5,
  "reason": "Technician Demo overloaded with critical issue REQ-2026-000006"
}
```

Main errors: invalid `reason`, invalid `technicianId`, `TECHNICIAN_NOT_ELIGIBLE`, `REQUEST_NOT_REASSIGNABLE`, `ACTIVE_ASSIGNMENT_CONFLICT`.
