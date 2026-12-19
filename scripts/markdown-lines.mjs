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
