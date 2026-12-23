/**
 * Load a worker's skills with their names and types.
 *
 * @returns {Promise<Array<{name: string, type: string, proficiency: number}>>}
 */
async function loadWorkerSkills(workerID, db) {
  const { WorkerSkills, Skills } = db.entities('One_True_Friend_Win');

  const links = await SELECT.from(WorkerSkills).where({ worker_ID: workerID });
  const skillIDs = links.map(link => link.skill_ID).filter(Boolean);
  if (skillIDs.length === 0) return [];

  const skills = await SELECT.from(Skills).where({ ID: { in: skillIDs } });
  const byID = Object.fromEntries(skills.map(s => [s.ID, s]));
  return links.filter(link => byID[link.skill_ID]).map(link => ({
    name: byID[link.skill_ID].name,
    type: byID[link.skill_ID].skillType || 'formal',
    proficiency: link.proficiency || 3
  }));
}

module.exports = { loadWorkerSkills };
