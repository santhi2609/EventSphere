# Milestone 4 Test Plan and Results Template

Run tests with a non-production/test database before presenting results. Record actual outcomes and do not mark a test as passed until it has been performed.

| ID | Test | Expected result | Actual result |
|---|---|---|---|
| T01 | Sign in with valid administrator credentials | Dashboard opens | Pending execution |
| T02 | Open dashboard and refresh | KPI values load from PostgreSQL | Pending execution |
| T03 | Create an event and refresh | Event remains saved | Pending execution |
| T04 | Register attendee and scan QR ticket | Correct registration is found and checked in once | Pending execution |
| T05 | Attempt a second check-in | Duplicate check-in is prevented | Pending execution |
| T06 | Create a resource allocation within stock | Allocation is saved | Pending execution |
| T07 | Attempt allocation above available stock | API rejects the over-allocation | Pending execution |
| T08 | Open Resource Optimization | Utilization, unused and overbooked resource data appears | Pending execution |
| T09 | Open Operational Forecasting | Upcoming estimates and venue recommendations appear | Pending execution |
| T10 | Filter Reports by event and date | Only matching event rows are displayed | Pending execution |
| T11 | Export attendance and financial CSV | Downloaded files open with correct headers and rows | Pending execution |
| T12 | Save reports as PDF | Browser print dialog can save report to PDF | Pending execution |
| T13 | Open reports with no data | Helpful empty state appears without crashing | Pending execution |
| T14 | Open app at mobile viewport | Navigation and tables remain usable | Pending execution |
| T15 | Call protected API without token | API returns HTTP 401/403 | Pending execution |
| T16 | Measure API response time | Record response time for dashboard and analytics endpoints | Pending execution |

## 10,000+ attendee performance test

Use a separate test database. Do not run bulk inserts against production. The optional `scripts/PERFORMANCE_TEST_SEED.sql` creates 10,000 synthetic attendees and registrations; run `scripts/PERFORMANCE_TEST_CLEANUP.sql` after the test. Measure dashboard and report response times, and capture the test environment, record count, endpoint, response time and any errors in the final report. The application database must not be flooded with synthetic data merely to demonstrate the feature.
