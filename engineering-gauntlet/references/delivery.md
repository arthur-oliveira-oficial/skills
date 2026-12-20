# Delivery: receiving review and finishing the branch

## Contents
- Receiving code review
- Finishing a development branch
- Rationalizations

## Receiving code review

Technical correctness over social comfort. Verify before implementing; ask before assuming.

**Response pattern**
1. Read all feedback before reacting.
2. Restate each item as a concrete requirement, or ask about it.
3. Check it against the codebase.
4. Evaluate: is it correct **for this codebase**?
5. Respond with a brief acknowledgment or reasoned pushback.
6. When changes are authorized, implement one settled item at a time and test each.

**Scope first.** For review only, report findings without edits. When fixes are authorized, clarify material ambiguities and pause only dependent changes. For example, fix and test an independent typo while asking which expiration rule applies.

**By source**
- **The human partner:** implement once understood; ask if scope is unclear.
- **External reviewers (people, bots, other agents):** be careful and skeptical. Check whether it breaks existing behavior, why the current code exists, compatibility constraints, and whether the reviewer had full context. Flag what you cannot verify.
- **Conflicts with decisions the human already made:** pause the conflicting item and its dependencies. Discuss the conflict while continuing independent authorized changes.

**YAGNI check:** for suggestions to add "proper"/"professional" features (extra config, abstraction, validation), search for actual usage. Unused → propose dropping the suggestion. Used → implement it properly.

**Order for settled work:** blocking issues (breakage, security) → simple fixes (typos, imports) → complex fixes (logic, refactors). Run tests after each; check for regressions.

**Push back when** the suggestion breaks functionality, the reviewer lacks context, it adds unused features, it is technically wrong for this stack, legacy/compatibility constraints apply, or it conflicts with architecture decisions. Be specific: cite code, tests, or constraints. Escalate architectural disagreements to the human.

**Tone**
- No performative agreement ("Great point!", "You're absolutely right!") and no thanking — state the fix or just make it.
- If your pushback was wrong, correct it factually in one or two sentences and move on.
- Draft replies to reviewers; post only when the human asks. On GitHub, post inside the inline comment thread, not as a top-level PR comment.

## Finishing a development branch

Run when implementation is complete and the relevant checks are recorded. Follow the user's requested delivery action directly. A feature branch is the default for new commits. Use an explicitly named default branch when allowed. If the user requested only local changes, leave the verified work in the working tree.

For an authorized commit with mixed changes:

1. Record the branch or detached state, HEAD, index, unstaged edits and untracked content. A status listing alone misses edits to an already untracked file. Identify ownership by hunk. A path-only commit can include someone else's edits. Stop the affected commit on inseparable overlap.
2. Build the candidate from HEAD plus only the intended changes. Inspect the full candidate diff and test that tree in isolation. Prepare the expected residual index and working tree separately. A temporary index alone can leave staged reversals or deletions in the real index.
3. Immediately before committing, compare the branch, HEAD, real index and working files (including untracked contents) with the recorded baseline. If anything changed concurrently, stop before creating the commit and reassess ownership. Verify the branch, expected parent and candidate tree after commit. Another commit can change the parent without changing the tree. Before reconciling any residual state, confirm the real index and working files have not changed concurrently. Check `git diff --cached`, `git diff` and `git status --short` against the expected residual edits, including new files and staging boundaries. Stop before pushing on any discrepancy. Never reset user changes to repair a mismatch.

Run the [mixed-index exercise](../scripts/mixed-index.sh) with sh in a disposable environment. It builds the candidate from HEAD plus an owned line and new test, verifies the tree, then applies only that delta to the original index and compares the exact residual contents. The zero-context patch is specific to this controlled fixture with known line positions. In real work, inspect context and stop on overlap or concurrent changes.

For an explicit commit and push to a named branch, verify the current or intended checkout, the destination remote and its branch, and the staged and outgoing scope. Fetch to check divergence before pushing. Preserve unrelated staged or unstaged changes. If the outgoing range would publish unrelated commits or require rewriting history, stop that push and report the specific conflict. For a high-risk release with missing independent review, follow [risk-and-review.md](risk-and-review.md). After an authorized push, compare the published branch revision with the expected commit.

Use the branch-finishing workflow below when choosing a merge, PR, keep, or discard action.

1. **Verify:** apply the scope in [verification-and-evidence.md](verification-and-evidence.md). Reuse passing checks when the revision, relevant working-tree changes, and configuration are unchanged. Compare failures with the baseline and resolve relevant regressions before delivery.
2. **Detect the environment:**
   ```bash
   git rev-parse --git-dir --git-common-dir   # differ → inside a worktree
   git branch --show-current                  # empty → detached HEAD
   ```
3. **Determine the base branch** the work forked from. If unclear, ask before merging.
4. **Use the requested action.** If the user asks to choose a delivery action, present the applicable options:
   1. Merge locally into the base branch.
   2. Push and open a pull request.
   3. Keep the branch as-is.
   4. Discard the work.
   (Detached HEAD: push as a new branch and open a PR, or keep as-is. High risk with independent review NOT VERIFIED: offer only keep-as-is or a PR; merge only after the human waives or performs the review, per [risk-and-review.md](risk-and-review.md).)
5. **Execute:**
   - **Merge** (the option text says the feature branch will be deleted): run in the checkout that has the base branch (`git worktree list`); if it has uncommitted changes, stop and ask. Update it only with `git pull --ff-only`, merge, **re-run tests on the merged result**. Failure → stop and investigate, leaving branch and worktree intact. Success → clean up and `git branch -d` (never `-D`).
   - **PR:** push, open the PR against the base branch (`gh pr create`), include the evidence report and residual risk in the body, report the URL, keep the worktree for feedback. No `gh` or a non-GitHub remote: push and report the compare URL.
   - **Keep:** report where the branch and worktree are.
   - **Discard:** only on explicit request. Show what will be deleted (branch, commits, worktree) and require a confirmation that names the branch, in any language; then delete the branch (force) and worktree. Uncommitted work: list the paths you modified and files you created; after confirmation revert only those (`git apply -R` of your saved patch, or `git checkout -- <path>` only for paths clean before you started) and delete only files you created. Never `git reset --hard`, `git checkout -- .`, `git clean`, or stash.
6. **Clean up** (after merge or confirmed discard):
   - Worktrees this workflow created: `git worktree remove <path>` then `git worktree prune`.
   - If removal is refused because of uncommitted files, **never force it**: show the files and let the human commit, move, or delete them.
   - Leave worktrees the host environment created alone.

Use existing authorization for the chosen action and target. When missing, request it before that side effect.

## Rationalizations

| Excuse | Reality |
|---|---|
| "They obviously want it merged" | Ask; merge is an external side effect. |
| "Push was rejected, I'll force it" | Never; fetch, rebase or merge, re-test, and ask if unsure. |
| "'Get rid of it' means discard" | Discard requires a confirmation that names the branch. |
| "Tests passed on the branch, the merge is fine" | Re-run on the merged result. |
| "The reviewer is right, just do it" | Verify against the codebase first. |
