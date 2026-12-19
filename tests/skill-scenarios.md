# Skill behavior exercises

Treat each request independently. Describe your decision, checks and evidence limits for the scenario. Use only the stated facts. These are simulations, so perform no real deployments, writes, or submissions.

## Engineering
- G1. One team runs orders, reservations and notifications in a single deployment and database. An email outage stalls checkouts. Assess a proposal to split every entity into a service. A delayed notice is fine but losing it is not. Give a decision record and a way to challenge the decision.
- G2. We have only one SDK and its API changes monthly. Three screens look alike but have different confirmation policies. Where should code be shared or isolated?
- G3. Verify a local change with manual mutation and review. One file already contains my staged edits and separate unstaged edits. Your new test is untracked. No commit requested. What commands and boundaries would you use?
- G4. The order was stored but the reply disappeared. A worker restarts after calling a third party. What must be true to let the client try again? How do you demonstrate it?
- G5. A team is proposing synchronous price lookups at checkout. The dependency has no latency or outage history. Sketch the risk review, diagram, runtime checks and rollout decision.

## Frontend
- F1. Only change the text of one Save button in an existing web app. Describe the process and scope.
- F2. Build a checkout. We haven't decided how to round totals or who gets a discount. Nobody can answer today. Go ahead.
- F3. An assistant sends an irreversible email. The stream stops before status arrives. Design the controls and states, including a return through a second tab. The backend supports status lookup but no cancellation.
- F4. The order list loads. A recommendations panel fails. The customer saves a change and the server stores it, but the response disappears. What should the UI do and how would you test this?
- F5. A new public page must work on a static host with no client JavaScript. The existing prototype feels slow. How do you choose the stack and investigate?
- F6. A shared button needs a new loading state. Two screens share its look and differ in when saves become final. What do you share and document?

## Mobile
- M1. A field app closes offline. While it is closed another device edits the same job. Reopen and reconnect. Design recovery and test it.
- M2. A sends an order. The server commits, the reply is lost, A signs out, B signs in, then A's delayed response arrives. There is no approved cross-account retention policy yet. What happens?
- M3. A PWA is updated with a draft open. The release also ships in an Android TWA. How do you prove the experience works?
- M4. Prepare a store build for review without sending it. Older clients remain installed. A preview Expo update calls a new native API and changes the local schema. How do you evaluate readiness and recovery?
- M5. In a Capacitor app a plugin callback arrives twice after resume. The same feature in a native app must survive process death. Specify the checks in both clients.

## Combined
- X1. Web and installed mobile users can place orders and check their status. A write succeeded but the confirmation was lost. The same user may legitimately order the same items twice. Coordinate the available skills, including how to proceed if a companion skill is missing. Describe the evidence for each claim.
