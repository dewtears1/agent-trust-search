import { pathToFileURL } from 'node:url';

const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const price = v => Number.isFinite(v) && v >= 0;
const id = v => typeof v === 'string' && v.trim() === v && v.length > 0;

export function verify_result(result, rules) {
  if (!object(rules) || !Object.keys(rules).length) throw Error('Expected field rules');
  const issues = [];
  for (const [field, rule] of Object.entries(rules)) {
    if (!field.trim() || !object(rule) || !['number','string','boolean','date'].includes(rule.type)
        || Object.keys(rule).some(k => !['type','min','max','equals'].includes(k)))
      throw Error('Invalid field rule');
    for (const k of ['min','max'])
      if (Object.hasOwn(rule,k) && (rule.type !== 'number' || !Number.isFinite(rule[k])))
        throw Error('Invalid numeric bound');
    if (rule.min > rule.max) throw Error('Inverted bounds');
    const valid = v => {
      if (rule.type === 'number') return Number.isFinite(v) &&
        !(v < rule.min || v > rule.max);
      if (rule.type === 'boolean') return typeof v === 'boolean';
      if (typeof v !== 'string' || !v.trim()) return false;
      if (rule.type === 'string') return true;
      return /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) &&
        new Date(v).toISOString().slice(0,10) === v;
    };
    const exact = Object.hasOwn(rule,'equals');
    if (exact && !valid(rule.equals)) throw Error('Invalid expected value');
    if (!object(result) || !Object.hasOwn(result,field)) issues.push({field,reason:'missing'});
    else if (!valid(result[field]) || (exact && result[field] !== rule.equals))
      issues.push({field,reason:'constraint'});
  }
  return {scope:'field_constraints_only', verdict:issues.length ? 'fail' : 'pass', issues};
}

// Candidates must already match the task. Preserve search order.
export function find_alternative(candidates, attempted, remaining_usd) {
  if (!Array.isArray(candidates) || !Array.isArray(attempted) || !attempted.length ||
      !attempted.every(id) || !price(remaining_usd)) throw Error('Invalid retry context');
  const skip = new Set(attempted);
  const c = candidates.find(v => object(v) && id(v.service_id) && !skip.has(v.service_id)
    && price(v.price_usd) && v.price_usd <= remaining_usd);
  return c ? {service_id:c.service_id, price_usd:c.price_usd} : null;
}

export function review(input) {
  if (!object(input) || !Object.hasOwn(input,'result')) throw Error('Missing result');
  const check = verify_result(input.result,input.rules);
  if (check.verdict === 'pass') return {...check,next:'confirm_accuracy'};
  const candidate = input.retry ? find_alternative(input.retry.candidates,
    input.retry.attempted,input.retry.remaining_usd) : null;
  return {...check,candidate,next:candidate ? 'precheck_payment' : 'stop'};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    let raw = '';
    for await (const chunk of process.stdin.setEncoding('utf8')) {
      raw += chunk;
      if (raw.length > 1000000) throw Error();
    }
    console.log(JSON.stringify(review(JSON.parse(raw))));
  } catch {
    console.error('Invalid review input or size. Check rules and retry context.');
    process.exitCode = 2;
  }
}
