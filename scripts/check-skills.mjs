#!/usr/bin/env node
// Validates every skill folder (a directory with a SKILL.md) under the repo root, or under the path given as the first argument.
// Usage: node scripts/check-skills.mjs [root]   — exit 0 when clean, 1 when any problem is found.
// Checks: frontmatter (name, description, limits), SKILL.md length, relative links (exist, stay inside the skill),
// direct reference links, local sections, a Contents section in long references and a LICENSE per skill.
import { lstatSync, readFileSync, readdirSync, readlinkSync, realpathSync, statSync } from 'node:fs';
import { basename, join, resolve, dirname, relative, sep, isAbsolute } from 'node:path';
import { markdown } from './markdown-lines.mjs';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[2] ?? fileURLToPath(new URL('../', import.meta.url)));
const SKILL_LINE_LIMIT = 500; // Anthropic skill-authoring guidance: keep SKILL.md under 500 lines.
const CONTENTS_THRESHOLD = 100; // References over 100 lines start with a table of contents.
const DESCRIPTION_LIMIT = 1024;
const SKIP = new Set(['.git', 'node_modules']);

const normalise = (t) => t.replace(/^﻿/, '').replace(/\r\n?/g, '\n');

// An installation can link the entire package. Check its contents against
// that physical root before reading any Markdown, including SKILL.md.
function inventory(dir, problems) {
  const base = realpathSync.native(dir);
  const ancestors = new Set([base]);
  const paths = new Set();
  const files = new Set();
  function visit(parent) {
    for (const entry of readdirSync(parent, { withFileTypes: true })) {
      if (SKIP.has(entry.name)) continue;
      const path = join(parent, entry.name);
      const actual = realpathSync.native(path);
      const label = relative(root, path);
      if (actual !== base && !actual.startsWith(base + sep)) {
        problems.push(`${label}: link leaves the skill`);
        continue;
      }
      if (entry.isSymbolicLink()) {
        const target = readlinkSync(path);
        const destination = resolve(dirname(path), target);
        const outside = destination !== dir && !destination.startsWith(dir + sep);
        const excluded = relative(base, actual).split(sep).some(part => SKIP.has(part));
        if (isAbsolute(target) || outside || excluded) {
          problems.push(`${label}: link cannot move with the skill`);
          continue;
        }
      }
      const type = entry.isSymbolicLink() ? statSync(path) : entry;
      paths.add(path);
      if (type.isFile()) files.add(path);
      else if (!type.isDirectory()) problems.push(`${label}: unsupported file type`);
      else if (ancestors.has(actual)) problems.push(`${label}: directory cycle`);
      else {
        ancestors.add(actual);
        visit(path);
        ancestors.delete(actual);
      }
    }
  }
  visit(dir);
  return { files, paths };
}

// The required fields use the single-line subset documented in README.md.
function scalar(raw) {
  if (raw.startsWith('"')) {
    const quoted = raw.match(/^("(?:[^"\\]|\\.)*")(?:\s+#.*)?$/);
    if (!quoted) return { error: 'invalid' };
    try {
      return { value: JSON.parse(quoted[1]) };
    } catch (error) {
      if (error instanceof SyntaxError) return { error: 'invalid' };
      throw error;
    }
  }
  if (raw.startsWith("'")) {
    const quoted = raw.match(/^'((?:[^']|'')*)'(?:\s+#.*)?$/);
    return quoted ? { value: quoted[1].replaceAll("''", "'") } : { error: 'invalid' };
  }
  const value = raw.replace(/(?:^|\s)#.*$/, '').trim();
  if (/^[|>{}\[\]!*&@%,`]|^[-?](?:\s|$)|:(?:\s|$)/.test(value)) return { error: 'unsupported' };
  // Quote ambiguous values so a YAML reader also sees a string.
  if (/^(?:~|null|true|false|yes|no|on|off|[-+]?(?:\d+\.?\d*|\.\d+))$/i.test(value)) {
    return { error: 'unsupported' };
  }
  return { value };
}

function frontmatter(text, file, problems) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) {
    problems.push(file + ': missing or malformed frontmatter');
    return { body: text };
  }
  const fields = {};
  let key;
  for (const line of m[1].split('\n')) {
    if (/^\s*(#|$)/.test(line)) continue;
    if (/^\s/.test(line)) {
      if (key) problems.push(file + ': unsupported ' + key + ' continuation');
      key = undefined;
      continue;
    }
    const match = line.match(/^([A-Za-z0-9_-]+):(?:\s+(.*))?$/);
    if (!match) problems.push(file + ': unsupported frontmatter key or separator');
    key = match?.[1];
    if (key !== 'name' && key !== 'description') {
      key = undefined;
      continue;
    }
    if (Object.hasOwn(fields, key)) {
      problems.push(file + ': duplicate ' + key);
      continue;
    }
    const { value, error } = scalar((match[2] ?? '').trim());
    fields[key] = value;
    if (error) problems.push(file + ': ' + error + ' ' + key);
  }
  for (const required of ['name', 'description']) {
    if (!Object.hasOwn(fields, required) || fields[required]?.trim() === '') {
      problems.push(file + ': missing ' + required);
    }
  }
  return { ...fields, body: text.slice(m[0].length) };
}

function checkSkill(dir) {
  const problems = [];
  const folder = relative(root, dir) || '.';
  const skillMd = join(dir, 'SKILL.md');
  const { files: entries, paths } = inventory(dir, problems);
  if (!entries.has(join(dir, 'LICENSE'))) problems.push(`${folder}: missing LICENSE`);
  if (!entries.has(skillMd)) return [...problems, `${folder}: missing SKILL.md file`];
  const text = normalise(readFileSync(skillMd, 'utf8'));
  const { name, description: desc = '', body } = frontmatter(text, folder + '/SKILL.md', problems);
  if (name?.trim()) {
    const base = basename(dir);
    if (name !== base) problems.push(folder + '/SKILL.md: name "' + name + '" does not match folder "' + base + '"');
    if (!/^[a-z0-9-]{1,64}$/.test(name)) problems.push(folder + '/SKILL.md: name must be 1-64 chars of a-z, 0-9, -');
    if (/anthropic|claude/.test(name)) problems.push(folder + '/SKILL.md: name must not contain "anthropic" or "claude"');
  }
  if (desc.length > DESCRIPTION_LIMIT) problems.push(`${folder}/SKILL.md: description is ${desc.length} chars (limit ${DESCRIPTION_LIMIT})`);
  if (/[<>]/.test(desc)) problems.push(`${folder}/SKILL.md: description must not contain < or >`);
  const lines = text.replace(/\n$/, '').split('\n').length;
  if (lines >= SKILL_LINE_LIMIT) problems.push(`${folder}/SKILL.md: ${lines} lines (keep under ${SKILL_LINE_LIMIT})`);
  const files = [...entries].filter((f) => f.endsWith('.md'));
  const docs = new Map(files.map(file => {
    const content = file === skillMd ? body : normalise(readFileSync(file, 'utf8'));
    return [file, markdown(content)];
  }));
  const direct = new Set();
  const reachable = new Set([skillMd]);
  const queue = [skillMd];
  while (queue.length) {
    const file = queue.shift();
    const doc = docs.get(file);
    const rel = relative(root, file);
    if (doc.numberedStep) problems.push(`${rel}: use a section link instead of a SKILL.md step number`);
    for (const { label, target } of doc.links) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
      let path, anchor;
      try {
        const fragment = target.indexOf('#');
        path = decodeURIComponent(fragment < 0 ? target : target.slice(0, fragment));
        anchor = fragment < 0 ? '' : decodeURIComponent(target.slice(fragment + 1));
      } catch {
        problems.push(`${rel}: malformed link: ${target}`);
        continue;
      }
      const abs = path ? resolve(dirname(file), path) : file;
      if (!abs.startsWith(resolve(dir) + sep)) problems.push(`${rel}: link leaves the skill: ${target}`);
      else if (!paths.has(abs)) problems.push(`${rel}: broken link: ${target}`);
      else if (docs.has(abs)) {
        if (file === skillMd) direct.add(abs);
        if (/^[\w.-]+\.md$/.test(label) && label !== basename(abs)) {
          problems.push(`${rel}: wrong route for ${label}: ${target}`);
        }
        if (anchor && !docs.get(abs).anchors.has(anchor)) problems.push(`${rel}: broken anchor: ${target}`);
        if (!reachable.has(abs)) { reachable.add(abs); queue.push(abs); }
      }
    }
  }
  for (const f of files) {
    const rel = relative(root, f);
    if (!reachable.has(f)) problems.push(`${rel}: not linked from SKILL.md or any linked reference`);
    else if (f.startsWith(join(dir, 'references') + sep) && !direct.has(f)) {
      problems.push(`${folder}/SKILL.md: missing direct link: ${relative(dir, f)}`);
    }
    if (f === skillMd) continue;
    const { lineCount, hasContents } = docs.get(f);
    if (lineCount > CONTENTS_THRESHOLD && !hasContents) problems.push(`${rel}: over ${CONTENTS_THRESHOLD} lines without a "## Contents" section`);
  }
  return problems;
}

const problems = [];
let count = 0;
for (const name of readdirSync(root)) {
  if (SKIP.has(name)) continue;
  const dir = join(root, name);
  try {
    if (!statSync(dir).isDirectory() || !lstatSync(join(dir, 'SKILL.md'), { throwIfNoEntry: false })) continue;
    count++;
    problems.push(...checkSkill(dir));
  } catch (error) {
    if (!error.code || !error.path) throw error;
    problems.push(`${relative(root, error.path)}: ${error.code} during ${error.syscall}`);
  }
}
if (count === 0 && !problems.length) {
  console.log(`no skill folders found under ${root}`);
  process.exit(1);
}
for (const p of problems) console.log(p);
console.log(problems.length ? `${problems.length} problem(s) in ${count} skill(s)` : `ok: ${count} skill(s)`);
process.exit(problems.length ? 1 : 0);
