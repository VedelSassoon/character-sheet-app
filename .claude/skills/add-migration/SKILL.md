---
name: add-migration
description: Add an EF Core migration safely. Use for any change to the database schema or entity mapping.
---

# Add a migration

1. **Check it's backward compatible.** The previous API revision keeps running while the migration is applied. Adding a table, a nullable column or a column with a default is fine. A rename, a drop or a narrower type takes two releases: expand first, contract later. If it can't be split, stop and ask.
2. **Change the mapping** in `src/Game.Infrastructure` with fluent configuration. Domain types carry no persistence attributes. Aggregate roots have `RowVersion`, `CreatedAt`, `UpdatedAt` and `UpdatedByUserId`.
3. **Generate it:**

   ```bash
   dotnet ef migrations add <Name> --project src/Game.Infrastructure --startup-project src/Game.Api
   ```

4. **Read the generated code** and the SQL from `dotnet ef migrations script --idempotent`. Look for unexpected `DROP` or `ALTER` statements.
5. **Test it** through the integration tests, which apply migrations to a real SQL Server container.

Never edit a migration that has been merged: add another one. Never run `dotnet ef database update`, and never apply a migration to Azure. CI does that.
