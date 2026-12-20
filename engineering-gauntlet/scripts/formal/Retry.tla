------------------------------ MODULE Retry ------------------------------
EXTENDS Naturals
CONSTANTS Workers, Atomic, Durable, Restart
VARIABLES phase, effects, expired, crashed, lost, replayed
vars == <<phase, effects, expired, crashed, lost, replayed>>

Init == /\ phase = [w \in Workers |-> "ready"]
        /\ effects = 0
        /\ expired = FALSE
        /\ crashed = {}
        /\ lost = FALSE
        /\ replayed = "none"

Move(w, p) == phase' = [phase EXCEPT ![w] = p]
Observe(w) == /\ phase[w] = "ready"
              /\ Move(w, IF effects = 0 \/ (expired /\ ~Durable)
                         THEN "writing" ELSE "reply")
              /\ UNCHANGED <<effects, expired, crashed, lost, replayed>>

Commit(w) == /\ phase[w] = "writing"
             /\ Move(w, "reply")
             /\ effects' = IF Atomic /\ effects > 0 /\ (Durable \/ ~expired)
                           THEN effects ELSE effects + 1
             /\ UNCHANGED <<expired, crashed, lost, replayed>>

Crash(w) == /\ phase[w] \in {"writing", "reply"}
            /\ w \notin crashed
            /\ crashed' = crashed \cup {w}
            /\ Move(w, "down")
            /\ UNCHANGED <<effects, expired, lost, replayed>>

Recover(w) == /\ Restart /\ phase[w] = "down"
              /\ Move(w, "ready")
              /\ UNCHANGED <<effects, expired, crashed, lost, replayed>>

LoseReply(w) == /\ phase[w] = "reply" /\ ~lost
                /\ lost' = TRUE /\ Move(w, "ready")
                /\ UNCHANGED <<effects, expired, crashed, replayed>>

Ack(w) == /\ phase[w] = "reply" /\ Move(w, "done")
          /\ UNCHANGED <<effects, expired, crashed, lost, replayed>>

Expire == /\ effects > 0 /\ ~expired /\ expired' = TRUE
          /\ UNCHANGED <<phase, effects, crashed, lost, replayed>>

Replay(w) == /\ phase[w] = "done" /\ replayed = "none"
             /\ replayed' = IF expired THEN "late" ELSE "early"
             /\ Move(w, "ready")
             /\ UNCHANGED <<effects, expired, crashed, lost>>

Step(w) == Observe(w) \/ Commit(w) \/ Recover(w) \/ Ack(w)
Complete == \A w \in Workers : phase[w] = "done"
Next == Expire \/ (Complete /\ UNCHANGED vars)
        \/ (\E w \in Workers : Step(w) \/ Crash(w) \/ LoseReply(w) \/ Replay(w))
Spec == Init /\ [][Next]_vars /\ (\A w \in Workers : WF_vars(Step(w)))
AtMostOnce == effects <= 1
Confirmed == \A w \in Workers : phase[w] \in {"reply", "done"} => effects > 0
Progress == <>[]Complete
Recovery == \A w \in Workers : (phase[w] = "down") ~> (phase[w] = "done")
NoEffectYet == effects = 0
NoRecoveredReplay == ~(Complete /\ replayed = "late" /\ lost /\ crashed = Workers)
=============================================================================
