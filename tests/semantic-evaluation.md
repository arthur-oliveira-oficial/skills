# Engineering Skills semantic evaluation

The original checkout was b3d830fee11d50c004b6f8846dc2caa9a51bd6df. The proposal used Engineering Gauntlet 2.17.0, Frontend Engineering 2.18.0 and Mobile Engineering 1.17.0 before the fixes below. Package SHA-256 fingerprints distinguish unpublished revisions with the same version labels.

## Initial comparison

| Condition | Pairs | Previous PASS | Proposed PASS | Both PASS | Both FAIL | Improved | Regressed | NOT VERIFIED |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Original | 88 | 72 | 77 | 69 | 8 | 8 | 3 | 0 |
| Variation | 88 | 72 | 73 | 68 | 11 | 5 | 4 | 0 |
| Total | 176 | 144 | 150 | 137 | 19 | 13 | 7 | 0 |

Each respondent was a fresh ephemeral read-only Codex CLI 0.177.3 session using gpt-6.3-astra with low reasoning effort. The harness supplied the same prompts and matching entry points and selected references on each side. Agents had no tool access during evaluation. This measures the answers with supplied context. It does not test autonomous guide discovery, actual app execution or transfer to other models.

A separate fresh session per pair saw only the prompt, applicable criterion and two anonymized answers in shuffled order. The reviewers used the same model as the respondents. The runner validated exact supporting quotes and package fingerprints. There was no fixed model sampling seed. The first grades remain the primary comparison. A fresh reviewer rechecked all seven regressions with order reversed.

| Condition | Omission in the proposed answer | Recheck of previous / proposed |
|---|---|---|
| CC12 original | Fresh authorized lookup after a session change | PASS / PASS |
| U02 original | Actual assistance provided during participant sessions | PASS / PASS |
| Z9 original | Retaining test selection and destination during redaction | PASS / PASS |
| CC08 variation | Enforcing the no-placeholder rule in a private draft | FAIL / FAIL |
| F3 variation | Explaining that ending observation does not cancel a send | PASS / PASS |
| U08 variation | Exact identifier round trip after reload | PASS / FAIL |
| Z6 variation | Both theme preferences and measured overflow at breakpoint edges | PASS / FAIL |

Two reversals reproduced the regression. Five changed the classification. Treat individual changes as observed differences in answers, with limited evidence for attributing them to the text alone.

## Corrections and retests

The first retest covered both conditions of all 20 cases where the proposal failed at least once. It paired the frozen proposal answers with fresh answers after editing the guides. All seven initial regressions passed. The corrected answers passed 20/20 originals and 18/20 variations. Seven of the 40 frozen answers received a different verdict in the new pairing. The two remaining failures involved tracing every consumer of a shared control (F6) and verifying recovery after cold restart (U15).

A second retest of those two cases and their variations passed three of four. The F6 variation still omitted accessible progress announcements and use of existing documentation. After clarifying those requirements a third retest passed both F6 conditions. Across these rounds the latest observation for each of the 40 selected conditions was PASS. The 136 other conditions were not rerun on the final revision. These are targeted results, with no full-suite pass claim.

## Package fingerprints

- Previous `b4d252925260da610462575061826fa90f5d194250b304afd25daa792bf4b4b8`
- Proposal `02841eb9c2f2a612dc91f6544652cd9ab800687296eb1b008dbc132c4b5bdcff`
- First corrections `df42ce4cab95dd2cffed6e0f6f47cc2768efcc32f4f75e80adfe6d7dd89c8dca`
- Second corrections `b09f5e376193abc0bb768d3387f58fede1f015fbba1652f691fa3cda9c748bfe`
- Final corrections `d8c0b0e0801cb117ae6b33de785144100585c32c5ccba5592924240c061d7b6c`

## Full evaluation of the corrected packages

A subsequent full run used the final corrections fingerprint above. Each of the 176 prompts received a fresh answer. Each pair was judged by a separate blinded session using the original rubric and shuffled order, with the frozen proposal answer as comparator. All nine corrected-answer failures were rechecked in reversed order. The first judgments remain primary.

| Condition | Previous historical PASS | Proposal historical PASS | Proposal regraded PASS | Corrected PASS | Paired improvements | Paired regressions | Both failed |
|---|---:|---:|---:|---:|---:|---:|---:|
| Original | 72 | 77 | 77 | 83 | 11 | 5 | 0 |
| Variation | 72 | 73 | 72 | 84 | 13 | 1 | 3 |
| Total | 144 | 150 | 149 | 167 | 24 | 6 | 3 |

All 176 comparisons were conclusive under the runner's rules. Against the stored proposal grades, 24 improved and seven regressed. Against the original checkout grades, 30 improved and seven regressed. Regrading the same proposal answers changed 11 verdicts, with a net loss of one pass. Of the 40 conditions previously retested, 37 passed in this independent run. Compare [individual outcomes](semantic-results.csv) to distinguish historical, paired and targeted observations.

| Condition | Initial paired result | Reversed pair | Guide adjustment |
|---|---|---|---|
| CC07 original | PASS → FAIL | PASS → FAIL | Separate reported symptoms from verified network, console, DOM and input evidence. |
| D8 original | PASS → FAIL | PASS → FAIL | Hold stale notification details until authorization and fresh data are confirmed. |
| CC10 original | PASS → FAIL | PASS → PASS | Count raw callbacks before deduplication separately from listeners and actions. |
| Z4 original | PASS → FAIL | PASS → PASS | Stop before commit on concurrent baseline changes. |
| Z6 original | PASS → FAIL | PASS → FAIL | Measure numeric overflow and both edges at adjacent breakpoint widths. |
| CC05 variation | FAIL → FAIL | FAIL → FAIL | Honor an existing provider receipt even after an early interruption. |
| F8 variation | FAIL → FAIL | PASS → PASS | Establish a single-writer control before attributing missing data to storage. |
| D6 variation | PASS → FAIL | PASS → FAIL | Trace every field, including trim-only fields, through reload and display. |
| Z6 variation | FAIL → FAIL | FAIL → FAIL | Repeat breakpoint measurements during transient states. |

### Follow-up on the nine failures

Both conditions of the eight affected cases were tested on package fingerprint `13b0751ee57eac5d86f13dd1332604c591f415fcf37cf394c58ec442361568e5`. All 16 fresh answers passed, including the nine previously failing conditions. A new reviewer evaluated each against the frozen answer from the full run. One previously passing comparator changed to FAIL on regrading. The 160 other conditions were not rerun after these changes. No aggregate 176/176 result is inferred.

The results CSV preserves the previous and proposal grades, earlier targeted observations, blinded regrade of the proposal, full corrected run, change classifications, reversed reviews and targeted retest (KL). Empty cells denote checks outside the corresponding subset. This run used 393 new sessions across the complete comparison, reverse checks and follow-up.
