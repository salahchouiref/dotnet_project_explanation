// Small functions to write a lesson. A text accepts `code`, **bold** and [links](url).
export const h = title => ({ type: 'title', title });
export const p = text => ({ type: 'text', text });
export const list = (...items) => ({ type: 'list', items });
export const steps = (...items) => ({ type: 'steps', items });          // [title, text]
export const table = (head, ...rows) => ({ type: 'table', head, rows });
export const tip = text => ({ type: 'box', kind: 'tip', text });
export const warning = text => ({ type: 'box', kind: 'warning', text });
export const defense = text => ({ type: 'box', kind: 'defense', text }); // what to say to the jury
export const figure = (name, caption) => ({ type: 'figure', name, caption });
export const terminal = (code, title = 'PowerShell') => ({ type: 'plain', code, title });

/** A file of the Angular application, for code(). */
export const ui = file => `frontend/fraud-graph-ui/${file}`;

/** Real code of the project. options: start, end, title, notes. See src/lib/snippet.js. */
export const code = (file, options = {}) => ({
  type: 'code',
  file: file === 'docker-compose.yml' || file.startsWith('frontend/') ? file : `backend/${file}`,
  ...options
});
