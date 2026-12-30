/**
 * Employer Readiness / Bias Audit Agent
 * 
 * Evaluates employer job postings for potential bias indicators and
 * assesses employer readiness for inclusive hiring.
 * 
 * AI Integration Boundary:
 *   - The `auditJobPostingForBias` function is the LLM integration point.
 *   - Currently uses pattern matching against known bias indicators.
 *   - To connect an LLM: replace with a prompt that evaluates job descriptions
 *     for unconscious bias, exclusionary language, and accessibility.
 *   - Input contract:  { jobTitle: string, description: string, requiredSkills: string }
 *   - Output contract: { biasIndicators: BiasIndicator[], readinessScore: number, recommendations: string[] }
 */
const cds = require('@sap/cds');

// ─── Bias indicator patterns ────────────────────────────────────────
const BIAS_PATTERNS = [
  // Gendered language
  { pattern: /\b(ninja|rockstar|guru|wizard|hacker)\b/i, type: 'gendered-language', severity: 'medium', suggestion: 'Replace with neutral terms like "expert" or "specialist"' },
  { pattern: /\b(manpower|chairman|mankind)\b/i, type: 'gendered-language', severity: 'medium', suggestion: 'Use gender-neutral alternatives' },

  // Age bias
  { pattern: /\b(young|energetic|digital\s*native|fresh\s*graduate|recent\s*grad)\b/i, type: 'age-bias', severity: 'high', suggestion: 'Remove age-related requirements; focus on skills and experience' },
  { pattern: /\b(\d+\+?\s*years?\s*(of\s*)?experience)\b/i, type: 'experience-inflation', severity: 'medium', suggestion: 'Consider if years of experience truly correlate with ability' },

  // Credential bias
  { pattern: /\b(top\s*tier\s*university|ivy\s*league|prestigious\s*school|bachelor.*required|master.*required|phd.*required)\b/i, type: 'credential-bias', severity: 'high', suggestion: 'Consider skills-based requirements instead of specific credentials' },
  { pattern: /\b(degree\s*required|must\s*have\s*degree)\b/i, type: 'credential-bias', severity: 'medium', suggestion: 'Add "or equivalent experience" to credential requirements' },

  // Cultural fit bias
  { pattern: /\b(culture\s*fit|beer\s*friday|ping\s*pong|work\s*hard.*play\s*hard)\b/i, type: 'culture-bias', severity: 'medium', suggestion: 'Replace "culture fit" with "culture add" or specific values alignment' },

  // Accessibility barriers
  { pattern: /\b(must\s*be\s*able\s*to\s*lift|physically\s*demanding|standing\s*required)\b/i, type: 'accessibility', severity: 'low', suggestion: 'Specify only if genuinely essential; offer accommodations' },

  // Exclusionary requirements
  { pattern: /\b(native\s*(english|speaker)|mother\s*tongue)\b/i, type: 'language-bias', severity: 'high', suggestion: 'Use "fluent in" or "proficient in" instead of "native speaker"' },
  { pattern: /\b(clean\s*criminal|background\s*check\s*required)\b/i, type: 'barrier-to-entry', severity: 'medium', suggestion: 'Consider if this is legally required and essential for the role' },
];

const PENALTY = { high: 15, medium: 8, low: 3 };

/**
 * AI Integration Point — auditJobPostingForBias
 */
async function auditJobPostingForBias(job) {
  const fullText = `${job.title || ''} ${job.description || ''} ${job.requiredSkills || ''}`;
  const indicators = [];
  let penalty = 0; // once per kind of wording, however often it comes up

  for (const bp of BIAS_PATTERNS) {
    // Every different wording is its own finding. With only the first one,
    // dismissing "young" would hide "energetic" for good.
    const wordings = new Map();
    for (const [text] of fullText.matchAll(new RegExp(bp.pattern, 'gi'))) {
      if (!wordings.has(text.toLowerCase())) wordings.set(text.toLowerCase(), text);
    }
    for (const matchedText of wordings.values()) {
      indicators.push({ type: bp.type, severity: bp.severity, matchedText, suggestion: bp.suggestion });
    }
    if (wordings.size > 0) penalty += PENALTY[bp.severity];
  }

  // Positive signals
  const positiveSignals = [];
  if (/equivalent\s*experience|or\s*equivalent/i.test(fullText)) {
    positiveSignals.push('Accepts equivalent experience');
  }
  if (/accommodat|accessib|inclusive|diverse/i.test(fullText)) {
    positiveSignals.push('Mentions inclusivity/accessibility');
  }
  if (/remote|flexible|hybrid/i.test(fullText)) {
    positiveSignals.push('Offers flexible work arrangements');
  }

  // Compute readiness score
  let score = 80 - penalty; // start optimistic
  for (const _ of positiveSignals) score += 5;
  score = Math.max(0, Math.min(100, score));

  return { biasIndicators: indicators, readinessScore: score, positiveSignals };
}

/**
 * Audit jobs, store the findings as BiasFlags and refresh the readiness score
 * of each employer involved.
 *
 * Findings a person has already decided on keep their decision. Open findings
 * whose wording is gone from the posting are removed.
 */
async function auditJobs(jobs, db) {
  const { Jobs, Employers, BiasFlags } = db.entities('One_True_Friend_Win');
  const audits = [];

  for (const job of jobs) {
    const result = await auditJobPostingForBias(job);
    const known = await SELECT.from(BiasFlags).where({ job_ID: job.ID });
    const sameFinding = (flag, ind) => flag.type === ind.type && flag.matchedText === ind.matchedText;

    for (const ind of result.biasIndicators) {
      const flag = known.find(f => sameFinding(f, ind));
      ind.status = flag?.status || 'open';
      if (!flag) {
        await INSERT.into(BiasFlags).entries({
          ID: cds.utils.uuid(), ...ind, job_ID: job.ID, employer_ID: job.employer_ID
        });
      }
    }
    const gone = known.filter(f => f.status === 'open' && !result.biasIndicators.some(ind => sameFinding(f, ind)));
    if (gone.length > 0) await DELETE.from(BiasFlags).where({ ID: { in: gone.map(f => f.ID) } });

    audits.push({ jobID: job.ID, jobTitle: job.title, employerID: job.employer_ID, ...result });
  }

  // An employer's score covers all their open postings, not only those audited now
  for (const employerID of new Set(jobs.map(j => j.employer_ID).filter(Boolean))) {
    const openJobs = await SELECT.from(Jobs).where({ employer_ID: employerID, status: 'open' });
    if (openJobs.length === 0) continue;
    let total = 0;
    for (const job of openJobs) total += (await auditJobPostingForBias(job)).readinessScore;
    await UPDATE(Employers).set({ readinessScore: Math.round(total / openJobs.length) }).where({ ID: employerID });
  }

  return audits;
}

/**
 * Main agent execution function.
 */
async function execute({ jobID, db }) {
  const { Jobs, Employers } = db.entities('One_True_Friend_Win');

  // 1. Determine which jobs to audit
  let jobs = [];
  if (jobID) {
    const job = await SELECT.one.from(Jobs).where({ ID: jobID });
    if (job) jobs = [job];
  } else {
    // Audit all open jobs from all employers
    jobs = await SELECT.from(Jobs).where({ status: 'open' });
  }

  if (jobs.length === 0) {
    return {
      status: 'completed',
      outputData: { audits: [], message: 'No jobs to audit' },
      resultSummary: 'No open jobs found for bias audit',
      confidence: 100,
      flags: 'no-jobs-to-audit',
      requiresHumanReview: false
    };
  }

  // 2. Load employers for context
  const employerIDs = [...new Set(jobs.filter(j => j.employer_ID).map(j => j.employer_ID))];
  let employers = [];
  if (employerIDs.length > 0) {
    employers = await SELECT.from(Employers).where({ ID: { in: employerIDs } });
  }
  const employerMap = {};
  for (const emp of employers) employerMap[emp.ID] = emp;

  // 3. Audit each job and persist findings and scores
  const audits = await auditJobs(jobs, db);
  for (const audit of audits) audit.employerName = employerMap[audit.employerID]?.name || 'Unknown';

  // 4. Build result
  const totalIndicators = audits.reduce((s, a) => s + a.biasIndicators.length, 0);
  // Only findings nobody has decided on yet still need a person
  const highSeverity = audits.reduce((s, a) =>
    s + a.biasIndicators.filter(i => i.severity === 'high' && i.status === 'open').length, 0);
  const avgReadiness = audits.length > 0
    ? Math.round(audits.reduce((s, a) => s + a.readinessScore, 0) / audits.length)
    : 0;

  const flags = [];
  if (highSeverity > 0) flags.push(`high-severity-bias:${highSeverity}`);
  if (avgReadiness < 50) flags.push('low-employer-readiness');
  if (totalIndicators === 0) flags.push('no-bias-detected');
  const needsReview = highSeverity > 0;

  return {
    status: 'completed',
    outputData: {
      audits,
      totalBiasIndicators: totalIndicators,
      highSeverityCount: highSeverity,
      averageReadinessScore: avgReadiness
    },
    resultSummary: `${jobs.length} jobs audited, ${totalIndicators} bias indicators (${highSeverity} high and not reviewed), avg readiness ${avgReadiness}%`,
    confidence: 75,
    flags: flags.join(','),
    requiresHumanReview: needsReview,
    humanReviewNote: needsReview ? `${highSeverity} high-severity bias indicators require human review` : ''
  };
}

module.exports = { execute, auditJobs, auditJobPostingForBias };
