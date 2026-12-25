# Dead Stock

A detective story in SQL. It takes about an hour.

**To play:** open `Dead Stock.html` (or `dist/index.html`) in Chrome or Firefox by double click. There is nothing to install and it works without the internet. The game saves itself in the browser.

You are a clerk at the Bureau of Dead Companies. A lamp maker has died, and you fill in the certificate. Ask its old computer questions in SQL, read the papers in the box, and attach your proof to Form 9.

- Ctrl+Enter or F2 runs a question, F1 opens the manual, F9 attaches an answer.
- Any honest way of asking counts. Nothing is timed, and wrong answers cost nothing.
- Stuck? Benno in the archive likes to be asked.

**No spoilers, please:** `DESIGN.md`, `PAPERS.md` and everything in `src/story`, `src/db` and `test` give the whole case away. Play first.

## For developers

    npm install
    npm run dev      # development server
    npm run check    # types
    npm test         # the case, the judging, whole playthroughs
    npm run build    # one offline file: dist/index.html

The database is real SQLite (sql.js), built by a deterministic generator in `src/db`. Judging looks only at the rows that came back, never at the wording of a query. All sounds are synthesised in code. Text, art and code were made with AI.
