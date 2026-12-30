# ClearCampus

A college examination clearance portal for semester and yearly courses. It replaces a paper signature sheet with a sequence of subject approvals and a coordinator decision.

## First run

1. Open the private site as its sole owner before inviting anyone. The first authenticated identity becomes the super admin. Keep the audience private during setup. The separate student demo at /demo uses a fictional clearance record shared only by the owner.
2. In Academics add the college group and institution, then create a class with an inclusive date range. Choose the current class in the dropdown. Each section and term has its own subjects and approvals.
3. In People register the sign-in emails of students, faculty and a coordinator. Provisioning a record does not grant site access. Before a pilot, review site access separately and grant only the intended users access. One sign-in email corresponds to one college account. A coordinator can also teach subjects. A college admin needs explicit module permissions.
4. In Academics add subjects and assign teachers. To promote a student, select the next class and use the enrollment action in People. The old class remains available for history.
5. Faculty publish all requirements before issuing any clearance. Students submit DOC, DOCX or PDF files up to 10 MiB. For physical work, faculty verify receipt. Returned work may be resubmitted after the original due date. Deadlines use the end of the Indian calendar day.
6. Enter class counts per subject and month. For months with no teaching enter 0 of 0. A missing record blocks attendance closure. The weighted overall percentage must be at least 75%. A student with no classes held cannot qualify. Signing off a subject locks its requirements.
7. An attendance administrator closes attendance. The coordinator or a permitted forms administrator approves ready students. Print the forms or use the browser PDF destination. Submit separately to the university and only then mark the form forwarded.

## Engineering

Vinext / React and TypeScript run on a Cloudflare Worker. D1 stores academic records and R2 holds files. The server uses hosted sign-in, filters records, verifies mutations and records the actor, timestamp and action. The owner-only sample route uses separate storage keys and its original snapshot history.

See [system design](DESIGN.md) for the data model, processes and test plan. [Development](DEVELOPMENT.md) covers the starter tooling, local database migrations and build commands. The production API requires hosted identity. A local browser without hosted identity cannot access records.

Run from the project root after dependency installation on Node 24.

~~~sh
node tests/clearance.mjs
node --import tsx tests/workflow.mjs
npx tsc --noEmit
~~~

## Pilot limits

Use fictional records until role permissions, identity linking, retention and college policies are approved. Course structure is stored per class. No university API, automatic external messaging, exception pathway, digital certificate signature or malware scanner is configured. The roster import accepts plain comma-separated values without quoted commas. Class-level data is loaded together and concurrent changes use a global revision check. Benchmark and paginate before an institution-wide rollout. Protect stored files and review the retention of replaced uploads before accepting sensitive documents.
