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

const skillsDiscovery = require('./skills-discovery');
const marketIntelligence = require('./market-intelligence');
const learningPathway = require('./learning-pathway');
const inclusiveMatching = require('./inclusive-matching');
const employerReadiness = require('./employer-readiness');
const compliance = require('./compliance');

const AGENT_PIPELINE = [
  { name: 'SkillsDiscovery', module: skillsDiscovery },
  { name: 'MarketIntelligence', module: marketIntelligence },
  { name: 'LearningPathway', module: learningPathway },
  { name: 'InclusiveMatching', module: inclusiveMatching },
  { name: 'EmployerReadiness', module: employerReadiness },
  { name: 'Compliance', module: compliance },
];

/**
 * Run the full orchestration pipeline.
 * 
 * @param {object} params
 * @param {string} params.workerID - Worker profile UUID
 * @param {string|null} params.jobID - Optional target job UUID
 * @param {object} params.db - CDS database transaction
 * @returns {Promise<object>} The orchestration run record
 */
async function runPipeline({ workerID, jobID, db }) {
  const { OrchestrationRuns, AgentRuns, AuditLogs } = db.entities('One_True_Friend_Win');

  // 1. Create orchestration run record
  const orchID = cds.utils.uuid();
  const now = new Date().toISOString();

  await INSERT.into(OrchestrationRuns).entries({
    ID: orchID,
    status: 'running',
    currentAgent: AGENT_PIPELINE[0].name,
    worker_ID: workerID,
    job_ID: jobID || null,
    startedAt: now
  });

  // 2. Execute agents sequentially
  const previousOutputs = {};
  let overallStatus = 'completed';
  let reviewNeeded = false;

  for (const agent of AGENT_PIPELINE) {
    // Update current agent
    await UPDATE(OrchestrationRuns)
      .set({ currentAgent: agent.name })
      .where({ ID: orchID });

    // Create agent run record (pending)
    const runID = cds.utils.uuid();
    const startTime = new Date().toISOString();
    await INSERT.into(AgentRuns).entries({
      ID: runID,
      agentName: agent.name,
      status: 'running',
      startedAt: startTime,
      worker_ID: workerID,
      job_ID: jobID || null,
      orchestration_ID: orchID,
      inputData: JSON.stringify({
        workerID,
        jobID,
        previousAgents: Object.keys(previousOutputs)
      })
    });

    try {
      // Execute the agent
      const result = await agent.module.execute({
        workerID,
        jobID,
        db,
        // Pass relevant previous outputs
        marketIntelligenceOutput: previousOutputs.MarketIntelligence?.outputData,
        previousOutputs
      });

      // Persist result
      const outputDataStr = JSON.stringify(result.outputData || {});
      await UPDATE(AgentRuns).set({
        status: result.status || 'completed',
        outputData: outputDataStr,
        resultSummary: result.resultSummary || '',
        confidence: result.confidence || 0,
        flags: result.flags || '',
        requiresHumanReview: result.requiresHumanReview || false,
        humanReviewNote: result.humanReviewNote || '',
        completedAt: new Date().toISOString(),
        errorMessage: null
      }).where({ ID: runID });

      // Store for next agent
      previousOutputs[agent.name] = {
        status: result.status,
        outputData: result.outputData,
        confidence: result.confidence,
        flags: result.flags,
        requiresHumanReview: result.requiresHumanReview
      };

      if (result.requiresHumanReview) reviewNeeded = true;
      if (result.status === 'failed') {
        overallStatus = 'failed';
        // Don't break — continue pipeline for remaining agents with degraded mode
      }

    } catch (error) {
      // Agent threw an exception
      await UPDATE(AgentRuns).set({
        status: 'failed',
        errorMessage: error.message || 'Unknown error',
        completedAt: new Date().toISOString()
      }).where({ ID: runID });

      previousOutputs[agent.name] = { status: 'failed', outputData: {}, confidence: 0 };
      // Continue pipeline — other agents may still succeed
    }

    // Audit log for each agent execution
    await INSERT.into(AuditLogs).entries({
      ID: cds.utils.uuid(),
      auditLogsID: `audit-${cds.utils.uuid().substring(0, 8)}`,
      action: `Agent ${agent.name} executed: ${previousOutputs[agent.name]?.status || 'unknown'}`,
      timestamp: new Date().toISOString(),
      user_ID: workerID  // track which worker triggered this
    });
  }

  // 3. Finalize orchestration
  const finalStatus = reviewNeeded ? 'review-needed' : overallStatus;
  await UPDATE(OrchestrationRuns).set({
    status: finalStatus,
    currentAgent: null,
    completedAt: new Date().toISOString()
  }).where({ ID: orchID });

  // 4. Return the full orchestration with agent runs
  const orchestration = await SELECT.one.from(OrchestrationRuns).where({ ID: orchID });
  const agentRuns = await SELECT.from(AgentRuns)
    .where({ orchestration_ID: orchID })
    .orderBy('startedAt asc');

  return { ...orchestration, agentRuns };
}

/**
 * Run a single agent by name (for re-runs or testing).
 */
async function runSingleAgent({ orchestrationID, agentName, db }) {
  const { OrchestrationRuns, AgentRuns } = db.entities('One_True_Friend_Win');

  const orchestration = await SELECT.one.from(OrchestrationRuns).where({ ID: orchestrationID });
  if (!orchestration) throw new Error(`Orchestration ${orchestrationID} not found`);

  const agent = AGENT_PIPELINE.find(a => a.name === agentName);
  if (!agent) throw new Error(`Agent ${agentName} not found in pipeline`);

  // Load previous agent outputs from this orchestration
  const previousRuns = await SELECT.from(AgentRuns)
    .where({ orchestration_ID: orchestrationID, status: 'completed' });

  const previousOutputs = {};
  for (const run of previousRuns) {
    try {
      previousOutputs[run.agentName] = {
        status: run.status,
        outputData: JSON.parse(run.outputData || '{}'),
        confidence: run.confidence
      };
    } catch (e) {
      previousOutputs[run.agentName] = { status: run.status, outputData: {}, confidence: 0 };
    }
  }

  // Create new agent run
  const runID = cds.utils.uuid();
  await INSERT.into(AgentRuns).entries({
    ID: runID,
    agentName,
    status: 'running',
    startedAt: new Date().toISOString(),
    worker_ID: orchestration.worker_ID,
    job_ID: orchestration.job_ID,
    orchestration_ID: orchestrationID
  });

  try {
    const result = await agent.module.execute({
      workerID: orchestration.worker_ID,
      jobID: orchestration.job_ID,
      db,
      marketIntelligenceOutput: previousOutputs.MarketIntelligence?.outputData,
      previousOutputs
    });

    await UPDATE(AgentRuns).set({
      status: result.status || 'completed',
      outputData: JSON.stringify(result.outputData || {}),
      resultSummary: result.resultSummary || '',
      confidence: result.confidence || 0,
      flags: result.flags || '',
      requiresHumanReview: result.requiresHumanReview || false,
      humanReviewNote: result.humanReviewNote || '',
      completedAt: new Date().toISOString()
    }).where({ ID: runID });

  } catch (error) {
    await UPDATE(AgentRuns).set({
      status: 'failed',
      errorMessage: error.message,
      completedAt: new Date().toISOString()
    }).where({ ID: runID });
  }

  return SELECT.one.from(AgentRuns).where({ ID: runID });
}

module.exports = { runPipeline, runSingleAgent, AGENT_PIPELINE };
