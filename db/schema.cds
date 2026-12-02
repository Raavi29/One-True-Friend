namespace One_True_Friend_Win;
using { cuid, managed } from '@sap/cds/common';

// ─── Agent workflow types ───────────────────────────────────────────
type AgentName  : String(50) enum {
  SkillsDiscovery;
  MarketIntelligence;
  LearningPathway;
  InclusiveMatching;
  EmployerReadiness;
  Compliance;
};

type AgentStatus : String(20) enum {
  pending;
  running;
  completed;
  failed;
  skipped;
};

// ─── Core entities (preserved from original) ────────────────────────

@assert.unique: { usersID: [usersID] }
entity Users : cuid, managed {
  usersID: String(36) @mandatory;
  name: String(100);
  email: String(100);
  role: String(50);
  roles: Association to many Roles on roles.users1 = $self;
  roles1: Association to Roles;
}

@assert.unique: { rolesID: [rolesID] }
entity Roles : cuid {
  rolesID: String(36) @mandatory;
  name: String(50);
  users: Association to many Users on users.roles1 = $self;
  users1: Association to Users;
}

@assert.unique: { workerProfilesID: [workerProfilesID] }
entity WorkerProfiles : cuid, managed {
  workerProfilesID: String(36) @mandatory;
  status: String(20);
  backgroundNarrative: String(2000);  // free-text for non-traditional experience
  user: Association to Users;
  skills: Composition of many WorkerSkills on skills.worker = $self;
  agentRuns: Association to many AgentRuns on agentRuns.worker = $self;
}

@assert.unique: { skillsID: [skillsID] }
entity Skills : cuid, managed {
  skillsID: String(36) @mandatory;
  name: String(100);
  skillType: String(30);  // formal | transferable | informal
  workerSkills: Association to many WorkerSkills on workerSkills.skill = $self;
  category: Association to SkillCategories;
}

@assert.unique: { skillCategoriesID: [skillCategoriesID] }
entity SkillCategories : cuid {
  skillCategoriesID: String(36) @mandatory;
  name: String(100);
  skills: Association to many Skills on skills.category = $self;
}

entity WorkerSkills : cuid {
  worker: Association to WorkerProfiles;
  skill: Association to Skills;
  proficiency: Integer;  // 1-5
  source: String(30);  // agent-discovered | self-reported | verified
  evidence: Association to SkillEvidence;
}

@assert.unique: { skillEvidenceID: [skillEvidenceID] }
entity SkillEvidence : cuid {
  skillEvidenceID: String(36) @mandatory;
  fileUrl: String(255);
  workerSkill: Association to WorkerSkills;
}

@assert.unique: { jobsID: [jobsID] }
entity Jobs : cuid, managed {
  jobsID: String(36) @mandatory;
  title: String(100);
  description: String(1000);
  requiredSkills: String(500);
  location: String(200);
  status: String(20);
  employer: Association to Employers;
  applications: Association to many Applications on applications.job = $self;
}

@assert.unique: { employersID: [employersID] }
entity Employers : cuid {
  employersID: String(36) @mandatory;
  name: String(100);
  industry: String(100);
  readinessScore: Integer;  // 0-100, computed by agent
  jobs: Association to many Jobs on jobs.employer = $self;
}

@assert.unique: { applicationsID: [applicationsID] }
entity Applications : cuid {
  applicationsID: String(36) @mandatory;
  status: String(20);
  matchScore: Integer;  // 0-100, from inclusive matching agent
  job: Association to Jobs;
  worker: Association to WorkerProfiles;
}

@assert.unique: { skillGapsID: [skillGapsID] }
entity SkillGaps : cuid, managed {
  skillGapsID: String(36) @mandatory;
  gapDescription: String(255);
  severity: String(10);  // high | medium | low
  worker: Association to WorkerProfiles;
  skill: Association to Skills;
}

@assert.unique: { learningPathwaysID: [learningPathwaysID] }
entity LearningPathways : cuid {
  learningPathwaysID: String(36) @mandatory;
  name: String(100);
  provider: String(100);
  durationDays: Integer;
  url: String(500);
  skillGap: Association to SkillGaps;
}

// ─── Agent workflow entities ────────────────────────────────────────

entity AgentRuns : cuid, managed {
  agentName:          AgentName;
  status:             AgentStatus default 'pending';
  inputData:          LargeString;   // JSON of agent input
  outputData:         LargeString;   // JSON of agent output
  resultSummary:      String(500);
  confidence:         Integer;       // 0-100 where applicable
  flags:              String(500);       // comma-separated flag tokens
  requiresHumanReview: Boolean default false;
  humanReviewNote:    String(1000);
  startedAt:          Timestamp;
  completedAt:        Timestamp;
  errorMessage:       String(1000);
  worker:             Association to WorkerProfiles;
  job:                Association to Jobs;
  orchestration:      Association to OrchestrationRuns;
}

entity OrchestrationRuns : cuid, managed {
  status:         String(20) default 'pending'; // pending | running | completed | failed | review-needed
  currentAgent:   String(50);
  worker:         Association to WorkerProfiles;
  job:            Association to Jobs;
  agentRuns:      Composition of many AgentRuns on agentRuns.orchestration = $self;
  startedAt:      Timestamp;
  completedAt:    Timestamp;
}

// ─── Audit logging (preserved from original) ────────────────────────

@assert.unique: { auditLogsID: [auditLogsID] }
entity AuditLogs : cuid, managed {
  auditLogsID: String(36) @mandatory;
  action: String(100);
  timestamp: Timestamp;
  user: Association to Users;
}

