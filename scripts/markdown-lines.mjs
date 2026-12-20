// Markdown subset used by the guides and the scenario tables. Keep original
// block positions so removing a comment cannot promote text to a heading.
const codeSpan = /(?<!`)(`+)(?!`)(.*?)(?<!`)\1(?!`)/g;
const token = new RegExp(codeSpan.source + '|<!--.*?(-->|$)', 'g');

export function* visibleLines(lines) {
  let fence;
  let inComment = false;
  for (let line of lines) {
    const quote = line.match(/^(?: {0,3}>[ \t]?)+/)?.[0] ?? '';
    const depth = quote.split('>').length - 1;
    const body = line.slice(quote.length);
    if (fence && depth < fence.depth) fence = null;
    if (fence) {
      if (depth === fence.depth && fence.end.test(body)) fence = null;
      continue;
    }
    const heading = !inComment && line.match(/^ {0,3}(#{1,6})[ \t]+/);
    if (inComment) {
      const end = line.indexOf('-->');
      if (end < 0) continue;
      inComment = false;
      line = line.slice(end + 3);
    } else {
      if (/^(?: {4}| {0,3}\t)/.test(body)) continue;
      const marker = body.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
      if (marker) {
        const end = new RegExp('^ {0,3}' + marker[0] + '{' + marker.length + ',}\\s*$');
        fence = { depth, end };
        continue;
      }
    }
    line = line.replace(token, (match, ticks, code, end) => {
      if (ticks) return match;
      inComment = !end;
      return '';
    });
    const prose = line.replace(codeSpan, (_, ticks, code) => /^[\w.-]+\.md$/.test(code) ? code : '');
    yield { line, heading, prose };
  }
}

// The bundles use ATX headings and inline Markdown links. Ignore fenced
// examples and HTML comments for all checks, including the Contents section.
export function markdown(text) {
  const anchors = new Set();
  const links = [];
  const lines = text.split('\n');
  let hasContents = false;
  let numberedStep = false;
  for (const { line, heading, prose } of visibleLines(lines)) {
    if (heading) {
      const title = line.slice(heading[0].length).replace(/[ \t]+#+[ \t]*$/, '').trim()
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
      if (heading[1] === '##' && title === 'Contents') hasContents = true;
      const slug = title.toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}_ -]/gu, '').replaceAll(' ', '-');
      let id = slug;
      for (let i = 1; anchors.has(id); i++) id = slug + '-' + i;
      anchors.add(id);
    }
    if (/\bSKILL\.md\s+step\s+\d+/i.test(prose)) numberedStep = true;
    for (const [, label, target] of prose.matchAll(/\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
      links.push({ label, target });
    }
  }
  return { anchors, links, numberedStep, hasContents, lineCount: lines.length };
}
