------------------------------ MODULE Retry ------------------------------
EXTENDS Naturals
CONSTANTS Workers, Atomic
VARIABLES pending, effects
vars == <<pending, effects>>

\* Workers retry one logical request with the same idempotency key.
Init == /\ pending = {}
        /\ effects = 0

Observe(w) == /\ w \notin pending
              /\ effects = 0
              /\ pending' = pending \cup {w}
              /\ UNCHANGED effects

Commit(w) == /\ w \in pending
             /\ pending' = pending \ {w}
             /\ effects' = IF Atomic /\ effects > 0 THEN effects ELSE effects + 1

Retry(w) == /\ w \in pending
            /\ pending' = pending \ {w}
            /\ UNCHANGED effects

Done == /\ effects > 0
        /\ pending = {}
        /\ UNCHANGED vars

Next == Done \/ (\E w \in Workers : Observe(w) \/ Commit(w) \/ Retry(w))
AtMostOnce == effects <= 1
NoEffectYet == effects = 0
=============================================================================
