# EventSphere Architecture

```mermaid
flowchart TD
  O[Event Organizer] --> UI[React + Vite Frontend]
  UI -->|HTTPS / JSON / JWT| API[Node.js + Express REST API]
  API --> DB[(PostgreSQL / Neon)]
  API --> A[Analytics and Reporting]
  API --> R[Resource Optimization]
  API --> F[Operational Forecasting]
  A --> DB
  R --> DB
  F --> DB
```

## Database relationship overview

```mermaid
erDiagram
  EVENTS ||--o{ REGISTRATIONS : has
  ATTENDEES ||--o{ REGISTRATIONS : makes
  EVENTS ||--o{ EVENT_RESOURCES : uses
  RESOURCES ||--o{ EVENT_RESOURCES : allocated_to
  EVENTS ||--o{ EVENT_VENUES : scheduled_at
  VENUES ||--o{ EVENT_VENUES : hosts
  EVENTS ||--o{ EVENT_VENDORS : assigned
  VENDORS ||--o{ EVENT_VENDORS : provides
  EVENTS ||--o{ BUDGETS : budgeted
  EVENTS ||--o{ EXPENSES : incurs
```

The backend uses JWT authentication for protected API routes. The React frontend calls the Express API, which reads and writes PostgreSQL records.
