// The Rejection Email Swarm's fixed patterns (docs/stage2-design.md). No Phaser:
// unit-tested. Keys are formations in RejectionSwarm.js; '+' fires two at once.
export const SWARM_PATTERNS = Object.freeze({
  opening: Object.freeze(['lineHigh', 'vSpread', 'lineLow', 'circle', 'autoReply']),
  pressure: Object.freeze(['lineHigh+autoReply', 'vSpread+lineLow', 'circle', 'lineLow+autoReply']),
});
export const SWARM_SIGNATURE = 'regret';
export const SWARM_FORMATIONS = Object.freeze(['lineHigh', 'lineLow', 'vSpread', 'circle', 'autoReply', SWARM_SIGNATURE]);

/**
 * When the inbox answers (docs/stage2-design.md): every `every` applications
 * sent, or after `idle` seconds with no reply, whichever comes first.
 * Rejections keep coming whether or not you apply.
 */
export function replyDue({ pending, sinceLast, every, idle }) {
  return pending >= every || sinceLast >= idle;
}

// The postings the boss's window cycles through, one per application sent
// (docs/stage2-design.md). Made-up companies: no real employer is named.
export const JOB_TITLES = Object.freeze([
  'Junior Data Analyst', 'Graduate Data Scientist', 'Data Automation Graduate', 'BI Analyst',
  'Junior Data Engineer', 'Analytics Intern', 'Junior Software Engineer', 'AI Agent Developer',
  'Reporting Analyst', 'Data Assistant', 'ML Engineer Graduate', 'Insights Analyst',
]);
export const COMPANIES = Object.freeze([
  'Northwind Data', 'Cloudberry', 'Greenleaf Analytics', 'Harbour Bank', 'Kestrel AI', 'Lumen Labs',
  'Oakfield Group', 'Riverstone', 'Tidewater Tech', 'Bluebird Foods', 'Quill Insights',
]);
export const PLACES = Object.freeze([
  'Dublin', 'Amsterdam (Hybrid)', 'Barcelona', 'Berlin (Remote)', 'Madrid', 'Remote', 'Cork', 'Utrecht',
]);
export const META = Object.freeze([
  'Over 100 applicants', 'Be an early applicant', 'Posted 5 days ago', 'Promoted', 'Easy Apply',
  '396 clicked apply', 'Reposted 2 days ago',
]);
export const LOGO_COLORS = Object.freeze([0x2a4f9e, 0xe0b130, 0x2e9e5b, 0x7a3fb0, 0xe8604c, 0x1f7a8c, 0x333a4d]);

/** Posting number `n` (0, 1, 2...): steps through each list at its own pace, so it rarely repeats. */
export function jobAt(n) {
  const pick = (list, step) => list[(n * step) % list.length];
  const company = (n * 3) % COMPANIES.length;
  return {
    title: pick(JOB_TITLES, 5),
    company: COMPANIES[company],
    logoKey: `logo_${company}`, // its logo (public/sprites/stage2/logo_<i>.png)
    place: pick(PLACES, 3),
    meta: pick(META, 2),
    logo: pick(LOGO_COLORS, 3),
  };
}
