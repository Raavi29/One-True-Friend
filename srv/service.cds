using { One_True_Friend_Win as my } from '../db/schema.cds';

@path: '/service/one_True_Friend_Win'
@requires: 'authenticated-user'
service one_True_Friend_WinSrv {

  // The *Criticality fields hold the colour the apps show: 0 grey, 1 red, 2 orange, 3 green

  // ─── Existing entity projections ──────────────────────────────────
  @odata.draft.enabled
  entity Users as projection on my.Users;
  @odata.draft.enabled
  entity Roles as projection on my.Roles;
  @odata.draft.enabled
  entity WorkerProfiles as projection on my.WorkerProfiles {
    *,
    case status when 'active' then 3 else 0 end as statusCriticality : Integer
  } actions {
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
  entity Employers as projection on my.Employers {
    *,
    case when readinessScore >= 70 then 3 when readinessScore >= 40 then 2 when readinessScore >= 0 then 1 else 0 end as readinessCriticality : Integer
  } actions {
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
  entity Applications as projection on my.Applications {
    *,
    case when matchScore >= 70 then 3 when matchScore >= 40 then 2 when matchScore >= 0 then 1 else 0 end as scoreCriticality : Integer
  };
  @odata.draft.enabled
  entity SkillGaps as projection on my.SkillGaps {
    *,
    case severity when 'high' then 1 when 'medium' then 2 when 'low' then 3 else 0 end as severityCriticality : Integer
  };
  @odata.draft.enabled
  entity LearningPathways as projection on my.LearningPathways {
    *,
    case when progress >= 100 then 3 when progress > 0 then 2 else 0 end as progressCriticality : Integer
  };
  @readonly
  entity AuditLogs as projection on my.AuditLogs;

  // Allowed values of the status, type and severity fields
  @readonly
  entity Codes as projection on my.Codes;

  // ─── Bias findings, decided by a person ───────────────────────────
  @readonly
  entity BiasFlags as projection on my.BiasFlags {
    *,
    case severity when 'high' then 1 when 'medium' then 2 when 'low' then 3 else 0 end as severityCriticality : Integer,
    case status when 'open' then 2 when 'confirmed' then 1 else 3 end as statusCriticality : Integer
  } actions {
    // The wording is a problem and has to change
    @(
      Common.SideEffects: { TargetProperties: [ 'in/status', 'in/reviewNote', 'in/reviewedBy', 'in/reviewedAt' ] },
      cds.odata.bindingparameter.name: 'in',
      Core.OperationAvailable: { $edmJson: { $Eq: [{ $Path: 'in/status' }, 'open'] } }
    )
    action confirmFlag(note: String(1000) @title: 'Note') returns BiasFlags;
    // The wording is fine in this context
    @(
      Common.SideEffects: { TargetProperties: [ 'in/status', 'in/reviewNote', 'in/reviewedBy', 'in/reviewedAt' ] },
      cds.odata.bindingparameter.name: 'in',
      Core.OperationAvailable: { $edmJson: { $Eq: [{ $Path: 'in/status' }, 'open'] } }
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
  entity AgentRuns as projection on my.AgentRuns {
    *,
    case when status = 'failed' then 1 when requiresHumanReview = true then 2 when status = 'completed' then 3 else 0 end as statusCriticality : Integer
  };
  @readonly
  entity OrchestrationRuns as projection on my.OrchestrationRuns {
    *,
    case status when 'completed' then 3 when 'review-needed' then 2 when 'failed' then 1 when 'rejected' then 1 else 0 end as statusCriticality : Integer
  };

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
