# PostgreSQL and MariaDB

For file-backed SQLite and replica recovery use [SQLite, WAL and Litestream](sqlite.md).

Identify engine, exact server version, storage engine where applicable, schema, connection role, driver, pool and migration runner. Check the target independently of its environment variable name. Use disposable instances or schemas for rehearsals. Keep production credentials and private data out of logs. Use [ORM-specific steps](orm.md) when Prisma or Drizzle owns the history.

## Pick a plan command

| Engine | Estimate first | Measure only on an appropriate target |
| --- | --- | --- |
| [PostgreSQL](https://www.postgresql.org/docs/) | `EXPLAIN SELECT …` | [EXPLAIN (ANALYZE, BUFFERS)](https://www.postgresql.org/docs/current/sql-explain.html) executes the statement. Compare estimated and actual rows, loops, buffers and elapsed time. |
| [MariaDB](https://mariadb.org/documentation/) | `EXPLAIN SELECT …` | [ANALYZE SELECT](https://mariadb.com/docs/server/reference/sql-statements/administrative-sql-statements/analyze-and-explain-statements/analyze-statement) executes the query. Compare rows with r_rows and filtered with r_filtered. |

Use representative inputs and data distribution. A sequential scan on a tiny fixture can be appropriate. Measure before adding an index and include the cost of maintaining it. Executed plans can write data or invoke side effects. Use isolated fixtures for mutating or expensive statements. Rollback cannot undo every side effect.

## Schema changes

- **PostgreSQL.** [CREATE INDEX CONCURRENTLY](https://www.postgresql.org/docs/current/sql-createindex.html) permits ordinary writes during construction but can wait on transactions and conflict with other DDL. Run it outside a transaction block. Check whether the actual migration runner wraps statements. After interruption inspect the schema-qualified index definition and `pg_index.indisvalid` before retrying. An existing name alone cannot establish a valid index.
- **MariaDB.** Check the engine and version for the requested [index algorithm and locking mode](https://mariadb.com/docs/server/reference/sql-statements/data-definition/create/create-index). Online operations can wait for metadata locks. Many DDL operations, including ALTER TABLE, [implicitly commit](https://mariadb.com/docs/server/reference/sql-statements/transactions/sql-statements-that-cause-an-implicit-commit) prior changes even if the DDL subsequently fails. Separate DML and DDL and rehearse recovery on a copy.
- Use the [backend migration sequence](backend.md) for breaking changes. Rehearse both a clean install and an upgrade with existing data. Verify old and new readers where deployments overlap, counts, constraints, defaults, nullability and backfill progress. Record lock impact, recovery path and any checks that require production-scale data.

## Driver and transaction tests

Bind values through the driver. Allowlist dynamic identifiers such as sort columns. Test decimal precision, large integer serialization, timezone behavior and collation-sensitive uniqueness across the driver boundary. Keep related writes on the same transaction handle. Test duplicate submissions with two connections and assert persisted effects. For a [shared invariant](domain-modeling.md#protect-the-invariant), let both clients read the same base before editing different rows. Reverse commit order and verify totals and rollback. Retry only classified transient errors with a bounded policy and a replay-safe transaction. Verify final state after an ambiguous commit before replaying external effects.
