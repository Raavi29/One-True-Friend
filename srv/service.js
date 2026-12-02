/**
 * Service handler for one_True_Friend_WinSrv
 * 
 * Wires CDS actions to the agent orchestration engine and
 * provides automatic audit logging for entity changes.
 */
const cds = require('@sap/cds');
const orchestrator = require('./agents/orchestrator');

module.exports = class CareerOrchestratorService extends cds.ApplicationService {

  async init() {
    const db = await cds.connect.to('db');
    const { AuditLogs } = db.entities('One_True_Friend_Win');

    // ─── Action: runOrchestration ─────────────────────────────────────
    this.on('runOrchestration', async (req) => {
      const { workerID, jobID } = req.data;
      if (!workerID) return req.error(400, 'workerID is required');

      try {
        const result = await orchestrator.runPipeline({
          workerID,
          jobID: jobID || null,
          db
        });
        return result;
      } catch (error) {
        req.error(500, `Orchestration failed: ${error.message}`);
      }
    });

    // ─── Action: runSingleAgent ───────────────────────────────────────
    this.on('runSingleAgent', async (req) => {
      const { orchestrationID, agentName } = req.data;
      if (!orchestrationID) return req.error(400, 'orchestrationID is required');
      if (!agentName) return req.error(400, 'agentName is required');

      try {
        const result = await orchestrator.runSingleAgent({
          orchestrationID,
          agentName,
          db
        });
        return result;
      } catch (error) {
        req.error(500, `Agent execution failed: ${error.message}`);
      }
    });

    // ─── Function: getOrchestrationStatus ─────────────────────────────
    this.on('getOrchestrationStatus', async (req) => {
      const { orchestrationID } = req.data;
      if (!orchestrationID) return req.error(400, 'orchestrationID is required');

      const { OrchestrationRuns, AgentRuns } = db.entities('One_True_Friend_Win');

      const orchestration = await SELECT.one.from(OrchestrationRuns)
        .where({ ID: orchestrationID });

      if (!orchestration) return req.error(404, 'Orchestration not found');

      const agentRuns = await SELECT.from(AgentRuns)
        .where({ orchestration_ID: orchestrationID })
        .orderBy('startedAt asc');

      // Parse outputData JSON for each agent run
      for (const run of agentRuns) {
        try {
          run._parsedOutput = JSON.parse(run.outputData || '{}');
        } catch (e) {
          run._parsedOutput = {};
        }
      }

      return { ...orchestration, agentRuns };
    });

    // ─── Automatic audit logging for key entities ─────────────────────
    const auditableEntities = [
      'WorkerProfiles', 'Skills', 'Jobs', 'Applications', 'Employers'
    ];

    for (const entityName of auditableEntities) {
      this.after('CREATE', entityName, async (data, req) => {
        await INSERT.into(AuditLogs).entries({
          ID: cds.utils.uuid(),
          auditLogsID: `audit-${cds.utils.uuid().substring(0, 8)}`,
          action: `Created ${entityName}: ${data.ID}`,
          timestamp: new Date().toISOString()
        });
      });

      this.after('UPDATE', entityName, async (data, req) => {
        await INSERT.into(AuditLogs).entries({
          ID: cds.utils.uuid(),
          auditLogsID: `audit-${cds.utils.uuid().substring(0, 8)}`,
          action: `Updated ${entityName}: ${data.ID}`,
          timestamp: new Date().toISOString()
        });
      });

      this.after('DELETE', entityName, async (data, req) => {
        await INSERT.into(AuditLogs).entries({
          ID: cds.utils.uuid(),
          auditLogsID: `audit-${cds.utils.uuid().substring(0, 8)}`,
          action: `Deleted ${entityName}: ${data.ID}`,
          timestamp: new Date().toISOString()
        });
      });
    }

    return super.init();
  }
};
