using { one_True_Friend_WinSrv } from '../srv/service.cds';

annotate one_True_Friend_WinSrv.Users with @UI.HeaderInfo: { TypeName: 'User', TypeNamePlural: 'Users', Title: { Value: usersID } };
annotate one_True_Friend_WinSrv.Users with {
  ID @UI.Hidden @Common.Text: { $value: usersID, ![@UI.TextArrangement]: #TextOnly }
};
annotate one_True_Friend_WinSrv.Users with @UI.Identification: [{ Value: usersID }];
annotate one_True_Friend_WinSrv.Users with {
  roles1 @Common.ValueList: {
    CollectionPath: 'Roles',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: roles1_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'rolesID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'name'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.Users with {
  usersID @title: 'ID';
  name @title: 'Name';
  email @title: 'Email';
  role @title: 'Role';
  createdAt @title: 'Created At';
  createdBy @title: 'Created By';
  modifiedAt @title: 'Modified At';
  modifiedBy @title: 'Modified By'
};

annotate one_True_Friend_WinSrv.Users with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: usersID },
 { $Type: 'UI.DataField', Value: name },
 { $Type: 'UI.DataField', Value: email },
 { $Type: 'UI.DataField', Value: role },
    { $Type: 'UI.DataField', Label: 'Role', Value: roles1_ID }
];

annotate one_True_Friend_WinSrv.Users with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: usersID },
 { $Type: 'UI.DataField', Value: name },
 { $Type: 'UI.DataField', Value: email },
 { $Type: 'UI.DataField', Value: role },
 { $Type: 'UI.DataField', Value: createdAt },
 { $Type: 'UI.DataField', Value: createdBy },
 { $Type: 'UI.DataField', Value: modifiedAt },
 { $Type: 'UI.DataField', Value: modifiedBy },
    { $Type: 'UI.DataField', Label: 'Role', Value: roles1_ID }
  ]
};

annotate one_True_Friend_WinSrv.Users with {
  roles1 @Common.Text: { $value: roles1.rolesID, ![@UI.TextArrangement]: #TextOnly }
};

annotate one_True_Friend_WinSrv.Users with {
  roles @Common.Label: 'Roles';
  roles1 @Common.Label: 'Role'
};

annotate one_True_Friend_WinSrv.Users with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate one_True_Friend_WinSrv.Users with @UI.SelectionFields: [
  roles1_ID
];

annotate one_True_Friend_WinSrv.Roles with @UI.HeaderInfo: { TypeName: 'Role', TypeNamePlural: 'Roles', Title: { Value: rolesID } };
annotate one_True_Friend_WinSrv.Roles with {
  ID @UI.Hidden @Common.Text: { $value: rolesID, ![@UI.TextArrangement]: #TextOnly }
};
annotate one_True_Friend_WinSrv.Roles with @UI.Identification: [{ Value: rolesID }];
annotate one_True_Friend_WinSrv.Roles with {
  users1 @Common.ValueList: {
    CollectionPath: 'Users',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: users1_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'usersID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'name'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'email'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'role'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdBy'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedBy'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.Roles with {
  rolesID @title: 'ID';
  name @title: 'Name'
};

annotate one_True_Friend_WinSrv.Roles with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: rolesID },
 { $Type: 'UI.DataField', Value: name },
    { $Type: 'UI.DataField', Label: 'User', Value: users1_ID }
];

annotate one_True_Friend_WinSrv.Roles with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: rolesID },
 { $Type: 'UI.DataField', Value: name },
    { $Type: 'UI.DataField', Label: 'User', Value: users1_ID }
  ]
};

annotate one_True_Friend_WinSrv.Roles with {
  users1 @Common.Text: { $value: users1.usersID, ![@UI.TextArrangement]: #TextOnly }
};

annotate one_True_Friend_WinSrv.Roles with {
  users @Common.Label: 'Users';
  users1 @Common.Label: 'User'
};

annotate one_True_Friend_WinSrv.Roles with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate one_True_Friend_WinSrv.Roles with @UI.SelectionFields: [
  users1_ID
];

annotate one_True_Friend_WinSrv.WorkerProfiles with @UI.HeaderInfo: { TypeName: 'WorkerProfile', TypeNamePlural: 'WorkerProfiles', Title: { Value: workerProfilesID } };
annotate one_True_Friend_WinSrv.WorkerProfiles with {
  ID @UI.Hidden @Common.Text: { $value: workerProfilesID, ![@UI.TextArrangement]: #TextOnly }
};
annotate one_True_Friend_WinSrv.WorkerProfiles with @UI.Identification: [{ Value: workerProfilesID }];
annotate one_True_Friend_WinSrv.WorkerProfiles with {
  user @Common.ValueList: {
    CollectionPath: 'Users',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: user_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'usersID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'name'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'email'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'role'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdBy'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedBy'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.WorkerProfiles with {
  workerProfilesID @title: 'ID';
  status @title: 'Status';
  createdAt @title: 'Created At';
  createdBy @title: 'Created By';
  modifiedAt @title: 'Modified At';
  modifiedBy @title: 'Modified By'
};

annotate one_True_Friend_WinSrv.WorkerProfiles with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: workerProfilesID },
 { $Type: 'UI.DataField', Value: status },
    { $Type: 'UI.DataField', Label: 'User', Value: user_ID }
];

annotate one_True_Friend_WinSrv.WorkerProfiles with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: workerProfilesID },
 { $Type: 'UI.DataField', Value: status },
 { $Type: 'UI.DataField', Value: createdAt },
 { $Type: 'UI.DataField', Value: createdBy },
 { $Type: 'UI.DataField', Value: modifiedAt },
 { $Type: 'UI.DataField', Value: modifiedBy },
    { $Type: 'UI.DataField', Label: 'User', Value: user_ID }
  ]
};

annotate one_True_Friend_WinSrv.WorkerProfiles with {
  user @Common.Text: { $value: user.usersID, ![@UI.TextArrangement]: #TextOnly }
};

annotate one_True_Friend_WinSrv.WorkerProfiles with {
  user @Common.Label: 'User';
  skills @Common.Label: 'Skills'
};

annotate one_True_Friend_WinSrv.WorkerProfiles with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' },
  { $Type : 'UI.ReferenceFacet', ID : 'WorkerSkills', Target : 'skills/@UI.LineItem' }
];

annotate one_True_Friend_WinSrv.WorkerProfiles with @UI.SelectionFields: [
  user_ID
];

annotate one_True_Friend_WinSrv.Skills with @UI.HeaderInfo: { TypeName: 'Skill', TypeNamePlural: 'Skills', Title: { Value: skillsID } };
annotate one_True_Friend_WinSrv.Skills with {
  ID @UI.Hidden @Common.Text: { $value: skillsID, ![@UI.TextArrangement]: #TextOnly }
};
annotate one_True_Friend_WinSrv.Skills with @UI.Identification: [{ Value: skillsID }];
annotate one_True_Friend_WinSrv.Skills with {
  category @Common.ValueList: {
    CollectionPath: 'SkillCategories',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: category_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'skillCategoriesID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'name'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.Skills with {
  skillsID @title: 'ID';
  name @title: 'Name';
  createdAt @title: 'Created At';
  createdBy @title: 'Created By';
  modifiedAt @title: 'Modified At';
  modifiedBy @title: 'Modified By'
};

annotate one_True_Friend_WinSrv.Skills with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: skillsID },
 { $Type: 'UI.DataField', Value: name },
    { $Type: 'UI.DataField', Label: 'Category', Value: category_ID }
];

annotate one_True_Friend_WinSrv.Skills with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: skillsID },
 { $Type: 'UI.DataField', Value: name },
 { $Type: 'UI.DataField', Value: createdAt },
 { $Type: 'UI.DataField', Value: createdBy },
 { $Type: 'UI.DataField', Value: modifiedAt },
 { $Type: 'UI.DataField', Value: modifiedBy },
    { $Type: 'UI.DataField', Label: 'Category', Value: category_ID }
  ]
};

annotate one_True_Friend_WinSrv.Skills with {
  category @Common.Text: { $value: category.skillCategoriesID, ![@UI.TextArrangement]: #TextOnly }
};

annotate one_True_Friend_WinSrv.Skills with {
  workerSkills @Common.Label: 'Worker Skills';
  category @Common.Label: 'Category'
};

annotate one_True_Friend_WinSrv.Skills with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate one_True_Friend_WinSrv.Skills with @UI.SelectionFields: [
  category_ID
];

annotate one_True_Friend_WinSrv.SkillCategories with @UI.HeaderInfo: { TypeName: 'SkillCategory', TypeNamePlural: 'SkillCategories', Title: { Value: skillCategoriesID } };
annotate one_True_Friend_WinSrv.SkillCategories with {
  ID @UI.Hidden @Common.Text: { $value: skillCategoriesID, ![@UI.TextArrangement]: #TextOnly }
};
annotate one_True_Friend_WinSrv.SkillCategories with @UI.Identification: [{ Value: skillCategoriesID }];
annotate one_True_Friend_WinSrv.SkillCategories with {
  skillCategoriesID @title: 'ID';
  name @title: 'Name'
};

annotate one_True_Friend_WinSrv.SkillCategories with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: skillCategoriesID },
 { $Type: 'UI.DataField', Value: name }
];

annotate one_True_Friend_WinSrv.SkillCategories with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: skillCategoriesID },
 { $Type: 'UI.DataField', Value: name }
  ]
};

annotate one_True_Friend_WinSrv.SkillCategories with {
  skills @Common.Label: 'Skills'
};

annotate one_True_Friend_WinSrv.SkillCategories with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate one_True_Friend_WinSrv.SkillCategories with @UI.SelectionFields: [
  skillCategoriesID
];

annotate one_True_Friend_WinSrv.WorkerSkills with @UI.HeaderInfo: { TypeName: 'WorkerSkill', TypeNamePlural: 'WorkerSkills' };
annotate one_True_Friend_WinSrv.WorkerSkills with {
  worker @Common.ValueList: {
    CollectionPath: 'WorkerProfiles',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: worker_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'workerProfilesID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'status'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdBy'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedBy'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.WorkerSkills with {
  skill @Common.ValueList: {
    CollectionPath: 'Skills',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: skill_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'skillsID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'name'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdBy'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedBy'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.WorkerSkills with {
  evidence @Common.ValueList: {
    CollectionPath: 'SkillEvidence',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: evidence_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'skillEvidenceID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'fileUrl'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.WorkerSkills with @UI.LineItem: [
    { $Type: 'UI.DataField', Label: 'Skill', Value: skill_ID },
    { $Type: 'UI.DataField', Label: 'Evidence', Value: evidence_ID }
];

annotate one_True_Friend_WinSrv.WorkerSkills with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
    { $Type: 'UI.DataField', Label: 'Skill', Value: skill_ID },
    { $Type: 'UI.DataField', Label: 'Evidence', Value: evidence_ID }
  ]
};

annotate one_True_Friend_WinSrv.WorkerSkills with {
  worker @Common.Text: { $value: worker.workerProfilesID, ![@UI.TextArrangement]: #TextOnly };
  skill @Common.Text: { $value: skill.skillsID, ![@UI.TextArrangement]: #TextOnly };
  evidence @Common.Text: { $value: evidence.skillEvidenceID, ![@UI.TextArrangement]: #TextOnly }
};

annotate one_True_Friend_WinSrv.WorkerSkills with {
  worker @Common.Label: 'Worker';
  skill @Common.Label: 'Skill';
  evidence @Common.Label: 'Evidence'
};

annotate one_True_Friend_WinSrv.WorkerSkills with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate one_True_Friend_WinSrv.WorkerSkills with @UI.SelectionFields: [
  worker_ID,
  skill_ID,
  evidence_ID
];

annotate one_True_Friend_WinSrv.SkillEvidence with @UI.HeaderInfo: { TypeName: 'SkillEvidence', TypeNamePlural: 'SkillEvidences', Title: { Value: skillEvidenceID } };
annotate one_True_Friend_WinSrv.SkillEvidence with {
  ID @UI.Hidden @Common.Text: { $value: skillEvidenceID, ![@UI.TextArrangement]: #TextOnly }
};
annotate one_True_Friend_WinSrv.SkillEvidence with @UI.Identification: [{ Value: skillEvidenceID }];
annotate one_True_Friend_WinSrv.SkillEvidence with {
  workerSkill @Common.ValueList: {
    CollectionPath: 'WorkerSkills',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: workerSkill_ID, 
        ValueListProperty: 'ID'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.SkillEvidence with {
  skillEvidenceID @title: 'ID';
  fileUrl @title: 'File URL'
};

annotate one_True_Friend_WinSrv.SkillEvidence with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: skillEvidenceID },
 { $Type: 'UI.DataField', Value: fileUrl },
    { $Type: 'UI.DataField', Label: 'Worker Skill', Value: workerSkill_ID }
];

annotate one_True_Friend_WinSrv.SkillEvidence with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: skillEvidenceID },
 { $Type: 'UI.DataField', Value: fileUrl },
    { $Type: 'UI.DataField', Label: 'Worker Skill', Value: workerSkill_ID }
  ]
};

annotate one_True_Friend_WinSrv.SkillEvidence with {
  workerSkill @Common.Label: 'Worker Skill'
};

annotate one_True_Friend_WinSrv.SkillEvidence with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate one_True_Friend_WinSrv.SkillEvidence with @UI.SelectionFields: [
  workerSkill_ID
];

annotate one_True_Friend_WinSrv.Jobs with @UI.HeaderInfo: { TypeName: 'Job', TypeNamePlural: 'Jobs', Title: { Value: jobsID } };
annotate one_True_Friend_WinSrv.Jobs with {
  ID @UI.Hidden @Common.Text: { $value: jobsID, ![@UI.TextArrangement]: #TextOnly }
};
annotate one_True_Friend_WinSrv.Jobs with @UI.Identification: [{ Value: jobsID }];
annotate one_True_Friend_WinSrv.Jobs with {
  employer @Common.ValueList: {
    CollectionPath: 'Employers',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: employer_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'employersID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'name'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.Jobs with {
  jobsID @title: 'ID';
  title @title: 'Title';
  status @title: 'Status';
  createdAt @title: 'Created At';
  createdBy @title: 'Created By';
  modifiedAt @title: 'Modified At';
  modifiedBy @title: 'Modified By'
};

annotate one_True_Friend_WinSrv.Jobs with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: jobsID },
 { $Type: 'UI.DataField', Value: title },
 { $Type: 'UI.DataField', Value: status },
    { $Type: 'UI.DataField', Label: 'Employer', Value: employer_ID }
];

annotate one_True_Friend_WinSrv.Jobs with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: jobsID },
 { $Type: 'UI.DataField', Value: title },
 { $Type: 'UI.DataField', Value: status },
 { $Type: 'UI.DataField', Value: createdAt },
 { $Type: 'UI.DataField', Value: createdBy },
 { $Type: 'UI.DataField', Value: modifiedAt },
 { $Type: 'UI.DataField', Value: modifiedBy },
    { $Type: 'UI.DataField', Label: 'Employer', Value: employer_ID }
  ]
};

annotate one_True_Friend_WinSrv.Jobs with {
  employer @Common.Text: { $value: employer.employersID, ![@UI.TextArrangement]: #TextOnly }
};

annotate one_True_Friend_WinSrv.Jobs with {
  employer @Common.Label: 'Employer';
  applications @Common.Label: 'Applications'
};

annotate one_True_Friend_WinSrv.Jobs with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate one_True_Friend_WinSrv.Jobs with @UI.SelectionFields: [
  employer_ID
];

annotate one_True_Friend_WinSrv.Employers with @UI.HeaderInfo: { TypeName: 'Employer', TypeNamePlural: 'Employers', Title: { Value: employersID } };
annotate one_True_Friend_WinSrv.Employers with {
  ID @UI.Hidden @Common.Text: { $value: employersID, ![@UI.TextArrangement]: #TextOnly }
};
annotate one_True_Friend_WinSrv.Employers with @UI.Identification: [{ Value: employersID }];
annotate one_True_Friend_WinSrv.Employers with {
  employersID @title: 'ID';
  name @title: 'Name'
};

annotate one_True_Friend_WinSrv.Employers with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: employersID },
 { $Type: 'UI.DataField', Value: name }
];

annotate one_True_Friend_WinSrv.Employers with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: employersID },
 { $Type: 'UI.DataField', Value: name }
  ]
};

annotate one_True_Friend_WinSrv.Employers with {
  jobs @Common.Label: 'Jobs'
};

annotate one_True_Friend_WinSrv.Employers with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate one_True_Friend_WinSrv.Employers with @UI.SelectionFields: [
  employersID
];

annotate one_True_Friend_WinSrv.Applications with @UI.HeaderInfo: { TypeName: 'Application', TypeNamePlural: 'Applications', Title: { Value: applicationsID } };
annotate one_True_Friend_WinSrv.Applications with {
  ID @UI.Hidden @Common.Text: { $value: applicationsID, ![@UI.TextArrangement]: #TextOnly }
};
annotate one_True_Friend_WinSrv.Applications with @UI.Identification: [{ Value: applicationsID }];
annotate one_True_Friend_WinSrv.Applications with {
  job @Common.ValueList: {
    CollectionPath: 'Jobs',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: job_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'jobsID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'title'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'status'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdBy'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedBy'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.Applications with {
  worker @Common.ValueList: {
    CollectionPath: 'WorkerProfiles',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: worker_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'workerProfilesID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'status'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdBy'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedBy'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.Applications with {
  applicationsID @title: 'ID';
  status @title: 'Status'
};

annotate one_True_Friend_WinSrv.Applications with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: applicationsID },
 { $Type: 'UI.DataField', Value: status },
    { $Type: 'UI.DataField', Label: 'Job', Value: job_ID },
    { $Type: 'UI.DataField', Label: 'Worker', Value: worker_ID }
];

annotate one_True_Friend_WinSrv.Applications with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: applicationsID },
 { $Type: 'UI.DataField', Value: status },
    { $Type: 'UI.DataField', Label: 'Job', Value: job_ID },
    { $Type: 'UI.DataField', Label: 'Worker', Value: worker_ID }
  ]
};

annotate one_True_Friend_WinSrv.Applications with {
  job @Common.Text: { $value: job.jobsID, ![@UI.TextArrangement]: #TextOnly };
  worker @Common.Text: { $value: worker.workerProfilesID, ![@UI.TextArrangement]: #TextOnly }
};

annotate one_True_Friend_WinSrv.Applications with {
  job @Common.Label: 'Job';
  worker @Common.Label: 'Worker'
};

annotate one_True_Friend_WinSrv.Applications with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate one_True_Friend_WinSrv.Applications with @UI.SelectionFields: [
  job_ID,
  worker_ID
];

annotate one_True_Friend_WinSrv.SkillGaps with @UI.HeaderInfo: { TypeName: 'SkillGap', TypeNamePlural: 'SkillGaps', Title: { Value: skillGapsID } };
annotate one_True_Friend_WinSrv.SkillGaps with {
  ID @UI.Hidden @Common.Text: { $value: skillGapsID, ![@UI.TextArrangement]: #TextOnly }
};
annotate one_True_Friend_WinSrv.SkillGaps with @UI.Identification: [{ Value: skillGapsID }];
annotate one_True_Friend_WinSrv.SkillGaps with {
  worker @Common.ValueList: {
    CollectionPath: 'WorkerProfiles',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: worker_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'workerProfilesID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'status'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdBy'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedBy'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.SkillGaps with {
  skillGapsID @title: 'ID';
  gapDescription @title: 'Gap Description';
  createdAt @title: 'Created At';
  createdBy @title: 'Created By';
  modifiedAt @title: 'Modified At';
  modifiedBy @title: 'Modified By'
};

annotate one_True_Friend_WinSrv.SkillGaps with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: skillGapsID },
 { $Type: 'UI.DataField', Value: gapDescription },
    { $Type: 'UI.DataField', Label: 'Worker', Value: worker_ID }
];

annotate one_True_Friend_WinSrv.SkillGaps with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: skillGapsID },
 { $Type: 'UI.DataField', Value: gapDescription },
 { $Type: 'UI.DataField', Value: createdAt },
 { $Type: 'UI.DataField', Value: createdBy },
 { $Type: 'UI.DataField', Value: modifiedAt },
 { $Type: 'UI.DataField', Value: modifiedBy },
    { $Type: 'UI.DataField', Label: 'Worker', Value: worker_ID }
  ]
};

annotate one_True_Friend_WinSrv.SkillGaps with {
  worker @Common.Text: { $value: worker.workerProfilesID, ![@UI.TextArrangement]: #TextOnly }
};

annotate one_True_Friend_WinSrv.SkillGaps with {
  worker @Common.Label: 'Worker'
};

annotate one_True_Friend_WinSrv.SkillGaps with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate one_True_Friend_WinSrv.SkillGaps with @UI.SelectionFields: [
  worker_ID
];

annotate one_True_Friend_WinSrv.LearningPathways with @UI.HeaderInfo: { TypeName: 'LearningPathway', TypeNamePlural: 'LearningPathways', Title: { Value: learningPathwaysID } };
annotate one_True_Friend_WinSrv.LearningPathways with {
  ID @UI.Hidden @Common.Text: { $value: learningPathwaysID, ![@UI.TextArrangement]: #TextOnly }
};
annotate one_True_Friend_WinSrv.LearningPathways with @UI.Identification: [{ Value: learningPathwaysID }];
annotate one_True_Friend_WinSrv.LearningPathways with {
  skillGap @Common.ValueList: {
    CollectionPath: 'SkillGaps',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: skillGap_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'skillGapsID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'gapDescription'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdBy'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedBy'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.LearningPathways with {
  learningPathwaysID @title: 'ID';
  name @title: 'Name'
};

annotate one_True_Friend_WinSrv.LearningPathways with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: learningPathwaysID },
 { $Type: 'UI.DataField', Value: name },
    { $Type: 'UI.DataField', Label: 'Skill Gap', Value: skillGap_ID }
];

annotate one_True_Friend_WinSrv.LearningPathways with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: learningPathwaysID },
 { $Type: 'UI.DataField', Value: name },
    { $Type: 'UI.DataField', Label: 'Skill Gap', Value: skillGap_ID }
  ]
};

annotate one_True_Friend_WinSrv.LearningPathways with {
  skillGap @Common.Text: { $value: skillGap.skillGapsID, ![@UI.TextArrangement]: #TextOnly }
};

annotate one_True_Friend_WinSrv.LearningPathways with {
  skillGap @Common.Label: 'Skill Gap'
};

annotate one_True_Friend_WinSrv.LearningPathways with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate one_True_Friend_WinSrv.LearningPathways with @UI.SelectionFields: [
  skillGap_ID
];

annotate one_True_Friend_WinSrv.AuditLogs with @UI.HeaderInfo: { TypeName: 'AuditLog', TypeNamePlural: 'AuditLogs', Title: { Value: auditLogsID } };
annotate one_True_Friend_WinSrv.AuditLogs with {
  ID @UI.Hidden @Common.Text: { $value: auditLogsID, ![@UI.TextArrangement]: #TextOnly }
};
annotate one_True_Friend_WinSrv.AuditLogs with @UI.Identification: [{ Value: auditLogsID }];
annotate one_True_Friend_WinSrv.AuditLogs with {
  user @Common.ValueList: {
    CollectionPath: 'Users',
    Parameters    : [
      {
        $Type            : 'Common.ValueListParameterInOut',
        LocalDataProperty: user_ID, 
        ValueListProperty: 'ID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'usersID'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'name'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'email'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'role'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'createdBy'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedAt'
      },
      {
        $Type            : 'Common.ValueListParameterDisplayOnly',
        ValueListProperty: 'modifiedBy'
      },
    ],
  }
};
annotate one_True_Friend_WinSrv.AuditLogs with {
  auditLogsID @title: 'ID';
  action @title: 'Action';
  timestamp @title: 'Timestamp';
  createdAt @title: 'Created At';
  createdBy @title: 'Created By';
  modifiedAt @title: 'Modified At';
  modifiedBy @title: 'Modified By'
};

annotate one_True_Friend_WinSrv.AuditLogs with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: auditLogsID },
 { $Type: 'UI.DataField', Value: action },
 { $Type: 'UI.DataField', Value: timestamp },
    { $Type: 'UI.DataField', Label: 'User', Value: user_ID }
];

annotate one_True_Friend_WinSrv.AuditLogs with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: auditLogsID },
 { $Type: 'UI.DataField', Value: action },
 { $Type: 'UI.DataField', Value: timestamp },
 { $Type: 'UI.DataField', Value: createdAt },
 { $Type: 'UI.DataField', Value: createdBy },
 { $Type: 'UI.DataField', Value: modifiedAt },
 { $Type: 'UI.DataField', Value: modifiedBy },
    { $Type: 'UI.DataField', Label: 'User', Value: user_ID }
  ]
};

annotate one_True_Friend_WinSrv.AuditLogs with {
  user @Common.Text: { $value: user.usersID, ![@UI.TextArrangement]: #TextOnly }
};

annotate one_True_Friend_WinSrv.AuditLogs with {
  user @Common.Label: 'User'
};

annotate one_True_Friend_WinSrv.AuditLogs with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate one_True_Friend_WinSrv.AuditLogs with @UI.SelectionFields: [
  user_ID
];

