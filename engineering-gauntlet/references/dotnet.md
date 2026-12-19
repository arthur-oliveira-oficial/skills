# .NET and ASP.NET Core

Start from the repository's working directory. Compare `dotnet --info`, installed SDKs, [global.json](https://learn.microsoft.com/pt-br/dotnet/core/tools/global-json), CI image, solution or solution filter, project files and Directory.Build.props. SDK selection and the target frameworks in a project are separate decisions. Inspect central package versions and lockfiles before changing references. [Microsoft .NET documentation](https://learn.microsoft.com/pt-br/dotnet/)

## Request behavior

Trace Program.cs through registration, middleware, endpoint mapping and the handler. Preserve Minimal API or controller conventions. Check route constraints, model binding, validation, authorization, cancellation and the configured error format. Keep request-scoped services out of singleton state. For hosted work create an appropriate scope per unit of work and propagate the shutdown token.

Use [ASP.NET Core integration tests](https://learn.microsoft.com/pt-br/aspnet/core/test/integration-tests) with WebApplicationFactory when available. Substitute external services through the test host and point persistence at a test database. Check success, malformed input, denied access and durable effects. Disable automatic redirects when the redirect itself is under test. Exercise Kestrel or the deployed proxy separately for transport behavior.

## Build evidence

Use the project's runner and configuration. For a solution containing both app and test projects, an example sequence is:

```sh
dotnet restore "$SOLUTION"
dotnet build "$SOLUTION" --configuration Release --no-restore
dotnet test "$SOLUTION" --configuration Release --no-build
```

Use `--no-build` only for already built matching outputs. Match [dotnet test](https://learn.microsoft.com/pt-br/dotnet/core/tools/dotnet-test) arguments and filters to VSTest or Microsoft.Testing.Platform. Check discovery and counts per affected target framework. A successful build of an app-only project provides no test count. For deployment changes, verify the actual publish profile, runtime identifier and startup of the published artifact in isolation.
