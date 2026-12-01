# Deployment and remote verification

Use this reference for deployment, service configuration, remote migration, or production verification. Read the project's runbook for host-specific commands and checks.

1. **Identify the target.** Confirm repository revision, environment, host alias, service and database before acting. For a local-machine-to-VPS workflow, use the local machine for preparation and run service changes on the named host. If the request is inspection only, use read-only checks.
2. **Confirm authorization and prerequisites.** Treat code publication, database migration, and opening a feature to users as distinct effects. Follow the user's authorization for each. Check prerequisites against the actual target, including backup and a recovery path before a production migration that risks data. Follow repository release gates.
3. **Execute and verify.** Apply the authorized change via the project runbook. Check the running revision and relevant service health, then exercise a read-only check or the authorized user flow. A running process alone gives no evidence about the database, worker, or feature state.
4. **Report.** Give the revision, environment, verified services, migration or backup result when applicable, and any release condition still pending. Use existing SSH aliases or authenticated sessions. Keep secrets and personal data out of tool arguments, logs, and reports.
