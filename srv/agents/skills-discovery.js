/**
 * Skills Discovery Agent
 * 
 * The deepest functional agent in the orchestration pipeline.
 * Accepts non-traditional worker information (narrative text, informal experience)
 * and produces structured skills including transferable and informal skills.
 * 
 * AI Integration Boundary:
 *   - The `extractSkillsFromNarrative` function is the LLM integration point.
 *   - Currently implements deterministic keyword/pattern matching.
 *   - To connect an LLM: replace the body of `extractSkillsFromNarrative`
 *     with a call to SAP AI Core / GenAI Hub / any LLM endpoint.
 *   - Input contract:  { narrative: string, existingSkills: string[] }
 *   - Output contract: { skills: DiscoveredSkill[] }
 */
const cds = require('@sap/cds');

const { SKILL_TAXONOMY, evidenceText } = require('./skill-taxonomy');

/**
 * AI Integration Point — extractSkillsFromNarrative
 * 
 * Replace this function body with an LLM call when AI is available.
 * 
 * @param {string} narrative - Free-text worker background
 * @param {string[]} existingSkillNames - Already-known skill names to avoid duplicates
 * @returns {Promise<Array<{name: string, category: string, type: string, confidence: number, evidence: string}>>}
 */
async function extractSkillsFromNarrative(narrative, existingSkillNames) {
  const text = evidenceText(narrative);
  if (text.trim().length === 0) return [];

  const existingLower = new Set(existingSkillNames.map(s => s.toLowerCase()));
  const discovered = [];

  for (const entry of SKILL_TAXONOMY) {
    if (existingLower.has(entry.name.toLowerCase())) continue;
    const mentions = [...text.matchAll(new RegExp(entry.pattern, 'gi'))];
    if (mentions.length === 0) continue;

    // Confidence: more mentions are stronger evidence; transferable and
    // informal skills start slightly lower because the wording is less exact
    let confidence = 60 + 10 * Math.min(2, mentions.length - 1);
    if (entry.type === 'transferable') confidence -= 5;
    if (entry.type === 'informal') confidence -= 10;

    discovered.push({
      name: entry.name,
      category: entry.category,
      type: entry.type,
      confidence,
      evidence: snippet(text, mentions[0].index, mentions[0][0].length)
    });
  }

  // Sort by confidence descending
  discovered.sort((a, b) => b.confidence - a.confidence);
  return discovered;
}

/** The words around a match, cut at word boundaries. */
function snippet(text, index, length, context = 40) {
  let start = Math.max(0, index - context);
  let end = Math.min(text.length, index + length + context);
  while (start > 0 && /\S/.test(text[start - 1])) start--;
  while (end < text.length && /\S/.test(text[end])) end++;
  const words = text.slice(start, end).replace(/\s+/g, ' ').trim();
  return `"${start > 0 ? '…' : ''}${words}${end < text.length ? '…' : ''}"`;
}

/**
 * Analyze existing worker skills to infer transferable skills.
 * E.g., if a worker has "JavaScript" and "Python", infer "Problem Solving".
 */
function inferTransferableSkills(existingSkillNames) {
  const inferred = [];
  const namesLower = existingSkillNames.map(s => s.toLowerCase());

  // Multiple programming skills → Problem Solving
  const progSkills = namesLower.filter(s =>
    /javascript|python|\bjava\b|database|web development|cloud|\bsap\b/.test(s)
  );
  if (progSkills.length >= 2 && !namesLower.includes('problem solving')) {
    inferred.push({
      name: 'Problem Solving',
      category: 'Soft Skills',
      type: 'transferable',
      confidence: 70,
      evidence: `Inferred from ${progSkills.length} technical skills: ${progSkills.join(', ')}`
    });
  }

  // Management + any other skill → Communication
  if (namesLower.some(s => /leadership|project management/.test(s)) && !namesLower.includes('communication')) {
    inferred.push({
      name: 'Communication',
      category: 'Soft Skills',
      type: 'transferable',
      confidence: 65,
      evidence: 'Inferred from leadership/management experience'
    });
  }

  // Customer-facing + technical → Adaptability
  const hasCustomer = namesLower.some(s => /customer service/.test(s));
  const hasTechnical = namesLower.some(s => /javascript|python|\bjava\b|data|cloud/.test(s));
  if (hasCustomer && hasTechnical && !namesLower.includes('adaptability')) {
    inferred.push({
      name: 'Adaptability',
      category: 'Soft Skills',
      type: 'transferable',
      confidence: 60,
      evidence: 'Inferred from cross-domain experience (customer-facing + technical)'
    });
  }

  return inferred;
}

/**
 * Main agent execution function.
 * 
 * @param {object} params
 * @param {string} params.workerID - Worker profile ID
 * @param {object} params.db - CDS database connection
 * @returns {Promise<{status: string, outputData: object, resultSummary: string, confidence: number, flags: string, requiresHumanReview: boolean}>}
 */
async function execute({ workerID, db }) {
  const { WorkerProfiles, WorkerSkills, Skills, SkillCategories } = db.entities('One_True_Friend_Win');

  // 1. Load worker profile with existing skills
  const worker = await SELECT.one.from(WorkerProfiles)
    .where({ ID: workerID })
    .columns('ID', 'workerProfilesID', 'backgroundNarrative', 'status');

  if (!worker) {
    return {
      status: 'failed',
      outputData: { error: 'Worker profile not found' },
      resultSummary: `Worker ${workerID} not found`,
      confidence: 0,
      flags: 'worker-not-found',
      requiresHumanReview: false
    };
  }

  // 2. Load existing skills for this worker
  const existingWorkerSkills = await SELECT.from(WorkerSkills)
    .where({ worker_ID: workerID })
    .columns('skill_ID', 'proficiency', 'source');

  const existingSkillIDs = existingWorkerSkills.map(ws => ws.skill_ID);
  let existingSkills = [];
  if (existingSkillIDs.length > 0) {
    existingSkills = await SELECT.from(Skills).where({ ID: { in: existingSkillIDs } });
  }

  // Skills this agent found earlier are looked at again, so running it twice
  // gives the same answer instead of "nothing found"
  const foundEarlier = new Set(existingWorkerSkills.filter(ws => ws.source === 'agent-discovered').map(ws => ws.skill_ID));
  const statedSkillNames = existingSkills.filter(s => !foundEarlier.has(s.ID)).map(s => s.name);

  // 3. Extract skills from narrative (AI integration point)
  const narrativeSkills = await extractSkillsFromNarrative(worker.backgroundNarrative, statedSkillNames);

  // 4. Infer transferable skills from existing skill combinations
  const allKnownNames = [...statedSkillNames, ...narrativeSkills.map(s => s.name)];
  const inferredSkills = inferTransferableSkills(allKnownNames);

  // 5. Combine all discovered skills
  const allDiscovered = [...narrativeSkills, ...inferredSkills];

  // 6. Persist discovered skills to the database
  const allCategories = await SELECT.from(SkillCategories);
  const categoryMap = {};
  for (const cat of allCategories) {
    categoryMap[cat.name.toLowerCase()] = cat.ID;
  }

  const persistedSkills = [];
  for (const disc of allDiscovered) {
    // Find or create category
    let catID = categoryMap[disc.category.toLowerCase()];
    if (!catID) {
      const newCatID = cds.utils.uuid();
      await INSERT.into(SkillCategories).entries({
        ID: newCatID,
        skillCategoriesID: `cat-${disc.category.toLowerCase().replace(/\s+/g, '-')}`,
        name: disc.category
      });
      catID = newCatID;
      categoryMap[disc.category.toLowerCase()] = newCatID;
    }

    // Find or create skill
    let skill = await SELECT.one.from(Skills).where({ name: disc.name });
    if (!skill) {
      const newSkillID = cds.utils.uuid();
      await INSERT.into(Skills).entries({
        ID: newSkillID,
        skillsID: `skill-${disc.name.toLowerCase().replace(/\s+/g, '-')}`,
        name: disc.name,
        skillType: disc.type,
        category_ID: catID
      });
      skill = { ID: newSkillID, name: disc.name };
    }

    // Check if worker already has this skill link
    const existingLink = await SELECT.one.from(WorkerSkills)
      .where({ worker_ID: workerID, skill_ID: skill.ID });

    const isNew = !existingLink;
    if (isNew) {
      const wsID = cds.utils.uuid();
      await INSERT.into(WorkerSkills).entries({
        ID: wsID,
        worker_ID: workerID,
        skill_ID: skill.ID,
        proficiency: Math.round(disc.confidence / 20), // map 0-100 to 1-5
        source: 'agent-discovered',
        evidenceText: disc.evidence.slice(0, 500)
      });
    }

    persistedSkills.push({
      name: disc.name,
      type: disc.type,
      category: disc.category,
      confidence: disc.confidence,
      evidence: disc.evidence,
      isNew
    });
  }

  // 7. Build result
  const formalCount = persistedSkills.filter(s => s.type === 'formal').length;
  const transferableCount = persistedSkills.filter(s => s.type === 'transferable').length;
  const informalCount = persistedSkills.filter(s => s.type === 'informal').length;
  const totalFound = persistedSkills.length;
  const totalNew = persistedSkills.filter(s => s.isNew).length;
  const hasNarrative = !!worker.backgroundNarrative?.trim();

  // With nothing found, the agent is only sure of itself if the profile
  // already lists skills; otherwise it has nothing to go on
  const avgConfidence = totalFound > 0
    ? Math.round(persistedSkills.reduce((sum, s) => sum + s.confidence, 0) / totalFound)
    : (statedSkillNames.length > 0 ? 60 : 0);

  const flags = [];
  if (!hasNarrative) flags.push('no-narrative-provided');
  if (totalNew === 0) flags.push('no-new-skills-found');
  const allTypes = [
    ...existingSkills.filter(s => !foundEarlier.has(s.ID)).map(s => s.skillType || 'formal'),
    ...persistedSkills.map(s => s.type)
  ];
  if (allTypes.filter(t => t === 'informal').length > allTypes.length / 2) flags.push('predominantly-informal');
  if (avgConfidence < 50) flags.push('low-confidence');
  const reasons = [];
  if (flags.includes('low-confidence')) reasons.push('Little evidence of skills. Ask the worker for more detail.');
  if (flags.includes('predominantly-informal')) reasons.push('Most of the skills found are informal. Confirm them with the worker.');

  return {
    status: 'completed',
    outputData: {
      existingSkillCount: statedSkillNames.length,
      discoveredSkills: persistedSkills,
      summary: {
        formal: formalCount,
        transferable: transferableCount,
        informal: informalCount,
        total: totalFound,
        new: totalNew
      }
    },
    resultSummary: `Found ${totalFound} skills in the narrative (${formalCount} formal, ${transferableCount} transferable, ${informalCount} informal), ${totalNew} new to the profile`,
    confidence: avgConfidence,
    flags: flags.join(','),
    requiresHumanReview: reasons.length > 0,
    humanReviewNote: reasons.join(' ')
  };
}

module.exports = { execute, extractSkillsFromNarrative, inferTransferableSkills };
