'use strict';
/** Rule-based natural-language parser for quick-add chat. No DB, no network.
 * Optional Groq enhancement lives in parseWithGroq(); rules always work alone. */
const MONTHS = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,sept:8,oct:9,nov:10,dec:11,
  january:0,february:1,march:2,april:3,june:5,july:6,august:7,september:8,october:9,november:10,december:11 };
const PRESETS = [
  ['Netflix','Entertainment'],['Amazon Prime','Shopping'],['Disney+ Hotstar','Entertainment'],
  ['Hotstar','Entertainment'],['JioCinema','Entertainment'],['YouTube Premium','Entertainment'],
  ['Spotify','Music'],['Apple Music','Music'],['iCloud','Cloud & Storage'],['Google One','Cloud & Storage'],
  ['ChatGPT','Software'],['Zomato','Food'],['Swiggy','Food'],['Cult.fit','Fitness'],
  ['LinkedIn','Education'],['Microsoft 365','Software'],['Adobe','Software'],['Gym','Fitness'],
];
const CATEGORY_HINTS = [
  [/\b(credit card|loan|emi|insurance|bank|statement)\b/i,'Finance'],
  [/\b(electricity|water|gas|wifi|broadband|rent|mobile recharge|recharge|dth)\b/i,'Utilities'],
  [/\b(course|tuition|school|college|udemy|coursera)\b/i,'Education'],
  [/\b(gym|fitness|yoga)\b/i,'Fitness'],
  [/\b(music|spotify)\b/i,'Music'],
  [/\b(cloud|storage|hosting|domain|server)\b/i,'Cloud & Storage'],
  [/\b(software|app|saas|github|notion)\b/i,'Software'],
  [/\b(food|meal|zomato|swiggy)\b/i,'Food'],
];
const pad=(n)=>String(n).padStart(2,'0');
const iso=(d)=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;

function parseDatePhrase(text, now) {
  let m;
  const clean = (s)=>s;
  // ISO yyyy-mm-dd
  if ((m = text.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/))) {
    return { date: iso(new Date(+m[1], +m[2]-1, +m[3])), matched: m[0] };
  }
  // Month name + day [year]: Jan 5, January 5th 2027
  const monthAlt = Object.keys(MONTHS).sort((a,b)=>b.length-a.length).join('|');
  if ((m = text.match(new RegExp(`\\b(${monthAlt})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d{2}))?\\b`,'i')))) {
    return { date: rollForward(+m[2], MONTHS[m[1].toLowerCase()], m[3]?+m[3]:null, now), matched: m[0] };
  }
  // Day + month: 5 Jan, 5th January 2027
  if ((m = text.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthAlt})\\.?(?:,?\\s+(20\\d{2}))?\\b`,'i')))) {
    return { date: rollForward(+m[1], MONTHS[m[2].toLowerCase()], m[3]?+m[3]:null, now), matched: m[0] };
  }
  // dd/mm[/yyyy]
  if ((m = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(20\d{2}))?\b/))) {
    return { date: rollForward(+m[1], +m[2]-1, m[3]?+m[3]:null, now), matched: m[0] };
  }
  if (/\btomorrow\b/i.test(text)) { const d=new Date(now); d.setDate(d.getDate()+1); return {date:iso(d),matched:'tomorrow'}; }
  if (/\btoday\b/i.test(text)) return { date: iso(now), matched: 'today' };
  if ((m = text.match(/\bin\s+(\d{1,3})\s+days?\b/i))) { const d=new Date(now); d.setDate(d.getDate()+ +m[1]); return {date:iso(d),matched:m[0]}; }
  // bare "on 5th" / "due 5th" -> that day this/next month
  if ((m = text.match(/\b(?:on|due|by)\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\b/i))) {
    return { date: rollForward(+m[1], now.getMonth(), null, now), matched: m[0] };
  }
  return { date: null, matched: null };
}
function rollForward(day, month, year, now) {
  let d = new Date(year ?? now.getFullYear(), month, day);
  if (!year && d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
    d = new Date(now.getFullYear() + (month < now.getMonth() ? 1 : 0), month + (month < now.getMonth() ? 0 : 1), day);
    // simpler: if still past, add a year
    if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d.setFullYear(d.getFullYear()+1);
  }
  return iso(d);
}

function parseChatText(raw, now = new Date()) {
  const text = String(raw || '').trim().slice(0, 500);
  const lower = text.toLowerCase();
  let rest = ` ${text} `;

  const { date: dueDate, matched: dateMatched } = parseDatePhrase(text, now);
  if (dateMatched) rest = rest.replace(dateMatched, ' ');

  // Cycle
  let billingCycle = null;
  if (/\b(weekly|every week|per week|\/week)\b/i.test(lower)) billingCycle = 'Weekly';
  else if (/\b(quarterly|every 3 months|per quarter)\b/i.test(lower)) billingCycle = 'Quarterly';
  else if (/\b(yearly|annual|annually|every year|per year|\/year)\b/i.test(lower)) billingCycle = 'Yearly';
  else if (/\b(monthly|every month|per month|\/month|\/mo\b)\b/i.test(lower)) billingCycle = 'Monthly';
  else if (/\b(one[- ]?time|statement|bill|due)\b/i.test(lower)) billingCycle = 'One-time';
  else billingCycle = 'Monthly';

  // Currency
  let currency = 'INR';
  if (/(\$|\busd\b|\bdollars?\b)/i.test(text)) currency = 'USD';
  else if (/(€|\beur\b|\beuros?\b)/i.test(text)) currency = 'EUR';
  else if (/(£|\bgbp\b|\bpounds?\b)/i.test(text)) currency = 'GBP';

  // Amount: prefer currency-marked, else largest plausible number left
  let price = null; let amountMatched = null;
  const amountRe = /(?:₹|rs\.?|inr|\$|€|£)?\s*(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)\s*(k|thousand|lakh|lakhs)?\b/gi;
  const candidates = [];
  let m;
  while ((m = amountRe.exec(rest)) !== null) {
    let v = parseFloat(m[1].replace(/,/g, ''));
    if (!Number.isFinite(v) || v <= 0) continue;
    if (m[2]) v *= /^k|thousand/i.test(m[2]) ? 1000 : 100000;
    if (v > 10000000) continue;
    candidates.push({ v, matched: m[0], marked: /[₹$€£]|\brs\b|\binr\b/i.test(m[0]) });
  }
  if (candidates.length) {
    const marked = candidates.filter(c=>c.marked);
    const pick = (marked.length ? marked : candidates).sort((a,b)=>b.v-a.v)[0];
    price = Math.round(pick.v * 100) / 100;
    amountMatched = pick.matched;
    rest = rest.replace(amountMatched, ' ');
  }

  // Category
  let category = 'Other';
  const preset = PRESETS.find(([n]) => lower.includes(n.toLowerCase()));
  if (preset) category = preset[1];
  else { const hint = CATEGORY_HINTS.find(([re]) => re.test(text)); if (hint) category = hint[1]; }

  // Name: strip filler / cycle / currency words
  let name = rest
    .replace(/\b(add|please|pay|paid|payment|due|on|by|for|the|a|an|my|i|need|to|is|of|every|per|monthly|weekly|quarterly|yearly|annually|annual|one[- ]?time|rs\.?|inr|usd|eur|gbp|rupees?|dollars?|euros?|pounds?)\b/gi, ' ')
    .replace(/[₹$€£,;:]/g, ' ')
    .replace(/\s+/g, ' ').trim();
  if (preset && name.toLowerCase().includes(preset[0].toLowerCase())) name = preset[0] === 'iCloud' ? 'iCloud+' : preset[0];
  if (!name) name = billingCycle === 'One-time' ? 'Bill' : 'Subscription';
  name = name.slice(0, 120);
  name = name.charAt(0).toUpperCase() + name.slice(1);

  const missing = [];
  if (price === null) missing.push('amount');
  if (!dueDate) missing.push('dueDate');

  return {
    name, price, currency, category, billingCycle,
    nextBillingDate: dueDate,
    autoRenew: billingCycle !== 'One-time',
    missing,
    source: 'rules',
  };
}

const VALID_CYCLES = ['Weekly','Monthly','Quarterly','Yearly','One-time'];
function validateDraft(d) {
  if (!d || typeof d !== 'object') return null;
  const price = Number(d.price);
  const cycle = VALID_CYCLES.find(c=>c.toLowerCase()===String(d.billingCycle||'').toLowerCase());
  if (!d.name || !Number.isFinite(price) || price <= 0 || !cycle) return null;
  const dateOk = typeof d.nextBillingDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.nextBillingDate);
  return {
    name: String(d.name).slice(0,120),
    price: Math.round(price*100)/100,
    currency: ['INR','USD','EUR','GBP'].includes(d.currency) ? d.currency : 'INR',
    category: String(d.category || 'Other').slice(0,60),
    billingCycle: cycle,
    nextBillingDate: dateOk ? d.nextBillingDate : null,
    autoRenew: cycle !== 'One-time',
    missing: dateOk ? [] : ['dueDate'],
    source: 'groq',
  };
}

/** Optional Groq enhancement. Returns null on any failure / no key. */
async function parseWithGroq(text, now = new Date()) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `Extract a subscription or one-time bill from the user text. Today is ${iso(now)}. Reply ONLY JSON: {"name":string,"price":number,"currency":"INR|USD|EUR|GBP","category":string,"billingCycle":"Weekly|Monthly|Quarterly|Yearly|One-time","nextBillingDate":"YYYY-MM-DD or null"}. Credit-card statements and bills are One-time, category Finance. Default currency INR, default cycle Monthly unless a bill/statement.` },
          { role: 'user', content: String(text).slice(0,500) },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    return validateDraft(JSON.parse(content));
  } catch { return null; } finally { clearTimeout(timer); }
}

module.exports = { parseChatText, parseWithGroq, validateDraft };
