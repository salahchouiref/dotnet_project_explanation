# FraudGraph explained

Online: https://salahchouiref.github.io/dotnet_project_explanation/

A website to revise the FraudGraph project (.NET 11, Neo4j, PostgreSQL, ML.NET): each step, each file and each choice, with the real code.

- **Lessons**: the code of the project with numbered explanations, small interactive figures, and questions at the end.
- **All the code**: every file, with a short explanation and the lesson that uses it.
- **The API**: the endpoints, copied from Swagger.
- **Review questions**: cards to prepare the defense. The progress is saved in the browser.

## Start

Node.js 22 or newer is needed.

```powershell
npm install
npm start
```

`npm run dev` (reload at each change) does not work when a folder of the path has a `#` in its name, such as `c#`. `npm start` always works.

## Update after a session of the project

This folder must be inside the FraudGraph project.

1. `npm run sync` copies the new code. To update the endpoints too, start the API before.
2. `npm run check` lists what is outdated: an explanation that no longer matches the code, or a new file without explanation.
3. Correct the lessons, and add a lesson for the new session.
4. `npm start`, look at the result, commit and push.
5. `npm run deploy` updates the online site (branch `gh-pages`).

The build runs the check, so the site cannot show an outdated explanation of a line that has disappeared.

## Where things are

| Folder | Content |
|---|---|
| `src/lessons/` | The lessons. `blocks.js` explains how to write one, `index.js` gives the order |
| `src/data/explanations.js` | One sentence for each file |
| `src/data/figures.js` | The content of the figures |
| `src/components/`, `src/pages/` | The React code |
| `public/code/`, `src/data/files.json`, `api.json`, `code-colours.css` | Written by `npm run sync`: do not change them by hand |

The passwords of the local databases are hidden by the sync.
