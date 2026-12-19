# Python project verification

Use the [Python documentation](https://docs.python.org/3/) for the supported minor version. The default documentation can be newer than the deployment interpreter.

## Environment and imports

Read `pyproject.toml` (especially `requires-python`, build backend and tool sections), the lockfile or constraints, CI matrix, package layout and command entry points. Reuse the configured environment and package manager. Inspect `python -c "import sys; print(sys.executable, sys.version, sys.prefix)"` before diagnosing an import failure. For a standard [venv](https://docs.python.org/3/library/venv.html) project without an environment, create an isolated environment with the selected interpreter and use its Python for installs and tests.

For a `src/` layout, check where the imported module comes from. Exercise the installed entry point outside the source tree for packaging changes. A checkout can shadow the installed wheel. Do not patch the process import path just to make a test pass.

## Async work and cleanup

- At an application boundary use [asyncio.run](https://docs.python.org/3/library/asyncio-runner.html) when the program owns the event loop. In an async framework await the coroutine inside the existing loop.
- On Python 3.11+ use [TaskGroup](https://docs.python.org/3/library/asyncio-task.html) for sibling tasks that should fail together. Decide which responses are required. For example, if recommendations are optional, isolate their expected failure and verify that the order list remains usable while the client can retry recommendations independently. Release resources in context managers or finally blocks. Propagate cancellation after cleanup. Use deadlines around the operation they bound and keep blocking I/O off the loop.
- For cancellation tests, synchronize with an event before cancelling the task. Check that cleanup ran, cancellation reached the caller and no pending work leaked. Avoid timing-dependent sleeps.

## Evidence

Run the existing test runner, lint and type checks separately. For standard-library projects use [unittest discovery](https://docs.python.org/3/library/unittest.html) with the actual tests directory. Verify a nonzero test count. Compilation alone misses import-time and runtime failures.

```python
import asyncio
import unittest

class CleanupTest(unittest.IsolatedAsyncioTestCase):
    async def test_cancellation(self):
        started, closed = asyncio.Event(), asyncio.Event()

        async def work():
            try:
                started.set()
                await asyncio.Event().wait()
            finally:
                closed.set()

        task = asyncio.create_task(work())
        await started.wait()
        task.cancel()
        with self.assertRaises(asyncio.CancelledError):
            await task
        self.assertTrue(closed.is_set())
```

Replace the example worker with the real operation and observable cleanup. For DB-backed code, verify transaction outcomes on the [actual engine](databases.md).

## FastAPI

Start with the [FastAPI docs](https://fastapi.tiangolo.com/pt/). Trace the ASGI entry point, included routers and prefixes, dependencies, request schemas and response models. Check the installed FastAPI, Starlette, Pydantic and HTTP test client versions together. Use async handlers with awaitable I/O. Keep synchronous blocking calls off the event loop. Manage shared resource startup and cleanup with the app's [lifespan](https://fastapi.tiangolo.com/advanced/events/).

Exercise the assembled app with [TestClient](https://fastapi.tiangolo.com/tutorial/testing/) in a context manager when startup or shutdown matters. Override the specific dependency for test storage or identity and restore the previous overrides in teardown. Check success, invalid path or body, denied access and response filtering. Expect the project's validation status and error shape, including custom exception handlers. For async resources tied to an event loop, use the project's async client and explicitly manage lifespan if the transport does not. Compare the generated OpenAPI contract for externally visible changes.
