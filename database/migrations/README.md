# Migration ownership

Use ordered SQL filenames. Reserve the first three migration slots as follows.

| File | Owner | Tables |
| --- | --- | --- |
| 001_users.sql | Developer 1 | users |
| 002_surveys.sql | Developer 2 | surveys, questions |
| 003_responses.sql | Developer 3 | participation, responses, answers |

Use new migrations for changes after merging. Test migrations in numeric order on a clean local database before opening a PR. Use synthetic fixtures. Keep employee IDs in participation and leave response rows without a user ID. Enforce unique (user_id, survey_id) and save participation, the response and answers in one transaction.
