# Prisma and Drizzle migrations

Identify the ORM and CLI versions in the lockfile, schema owner, migration directory, database dialect, connection mode and deployment command. Use the local CLI through the project's package manager. Keep one migration history authoritative for a given schema. If the database is authoritative, introspect into a scratch location and compare before changing application definitions.

## Prisma ORM

- Start with the [Prisma documentation](https://www.prisma.io/docs) for the installed major. Check CLI, client, generator provider, output path, adapter and schema together. In [Prisma 7](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7), inspect the actual Prisma config, datasource URL loading and generated imports. For a direct PostgreSQL connection, verify the [driver adapter](https://www.prisma.io/docs/orm/overview/databases/postgresql) and pool configuration. Avoid copying a different major's setup into a working project.
- Run `prisma validate` and `prisma generate` explicitly for schema changes. Type-check the consuming code and exercise the generated client. A generated client does not establish that the database has the corresponding tables.
- With a development database and isolated shadow database, use `prisma migrate dev --create-only --name <change>` to draft a migration. Review SQL for destructive rename proposals and required backfills. Investigate drift or a reset prompt before proceeding. Keep applied migrations intact.
- For a rehearsed deployment use [prisma migrate deploy](https://www.prisma.io/docs/orm/prisma-migrate/workflows/development-and-production) through the authorized release path. Inspect `prisma migrate status`, actual schema and a representative query. Migration history alone cannot rule out manual changes.

## Drizzle ORM

- Check [Drizzle ORM](https://orm.drizzle.team/docs/overview), Drizzle Kit, driver, dialect, schema exports, configuration path and output directory. Match the driver to the runtime. Ensure the schema glob includes every intended table before trusting a generated drop.
- For a code-first migration workflow, [drizzle-kit generate](https://orm.drizzle.team/docs/drizzle-kit-generate) produces migration artifacts. Review the SQL and accompanying metadata together. [drizzle-kit migrate](https://orm.drizzle.team/docs/drizzle-kit-migrate) applies pending migrations. If the app already runs the migrator, avoid competing migration owners.
- [pull](https://orm.drizzle.team/docs/drizzle-kit-pull) introspects an existing database. [push](https://orm.drizzle.team/docs/drizzle-kit-push) applies differences directly. Preserve the project's review and migration process. Do not substitute direct schema sync for a requested migration.

## Evidence for either workflow

Confirm the intended [database and transaction behavior](databases.md). Run against an empty disposable database and a representative prior schema when upgrading. Inspect generated SQL, verify history and persisted reads/writes through the real client, then repeat the deploy step to detect accidental replay. Cover constraint violations and rollback for affected multi-write paths. Report generation, application, client checks and untested deployment conditions separately.

When upgrading stored [domain objects](domain-modeling.md#choose-the-smallest-model), reopen a historical record through the application. Check original identity and agreed values such as the contracted price. Assert that loading it emits no creation effects.
