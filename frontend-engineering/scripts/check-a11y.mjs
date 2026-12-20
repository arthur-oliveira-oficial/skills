// Evaluate one agent-browser JSON result, using its original command exit code.
// Only the reported serious/critical rule subset is assessed.
import {readFileSync} from 'node:fs';
function assess(path, exit) {
  if (exit !== '0') return 2;
  const {success, data} = JSON.parse(readFileSync(path, 'utf8'));
  const {axeVersion, counts, violations, incomplete} = data;
  if (success !== true || typeof axeVersion !== 'string' || !/^\d+\.\d+\.\d+$/.test(axeVersion)
    || !Array.isArray(violations) || !Array.isArray(incomplete)
    || counts.violations !== violations.length || counts.incomplete !== incomplete.length
    || !Number.isSafeInteger(counts.passes) || counts.passes < 0) return 2;
  for (const row of violations) {
    if (typeof row.id !== 'string' || !row.id.trim() || !Array.isArray(row.nodes)
      || row.nodes.some(node => !node || typeof node !== "object" || Array.isArray(node))
      || !row.nodes.length || row.nodeCount !== row.nodes.length
      || !['minor','moderate','serious','critical'].includes(row.impact)) return 2;
  }
  if (violations.some(row=>['serious','critical'].includes(row.impact))) return 1;
  return incomplete.length || !counts.passes ? 2 : 0;
}
let code = 2;
try { code = assess(...process.argv.slice(2)); } catch { code = 2; }
console.log(['PASS','FAIL','NOT VERIFIED'][code]);
process.exitCode = code;
