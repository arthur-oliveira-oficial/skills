# SQLite, WAL and Litestream

Identify the real file, application driver, runtime library, connection pool, filesystem and writer topology. A shell's SQLite version can differ from the library embedded in an app. From the application connection check `SELECT sqlite_version()`, `PRAGMA journal_mode`, `PRAGMA foreign_keys`, `PRAGMA synchronous` and the configured busy timeout. Use a file-backed test for persistence, contention and recovery. [SQLite documentation](https://www.sqlite.org/docs.html)

## Concurrency and migrations

- Enable foreign key checks on each relevant connection before starting a transaction when the contract requires them. Test constraint failure and the surrounding rollback. Bind parameters and inspect `EXPLAIN QUERY PLAN` for the actual predicate and index.
- [WAL](https://sqlite.org/wal.html) permits readers alongside a writer. There is still one writer at a time. Use a local filesystem shared by processes on one host. Keep write transactions short, bound busy waits and test competing writers with separate connections. Recheck state before retrying a write.
- For overlapping writers and checkpoints, verify the linked library includes the [WAL-reset fix](https://sqlite.org/wal.html#the_wal_reset_bug), present in 3.51.3 and later or patched releases such as 3.50.7 and 3.44.6. Check vendor backports. Do not infer coverage from a different CLI binary.
- Long read transactions can prevent checkpoint completion. Inspect active readers, WAL growth and checkpoint progress before changing thresholds. A passive checkpoint performs work. Coordinate with the replication process. Never delete active sidecars or copy just the main file while committed pages may still be in the WAL.
- Rehearse schema changes with representative rows, indexes, triggers and constraints. For a live consistent copy use the [online backup API](https://www.sqlite.org/backup.html) or another supported snapshot mechanism. Verify the copy before destructive changes.

## Litestream recovery drill

Check [Litestream guides](https://litestream.io/guides/) for the installed version. Inspect the database path, replica destination, retention, credentials, sync interval and service ownership. Avoid competing replicators. Define the tolerated data loss and recovery time. Replication is asynchronous and may include unwanted writes.

For a **disposable local fixture** with Litestream 0.5, create a unique empty directory and work inside it. Start [replication](https://litestream.io/reference/replicate/) in one terminal:

```sh
sqlite3 live.db 'PRAGMA journal_mode=WAL; CREATE TABLE checks(id INTEGER PRIMARY KEY); INSERT INTO checks VALUES(1);'
litestream replicate "$PWD/live.db" "file://$PWD/replica"
```

After initialization, insert a second marker in that directory from another terminal. Confirm the replica has synced, then stop only the test replicator gracefully. Use a fresh [restore](https://litestream.io/reference/restore/) destination, never the live path:

```sh
sqlite3 live.db 'INSERT INTO checks VALUES(2);'
# After replication and graceful shutdown:
litestream restore -o "$PWD/restored.db" "file://$PWD/replica"
sqlite3 restored.db 'PRAGMA integrity_check; PRAGMA foreign_key_check; SELECT id FROM checks ORDER BY id;'
```

Require `ok`, no foreign key violation rows and both IDs. Verify an application read against the restored file. Record the newest confirmed transaction or timestamp and elapsed time. A local replica tests the procedure only. For operational recovery test the actual retention window, selected recovery point and remote access separately. Keep the original database and sidecars intact until an authorized cutover.
