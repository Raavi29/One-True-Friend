/**
 * The deterministic logic inside each agent, without a server or database.
 */
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { taxonomySkillsIn, evidenceText, skillMeets, requirementsOf, SKILL_TAXONOMY } = require('../srv/agents/skill-taxonomy');
const { extractSkillsFromNarrative, inferTransferableSkills } = require('../srv/agents/skills-discovery');
const { analyzeMarketFit } = require('../srv/agents/market-intelligence');
const { identifyGaps, generateLearningRecommendations } = require('../srv/agents/learning-pathway');
const { computeInclusiveScore } = require('../srv/agents/inclusive-matching');
const { auditJobPostingForBias } = require('../srv/agents/employer-readiness');
const { evaluateCompliance } = require('../srv/agents/compliance');

const skill = (name, type = 'formal', proficiency = 3) => ({ name, type, proficiency });
const names = list => list.map(s => s.name);

describe('Skill taxonomy', () => {
  it('recognises every skill by its own name', () => {
    for (const { name } of SKILL_TAXONOMY) assert.ok(taxonomySkillsIn(name).includes(name), name);
  });

  it('does not find skills inside unrelated words', () => {
    const lookalikes = {
      'Excellent references': 'Data Analysis',       // Excel
      'Grew up in Ghana': 'Database Management',     // HANA
      'Please reply asap': 'SAP Technologies',       // SAP
      'Lived in Dubai': 'Machine Learning',          // AI
      'Ran a family restaurant': 'Caregiving',       // family
      'Self-taught developer': 'Training & Mentoring',
      'Managed medications for a parent': 'Team Leadership'
    };
    for (const [text, wrong] of Object.entries(lookalikes)) {
      assert.ok(!taxonomySkillsIn(text).includes(wrong), `"${text}" must not mean ${wrong}`);
    }
  });

  it('does not treat goals or missing experience as evidence', () => {
    assert.deepEqual(taxonomySkillsIn(evidenceText('Now looking to move into logistics coordination.')), []);
    assert.deepEqual(taxonomySkillsIn(evidenceText('No experience with Python.')), []);
    assert.deepEqual(taxonomySkillsIn(evidenceText('Drove a van. Interested in marketing.')), ['Transportation']);
  });

  it('knows when a skill meets a requirement', () => {
    assert.equal(skillMeets('team leadership', 'Team Leadership'), 1);
    assert.equal(skillMeets('JavaScript', 'React'), 0.8);
    assert.equal(skillMeets('Time Management', 'Supply Chain Management'), 0);
  });

  it('reads requirements from the description when none are listed', () => {
    assert.deepEqual(requirementsOf({ requiredSkills: 'SEO, seo; Python' }), ['SEO', 'Python']);
    assert.deepEqual(requirementsOf({ title: 'Baker', description: 'Work in our kitchen' }), ['Culinary Skills']);
  });
});

describe('Skills Discovery', () => {
  it('finds formal, transferable and informal skills with evidence', async () => {
    const found = await extractSkillsFromNarrative(
      'Caregiver for five years. Taught Python to teenagers. Scheduled all the lessons.', []);
    const byName = Object.fromEntries(found.map(s => [s.name, s]));
    assert.equal(byName['Python'].type, 'formal');
    assert.equal(byName['Training & Mentoring'].type, 'transferable');
    assert.equal(byName['Caregiving'].type, 'informal');
    assert.match(byName['Python'].evidence, /Taught Python/);
  });

  it('is more confident when a skill comes up more often', async () => {
    const [once] = await extractSkillsFromNarrative('Python scripts.', []);
    const [often] = await extractSkillsFromNarrative('Python scripts, Django sites and pandas reports.', []);
    assert.ok(often.confidence > once.confidence);
  });

  it('skips known skills and copes with an empty narrative', async () => {
    assert.deepEqual(await extractSkillsFromNarrative('Python scripts.', ['python']), []);
    assert.deepEqual(await extractSkillsFromNarrative('', []), []);
    assert.deepEqual(await extractSkillsFromNarrative(null, []), []);
  });

  it('infers skills from combinations, not from the word "management"', () => {
    assert.deepEqual(names(inferTransferableSkills(['JavaScript', 'Python'])), ['Problem Solving']);
    assert.deepEqual(names(inferTransferableSkills(['Team Leadership'])), ['Communication']);
    assert.deepEqual(inferTransferableSkills(['Time Management']), []);
  });
});

describe('Market Intelligence', () => {
  const job = { ID: '1', title: 'Dev', requiredSkills: 'JavaScript,Python', status: 'open' };

  it('scores the share of requirements met and lists what is missing', async () => {
    const { opportunities: [opp] } = await analyzeMarketFit([skill('Python')], [job]);
    assert.equal(opp.fitScore, 50);
    assert.deepEqual(opp.matchedSkills, ['Python']);
    assert.deepEqual(opp.missingSkills, ['JavaScript']);
  });

  it('does not punish a worker for having more skills', async () => {
    const few = await analyzeMarketFit([skill('Python')], [job]);
    const many = await analyzeMarketFit([skill('Python'), skill('Caregiving'), skill('Transportation')], [job]);
    assert.equal(many.opportunities[0].fitScore, few.opportunities[0].fitScore);
  });

  it('ignores closed jobs', async () => {
    const { opportunities } = await analyzeMarketFit([skill('Python')], [{ ...job, status: 'closed' }]);
    assert.deepEqual(opportunities, []);
  });
});

describe('Learning Pathway', () => {
  it('turns unmet requirements into gaps with a category', () => {
    const gaps = identifyGaps([skill('JavaScript')], { requiredSkills: 'React,Photoshop' }, []);
    assert.deepEqual(gaps.map(g => [g.skillName, g.category]), [['Photoshop', 'Design']]);
  });

  it('puts urgent gaps first and links to a search, not to a made-up course', async () => {
    const recs = await generateLearningRecommendations([
      { skillName: 'Graphic Design', category: 'Design', severity: 'medium' },
      { skillName: 'CPR', category: 'Healthcare', severity: 'high' }
    ], []);
    assert.deepEqual(recs.map(r => r.skillName), ['CPR', 'Graphic Design']);
    assert.equal(recs[1].url, 'https://www.coursera.org/search?query=Graphic%20Design');
  });

  it('reuses a pathway that already exists for the skill', async () => {
    const [rec] = await generateLearningRecommendations(
      [{ skillName: 'Python', category: 'Programming', severity: 'high' }],
      [{ name: 'Python Fundamentals', provider: 'City College', durationDays: 5, url: 'https://example.com' }]);
    assert.equal(rec.provider, 'City College');
    assert.equal(rec.source, 'existing-pathway');
  });
});

describe('Inclusive Matching', () => {
  const careJob = { title: 'Assistant', requiredSkills: 'Caregiving,Communication' };

  it('credits informal and transferable skills that a formal filter would miss', async () => {
    const result = await computeInclusiveScore([skill('Caregiving', 'informal'), skill('Communication', 'transferable')], careJob);
    assert.ok(result.score >= 80, `score was ${result.score}`);
    assert.equal(result.traditionalScore, 0);
    assert.ok(result.biasFlags.some(f => f.startsWith('traditional-screening-risk')));
    assert.match(result.rationale, /Meets 2 of 2 requirements/);
  });

  it('weights formal over transferable over informal, and rewards proficiency', async () => {
    const job = { title: 'x', requiredSkills: 'Python' };
    const score = async s => (await computeInclusiveScore([s], job)).score;
    const [formal, transferable, informal] = await Promise.all(
      ['formal', 'transferable', 'informal'].map(t => score(skill('Python', t))));
    assert.ok(formal > transferable && transferable > informal);
    assert.ok(await score(skill('Python', 'formal', 5)) > formal);
    assert.equal(await score(skill('Python', 'formal', 5)), 100);
  });

  it('never lowers the score when a worker adds a skill', async () => {
    const score = async (skills, requiredSkills) => (await computeInclusiveScore(skills, { title: 'x', requiredSkills })).score;
    const cpr = skill('CPR', 'formal', 3);
    // Both skills meet the requirement. The informal one is stronger on paper but worth fewer points.
    assert.ok(await score([cpr, skill('Medical Support', 'informal', 4)], 'Nursing') >= await score([cpr], 'Nursing'));
    // The same name, at a lower level
    assert.ok(await score([skill('CPR', 'formal', 5), skill('Nursing', 'informal', 1)], 'Nursing') >= await score([skill('CPR', 'formal', 5)], 'Nursing'));
    // A weak skill that meets one more requirement on a long list
    const longList = ['Python', 'Welding', ...Array.from({ length: 16 }, (_, i) => `Topic ${i}`)].join(',');
    const python = skill('Python', 'formal', 5);
    assert.ok(await score([python, skill('Welding', 'informal', 1)], longList) >= await score([python], longList));
  });

  it('never scores a worker below what their formal skills alone give', async () => {
    const result = await computeInclusiveScore(
      [skill('CPR', 'formal', 3), skill('Medical Support', 'informal', 5)], { title: 'x', requiredSkills: 'Nursing' });
    assert.ok(result.score >= result.traditionalScore, `${result.score} < ${result.traditionalScore}`);
  });

  it('gives 0 when nothing matches', async () => {
    const result = await computeInclusiveScore([skill('Python')], careJob);
    assert.equal(result.score, 0);
    assert.deepEqual(result.biasFlags, []);
    assert.deepEqual(result.missing, ['Caregiving', 'Communication']);
  });
});

describe('Employer Readiness', () => {
  it('finds biased wording and lowers the score', async () => {
    const { biasIndicators, readinessScore } = await auditJobPostingForBias({
      title: 'Sales', description: 'Young rockstar, native English speaker, 5+ years experience.'
    });
    assert.deepEqual(biasIndicators.map(b => b.type).sort(),
      ['age-bias', 'experience-inflation', 'gendered-language', 'language-bias']);
    assert.equal(readinessScore, 80 - 15 - 15 - 8 - 8);
  });

  it('reports every biased word, not only the first of its kind, and scores each kind once', async () => {
    const audit = description => auditJobPostingForBias({ title: 'Sales', description });
    const { biasIndicators, readinessScore } = await audit('Young, energetic people. A young team.');
    assert.deepEqual(biasIndicators.map(b => b.matchedText), ['Young', 'energetic']);
    assert.equal(readinessScore, (await audit('Young people.')).readinessScore);
  });

  it('rewards inclusive wording', async () => {
    const { biasIndicators, readinessScore } = await auditJobPostingForBias({
      title: 'Cook', description: 'Equivalent experience accepted. Flexible hours. Accessible kitchen.'
    });
    assert.deepEqual(biasIndicators, []);
    assert.equal(readinessScore, 95);
  });
});

describe('Compliance', () => {
  const clean = {
    workerProfile: { status: 'active' },
    workerSkillCount: 3,
    completedAgents: ['SkillsDiscovery', 'MarketIntelligence', 'InclusiveMatching'],
    agentConfidences: [{ name: 'SkillsDiscovery', confidence: 60 }],
    inclusiveMatchingOutput: { matches: [{ rationale: 'ok' }] },
    employerReadinessOutput: { highSeverityCount: 0, averageReadinessScore: 80 }
  };
  const failedRules = async change => {
    const { violations, warnings } = await evaluateCompliance({ ...clean, ...change });
    return { violations: violations.map(v => v.ruleID), warnings: warnings.map(w => w.ruleID) };
  };

  it('passes a clean run', async () => {
    const result = await evaluateCompliance(clean);
    assert.equal(result.passed, true);
    assert.equal(result.passedRules, result.checkedRules);
  });

  it('blocks a worker without consent and unreviewed bias', async () => {
    assert.deepEqual((await failedRules({ workerProfile: { status: 'inactive' } })).violations, ['DATA-001']);
    assert.deepEqual((await failedRules({ workerProfile: null })).violations, ['DATA-001']);
    assert.deepEqual((await failedRules({ employerReadinessOutput: { highSeverityCount: 1, averageReadinessScore: 30 } })).violations,
      ['BIAS-001', 'BIAS-002']);
  });

  it('warns about missing agents, evidence and rationale', async () => {
    assert.deepEqual((await failedRules({ completedAgents: ['SkillsDiscovery'] })).warnings, ['AUDIT-001']);
    assert.deepEqual((await failedRules({ workerSkillCount: 0 })).warnings, ['MATCH-001']);
    assert.deepEqual((await failedRules({ inclusiveMatchingOutput: { matches: [{}] } })).warnings, ['MATCH-002']);
    assert.deepEqual((await failedRules({ agentConfidences: [{ name: 'X', confidence: 10 }] })).warnings, ['QUALITY-001']);
  });
});
