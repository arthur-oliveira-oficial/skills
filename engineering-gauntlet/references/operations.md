# Deployment and remote verification

Use this reference for deployment, service configuration, remote migration, or production verification. Read the project's runbook for host-specific commands and checks.

1. **Identify the target.** Confirm repository revision, environment, host alias, service and database before acting. For a local-machine-to-VPS workflow, use the local machine for preparation and run service changes on the named host. If the request is inspection only, use read-only checks.
2. **Confirm authorization and prerequisites.** Treat code publication, database migration, and opening a feature to users as distinct effects. Follow the user's authorization for each. Check prerequisites against the actual target, including backup and a recovery path before a production migration that risks data. Follow repository release gates.
3. **Execute and verify.** Apply the authorized change via the project runbook. Check the running revision and relevant service health, then exercise a read-only check or the authorized user flow. A running process alone gives no evidence about the database, worker, or feature state.
4. **Watch critical rollouts.** Before expansion, agree on the cohort, baseline, observation window, stop condition and owner. Compare user outcomes and downstream signals such as oldest undelivered work. Follow the authorized pause or recovery plan on a breach. Check compatibility of live clients and stored data before reverting binaries. Record missing targets and unobserved windows.
5. **Report.** Give the revision, environment, verified services, migration or backup result when applicable, and any release condition still pending. Use existing SSH aliases or authenticated sessions. Keep secrets and personal data out of tool arguments, logs, and reports.

## Consumer shutdown

For changed workers, exercise shutdown in a disposable queue with an observable sink. Identify the owner of each in-flight item and the configured grace period.

1. Stop new intake, let accepted work finish within the deadline and observe the disposition of unfinished work when the deadline expires. Check both graceful exit and forced interruption.
2. Use controlled pauses before the effect, after the effect but before acknowledgement, and after acknowledgement. Restart the worker as in the planned rollout. Verify pending work resumes, completed deliveries stay complete and the queue makes progress.
   Record the stable message ID, business operation ID, attempt number, acknowledgement and provider receipt for each delivery. After interruption before acknowledgement, observe redelivery of that same message ID and check for one external effect. After acknowledgement, check that the message stays complete. If the transport changes IDs, document the stable correlation key and prove its mapping. Local queue progress alone leaves redelivery unverified.

3. Track the same operation through redelivery. Count persisted effects and provider receipts separately using [delivery and recovery](backend.md#delivery-and-recovery). Hold uncertain effects for reconciliation when safe replay is unavailable. Record recovery time, backlog and the stop or rollback condition. A local drill only covers the dependencies exercised.
