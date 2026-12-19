# Architecture

## Contents
- Deep modules
- Vocabulary
- Testability
- Executable boundaries
- Complexity budget
- Design it twice
- When to create an abstraction

## Deep modules

Goal: modules that hide a lot of behavior behind a small interface, placed at a clean seam and testable through that interface. They give **leverage** to callers and **locality** to maintainers.

- **Deep:** small interface, rich implementation. Good.
- **Shallow:** large interface, thin implementation that mostly passes through. Avoid.

When designing: reduce the number of methods, simplify parameters, hide more complexity inside.

**Deletion test:** if deleting the module makes complexity vanish, it was a pass-through. If complexity reappears scattered across callers, it was earning its keep.

## Vocabulary

- **Module:** anything with an interface and an implementation (function, class, package, cross-layer slice).
- **Interface:** everything a caller must know to use it correctly — types, invariants, call ordering, error modes, configuration, performance. Not just the signature.
- **Seam:** where the interface lives. Where to place it is a separate decision from what sits behind it.
- **Adapter:** a concrete implementation that fills a role at a seam.
- A single changing SDK can justify one narrow adapter that translates provider types and failures. Require a real source of change before generalizing.

## Testability

- The interface is the test surface: tests cross the same seam callers use. Needing to test "from inside" suggests the wrong shape.
- Accept dependencies as parameters instead of creating them internally.
- Return results instead of producing side effects when possible (functional core, imperative shell).
- Small surface = simple tests.

## Executable boundaries

Map the actor and action or walk the workflow. Assign each step, write and invariant to a logical owner before choosing packages or deployments. Avoid one manager per database entity. Check whether changes typically travel together in history, whether each module has a coherent purpose, and which incoming and outgoing dependencies cross the boundary.

When a rule spans objects, [identify the aggregate](domain-modeling.md#protect-the-invariant) and every path that changes it. Distinguish a business owner, an object identity, a transaction and a deployment. Trace any term whose meaning changes between owners.

Look for **connascence** where parts must agree on names, units, identity, timing or call order. Consider strength, distance and number of dependents. A shared sequence across services needs a protocol and failure tests. Prefer keeping strong dependencies close. Revisit boundaries when many calls merely forward data or a single change repeatedly breaks distant modules.

Turn critical dependency directions, layer access, module ownership and public APIs into checks:

| Ecosystem | Tools |
|---|---|
| JS/TS | `dependency-cruiser`, `eslint-plugin-boundaries`, `eslint no-restricted-imports`, Nx module boundaries |
| Java/Kotlin | ArchUnit, Konsist |
| Python | `import-linter` |
| .NET | NetArchTest |
| Go | `depguard`, `internal/` package rules |

- Explicit dependency direction (e.g., the domain doesn't import infrastructure or the web framework).
- Violations fail automatically.
- New exceptions require a recorded rationale (short ADR).

## Complexity budget

Define repository-specific limits: function/module size, cyclomatic/cognitive complexity, coupling, nesting depth. Measure changed code and refactor when the budget regresses. Exceptions are documented and temporary.

Don't let AI satisfy tests with increasingly tangled code.

## Design it twice

For important interfaces compare realistic alternatives on depth, locality, stability and failure containment. For changes across deployments or owners use [architecture decisions](architecture-decisions.md).

## When to create an abstraction

- Keep a one-off operation local unless a boundary isolates an observed risk or change.
- Don't design for hypothetical future requirements; the right complexity is the minimum for the current task.
- Prefer extending existing repository patterns over inventing new architecture. When proposing a new abstraction, explain why existing ones are insufficient.
- A third occurrence prompts a review. Share what changes together and has a stable contract. Similar screens can share a control while keeping independent confirmation policies.
