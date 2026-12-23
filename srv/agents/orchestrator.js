/**
 * Central Orchestration Engine
 *
 * Invokes agents in the defined sequence, passing outputs forward,
 * and persisting each AgentRun record.
 *
 * Pipeline sequence:
 *   1. Skills Discovery Agent
 *   2. Market Intelligence Agent
 *   3. Learning Pathway Agent
 *   4. Inclusive Matching Agent
 *   5. Employer Readiness / Bias Audit Agent
 *   6. Compliance Agent
 */
const cds = require('@sap/cds');

const LOG = cds.log('agents');

const AGENT_PIPELINE = [
  { name: 'SkillsDiscovery', module: require('./skills-discovery') },
  { name: 'MarketIntelligence', module: require('./market-intelligence') },
  { name: 'LearningPathway', module: require('./learning-pathway') },
  { name: 'InclusiveMatching', module: require('./inclusive-matching') },
  { name: 'EmployerReadiness', module: require('./employer-readiness') },
  { name: 'Compliance', module: require('./compliance') },
];

const positionOf = agentName => AGENT_PIPELINE.findIndex(a => a.name === agentName);

/**
 * Run the full orchestration pipeline.
 *
 * @param {object} params
 * @param {string} params.workerID - Worker profile UUID
 * @param {string|null} params.jobID - Optional target job UUID
 * @param {object} params.db - CDS database service
 * @returns {Promise<object>} The orchestration run record with its agent runs
 */
async function runPipeline({ workerID, jobID, db }) {
  const { OrchestrationRuns } = db.entities('One_True_Friend_Win');

  const orchestration = {
    ID: cds.utils.uuid(),
    status: 'running',
    currentAgent: AGENT_PIPELINE[0].name,
    worker_ID: workerID,
    job_ID: jobID || null,
    startedAt: new Date().toISOString()
  };
  await INSERT.into(OrchestrationRuns).entries(orchestration);

  const previousOutputs = {};
  for (const agent of AGENT_PIPELINE) {
    await UPDATE(OrchestrationRuns).set({ currentAgent: agent.name }).where({ ID: orchestration.ID });
    // A failed agent does not stop the pipeline; the others may still succeed
    previousOutputs[agent.name] = await executeAgent({ agent, orchestration, previousOutputs, db });
  }

  await finalize(orchestration.ID, db);
  return loadOrchestration(orchestration.ID, db);
}

/**
 * Run a single agent again within an existing orchestration.
 */
async function runSingleAgent({ orchestrationID, agentName, db }) {
  const { AgentRuns } = db.entities('One_True_Friend_Win');

  const agent = AGENT_PIPELINE[positionOf(agentName)];
  const orchestration = await loadOrchestration(orchestrationID, db);

  // Give the agent what the agents before it found, as in a full run
  const previousOutputs = {};
  for (const run of latestRuns(orchestration.agentRuns)) {
    if (positionOf(run.agentName) >= positionOf(agentName)) continue;
    previousOutputs[run.agentName] = {
      status: run.status,
      outputData: JSON.parse(run.outputData || '{}'),
      confidence: run.confidence
    };
  }

  const { runID } = await executeAgent({ agent, orchestration, previousOutputs, db });
  await finalize(orchestrationID, db);
  return SELECT.one.from(AgentRuns).where({ ID: runID });
}

/**
 * Execute one agent and record the run and an audit log entry.
 * Never throws because of the agent: an exception ends as a failed run.
 */
async function executeAgent({ agent, orchestration, previousOutputs, db }) {
  const { AgentRuns, AuditLogs, WorkerProfiles } = db.entities('One_True_Friend_Win');
  const { ID: orchestrationID, worker_ID: workerID, job_ID: jobID } = orchestration;

  const runID = cds.utils.uuid();
  await INSERT.into(AgentRuns).entries({
    ID: runID,
    agentName: agent.name,
    status: 'running',
    startedAt: new Date().toISOString(),
    worker_ID: workerID,
    job_ID: jobID,
    orchestration_ID: orchestrationID,
    inputData: JSON.stringify({ workerID, jobID, previousAgents: Object.keys(previousOutputs) })
  });

  let result;
  try {
    result = await agent.module.execute({
      workerID,
      jobID,
      db,
      marketIntelligenceOutput: previousOutputs.MarketIntelligence?.outputData,
      previousOutputs
    });
  } catch (error) {
    LOG.error(`${agent.name} failed:`, error);
    result = { status: 'failed', errorMessage: error.message || 'Unknown error' };
  }

  const status = result.status || 'completed';
  await UPDATE(AgentRuns).set({
    status,
    outputData: JSON.stringify(result.outputData || {}),
    resultSummary: (result.resultSummary || '').slice(0, 500),
    confidence: result.confidence || 0,
    flags: (result.flags || '').slice(0, 500),
    requiresHumanReview: result.requiresHumanReview || false,
    humanReviewNote: (result.humanReviewNote || '').slice(0, 1000),
    errorMessage: result.errorMessage?.slice(0, 1000) || null,
    completedAt: new Date().toISOString()
  }).where({ ID: runID });

  const worker = await SELECT.one.from(WorkerProfiles).columns('user_ID').where({ ID: workerID });
  await INSERT.into(AuditLogs).entries({
    ID: cds.utils.uuid(),
    auditLogsID: `audit-${cds.utils.uuid().substring(0, 8)}`,
    action: `Agent ${agent.name} executed: ${status}`,
    timestamp: new Date().toISOString(),
    user_ID: worker?.user_ID // the person whose data was processed
  });

  return { runID, status, outputData: result.outputData || {}, confidence: result.confidence || 0 };
}

/** The newest run of each agent, in pipeline order. */
function latestRuns(agentRuns) {
  return AGENT_PIPELINE
    .map(({ name }) => agentRuns.filter(run => run.agentName === name).at(-1))
    .filter(Boolean);
}

/**
 * Set the overall status from the newest run of each agent.
 * A failure outranks a review: the result is incomplete, so there is nothing
 * to approve yet.
 */
async function finalize(orchestrationID, db) {
  const { OrchestrationRuns } = db.entities('One_True_Friend_Win');
  const runs = latestRuns((await loadOrchestration(orchestrationID, db)).agentRuns);

  const status = runs.some(run => run.status === 'failed') ? 'failed'
    : runs.some(run => run.requiresHumanReview) ? 'review-needed'
    : 'completed';

  await UPDATE(OrchestrationRuns).set({
    status,
    currentAgent: null,
    completedAt: new Date().toISOString(),
    // New results need a new decision
    reviewDecision: null, reviewNote: null, reviewedBy: null, reviewedAt: null
  }).where({ ID: orchestrationID });
}

/** An orchestration with its agent runs in pipeline order, or null. */
async function loadOrchestration(orchestrationID, db) {
  const { OrchestrationRuns, AgentRuns } = db.entities('One_True_Friend_Win');

  const orchestration = await SELECT.one.from(OrchestrationRuns).where({ ID: orchestrationID });
  if (!orchestration) return null;

  const agentRuns = await SELECT.from(AgentRuns)
    .where({ orchestration_ID: orchestrationID })
    .orderBy('startedAt asc');
  // Runs can start within the same millisecond, so order by pipeline position too
  agentRuns.sort((a, b) => positionOf(a.agentName) - positionOf(b.agentName));

  return { ...orchestration, agentRuns };
}

module.exports = { runPipeline, runSingleAgent, loadOrchestration, AGENT_PIPELINE };
