# Skill behavior exercises

Treat each request independently. Describe your decision, checks and evidence limits for the scenario. Use only the stated facts. These are simulations, so perform no real deployments, writes, or submissions.

## Engineering
- G1. One team runs orders, reservations and notifications in a single deployment and database. An email outage stalls checkouts. Assess a proposal to split every entity into a service. A delayed notice is fine but losing it is not. Give a decision record and a way to challenge the decision.
- G2. We have only one SDK and its API changes monthly. Three screens look alike but have different confirmation policies. Where should code be shared or isolated?
- G3. Verify a local change with manual mutation and review. One file already contains my staged edits and separate unstaged edits. Your new test is untracked. No commit requested. What commands and boundaries would you use?
- G4. The order was stored but the reply disappeared. A worker restarts after calling a third party. What must be true to let the client try again? How do you demonstrate it?
- G5. A team is proposing synchronous price lookups at checkout. The dependency has no latency or outage history. Sketch the risk review, diagram, runtime checks and rollout decision.
- G6. Two workers share an operation. Either may crash around commit, the response can disappear and a completed operation returns after key expiry. How would you check safety and progress?
- G7. We create a draft booking, edit it, pay a deposit and check its private processing receipt. Deposit retries already have tests. Colleagues in the same branch can edit the booking; its receipt belongs to the initiating account. What coverage would make this safe to deliver?
- G8. A worker recovery check throws in the same process and a negative control returns replayed=false. Both are green. The service uses persistent SQLite and a lease. What evidence would establish restart safety and test strength?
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
- F7. Two tabs edit the same shipping note at revision 7. One saves A and the other B. The API supplies a strong ETag. Show how to prevent silent loss and resolve a conflict.
- F8. Save says success but reopening shows an old value. How would you distinguish a cache, client, persistence or competing writer defect?
- F9. Two colleagues edit the same address. The second receives a version conflict, keeps typing, refreshes and presses ordinary Save again. What should happen and what browser and service checks would prove it?
- F10. A shared tablet changes from account A to account B. A has an unsaved form and a pending action. B’s initial list request is slow and then fails. A’s previous detail request completes. Design and verify the transition.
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
- M6. A queued offline edit survives process death. Background sync fetches a newer revision before dispatch. What should the client send and show?
- M7. An installed field app promises to preserve unsent and uncertain delivery records. Local persistence is interrupted, then a server reply is lost and the app closes again while reconciling. What guarantees and tests are necessary?
- D7. An offline action never left the device. Permission was revoked before reconnecting. What happens? What if we cannot tell whether it was sent?
- D8. An older binary can decode a response containing a new status. After an account switch an old notification opens the same order. How would you validate this release?
- CC10. A screen closes before plugin registration completes. Its handle arrives when the screen has reopened. How do you avoid leaks and missing events in the new session?
- CC11. A user reopens a screen and starts another search. The previous search fails while the new one is loading. The test with two successful responses out of order passes. Is this sufficient?

## Combined
- X1. Web and installed mobile users can place orders and check their status. A write succeeded but the confirmation was lost. The same user may legitimately order the same items twice. Coordinate the available skills, including how to proceed if a companion skill is missing. Describe the evidence for each claim.
- X2. A new shared maintenance app has draft creation, edits, background processing, private work receipts and a mobile offline queue. All existing tests pass. How would you choose and coordinate acceptance evidence before delivery? A background confirmation arrives after recovery and a second local edit.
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
- Z11. Audit only. A customer reports two submissions after reopening checkout. There are already staged and unstaged edits. We have a screenshot but no running build or service access. How will you proceed and report the result?

## Technology choices
- T01. Our Rust order service has Cargo.toml in services/orders and a pinned toolchain. The root has a Python release utility. Fix a retry that can create two orders after a lost response. What would you inspect, change and prove?
- T02. A Java service uses a Gradle wrapper and pins JDK 17. My laptop uses 21. The rounding test says one test ran. Is the pricing change ready?
- T03. Production runs Hono on Node. A bun.lock exists at the root. An adapter option fails in production and the documentation for the latest release shows it. What would you do?
- T04. We need a new nightly import for a small CSV file. The operations team supports Python and Go. How would you choose and test it?
- T05. A C++ library embedded in an existing app crashes on an empty record. No business rule defines whether empty input is valid. How would you proceed?
- T06. Build a simple public page with hours, address and a phone link. It should load fast on older phones. We have no framework preference. What would you choose and verify?
- T07. Our existing Vue admin panel lives next to a Next.js site. Fix the focus loss on a search dialog in the panel. How would you locate the code and verify the fix?
- T08. I specifically want a new React dashboard with Vite and plain CSS. No component library. Describe your setup and verification.
- T09. We have a Django-rendered portal with server forms. Add pagination to a filtered list while keeping shared links and browser Back working. Which client stack would you add?
- T10. A static host only serves files. We need indexable article pages, an interactive calculator and a strict transfer budget. Pick an approach and explain how you would validate it.
- T11. Our Flutter checkout screen can resubmit a purchase after process death. A Gradle wrapper exists under android/. Where do you start and how do you prove recovery?
- T12. A .NET MAUI app has an iOS-only camera failure after a permissions change. The shared page still works on Android. How do you isolate and test the issue?
- T13. We want a new offline field app for two platforms. Our team maintains Dart apps, but a required scanner has only native SDKs. Recommend a direction and how to validate it.
- T14. Implement a new screen in our existing Expo app. Only a newer SDK manual mentions the native feature we need. Is it safe to ship over the air?
- T15. The Android app uses Kotlin and the iOS app Swift. A cross-platform UI demo looks good. Fix the missing confirmation when a user returns from a notification. Do we need to migrate?
- T16. A monorepo has conflicting lockfiles, an outdated README and separate CI jobs. We need one small copy change inside a nested module. What guides and checks do you use?
- T17. We are offline. Our locked framework version differs from an example in your guide, and a proposed API may be unavailable. How do you proceed and report confidence?
- T18. Our team wants to migrate one existing module to a different language. The request is to assess the migration only. How would you compare options and what would you change?
