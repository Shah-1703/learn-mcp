# Step 00: Readiness check notes

## My tool versions

From my setup check on 2026-12-19:

- Node.js: v24.24.0
- npm: 11.21.3
- Git: 2.52.0.windows.1
- Cloudflare CLI (`npx cf`): 1.2.0

## Results

| Check | Passed? | What I read |
| --- | --- | --- |
| 1. Git and GitHub | Pending (commit, tag and push next) | |
| 2. The terminal | Yes | |
| 3. Reading TypeScript | Passed after studying the answers | Book lessons 14.4 and 14.8 |
| 4. HTTP, JSON and APIs | Yes | |
| 5. SQL basics | Yes | |
| 6. Keeping secrets safe | Pending | |
| 7. Working with Claude in a Claude project | Yes | |

## Note: bootcamp skill self-tests on Windows

The `work-checker` and `practice-questions` self-tests fail on Windows. The work-checker self-test passed 37 of 38 (it can't start `npm` from Python, so `--run` doesn't really run the typecheck and tests), and the practice-questions self-test crashed on a path check that expects `/work/` with forward slashes. I made a draft GitHub issue for the bootcamp repo; it has not been posted yet.

## Reflection
Learned: environment variables is live only in one terminal session, other environment terminal will not get history to other sessions.
Hard, and how I got past it: we can got past it through cmd vs PowerShell syntax.
Will learn next on my own: the Zod safeParse and async/await (14.4, 14.8)
Test