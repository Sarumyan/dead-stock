# Working together
Read `DESIGN.md` first, all of it. Then your files. Text comes from `src/story/` and `PAPERS.md`: use it exactly; propose changes in your report instead of rewriting.

| Owner | Folder |
|---|---|
| Records | `src/db/`, `test/db*.test.ts`, `test/story*.test.ts` |
| Papers | `src/papers/`, `demo/papers*` |
| Computer | `src/computer/`, `demo/computer*` |
| Room | `src/room/`, `src/main.tsx`, `src/styles/`, `index.html`, `demo/room*` |
| Sound | `src/audio/`, `demo/sound*` |
| Lead | everything else (`src/state.ts`, `src/story/`, `src/types.ts`, contracts) |

- Stay in your folder. If a contract does not work for you, message the lead (`main`), do not work around it.
- Every module must run in one offline HTML file opened from disk (`file://`). No network at run time. Fonts only from the installed `@fontsource/*` packages, latin subset, import only the weights you use.
- Do not install packages. The disk is nearly full (about 8 GB): no large files, no browser downloads. Playwright's Chromium is already in `~/.cache/ms-playwright`; if versions differ, use `executablePath: '/usr/bin/google-chrome'`.
- Screenshots go to `shots/` (ignored by git). LOOK at them, judge them as a strict art director, and fix what you see. At least three rounds.
- Use your own dev port: records 5201, papers 5202, computer 5203, room 5204, sound 5205. Stop your servers when done; stop only what you started, by its process id.
- Commit only your own paths: `git add <paths> && git commit -m "..." -- <paths>`. If the index is locked, wait and retry. Never reset, stash, rebase or touch other people's changes.
- `npx tsc --noEmit` must be clean for your files.
- Accessible: real buttons, visible focus, labels for screen readers, reduced motion respected, text contrast AA.
- Spoilers are fine inside this folder. Nothing leaves this computer.
