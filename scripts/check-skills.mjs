#!/usr/bin/env node
// Validates every skill folder (a directory with a SKILL.md) under the repo root, or under the path given as the first argument.
// Usage: node scripts/check-skills.mjs [root]   — exit 0 when clean, 1 when any problem is found.
// Checks: frontmatter (name, description, limits), SKILL.md length, relative links (exist, stay inside the skill),
// direct reference links, local sections, a Contents section in long references and a LICENSE per skill.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { basename, join, resolve, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[2] ?? fileURLToPath(new URL('../', import.meta.url)));
const SKILL_LINE_LIMIT = 500; // Anthropic skill-authoring guidance: keep SKILL.md under 500 lines.
const CONTENTS_THRESHOLD = 100; // References over 100 lines start with a table of contents.
const DESCRIPTION_LIMIT = 1024;
const SKIP = new Set(['.git', 'node_modules']);

const normalise = (t) => t.replace(/^﻿/, '').replace(/\r\n?/g, '\n');

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    if (SKIP.has(n)) return [];
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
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

// The bundles use ATX headings and inline Markdown links. Fenced examples
// may contain both headings and links that belong to a different document.
function markdown(text) {
  const anchors = new Set();
  const links = [];
  let fence;
  let numberedStep = false;
  for (const line of text.split('\n')) {
    if (fence) {
      if (fence.test(line)) fence = null;
      continue;
    }
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (marker) {
      fence = new RegExp('^ {0,3}' + marker[0] + '{' + marker.length + ',}\\s*$');
      continue;
    }
    const heading = line.match(/^ {0,3}#{1,6}\s+(.+)/)?.[1];
    if (heading) {
      const slug = heading.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\s+#+\s*$/, '').trim().toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}_ -]/gu, '').replaceAll(' ', '-');
      let id = slug;
      for (let i = 1; anchors.has(id); i++) id = slug + '-' + i;
      anchors.add(id);
    }
    // Keep filenames in labels and section references, ignore example markup.
    const prose = line.replace(/`([^`\n]*)`/g, (_, code) => /^[\w.-]+\.md$/.test(code) ? code : '');
    if (/\bSKILL\.md\s+step\s+\d+/i.test(prose)) numberedStep = true;
    for (const [, label, target] of prose.matchAll(/\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
      links.push({ label, target });
    }
  }
  return { anchors, links, numberedStep };
}

function checkSkill(dir) {
  const problems = [];
  const folder = relative(root, dir) || '.';
  const skillMd = join(dir, 'SKILL.md');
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
  if (!existsSync(join(dir, 'LICENSE'))) problems.push(`${folder}: missing LICENSE`);

  const files = walk(dir).filter((f) => f.endsWith('.md'));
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
      else if (!existsSync(abs)) problems.push(`${rel}: broken link: ${target}`);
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
    const body = normalise(readFileSync(f, 'utf8'));
    if (body.split('\n').length > CONTENTS_THRESHOLD && !/^## Contents$/m.test(body)) problems.push(`${rel}: over ${CONTENTS_THRESHOLD} lines without a "## Contents" section`);
  }
  return problems;
}

const skills = readdirSync(root)
  .map((n) => join(root, n))
  .filter((p) => !SKIP.has(p.split(sep).pop()) && statSync(p).isDirectory() && existsSync(join(p, 'SKILL.md')));
if (skills.length === 0) {
  console.log(`no skill folders found under ${root}`);
  process.exit(1);
}
const problems = skills.flatMap(checkSkill);
for (const p of problems) console.log(p);
console.log(problems.length ? `${problems.length} problem(s) in ${skills.length} skill(s)` : `ok: ${skills.length} skill(s)`);
process.exit(problems.length ? 1 : 0);
