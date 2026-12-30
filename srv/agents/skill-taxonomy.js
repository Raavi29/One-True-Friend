/**
 * Skill taxonomy and skill matching
 *
 * Shared by the agents so that "does this text show skill X?" and
 * "does this worker meet requirement Y?" are answered the same way everywhere.
 *
 * Patterns are anchored on word boundaries on purpose. Without them
 * "Excellent" reads as Excel, "Ghana" as SAP HANA and "asap" as SAP.
 */

const SKILL_TAXONOMY = [
  // Formal / technical
  { name: 'JavaScript', category: 'Programming', type: 'formal',
    pattern: /\b(javascript|js|node(\.?js)?|typescript|react(\.?js)?(?!\s+(to|quickly|calmly|well|fast))|angular|vue(\.?js)?)\b/i },
  { name: 'Python', category: 'Programming', type: 'formal',
    pattern: /\b(python|django|flask|pandas|numpy)\b/i },
  { name: 'Java', category: 'Programming', type: 'formal',
    pattern: /\b(java|spring\s*boot|hibernate)\b/i },
  { name: 'Database Management', category: 'Programming', type: 'formal',
    pattern: /\b(database\s*management|sql|nosql|databases?|postgres(ql)?|mysql|hana\s*(cloud|db))\b/i },
  { name: 'Web Development', category: 'Programming', type: 'formal',
    pattern: /\b(html5?|css3?|web\s*(design|develop\w*|apps?|applications?|pages?)|websites?|front[\s-]?end)\b/i },
  { name: 'Graphic Design', category: 'Design', type: 'formal',
    pattern: /\b(photoshop|illustrator|figma|(graphic|visual|logo|poster|flyer)\s*design\w*)\b/i },
  { name: 'Video Editing', category: 'Design', type: 'formal',
    pattern: /\b(video\s*edit\w*|premiere\s*pro|final\s*cut|davinci\s*resolve)\b/i },
  { name: 'Healthcare Skills', category: 'Healthcare', type: 'formal',
    pattern: /\b(healthcare\s*skills|cpr|first\s*aid|nurs(e|es|ing)|health\s*care|medical|medications?|patient\s*care)\b/i },
  { name: 'Supply Chain Management', category: 'Logistics', type: 'formal',
    pattern: /\b(supply\s*chain|logistics|warehous\w*|inventory|shipping|dispatch\w*|route\s*(planning|optimi[sz]ation))\b/i },
  { name: 'Digital Marketing', category: 'Marketing', type: 'formal',
    pattern: /\b(seo|marketing|social\s*media|content\s*creat\w*|advertis\w*)\b/i },
  { name: 'Data Analysis', category: 'Data Analysis', type: 'formal',
    pattern: /\b(data\s*analy\w*|statistics|statistical|excel(?!\s+(at|in))|spreadsheets?|tableau|power\s*bi)\b/i },
  { name: 'Project Management', category: 'Project Management', type: 'formal',
    pattern: /\b(project\s*manag\w*|agile|scrum|kanban|jira)\b/i },
  { name: 'Financial Management', category: 'Finance', type: 'formal',
    pattern: /\b(accounting|bookkeep\w*|financ\w*|budget\w*|payroll|invoic\w*)\b/i },
  { name: 'Machine Learning', category: 'Data Analysis', type: 'formal',
    pattern: /\b(machine\s*learning|artificial\s*intelligence|ai|deep\s*learning)\b/i },
  { name: 'Cloud Computing', category: 'Programming', type: 'formal',
    pattern: /\b(cloud\s*(comput\w*|platforms?|infrastructure)|aws|azure|gcp|devops|docker|kubernetes)\b/i },
  { name: 'SAP Technologies', category: 'Programming', type: 'formal',
    pattern: /\b(sap|abap|fiori|s\/4\s*hana)\b/i },

  // Transferable skills (extracted from non-traditional experience)
  { name: 'Training & Mentoring', category: 'Soft Skills', type: 'transferable',
    pattern: /(?<!\bself[\s-])\b(coach\w*|mentor\w*|train(ed|ing|ers?)|teach\w*|taught|tutor\w*|instruct(ed|ing|ors?))\b/i },
  { name: 'Team Leadership', category: 'Soft Skills', type: 'transferable',
    pattern: /\b(led|leadership|leaders?|leading|team\s*lead|supervis\w*|((manag|coordinat|organi[sz])(ed|ing|ers?|es?|ors?)|ran)\s+([\w+-]+\s+){0,3}(teams?|staff|crews?|people|volunteers?|employees|workers|drivers|events?|festivals?)|event\s*organi[sz]ers?)\b/i },
  { name: 'Communication', category: 'Soft Skills', type: 'transferable',
    pattern: /\b(communicat\w*|presentations?|presented|public\s*speak\w*|negotiat\w*|persuad\w*)\b/i },
  { name: 'Problem Solving', category: 'Soft Skills', type: 'transferable',
    pattern: /\b(problem[\s-]*solv\w*|solv(ed|ing)\s+([\w+-]+\s+){0,2}problems?|troubleshoot\w*|debug\w*|diagnos\w*)\b/i },
  { name: 'Customer Service', category: 'Soft Skills', type: 'transferable',
    pattern: /\b(customers?|clients?|hospitality|retail|sales|guests)\b/i },
  { name: 'Time Management', category: 'Soft Skills', type: 'transferable',
    pattern: /\b(time\s*manag\w*|deadlines?|prioriti[sz]\w*|multi-?task\w*|schedul\w*)\b/i },
  { name: 'Teamwork', category: 'Soft Skills', type: 'transferable',
    pattern: /\b(team\s*work\w*|collaborat\w*|cross[\s-]?functional|team\s*player)\b/i },
  { name: 'Adaptability', category: 'Soft Skills', type: 'transferable',
    pattern: /\b(adapt(ed|able|ability|ing)|flexib\w*|resilien\w*|change\s*management)\b/i },
  { name: 'Creative Thinking', category: 'Soft Skills', type: 'transferable',
    pattern: /\b(creativ\w*|innovat\w*|ideation|brainstorm\w*|design\s*thinking)\b/i },
  { name: 'Conflict Resolution', category: 'Soft Skills', type: 'transferable',
    pattern: /\b(conflict\s*resol\w*|complaints?|disputes?|escalations?|mediat(e|ed|ing|ion|ors?)|diplomatic)\b/i },

  // Informal skills (community, volunteer, life experience)
  { name: 'Community Engagement', category: 'Soft Skills', type: 'informal',
    pattern: /\b(volunteer\w*|communit(y|ies)|non-?profits?|charit(y|ies|able)|civic)\b/i },
  { name: 'Caregiving', category: 'Healthcare', type: 'informal',
    pattern: /\b(caregiv\w*|child\s*care|elder(ly)?\s*(care|parents?)|parenting|looked\s+after|caring\s+for|babysit\w*)\b/i },
  { name: 'Multilingual Communication', category: 'Soft Skills', type: 'informal',
    pattern: /\b(bi-?lingual|multi-?lingual|translat\w*|interpret(er|ers|ing)|fluent\s+in)\b/i },
  { name: 'Craftsmanship', category: 'Trades', type: 'informal',
    pattern: /\b(crafts?(man\w*|work)?|handmade|artisans?|sewing|tailor\w*|wood\s*work\w*|carpent\w*|repair\w*|embroider\w*)\b/i },
  { name: 'Culinary Skills', category: 'Hospitality', type: 'informal',
    pattern: /\b(cook\w*|bak(e|ed|ers?|ery|ing)|food\s*(prep\w*|safety|handling)|culinary|kitchens?|restaurants?|catering)\b/i },
  { name: 'Transportation', category: 'Logistics', type: 'informal',
    pattern: /\b(driv(ers?|ing)|drove|transport\w*|deliver(y|ies)|couriers?)\b/i },
  { name: 'Agriculture & Gardening', category: 'Trades', type: 'informal',
    pattern: /\b(garden\w*|farm\w*|agricultur\w*|harvest\w*|landscap\w*|livestock)\b/i },
  { name: 'Event Planning', category: 'Soft Skills', type: 'informal',
    pattern: /\b(event\s*(plan\w*|organi[sz]\w*|manag\w*)|weddings?|festivals?|(organi[sz]|plann)(ed|ing)\s+([\w+-]+\s+){0,3}(events?|parties))\b/i },
];

/**
 * What a worker wants to do next, or says they have not done, is not evidence
 * that they can already do it.
 */
const NOT_EVIDENCE = [
  /[^.!?;]*\b(looking to|looking for|interested in|hoping to|hope to|want(s|ing)? to|would like to|aspir\w+ to|transition(ing)? (in)?to)\b[^.!?;]*[.!?;]?/gi,
  /\b(no|without( any)?|lacks?|never had( any)?)\s+(\w+\s+)?(experience|training|background|knowledge|skills?)\b[^.!?;,]*/gi,
];

function evidenceText(narrative) {
  return NOT_EVIDENCE.reduce((text, pattern) => text.replace(pattern, ' '), narrative || '');
}

/** Names of the taxonomy skills that a piece of text refers to. */
function taxonomySkillsIn(text) {
  return SKILL_TAXONOMY.filter(entry => entry.pattern.test(text || '')).map(entry => entry.name);
}

const normalise = text => (text || '').trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * How well one skill meets one requirement.
 *   1    same skill
 *   0.8  related: both belong to the same taxonomy skill (React / JavaScript)
 *   0    no link
 */
function skillMeets(skillName, requirement) {
  if (normalise(skillName) === normalise(requirement)) return 1;
  const wanted = taxonomySkillsIn(requirement);
  return taxonomySkillsIn(skillName).some(name => wanted.includes(name)) ? 0.8 : 0;
}

/**
 * The skills a job asks for. Falls back to the title and description when the
 * employer left the required-skills field empty.
 */
function requirementsOf(job) {
  const listed = (job.requiredSkills || '').split(/[,;|]+/).map(s => s.trim()).filter(Boolean);
  const names = listed.length > 0 ? listed : taxonomySkillsIn(`${job.title || ''} ${job.description || ''}`);
  const seen = new Set();
  return names.filter(name => !seen.has(normalise(name)) && seen.add(normalise(name)));
}

const closest = (skill, strength) => strength * 10 + (skill.proficiency || 0) / 10;

/**
 * Line up a worker's skills with a job's requirements, using the best skill
 * for each one.
 *
 * @param {Array<{name: string, type?: string, proficiency?: number}>} workerSkills
 * @param {object} job
 * @param {(skill: object, strength: number) => number} [worth] - What makes a
 *   skill the best one. By default the closest link, then the highest proficiency.
 * @returns {Array<{requirement: string, strength: number, skill: object|null}>}
 */
function matchRequirements(workerSkills, job, worth = closest) {
  return requirementsOf(job).map(requirement => {
    let best = { requirement, strength: 0, skill: null };
    for (const skill of workerSkills) {
      const strength = skillMeets(skill.name, requirement);
      if (strength === 0) continue;
      if (!best.skill || worth(skill, strength) > worth(best.skill, best.strength)) best = { requirement, strength, skill };
    }
    return best;
  });
}

module.exports = { SKILL_TAXONOMY, evidenceText, taxonomySkillsIn, skillMeets, requirementsOf, matchRequirements };
