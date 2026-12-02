using { One_True_Friend_Win as my } from '../db/schema.cds';

@path: '/service/one_True_Friend_Win'
@requires: 'authenticated-user'
service one_True_Friend_WinSrv {

  // ─── Existing entity projections ──────────────────────────────────
  @odata.draft.enabled
  entity Users as projection on my.Users;
  @odata.draft.enabled
  entity Roles as projection on my.Roles;
  @odata.draft.enabled
  entity WorkerProfiles as projection on my.WorkerProfiles;
  @odata.draft.enabled
  entity Skills as projection on my.Skills;
  @odata.draft.enabled
  entity SkillCategories as projection on my.SkillCategories;
  entity WorkerSkills as projection on my.WorkerSkills;
  @odata.draft.enabled
  entity SkillEvidence as projection on my.SkillEvidence;
  @odata.draft.enabled
  entity Jobs as projection on my.Jobs;
  @odata.draft.enabled
  entity Employers as projection on my.Employers;
  @odata.draft.enabled
  entity Applications as projection on my.Applications;
  @odata.draft.enabled
  entity SkillGaps as projection on my.SkillGaps;
  @odata.draft.enabled
  entity LearningPathways as projection on my.LearningPathways;
  @readonly
  entity AuditLogs as projection on my.AuditLogs;

  // ─── Agent workflow projections ───────────────────────────────────
  @readonly
  entity AgentRuns as projection on my.AgentRuns;
  entity OrchestrationRuns as projection on my.OrchestrationRuns;

  // ─── Orchestration actions ────────────────────────────────────────

  // Launch full orchestration pipeline for a worker + optional job
  action runOrchestration(workerID: UUID, jobID: UUID) returns OrchestrationRuns;

  // Run a single named agent (for testing / re-runs)
  action runSingleAgent(orchestrationID: UUID, agentName: String) returns AgentRuns;

  // Get orchestration status with all agent run details
  function getOrchestrationStatus(orchestrationID: UUID) returns OrchestrationRuns;
}