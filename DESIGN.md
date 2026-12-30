# Academic clearance design and verification

## Scope and use cases

| Actor | Permitted work |
|---|---|
| Super admin | Register and deactivate colleges, delegate access, oversee all classes and reports |
| College admin | Perform delegated people, academic, attendance, reporting or forms work within the college |
| Coordinator | Review assigned rosters, approve eligible students individually or in batches and record forwarding |
| Faculty | Enter attendance and publish, review or return work for assigned subjects, then sign off |
| Student | Access own records, submit required files, read feedback and print an approved form |

## Architecture and data flow

~~~mermaid
flowchart TD
  B[Browser] --> I[Hosted sign-in]
  I --> A[Campus API]
  A --> V[Identity and scope checks]
  V --> S[Academic service]
  S --> P[Attendance and clearance rules]
  P --> D[(D1 records and audit)]
  S --> R[(R2 coursework)]
  D --> V
  V --> B
~~~

## Entity relationships

~~~mermaid
erDiagram
  COLLEGES ||--o{ CLASSES : offers
  COLLEGES ||--o{ PEOPLE : registers
  CLASSES ||--o{ ROSTER : enrolls
  PEOPLE ||--o{ ROSTER : joins
  CLASSES ||--o{ SUBJECTS : teaches
  SUBJECTS ||--o{ STAFF : assigns
  PEOPLE ||--o{ STAFF : instructs
  SUBJECTS ||--o{ WORK : requires
  WORK ||--o{ ANSWERS : receives
  PEOPLE ||--o{ ANSWERS : submits
  SUBJECTS ||--o{ ATTENDANCE : counts
  PEOPLE ||--o{ ATTENDANCE : attends
  SUBJECTS ||--o{ SIGNOFFS : clears
  PEOPLE ||--o{ SIGNOFFS : earns
  CLASSES ||--o{ FORMS : issues
  PEOPLE ||--o{ FORMS : receives
  COLLEGES ||--o{ EVENTS : logs
~~~

The schema and generated SQL migrations specify keys and uniqueness. The service checks relationships before writes. Class rows store department, program, course, examination cycle, term, section and session. Group name is stored with the college. Each enrollment applies to every subject of its class.

## Approval process

~~~mermaid
flowchart TD
  A[Monthly entries] --> B{All entries present?}
  B -->|No| A
  B -->|Yes| C[Close attendance]
  D[Submit work] --> E{Faculty accepts?}
  E -->|Return| D
  E -->|Yes| F[Sign off each subject]
  F --> G{All signed and at least 75%?}
  C --> G
  G -->|Yes| H[Coordinator review]
  G -->|No| J[Show outstanding requirements]
  H --> K[Issue form]
  K --> L[Record manual forwarding]
~~~

## Demonstration and checks

Use the owner demo to illustrate the three perspectives. Start with four of six subjects cleared. Upload a sample lab PDF, switch to faculty and return it with a reason. Resubmit, approve both outstanding tasks and switch to coordinator to issue the sample form.

The automated workflow test runs migrations against a fresh SQLite database with a transactional D1 adapter and an in-memory file store. It covers duplicate import rollback, unauthorized access, unassigned teaching, scoped student records, missing attendance, closure, submission correction, coordinator approval, below-threshold exclusion, forwarding and account suspension. The separate sample tests check weighted counts and threshold behavior. Hosted sign-in, actual object storage downloads and university-side acceptance require a supervised pilot.
