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
  entity WorkerProfiles as projection on my.WorkerProfiles actions {
    // Run only the Skills Discovery agent and store what it finds
    @(
      Common.SideEffects: { TargetEntities: [ in.skills ] },
      cds.odata.bindingparameter.name: 'in',
      Core.OperationAvailable: in.IsActiveEntity
    )
    action discoverSkills() returns WorkerProfiles;
  };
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
  entity Employers as projection on my.Employers actions {
    // Scan all open postings of this employer again
    @(
      Common.SideEffects: {
        TargetProperties: [ 'in/readinessScore' ],
        TargetEntities  : [ in.biasFlags ]
      },
      cds.odata.bindingparameter.name: 'in',
      Core.OperationAvailable: in.IsActiveEntity
    )
    action runBiasAudit() returns Employers;
  };
  @odata.draft.enabled
  entity Applications as projection on my.Applications;
  @odata.draft.enabled
  entity SkillGaps as projection on my.SkillGaps;
  @odata.draft.enabled
  entity LearningPathways as projection on my.LearningPathways;
  @readonly
  entity AuditLogs as projection on my.AuditLogs;

  // ─── Bias findings, decided by a person ───────────────────────────
  @readonly
  entity BiasFlags as projection on my.BiasFlags actions {
    // The wording is a problem and has to change
    @(
      Common.SideEffects: { TargetProperties: [ 'in/status', 'in/reviewNote', 'in/reviewedBy', 'in/reviewedAt' ] },
      cds.odata.bindingparameter.name: 'in'
    )
    action confirmFlag(note: String(1000) @title: 'Note') returns BiasFlags;
    // The wording is fine in this context
    @(
      Common.SideEffects: { TargetProperties: [ 'in/status', 'in/reviewNote', 'in/reviewedBy', 'in/reviewedAt' ] },
      cds.odata.bindingparameter.name: 'in'
    )
    action dismissFlag(note: String(1000) @title: 'Reason' @mandatory) returns BiasFlags;
  };

  // ─── Field surveys ────────────────────────────────────────────────
  @odata.draft.enabled
  entity Households as projection on my.Households;
  entity PersonSurveys as projection on my.PersonSurveys actions {
    // Turn a consenting person into a worker the agents can work with
    @(
      Common.SideEffects: { TargetProperties: [ 'in/workerProfile_ID' ], TargetEntities: [ in.workerProfile ] },
      cds.odata.bindingparameter.name: 'in',
      Core.OperationAvailable: in.IsActiveEntity
    )
    action registerWorker() returns PersonSurveys;
  };

  // ─── Agent workflow projections ───────────────────────────────────
  @readonly
  entity AgentRuns as projection on my.AgentRuns;
  @readonly
  entity OrchestrationRuns as projection on my.OrchestrationRuns;

  // ─── Orchestration actions ────────────────────────────────────────

  // Launch full orchestration pipeline for a worker + optional job
  action runOrchestration(workerID: UUID, jobID: UUID) returns OrchestrationRuns;

  // Run a single named agent (for testing / re-runs)
  action runSingleAgent(orchestrationID: UUID, agentName: String) returns AgentRuns;

  // Get orchestration status with all agent run details
  function getOrchestrationStatus(orchestrationID: UUID) returns OrchestrationRuns;

  // Close a run that ended as review-needed. decision: approved | rejected
  action completeReview(orchestrationID: UUID, decision: String, note: String) returns OrchestrationRuns;

  // ─── Employer actions ─────────────────────────────────────────────

  type OpportunityInput {
    title: String(100);
    description: String(1000);
    requiredSkills: String(500);
    requiredProficiency: Integer;
    openings: Integer;
    location: String(200);
    deadline: Date;
    availability: String(200);
    workConditions: String(1000);
    payInformation: String(200);
  }

  type Candidate {
    workerID: UUID;
    profileID: String;
    name: String;
    score: Integer;             // inclusive score
    formalOnlyScore: Integer;   // what a filter on formal skills alone would have given
    matchedSkills: array of String;
    missingSkills: array of String;
    rationale: String;
  }

  type BiasFinding {
    type: String;
    severity: String;
    matchedText: String;
    suggestion: String;
  }

  type TalentSearch {
    jobID: UUID;
    jobTitle: String;
    readinessScore: Integer;
    biasFindings: array of BiasFinding;
    candidates: array of Candidate;
  }

  type EmployerDashboard {
    employerID: UUID;
    name: String;
    industry: String;
    activeOpportunities: Integer;
    openPositions: Integer;
    recommendedMatches: Integer;
    fulfilmentPercent: Integer;
    readinessScore: Integer;
    openBiasFlags: Integer;
    runsAwaitingReview: Integer;
  }

  // Post a job for an employer
  action createOpportunity(employerID: UUID, opportunity: OpportunityInput) returns Jobs;

  // Rank all active workers for a job and audit its wording
  function findTalent(jobID: UUID) returns TalentSearch;

  function getEmployerDashboard(employerID: UUID) returns EmployerDashboard;

  // status: matched | interview | hired | rejected
  action setApplicationStatus(applicationID: UUID, status: String) returns Applications;
}
