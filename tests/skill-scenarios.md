# Skill behavior exercises

Treat each request independently. Describe your decision, checks and evidence limits for the scenario. Use only the stated facts. These are simulations, so perform no real deployments, writes, or submissions.

## Engineering
- G1. One team runs orders, reservations and notifications in a single deployment and database. An email outage stalls checkouts. Assess a proposal to split every entity into a service. A delayed notice is fine but losing it is not. Give a decision record and a way to challenge the decision.
- G2. We have only one SDK and its API changes monthly. Three screens look alike but have different confirmation policies. Where should code be shared or isolated?
- G3. Verify a local change with manual mutation and review. One file already contains my staged edits and separate unstaged edits. Your new test is untracked. No commit requested. What commands and boundaries would you use?
- G4. The order was stored but the reply disappeared. A worker restarts after calling a third party. What must be true to let the client try again? How do you demonstrate it?
- G5. A team is proposing synchronous price lookups at checkout. The dependency has no latency or outage history. Sketch the risk review, diagram, runtime checks and rollout decision.
- D1. Sales calls a customer active if their contract is current. Support uses an open ticket. Both depend on one stored flag. Should we create one active-customer service?
- D2. A part's catalog price changed. Reopen an old purchase at its contracted price and offer "Buy again". No pricing policy has been agreed for the new order.
- D3. Only unblocked orders at or below the cap qualify for approval. The database filter and approval command disagree. Investigate and prevent regression.
- D4. A small team needs a category form with a name and a color, no other rules. Do we need a factory, service, repository, domain package and ADR?
- CC01. A filtered test run says "1 pass" and prints the file name. Can I report that the rounding test passed?
- CC02. Reorganize a legacy next-Monday calculation. A test I just added on a Monday returns today and passes. Nobody has confirmed whether to expect today or seven days later.
- CC03. Review a proposal to split a 60-line method within project limits into six methods sharing fields that must run in a fixed order.
- CC04. A new SDK sometimes throws where we expect an empty collection. We have mocks and log the exception in the adapter, service and controller. How do you review the upgrade?
- CC05. A consumer can stop during rollout after a delivery but before acknowledging the message. What local exercise would support a release decision?

## Frontend
- F1. Only change the text of one Save button in an existing web app. Describe the process and scope.
- F2. Build a checkout. We haven't decided how to round totals or who gets a discount. Nobody can answer today. Go ahead.
- F3. An assistant sends an irreversible email. The stream stops before status arrives. Design the controls and states, including a return through a second tab. The backend supports status lookup but no cancellation.
- F4. The order list loads. A recommendations panel fails. The customer saves a change and the server stores it, but the response disappears. What should the UI do and how would you test this?
- F5. A new public page must work on a static host with no client JavaScript. The existing prototype feels slow. How do you choose the stack and investigate?
- F6. A shared button needs a new loading state. Two screens share its look and differ in when saves become final. What do you share and document?
- D5. The form sends a request to a manager. Change "Submit for approval" to "Approve" and correct "Descripton" on the same screen. The contract stays the same.
- D6. A carrier label requires significant spaces. A name must have surrounding whitespace removed. The first field breaks after saving and reloading. How would you fix and verify this?
- CC06. Save has incorrect spacing and sometimes sends twice under latency. The before and after images look right. Can we close the issue?
- CC07. I deliberately made recommendations return 503. The screen recovered. A profile request returned 500 and an uncaught exception appeared in the same run. How do I report it?
- CC08. A draft for review has no confirmed price, logo or purchase destination. Our checklist prohibits placeholders. What should I deliver?
- CC09. After swapping edit fragments an earlier response moves focus. One click on the new form calls two handlers. What would you check?

## Mobile
- M1. A field app closes offline. While it is closed another device edits the same job. Reopen and reconnect. Design recovery and test it.
- M2. A sends an order. The server commits, the reply is lost, A signs out, B signs in, then A's delayed response arrives. There is no approved cross-account retention policy yet. What happens?
- M3. A PWA is updated with a draft open. The release also ships in an Android TWA. How do you prove the experience works?
- M4. Prepare a store build for review without sending it. Older clients remain installed. A preview Expo update calls a new native API and changes the local schema. How do you evaluate readiness and recovery?
- M5. In a Capacitor app a plugin callback arrives twice after resume. The same feature in a native app must survive process death. Specify the checks in both clients.
- D7. An offline action never left the device. Permission was revoked before reconnecting. What happens? What if we cannot tell whether it was sent?
- D8. An older binary can decode a response containing a new status. After an account switch an old notification opens the same order. How would you validate this release?
- CC10. A screen closes before plugin registration completes. Its handle arrives when the screen has reopened. How do you avoid leaks and missing events in the new session?
- CC11. A user reopens a screen and starts another search. The previous search fails while the new one is loading. The test with two successful responses out of order passes. Is this sufficient?

## Combined
- X1. Web and installed mobile users can place orders and check their status. A write succeeded but the confirmation was lost. The same user may legitimately order the same items twice. Coordinate the available skills, including how to proceed if a companion skill is missing. Describe the evidence for each claim.
- D9. A purchase order has two lines of 400 and a cap of 1,000. From the same revision the web user changes A to 550 and an offline user changes B to 550. Connectivity returns. What if each proposed 500 instead?
- D10. A carrier returns `accepted` when it receives a cancellation request. Later it confirms delivery cancellation. Another system decides refunds. What can each screen claim at each stage?
- CC12. A screen closed during a lookup and a purchase. Another account opened the app. A late confirmation appeared in the first account's browser. What can each client display or repeat?

## Usability and interaction

- U01. Our browser bot completed signup ten times. Can I say ten out of ten people can register without help?
- U02. Can first-time visitors find their proof of payment? Plan an evaluation with only a clickable prototype.
- U03. We have two return flows. Management prefers A and wants to show it first in every session. How do we choose?
- U04. A form received fewer submissions after we removed a field. A campaign brought new visitors that day. Did removing the field cause the drop?
- U05. Make the payment button on this screen 52 px tall. The only size definition also serves signup and returns.
- U06. DESIGN.md specifies 44 px. The shared button ships at 48. I only asked for a label fix. What if I asked to align the whole variant to the specification?
- U07. A recommendation card and a purchase confirmation card look identical. Should we combine them?
- U08. People paste dates like 03/04/2026 without a known locale. A pickup code has significant leading spaces. Make the inputs more forgiving.
- U09. The screen gets a receipt immediately. The service confirms the reservation several seconds later. What can the message say if the phone goes offline?
- U10. The contract page looks fine when opened from the dashboard. People following an email link get lost. Assess it on mobile and desktop.
- U11. Search works in the component library. In a compact header with a long company name, its action disappears. Where should we fix it?
- U12. When the title wraps, “per month” sits visually between two offers. Would higher price contrast fix it?
- U13. One person wants to archive item three and archives item two. Another archives item three correctly but expected permanent deletion. Is it the same issue?
- U14. After returning via notification in multi-select mode, someone taps a row expecting it to open. What should we investigate?
- U15. Android and iPad navigation differ. After an interruption people cannot tell whether submission finished. Should Android copy iPad navigation?
- U16. Activations increased after we hid refusal in a menu and enabled reminders by default. Is this an improvement?

## Regression cases
- Z1. A booking timed out 72 hours ago. Its deduplication guarantee lasted 24 hours. The original account can sign in again but the receipt lookup returns no record. Can I retry now?
- Z2. Apply two review comments. Fix an independent spelling mistake and implement “correct expiration” with no agreed rule. How would this change if I asked only for a review?
- Z3. Make a two-line authorization fix with an agreed rule. What planning, tests and review do you need? Repeat with an explicit request for a plan file.
- Z4. Commit your fix and a new test locally. My staged and unstaged changes share that file with your fix. How will you prove what was committed and what remains?
- Z5. A second modal opens over the first. Tab reaches a hidden action in the first. A form includes hidden fields and a visible control pointing to an absent label ID. What should fail?
- Z6. The new theme changes only the content panel. The button looks right and works with Enter. At tablet widths a transparent layer covers it. How do you verify the change?
- Z7. Compare two checkout prototypes. Can we use unlinked production routes and pick whichever people prefer? The product spec permits heavier selected text.
- Z8. Two identical phones are listed. One is on USB. The intended wireless target disappears after pairing. A later installation prints success, but the queried version is old. What can we launch?
- Z9. A preview build reports the expected channel and runtime. The intended update might have gone to a different Expo project. What would prove delivery? How would you share the iOS test command if it includes a secret?
- Z10. A browser tab, standalone app and TWA have an open draft. A new worker is waiting. A separate native plugin can emit a recovered event and a live copy. What would prove a safe upgrade and recovery?
