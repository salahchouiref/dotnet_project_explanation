// Copies the real code of the project into the site, with its colours.
// Run it after each session: npm run sync
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHighlighter } from 'shiki';

const site = join(import.meta.dirname, '..');
const project = process.env.PROJECT_DIR ?? join(site, '..');
const output = join(site, 'public', 'code');

const LANGUAGES = {
  cs: 'csharp', json: 'json', yml: 'yaml', csproj: 'xml', slnx: 'xml',
  ts: 'typescript', cjs: 'javascript', html: 'html', css: 'css', scss: 'scss'
};
const SKIPPED = /\.Designer\.cs$|Snapshot\.cs$|package-lock\.json$|\.(png|ico|svg|md|woff2|txt)$|(^|\/)\.[^/]+$/;

// The site is public: a password is never copied
function hidePasswords(text) {
  return text
    .replace(/(NEO4J_AUTH: \w+\/)\S+/g, '$1********')
    .replace(/(POSTGRES_PASSWORD: )\S+/g, '$1********')
    .replace(/("Password": ")[^"]+/g, '$1********')
    .replace(/(Password=)[^;"]+/g, '$1********');
}

const themes = { light: 'github-light', dark: 'github-dark' };
const highlighter = await createHighlighter({
  themes: Object.values(themes),
  langs: [...new Set(Object.values(LANGUAGES)), 'cypher']
});

// Each pair of colours becomes one small CSS class
const colours = new Map();
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function highlight(text, lang) {
  const { tokens } = highlighter.codeToTokens(text, { lang, themes, defaultColor: false });
  return tokens.map(line => line.map(token => {
    const key = `${token.htmlStyle['--shiki-light']}|${token.htmlStyle['--shiki-dark']}`;
    if (!colours.has(key)) colours.set(key, `k${colours.size}`);
    return token.content.trim() ? `<i class="${colours.get(key)}">${escape(token.content)}</i>` : token.content;
  }).join(''));
}

// The Cypher queries are inside C# strings ("""): give them the colours of Cypher
function highlightCypher(lines, html) {
  let start = -1;
  lines.forEach((line, i) => {
    const marks = line.split('"""').length - 1;
    if (marks !== 1) return;
    if (start < 0) { start = i + 1; return; }
    const query = lines.slice(start, i);
    if (/\b(MATCH|MERGE|CALL|RETURN|UNWIND)\b/.test(query.join('\n'))) {
      highlight(query.join('\n'), 'cypher').forEach((row, j) => { html[start + j] = row; });
    }
    start = -1;
  });
}

const files = execFileSync('git', ['ls-files', '-c', '-o', '--exclude-standard', 'backend', 'frontend', 'docker-compose.yml'],
  { cwd: project, encoding: 'utf8' }).trim().split('\n')
  .filter(path => !SKIPPED.test(path) && LANGUAGES[path.split('.').pop()]);

rmSync(output, { recursive: true, force: true });
const index = files.map(path => {
  const text = hidePasswords(readFileSync(join(project, path), 'utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n').trimEnd());
  const lang = LANGUAGES[path.split('.').pop()];
  const lines = text.split('\n');
  const html = highlight(text, lang);
  if (lang === 'csharp') highlightCypher(lines, html);

  const target = join(output, `${path}.json`);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify({ lines, html }));
  return { path, lines: lines.length };
});

writeFileSync(join(site, 'src/data/files.json'), JSON.stringify(index, null, 1) + '\n');
writeFileSync(join(site, 'src/data/code-colours.css'), [...colours].map(([key, name]) => {
  const [light, dark] = key.split('|');
  return `.${name}{color:${light}}[data-theme=dark] .${name}{color:${dark}}`;
}).join('\n') + '\n');
console.log(`${index.length} files copied, ${index.reduce((sum, file) => sum + file.lines, 0)} lines`);

// The list of endpoints comes from Swagger, when the API is running
try {
  const response = await fetch(process.env.SWAGGER_URL ?? 'http://localhost:5080/swagger/v1/swagger.json', { signal: AbortSignal.timeout(3000) });
  const swagger = await response.json();
  const nameOf = schema => schema?.$ref?.split('/').pop()
    ?? (schema?.type === 'array' ? `List<${nameOf(schema.items)}>` : schema?.type ?? '');
  const endpoints = Object.entries(swagger.paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, operation]) => ({
      method: method.toUpperCase(), path, group: operation.tags[0],
      summary: operation.summary ?? '', remarks: operation.description ?? '',
      body: nameOf(Object.values(operation.requestBody?.content ?? {})[0]?.schema),
      parameters: (operation.parameters ?? []).map(p => ({ name: p.name, in: p.in, text: p.description ?? '', default: p.schema?.default })),
      responses: Object.entries(operation.responses).map(([code, r]) => ({
        code, text: r.description, type: nameOf(Object.values(r.content ?? {})[0]?.schema)
      }))
    })));
  writeFileSync(join(site, 'src/data/api.json'), JSON.stringify(endpoints, null, 1) + '\n');
  console.log(`${endpoints.length} endpoints copied from Swagger`);
} catch {
  console.log('The API is not running: the list of endpoints was not changed');
}
