-- Run ONLY against a dedicated test database, never production.
-- Requires at least one existing event. Creates 10,000 synthetic attendee
-- records and registrations with a unique email prefix for safe cleanup.

WITH chosen_event AS (
  SELECT event_id FROM events ORDER BY event_id LIMIT 1
), created_attendees AS (
  INSERT INTO attendees (full_name, email, phone)
  SELECT
    'Milestone 4 Performance Test ' || n,
    'm4perf+' || n || '@eventsphere.test',
    '900000' || LPAD(n::text, 4, '0')
  FROM generate_series(1, 10000) AS n
  RETURNING attendee_id
)
INSERT INTO registrations
  (event_id, attendee_id, registration_date, ticket_code, checked_in, attendee_category, registration_status)
SELECT
  chosen_event.event_id,
  created_attendees.attendee_id,
  CURRENT_TIMESTAMP,
  'M4PERF-' || created_attendees.attendee_id,
  FALSE,
  'general',
  'active'
FROM created_attendees CROSS JOIN chosen_event;

-- Confirm count before measuring application response times:
SELECT COUNT(*) AS synthetic_attendee_count
FROM attendees WHERE email LIKE 'm4perf+%@eventsphere.test';
