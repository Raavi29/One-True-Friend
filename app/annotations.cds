using { one_True_Friend_WinSrv as service } from '../srv/service.cds';

/**
 * What the Fiori elements apps show for each entity.
 *
 * Fields, tables and buttons are defined once here and shared by all six apps.
 * Which pages an app has is set in its webapp/manifest.json.
 *
 * Entities with cds.odata.valuelist get a value help wherever another entity
 * points at them. The first UI.Identification entry is the column it shows.
 */

// ─── Users and roles ────────────────────────────────────────────────

annotate service.Users with @(
  cds.odata.valuelist,
  UI: {
    Identification: [{ Value: name }],
    HeaderInfo: { TypeName: 'User', TypeNamePlural: 'Users', Title: { Value: name }, Description: { Value: email } },
    LineItem  : [{ Value: name }, { Value: email }, { Value: role }, { Value: roles1_ID }]
  }
) {
  ID      @UI.Hidden  @Common: { Text: name, TextArrangement: #TextOnly };
  usersID @title: 'User ID'  @Common.FieldControl: #ReadOnly;
  name    @title: 'Name';
  email   @title: 'Email';
  role    @title: 'Job title';
  roles1  @title: 'Role'     @Common: { Text: roles1.name, TextArrangement: #TextOnly };
};

annotate service.Roles with @(
  cds.odata.valuelist,
  UI: {
    Identification: [{ Value: name }],
    HeaderInfo: { TypeName: 'Role', TypeNamePlural: 'Roles', Title: { Value: name } },
    LineItem  : [{ Value: name }]
  }
) {
  ID      @UI.Hidden  @Common: { Text: name, TextArrangement: #TextOnly };
  rolesID @title: 'Role ID'  @Common.FieldControl: #ReadOnly;
  name    @title: 'Name';
};

// ─── Workers ────────────────────────────────────────────────────────

annotate service.WorkerProfiles with @(
  UI: {
    HeaderInfo         : { TypeName: 'Worker', TypeNamePlural: 'Workers', Title: { Value: user.name }, Description: { Value: workerProfilesID } },
    SelectionFields    : [status, user_ID],
    LineItem           : [
      { Value: user_ID },
      { Value: workerProfilesID, ![@HTML5.CssDefaults]: { width: '9rem' } },
      { Value: status, Criticality: statusCriticality, ![@HTML5.CssDefaults]: { width: '8rem' } },
      { Value: backgroundNarrative }
    ],
    PresentationVariant: { Text: 'Workers', SortOrder: [{ Property: workerProfilesID }], Visualizations: ['@UI.LineItem'] },
    Identification     : [{ $Type: 'UI.DataFieldForAction', Action: 'one_True_Friend_WinSrv.discoverSkills', Label: 'Discover Skills' }],
    DataPoint #Status  : { Value: status, Title: 'Status', Criticality: statusCriticality },
    HeaderFacets       : [{ $Type: 'UI.ReferenceFacet', Target: '@UI.DataPoint#Status' }],
    FieldGroup #About  : { Data: [{ Value: user_ID }, { Value: status }, { Value: backgroundNarrative }] },
    Facets             : [
      { $Type: 'UI.ReferenceFacet', ID: 'About', Label: 'About', Target: '@UI.FieldGroup#About' },
      { $Type: 'UI.ReferenceFacet', ID: 'Skills', Label: 'Skills', Target: 'skills/@UI.LineItem' },
      { $Type: 'UI.ReferenceFacet', ID: 'Gaps', Label: 'Skill gaps', Target: 'skillGaps/@UI.LineItem#Worker' },
      { $Type: 'UI.ReferenceFacet', ID: 'Matches', Label: 'Job matches', Target: 'applications/@UI.LineItem#Worker' },
      { $Type: 'UI.ReferenceFacet', ID: 'Runs', Label: 'Agent runs', Target: 'agentRuns/@UI.PresentationVariant' }
    ]
  }
) {
  ID                  @UI.Hidden  @Common: { Text: user.name, TextArrangement: #TextOnly };
  statusCriticality   @UI.Hidden;
  workerProfilesID    @title: 'Worker ID'    @Common.FieldControl: #ReadOnly;
  status              @title: 'Status';
  backgroundNarrative @title: 'Background'   @UI.MultiLineText;
  user                @title: 'Name'         @Common: { Text: user.name, TextArrangement: #TextOnly };
};

annotate service.WorkerSkills with @(
  UI: {
    HeaderInfo: { TypeName: 'Skill', TypeNamePlural: 'Skills', Title: { Value: skill.name } },
    LineItem  : [{ Value: skill_ID }, { Value: proficiency }, { Value: source }, { Value: evidenceText }],
    LineItem #Skill: [{ Value: worker_ID }, { Value: proficiency }, { Value: source }, { Value: evidenceText }]
  }
) {
  ID           @UI.Hidden;
  worker       @title: 'Worker'  @Common: { Text: worker.user.name, TextArrangement: #TextOnly };
  skill        @title: 'Skill'   @Common: { Text: skill.name, TextArrangement: #TextOnly };
  proficiency  @title: 'Proficiency (1 to 5)';
  source       @title: 'Source';
  evidenceText @title: 'Evidence in the background';
};

// ─── Skills ─────────────────────────────────────────────────────────

annotate service.Skills with @(
  cds.odata.valuelist,
  UI: {
    Identification     : [{ Value: name }],
    HeaderInfo         : { TypeName: 'Skill', TypeNamePlural: 'Skills', Title: { Value: name }, Description: { Value: skillsID } },
    SelectionFields    : [skillType, category_ID],
    LineItem           : [{ Value: name }, { Value: skillType }, { Value: category_ID }, { Value: skillsID }],
    PresentationVariant: { Text: 'Skills', SortOrder: [{ Property: name }], Visualizations: ['@UI.LineItem'] },
    FieldGroup #Main   : { Data: [{ Value: name }, { Value: skillType }, { Value: category_ID }] },
    Facets             : [
      { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'Skill', Target: '@UI.FieldGroup#Main' },
      { $Type: 'UI.ReferenceFacet', ID: 'Workers', Label: 'Workers with this skill', Target: 'workerSkills/@UI.LineItem#Skill' }
    ]
  }
) {
  ID        @UI.Hidden  @Common: { Text: name, TextArrangement: #TextOnly };
  skillsID  @title: 'Skill ID'  @Common.FieldControl: #ReadOnly;
  name      @title: 'Name';
  skillType @title: 'Type';
  category  @title: 'Category'  @Common: { Text: category.name, TextArrangement: #TextOnly };
};

annotate service.SkillCategories with @(
  cds.odata.valuelist,
  UI: {
    Identification: [{ Value: name }],
    HeaderInfo: { TypeName: 'Skill Category', TypeNamePlural: 'Skill Categories', Title: { Value: name } },
    LineItem  : [{ Value: name }]
  }
) {
  ID                @UI.Hidden  @Common: { Text: name, TextArrangement: #TextOnly };
  skillCategoriesID @title: 'Category ID'  @Common.FieldControl: #ReadOnly;
  name              @title: 'Name';
};

// ─── Employers and jobs ─────────────────────────────────────────────

annotate service.Employers with @(
  cds.odata.valuelist,
  UI: {
    HeaderInfo           : { TypeName: 'Employer', TypeNamePlural: 'Employers', Title: { Value: name }, Description: { Value: industry } },
    SelectionFields      : [industry],
    LineItem             : [
      { Value: name },
      { Value: industry },
      { $Type: 'UI.DataFieldForAnnotation', Target: '@UI.DataPoint#Readiness', Label: 'Readiness score' }
    ],
    PresentationVariant  : { SortOrder: [{ Property: readinessScore }], Visualizations: ['@UI.LineItem'] },
    Identification       : [{ Value: name }, { $Type: 'UI.DataFieldForAction', Action: 'one_True_Friend_WinSrv.runBiasAudit', Label: 'Run Bias Audit' }],
    DataPoint #Readiness : { Value: readinessScore, Title: 'Readiness score', TargetValue: 100, Visualization: #Progress, Criticality: readinessCriticality },
    HeaderFacets         : [{ $Type: 'UI.ReferenceFacet', Target: '@UI.DataPoint#Readiness' }],
    FieldGroup #Main     : { Data: [{ Value: name }, { Value: industry }, { Value: employersID }] },
    Facets               : [
      { $Type: 'UI.ReferenceFacet', ID: 'BiasFlags', Label: 'Bias findings', Target: 'biasFlags/@UI.PresentationVariant' },
      { $Type: 'UI.ReferenceFacet', ID: 'Jobs', Label: 'Job postings', Target: 'jobs/@UI.LineItem#Employer' },
      { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'Employer', Target: '@UI.FieldGroup#Main' }
    ]
  }
) {
  ID                   @UI.Hidden  @Common: { Text: name, TextArrangement: #TextOnly };
  readinessCriticality @UI.Hidden;
  employersID          @title: 'Employer ID'      @Common.FieldControl: #ReadOnly;
  name                 @title: 'Name';
  industry             @title: 'Industry';
  readinessScore       @title: 'Readiness score'  @Common.FieldControl: #ReadOnly;
};

annotate service.BiasFlags with @(
  UI: {
    HeaderInfo         : { TypeName: 'Bias Finding', TypeNamePlural: 'Bias Findings', Title: { Value: matchedText } },
    LineItem           : [
      { Value: matchedText, ![@UI.Importance]: #High },
      { Value: severity, Criticality: severityCriticality, ![@UI.Importance]: #High },
      { Value: job_ID },
      { Value: suggestion, ![@UI.Importance]: #High },
      { Value: status, Criticality: statusCriticality, ![@UI.Importance]: #High },
      { Value: reviewNote },
      { Value: reviewedBy },
      { $Type: 'UI.DataFieldForAction', Action: 'one_True_Friend_WinSrv.confirmFlag', Label: 'Confirm' },
      { $Type: 'UI.DataFieldForAction', Action: 'one_True_Friend_WinSrv.dismissFlag', Label: 'Dismiss' }
    ],
    PresentationVariant: { SortOrder: [{ Property: status, Descending: true }, { Property: severity }], Visualizations: ['@UI.LineItem'] }
  }
) {
  ID                  @UI.Hidden;
  severityCriticality @UI.Hidden;
  statusCriticality   @UI.Hidden;
  matchedText         @title: 'Wording';
  type                @title: 'Type';
  severity            @title: 'Severity';
  suggestion          @title: 'Suggestion';
  status              @title: 'Decision';
  reviewNote          @title: 'Review note';
  reviewedBy          @title: 'Reviewed by';
  reviewedAt          @title: 'Reviewed at';
  job                 @title: 'Job'       @Common: { Text: job.title, TextArrangement: #TextOnly };
  employer            @title: 'Employer'  @Common: { Text: employer.name, TextArrangement: #TextOnly };
};

annotate service.Jobs with @(
  cds.odata.valuelist,
  UI: {
    Identification     : [{ Value: title }],
    HeaderInfo         : { TypeName: 'Job', TypeNamePlural: 'Jobs', Title: { Value: title }, Description: { Value: employer.name } },
    SelectionFields    : [status, employer_ID],
    LineItem           : [{ Value: title }, { Value: employer_ID }, { Value: status }, { Value: openings }, { Value: requiredSkills }, { Value: location }],
    LineItem #Employer : [{ Value: title }, { Value: status }, { Value: openings }, { Value: requiredSkills }, { Value: location }],
    PresentationVariant: { Text: 'Jobs', SortOrder: [{ Property: title }], Visualizations: ['@UI.LineItem'] },
    FieldGroup #Main   : { Data: [{ Value: title }, { Value: employer_ID }, { Value: status }, { Value: description }] },
    FieldGroup #Needs  : { Data: [{ Value: requiredSkills }, { Value: requiredProficiency }, { Value: openings }] },
    FieldGroup #Terms  : { Data: [{ Value: location }, { Value: deadline }, { Value: availability }, { Value: workConditions }, { Value: payInformation }] },
    Facets             : [
      {
        $Type : 'UI.CollectionFacet',
        ID    : 'General',
        Label : 'Job',
        Facets: [
          { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'Posting', Target: '@UI.FieldGroup#Main' },
          { $Type: 'UI.ReferenceFacet', ID: 'Needs', Label: 'Requirements', Target: '@UI.FieldGroup#Needs' },
          { $Type: 'UI.ReferenceFacet', ID: 'Terms', Label: 'Conditions', Target: '@UI.FieldGroup#Terms' }
        ]
      },
      { $Type: 'UI.ReferenceFacet', ID: 'Applications', Label: 'Workers', Target: 'applications/@UI.LineItem#Job' },
      { $Type: 'UI.ReferenceFacet', ID: 'BiasFlags', Label: 'Bias findings', Target: 'biasFlags/@UI.PresentationVariant' }
    ]
  }
) {
  ID                  @UI.Hidden  @Common: { Text: title, TextArrangement: #TextOnly };
  jobsID              @title: 'Job ID'  @Common.FieldControl: #ReadOnly;
  title               @title: 'Title';
  description         @title: 'Description'                        @UI.MultiLineText;
  requiredSkills      @title: 'Required skills (comma separated)'  @UI.MultiLineText;
  requiredProficiency @title: 'Required proficiency (1 to 5)';
  openings            @title: 'Openings';
  location            @title: 'Location';
  deadline            @title: 'Deadline';
  availability        @title: 'Availability';
  workConditions      @title: 'Work conditions'  @UI.MultiLineText;
  payInformation      @title: 'Pay';
  status              @title: 'Status';
  employer            @title: 'Employer'         @Common: { Text: employer.name, TextArrangement: #TextOnly };
};

annotate service.Applications with @(
  UI: {
    HeaderInfo         : { TypeName: 'Match', TypeNamePlural: 'Matches', Title: { Value: worker.user.name }, Description: { Value: job.title } },
    SelectionFields    : [status, job_ID],
    LineItem           : [{ Value: worker_ID }, { Value: job_ID }, { $Type: 'UI.DataFieldForAnnotation', Target: '@UI.DataPoint#Score', Label: 'Match score' }, { Value: status }],
    LineItem #Worker   : [{ Value: job_ID }, { $Type: 'UI.DataFieldForAnnotation', Target: '@UI.DataPoint#Score', Label: 'Match score' }, { Value: status }],
    LineItem #Job      : [{ Value: worker_ID }, { $Type: 'UI.DataFieldForAnnotation', Target: '@UI.DataPoint#Score', Label: 'Match score' }, { Value: status }],
    PresentationVariant: { Text: 'Matches', SortOrder: [{ Property: matchScore, Descending: true }], Visualizations: ['@UI.LineItem'] },
    DataPoint #Score   : { Value: matchScore, Title: 'Match score', TargetValue: 100, Visualization: #Progress, Criticality: scoreCriticality }
  }
) {
  ID               @UI.Hidden;
  scoreCriticality @UI.Hidden;
  applicationsID   @title: 'Match ID'     @Common.FieldControl: #ReadOnly;
  status           @title: 'Status';
  matchScore       @title: 'Match score'  @Common.FieldControl: #ReadOnly;
  job              @title: 'Job'          @Common: { Text: job.title, TextArrangement: #TextOnly };
  worker           @title: 'Worker'       @Common: { Text: worker.user.name, TextArrangement: #TextOnly };
};

// ─── Skill gaps and learning ────────────────────────────────────────

annotate service.SkillGaps with @(
  cds.odata.valuelist,
  UI: {
    Identification     : [{ Value: gapDescription }],
    HeaderInfo         : { TypeName: 'Skill Gap', TypeNamePlural: 'Skill Gaps', Title: { Value: gapDescription }, Description: { Value: worker.user.name } },
    SelectionFields    : [severity, worker_ID],
    LineItem           : [{ Value: gapDescription }, { Value: worker_ID }, { Value: severity, Criticality: severityCriticality }, { Value: skill_ID }],
    LineItem #Worker   : [{ Value: gapDescription }, { Value: severity, Criticality: severityCriticality }, { Value: skill_ID }],
    PresentationVariant: { Text: 'Skill Gaps', SortOrder: [{ Property: gapDescription }], Visualizations: ['@UI.LineItem'] }
  }
) {
  ID                  @UI.Hidden  @Common: { Text: gapDescription, TextArrangement: #TextOnly };
  severityCriticality @UI.Hidden;
  skillGapsID         @title: 'Gap ID'  @Common.FieldControl: #ReadOnly;
  gapDescription      @title: 'Missing skill';
  severity            @title: 'Severity';
  worker              @title: 'Worker'            @Common: { Text: worker.user.name, TextArrangement: #TextOnly };
  skill               @title: 'Catalogue skill'   @Common: { Text: skill.name, TextArrangement: #TextOnly };
};

annotate service.LearningPathways with @(
  UI: {
    HeaderInfo         : { TypeName: 'Learning Pathway', TypeNamePlural: 'Learning Pathways', Title: { Value: name }, Description: { Value: provider } },
    SelectionFields    : [skillGap.worker_ID, provider],
    LineItem           : [
      { Value: name },
      { Value: skillGap.worker_ID },
      { Value: skillGap_ID },
      { Value: skillGap.severity, Criticality: skillGap.severityCriticality },
      { Value: durationDays },
      { $Type: 'UI.DataFieldForAnnotation', Target: '@UI.DataPoint#Progress', Label: 'Progress', ![@UI.Importance]: #High },
      { $Type: 'UI.DataFieldWithUrl', Value: provider, Url: url, Label: 'Find the course', ![@UI.Importance]: #High }
    ],
    PresentationVariant: { SortOrder: [{ Property: name }], Visualizations: ['@UI.LineItem'] },
    DataPoint #Progress: { Value: progress, Title: 'Progress', TargetValue: 100, Visualization: #Progress, Criticality: progressCriticality },
    HeaderFacets       : [{ $Type: 'UI.ReferenceFacet', Target: '@UI.DataPoint#Progress' }],
    FieldGroup #Course : { Data: [{ Value: name }, { Value: provider }, { Value: durationDays }, { Value: url }, { Value: progress }] },
    FieldGroup #Gap    : { Data: [{ Value: skillGap_ID }, { Value: skillGap.worker_ID }, { Value: skillGap.severity, Criticality: skillGap.severityCriticality }] },
    Facets             : [
      { $Type: 'UI.ReferenceFacet', ID: 'Course', Label: 'Course', Target: '@UI.FieldGroup#Course' },
      { $Type: 'UI.ReferenceFacet', ID: 'Gap', Label: 'Skill gap it closes', Target: '@UI.FieldGroup#Gap' }
    ]
  }
) {
  ID                  @UI.Hidden;
  progressCriticality @UI.Hidden;
  learningPathwaysID  @title: 'Pathway ID'  @Common.FieldControl: #ReadOnly;
  name                @title: 'Name'        @mandatory;
  provider            @title: 'Provider';
  durationDays        @title: 'Days';
  url                 @title: 'Link'        @Core.IsURL;
  progress            @title: 'Progress (%)';
  skillGap            @title: 'Skill gap'   @Common: { Text: skillGap.gapDescription, TextArrangement: #TextOnly };
};

// ─── Field surveys ──────────────────────────────────────────────────

annotate service.Households with @(
  UI: {
    HeaderInfo         : { TypeName: 'Household', TypeNamePlural: 'Households', Title: { Value: address }, Description: { Value: region } },
    SelectionFields    : [region, surveyor_ID],
    LineItem           : [{ Value: address }, { Value: region }, { Value: contactName }, { Value: surveyor_ID }, { Value: modifiedAt }],
    PresentationVariant: { SortOrder: [{ Property: address }], Visualizations: ['@UI.LineItem'] },
    FieldGroup #Main   : { Data: [{ Value: address }, { Value: region }, { Value: contactName }, { Value: surveyor_ID }] },
    Facets             : [
      { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'Household', Target: '@UI.FieldGroup#Main' },
      { $Type: 'UI.ReferenceFacet', ID: 'Surveys', Label: 'People surveyed', Target: 'surveys/@UI.LineItem' }
    ]
  }
) {
  ID           @UI.Hidden;
  householdsID @title: 'Household ID'  @Common.FieldControl: #ReadOnly;
  address      @title: 'Address';
  region       @title: 'Region';
  contactName  @title: 'Contact';
  surveyor     @title: 'Surveyor'      @Common: { Text: surveyor.name, TextArrangement: #TextOnly };
};

annotate service.PersonSurveys with @(
  UI: {
    HeaderInfo       : { TypeName: 'Survey', TypeNamePlural: 'Surveys', Title: { Value: personName }, Description: { Value: currentActivity } },
    LineItem         : [
      { Value: personName },
      { Value: surveyDate },
      { Value: currentActivity },
      { Value: consentGiven },
      { Value: workerProfile_ID },
      { $Type: 'UI.DataFieldForAction', Action: 'one_True_Friend_WinSrv.registerWorker', Label: 'Register as Worker' }
    ],
    Identification   : [{ $Type: 'UI.DataFieldForAction', Action: 'one_True_Friend_WinSrv.registerWorker', Label: 'Register as Worker' }],
    FieldGroup #Main : { Data: [{ Value: personName }, { Value: surveyDate }, { Value: currentActivity }, { Value: capabilities }] },
    FieldGroup #State: { Data: [{ Value: consentGiven }, { Value: workerProfile_ID }] },
    Facets           : [
      { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'Person', Target: '@UI.FieldGroup#Main' },
      { $Type: 'UI.ReferenceFacet', ID: 'State', Label: 'Registration', Target: '@UI.FieldGroup#State' }
    ]
  }
) {
  ID              @UI.Hidden;
  personName      @title: 'Name';
  surveyDate      @title: 'Survey date';
  currentActivity @title: 'What they do now';
  capabilities    @title: 'What they can do, in their own words'  @UI.MultiLineText;
  consentGiven    @title: 'Consent given';
  workerProfile   @title: 'Registered as'  @Common: { Text: workerProfile.user.name, TextArrangement: #TextOnly, FieldControl: #ReadOnly };
};

// ─── Agents and audit log ───────────────────────────────────────────

annotate service.OrchestrationRuns with @(
  UI: {
    HeaderInfo         : { TypeName: 'Pipeline Run', TypeNamePlural: 'Pipeline Runs', Title: { Value: worker.user.name }, Description: { Value: job.title } },
    SelectionFields    : [status, worker_ID],
    LineItem           : [{ Value: startedAt }, { Value: worker_ID }, { Value: job_ID }, { Value: status, Criticality: statusCriticality }, { Value: reviewDecision }, { Value: reviewedBy }],
    PresentationVariant: { Text: 'Pipeline Runs', SortOrder: [{ Property: startedAt, Descending: true }], Visualizations: ['@UI.LineItem'] },
    DataPoint #Status  : { Value: status, Title: 'Status', Criticality: statusCriticality },
    HeaderFacets       : [{ $Type: 'UI.ReferenceFacet', Target: '@UI.DataPoint#Status' }],
    FieldGroup #Main   : { Data: [{ Value: worker_ID }, { Value: job_ID }, { Value: startedAt }, { Value: completedAt }] },
    FieldGroup #Review : { Data: [{ Value: reviewDecision }, { Value: reviewNote }, { Value: reviewedBy }, { Value: reviewedAt }] },
    Facets             : [
      { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'Run', Target: '@UI.FieldGroup#Main' },
      { $Type: 'UI.ReferenceFacet', ID: 'Agents', Label: 'Agents', Target: 'agentRuns/@UI.PresentationVariant#Pipeline' },
      { $Type: 'UI.ReferenceFacet', ID: 'Review', Label: 'Human review', Target: '@UI.FieldGroup#Review' }
    ]
  }
) {
  ID                @UI.Hidden;
  statusCriticality @UI.Hidden;
  currentAgent      @title: 'Current agent';
  status            @title: 'Status';
  startedAt         @title: 'Started';
  completedAt       @title: 'Finished';
  reviewDecision    @title: 'Decision';
  reviewNote        @title: 'Review note';
  reviewedBy        @title: 'Reviewed by';
  reviewedAt        @title: 'Reviewed at';
  worker            @title: 'Worker'      @Common: { Text: worker.user.name, TextArrangement: #TextOnly };
  job               @title: 'Target job'  @Common: { Text: job.title, TextArrangement: #TextOnly };
};

annotate service.AgentRuns with @(
  UI: {
    HeaderInfo         : { TypeName: 'Agent Run', TypeNamePlural: 'Agent Runs', Title: { Value: agentName } },
    LineItem           : [
      { Value: agentName },
      { Value: status, Criticality: statusCriticality },
      { Value: resultSummary },
      { Value: confidence },
      { Value: requiresHumanReview },
      { Value: startedAt }
    ],
    PresentationVariant: { SortOrder: [{ Property: startedAt, Descending: true }], Visualizations: ['@UI.LineItem'] },
    PresentationVariant #Pipeline: { SortOrder: [{ Property: startedAt }], Visualizations: ['@UI.LineItem'] }
  }
) {
  ID                  @UI.Hidden;
  statusCriticality   @UI.Hidden;
  agentName           @title: 'Agent';
  status              @title: 'Status';
  resultSummary       @title: 'Result';
  confidence          @title: 'Confidence (%)';
  requiresHumanReview @title: 'Needs review';
  humanReviewNote     @title: 'Why it needs review';
  startedAt           @title: 'Started';
  completedAt         @title: 'Finished';
  errorMessage        @title: 'Error';
};

annotate service.AuditLogs with @(
  UI: {
    HeaderInfo         : { TypeName: 'Audit Entry', TypeNamePlural: 'Audit Log', Title: { Value: action } },
    SelectionFields    : [timestamp],
    LineItem           : [{ Value: timestamp }, { Value: action }, { Value: createdBy }],
    PresentationVariant: { Text: 'Audit Log', SortOrder: [{ Property: timestamp, Descending: true }], Visualizations: ['@UI.LineItem'] }
  }
) {
  ID          @UI.Hidden;
  auditLogsID @title: 'Entry ID';
  action      @title: 'Action';
  timestamp   @title: 'Time';
  user        @title: 'User'  @Common: { Text: user.name, TextArrangement: #TextOnly };
};

// ─── Dropdowns and value helps ──────────────────────────────────────

annotate service.WorkerProfiles with { status @Common: { ValueListWithFixedValues, ValueList: {
  CollectionPath: 'Codes', Parameters: [
    { $Type: 'Common.ValueListParameterConstant', ValueListProperty: 'list', Constant: 'worker-status' },
    { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: status, ValueListProperty: 'code' }
  ]
} } };

annotate service.Skills with { skillType @Common: { ValueListWithFixedValues, ValueList: {
  CollectionPath: 'Codes', Parameters: [
    { $Type: 'Common.ValueListParameterConstant', ValueListProperty: 'list', Constant: 'skill-type' },
    { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: skillType, ValueListProperty: 'code' }
  ]
} } };

annotate service.WorkerSkills with { source @Common: { ValueListWithFixedValues, ValueList: {
  CollectionPath: 'Codes', Parameters: [
    { $Type: 'Common.ValueListParameterConstant', ValueListProperty: 'list', Constant: 'skill-source' },
    { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: source, ValueListProperty: 'code' }
  ]
} } };

annotate service.Jobs with { status @Common: { ValueListWithFixedValues, ValueList: {
  CollectionPath: 'Codes', Parameters: [
    { $Type: 'Common.ValueListParameterConstant', ValueListProperty: 'list', Constant: 'job-status' },
    { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: status, ValueListProperty: 'code' }
  ]
} } };

annotate service.Applications with { status @Common: { ValueListWithFixedValues, ValueList: {
  CollectionPath: 'Codes', Parameters: [
    { $Type: 'Common.ValueListParameterConstant', ValueListProperty: 'list', Constant: 'application-status' },
    { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: status, ValueListProperty: 'code' }
  ]
} } };

annotate service.SkillGaps with { severity @Common: { ValueListWithFixedValues, ValueList: {
  CollectionPath: 'Codes', Parameters: [
    { $Type: 'Common.ValueListParameterConstant', ValueListProperty: 'list', Constant: 'severity' },
    { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: severity, ValueListProperty: 'code' }
  ]
} } };

annotate service.Codes with {
  list @UI.Hidden;
  code @title: 'Value';
};

// Workers are picked by name, which is stored on the user
annotate service.WorkerSkills with { worker @Common.ValueList: {
  CollectionPath: 'WorkerProfiles', Parameters: [
    { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: worker_ID, ValueListProperty: 'ID' },
    { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'workerProfilesID' },
    { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'status' }
  ]
} };

annotate service.Applications with { worker @Common.ValueList: {
  CollectionPath: 'WorkerProfiles', Parameters: [
    { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: worker_ID, ValueListProperty: 'ID' },
    { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'workerProfilesID' },
    { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'status' }
  ]
} };

annotate service.SkillGaps with { worker @Common.ValueList: {
  CollectionPath: 'WorkerProfiles', Parameters: [
    { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: worker_ID, ValueListProperty: 'ID' },
    { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'workerProfilesID' },
    { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'status' }
  ]
} };

annotate service.OrchestrationRuns with { worker @Common.ValueList: {
  CollectionPath: 'WorkerProfiles', Parameters: [
    { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: worker_ID, ValueListProperty: 'ID' },
    { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'workerProfilesID' },
    { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'status' }
  ]
} };
