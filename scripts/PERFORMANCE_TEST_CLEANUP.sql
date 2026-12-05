-- Run after performance testing against the same TEST database.
DELETE FROM registrations r
USING attendees a
WHERE r.attendee_id = a.attendee_id
  AND a.email LIKE 'm4perf+%@eventsphere.test';

DELETE FROM attendees
WHERE email LIKE 'm4perf+%@eventsphere.test';
