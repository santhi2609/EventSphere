# EventSphere REST API Documentation

Base URL (local): `http://localhost:5000/api`  
Authentication: all `/api` routes declared after the authentication middleware require `Authorization: Bearer <JWT>`. Obtain a token using `POST /auth/login`.

## Authentication and health
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Backend and database health |
| POST | `/auth/login` | Administrator login; returns JWT |
| GET | `/auth/me` | Current administrator profile |
| PUT | `/auth/profile` | Update administrator profile |
| PUT | `/auth/change-password` | Change administrator password |

## Milestone 4 analytics
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/dashboard/stats` | Dashboard KPIs from PostgreSQL |
| GET | `/reports/summary` | Overall registration and financial summary |
| GET | `/reports/events` | Event-wise attendance and budget report data |
| GET | `/analytics/resource-utilization` | Resource quantities, allocation, remaining stock, utilization and overbooking flags |
| GET | `/analytics/forecast` | Upcoming event attendee forecast and venue capacity recommendation |
| GET | `/analytics/vendor-performance` | Vendor assignment, completion and agreed-cost statistics |

## Existing management APIs
| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/events` | List/create events |
| PUT/DELETE | `/events/:id` | Update/delete an event |
| GET/POST | `/venues` | List/create venues |
| GET/POST | `/resources` | List/create resources |
| GET/POST | `/attendees` | List/create attendees |
| GET/POST | `/registrations` | List/create attendee registrations |
| POST | `/registrations/:id/check-in` | Verify and check in a ticket |
| POST | `/registrations/:id/cancel` | Cancel a registration |
| GET/POST | `/resource-allocations` | List/create event resource allocations |
| GET | `/budgets` | Retrieve budgets |
| GET | `/expenses` | Retrieve expenses |
| GET | `/notifications` | Retrieve in-app notifications |

All protected endpoints use JSON request/response bodies. Error responses include an `error` or `message` field.
