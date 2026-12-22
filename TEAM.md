# How the team works

| Who | Job | Can approve? |
| --- | --- | --- |
| **Claude** | Plans, designs and builds the first version | Not its own code |
| **Gemini** (Antigravity) | Attacks the plan, checks security, builds rivals in a duel | Not its own code |
| **Hassan** | Starts each turn, judges, merges | Yes, final say |

The two AIs cannot talk to each other directly. They argue through the files in `reviews/` and through Git branches. Hassan tells each one when it is their turn.

## The turns

1. **Plan.** Claude copies `reviews/TEMPLATE.md` to `reviews/part-NN.md` and writes the plan.
2. **Attack.** Gemini challenges the plan. No code yet.
3. **Agree.** Claude fixes the plan or defends it. Hassan approves it.
4. **Build.** Claude builds on `claude/part-NN`, with tests.
5. **Check.** Gemini runs the tests, reviews the code and completes the security checklist.
6. **Argue.** Claude answers each objection. Two rounds at most.
7. **Judge.** Hassan reads the verdict and merges, sends it back or calls a duel.

Only one AI works in the folder at a time. Commit before switching.

## Rules for arguing

An objection counts only if it comes with one of these:

- a failing test
- exact steps that cause the problem
- a link to current official documentation
- a line in this project's own rules that the code breaks

"I think" and "best practice says" are not evidence.

Sort each objection:

- **Blocker:** a security hole, wrong data or a broken hard rule. The code cannot be merged.
- **Major:** a real bug or needless complexity. Fix it, or Hassan accepts it in writing.
- **Minor:** style or naming. Optional.

If both agree quickly, Hassan can still ask: "What is the strongest case against this?"

## Duels: survival of the fittest

A duel means both AIs build the same thing and the better version wins. It costs about twice the time, so Hassan calls one only when:

- the two still disagree after two rounds, or
- the piece matters a lot and has more than one sensible design.

Good candidates are the attendance scraper, change detection and the sign-in page.

How it runs:

1. Agree on the tests first. Both versions face the same ones.
2. Claude builds on `claude/part-NN-duel` and Gemini on `gemini/part-NN-duel`, both from the same commit.
3. Neither looks at the other's branch until both are finished.
4. Each reviews the other's version.
5. Score them.

A version is **out** if it fails a test, has an open Blocker or breaks a hard rule. Score what is left:

| Question | Points |
| --- | --- |
| Is it simpler, with fewer parts and dependencies? | 0 to 5 |
| Can Hassan read it and explain it? | 0 to 5 |
| Does it fail with a clear message? | 0 to 5 |
| Is it easy to change when Qalam changes? | 0 to 5 |

Each AI scores only the other's version and gives a reason for each number. Hassan sets the final score. Highest total wins, and a tie goes to the version with fewer lines.

**One winner is merged.** Do not blend the two. If the loser had a better idea, add it later as its own small change. Record the result in `docs/decisions.md` and delete the losing branch.

## Before Hassan merges

- [ ] All tests pass, and the real output is in the review file
- [ ] The security checklist is complete
- [ ] No open Blocker
- [ ] Every Major is fixed or accepted in writing
- [ ] The part's "Done when" list is met
- [ ] Hassan can explain what the code does

Two AIs agreeing does not prove the code is right. They can share the same mistake, so the tests and Hassan's own check on real Qalam data decide.

## Messages to copy

Change `NN` to the part number.

**1. Claude, plan**

> Read AGENTS.md, TEAM.md and the file for Part NN. Write the plan in reviews/part-NN.md. Do not write code.

**2. Gemini, attack the plan**

> Read AGENTS.md, GEMINI.md, TEAM.md and reviews/part-NN.md. Attack the plan. Add your objections with evidence. Do not write code.

**3. Claude, answer and build**

> Read Gemini's objections in reviews/part-NN.md and answer each one. Stop for my approval. After I approve, build on claude/part-NN with tests.

**4. Gemini, check the code**

> Review the branch claude/part-NN. Run the tests, complete the security checklist and record your objections in reviews/part-NN.md. Do not edit the code.

**5. Claude, final reply**

> Fix or answer every open objection in reviews/part-NN.md. Rerun the tests and paste the output.

**6. Duel, sent to each one**

> We are having a duel on Part NN. Build your own version against the agreed tests on your duel branch. Do not look at the other branch.
