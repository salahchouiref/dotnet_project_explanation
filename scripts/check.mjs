// Checks that the explanations still match the code. The build stops when something is outdated.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lessons } from '../src/lessons/index.js';
import { explainFile } from '../src/data/explanations.js';
import { resolveBlock } from '../src/lib/snippet.js';

const site = join(import.meta.dirname, '..');
const files = JSON.parse(readFileSync(join(site, 'src/data/files.json'), 'utf8'));
const problems = [];
let blocks = 0;
let notes = 0;

for (const file of files) {
  if (!explainFile(file.path)) problems.push(`No explanation for ${file.path} (add it in src/data/explanations.js)`);
}

for (const lesson of lessons) {
  for (const block of lesson.blocks.filter(b => b.type === 'code' && b.file)) {
    blocks++;
    notes += block.notes?.length ?? 0;
    try {
      const { lines } = JSON.parse(readFileSync(join(site, 'public/code', `${block.file}.json`), 'utf8'));
      resolveBlock(lines, block);
    } catch (error) {
      problems.push(`${lesson.id}: ${block.file}: ${error.message}`);
    }
  }
}

const ids = new Set(lessons.map(lesson => lesson.id));
const links = JSON.stringify(lessons).matchAll(/\]\(#\/lesson\/([\w-]+)\)/g);
for (const [, id] of links) if (!ids.has(id)) problems.push(`Broken link to the lesson "${id}"`);

if (problems.length > 0) {
  console.error(`${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`OK: ${lessons.length} lessons, ${blocks} code blocks, ${notes} notes, ${files.length} files explained`);
