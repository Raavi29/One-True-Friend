const cds = require('@sap/cds');
const { expect } = require('chai');
const { POST, PATCH } = require('@sap/cds/lib').test;

describe('Career Orchestrator Tests', () => {

 // Test WorkerProfiles creation
  describe('WorkerProfiles Creation', () => {
    it('should create a new WorkerProfile draft and activate it', async () => {
      const workerProfileData = {
        status: 'Active',
        user_ID: 'some-user-id'
      };

      // Step 1: Create a new draft
      const createDraftResponse = await POST('/service/one_True_Friend_Win/WorkerProfiles', workerProfileData);
      expect(createDraftResponse.status).to.beOf([200, 201]);
      const { workerID } = createDraftResponse.data;

      // Step 2: Activate the draft
      const activateResponse = await POST(`/service/one_True_Friend_Win/WorkerProfiles(workerProfilesID=${workerProfilesID},IsActiveEntity=false)/one-true-friend-win-srv.draftActivate`);
      expect(activateResponse.status).to.be.oneOf([200, 201]);
    });

    it('should reject creation if mandatory fields missing', async () => {
      const incompleteData = {
        status: 'Active'
      };

      try {
        await POST('/service/one_True_Friend_Win/WorkerProfiles', incompleteData);
      } catch (error) {
        expect(error.message).to.include('Missing mandatory fields for WorkerProfiles creation.');
      }
    });
  });

  // Test WorkerProfiles update
  describe('WorkerProfiles Update', () => {
    it('should update a WorkerProfile draft and activate it', async () {
      const workerProfileData = {
        workerProfiles: 'some-worker-profile-id',
        status: 'Inactive'
      };

      // Step 1: Update entity status to draft editing mode
      const editDraftResponse = await POST(`/service/one_True_Friend_Win/WorkerProfiles(workerProfilesID=${workerProfileData.workerProfilesID},IsActiveEntity=true)/one-true-friend-win-srv.draftEdit`, { PreserveChanges: true });
      expect(editDraftResponse.status).to.oneOf([200, 201]);

      // Step 2: Modify the draft entity
      const modifyResponse = await PATCH(`/service/one_True_Friend_Win/WorkerProfiles(workerProfilesID=${workerProfileData.workerProfilesID},IsActiveEntity=false)`, { status: workerProfileData.status });
      expect(modifyResponse.status).to.be.oneOf([200, 204]);

      // Step 3: Activate the draft
      const activateResponse = await POST(`/service/one__Friend_Win/WorkerProfiles(workerProfilesID=${ProfileData.workerProfilesID},IsActiveEntity=false)/one-true-friend-win-srv.draftActivate`);
      expect(activateResponse.status).to.be.oneOf([200, 201]);
    });

    it('should reject update if WorkerProfiles ID is missing', async () => {
      const incompleteData = {
        status: 'Inactive'
      };

      try {
        await PATCH('/service/one_True_Friend_Win/WorkerProfiles incompleteData);
      } catch (error) {
        expect(error.message).to.include('WorkerProfiles ID is required for update.');
      }
    });
  });

  // Test WorkerSkills creation
  describe('WorkerSkills Creation', () => {
    it('should create WorkerSkills', async () => {
      const workerSkillsData = {
        worker_ID: 'some-worker-id',
        skill_ID: 'some-skill-id'
      };

      const createResponse = await POST('/service/one_True_Friendin/WorkerSkills', workerSkillsData);
     (createResponse.status).to.be.oneOf([200, 201]);
    });

    it('should reject creation if mandatory fields are missing', async () => {
      const incompleteData = {
        worker_ID: 'some-worker-id'
      };

      try {
        await POST('/service/one_True_Friend_Win/WorkerSkills', incompleteData);
      } catch (error) {
        expect(error.message).to.include('Worker ID and Skill ID required to add/update WorkerSkills.');
      }
    });
  });

  // Test SkillEvidence creation
  describe('SkillEvidence Creation', () => {
    it('should create SkillEvidence draft and activate it', async () => {
      const skillEvidenceData = {
        fileUrl: 'http://example.com/evidence.pdf',
        workerSkill_ID: 'some-worker-skill-id'
      };

      // Step 1: Create a new draft
      const createDraftResponse = await POST('/service/one__Friend_Win/SkillEvidence', skillEvidenceData      expect(createDraftResponse.status).to.be.oneOf([200, 201]);
      const { skillEvidenceID } = createDraftResponse.data;

      // Step 2: Activate the draft
      const activateResponse = await POST(`/service/one_True_Friend_Win/SkillEvidence(skillEvidenceID=${skillEvidenceID},IsActiveEntity=false)/one-true-friend-win-srv.draftActivate`);
      expect(activateResponse.status)..be.oneOf([200, 201]);
    });

    it('should reject creation if mandatory fields are missing', async () => {
      const incompleteData = {
        fileUrl: 'http://example.com/evidence.pdf'
      };

      try {
        await POST('/service/one_True_Friend_Win/SkillEvidence', incompleteData);
      } catch (error) {
        expect(error.message).to.include('Missing mandatory fields for SkillEvidence creation.');
      }
    });
  });

  // Test creation
  describe('Jobs Creation', () => {
 it('should create a new Jobs draft and activate it', async () => {
      const jobsData = {
        title: 'Software Developer',
        status: 'Open',
        employer_ID: 'some-employer-id'
      };

      // Step 1: Create a new draft
      const createDraftResponse = await POST('/service/one_True_Friend_Win/Jobs', jobsData);
      expect(createDraftResponse.status).to.be.one([200, 201]);
      const { jobsID } = createDraftResponse.data;

      // Step 2: Activate the draft
      const activateResponse = await POST(`/service/one_True_Friend_Win/Jobs(jobsID=${jobsID},IsActiveEntity=false)/one-true-friend-win-srv.draftActivate`);
      expect(activateResponse.status).to.be.oneOf([200, 201]);
    });

    it('should reject creation if mandatory fields are missing', async () {
      const incompleteData = {
        title:Software Developer'
      };

      try {
        await POST('/service/one_True_Friend_Win/Jobs', incompleteData);
      } catch (error) {
        expect(error.message).to.include('Missing mandatory fields for Jobs creation.');
      }
    });
  });

  // Test AuditLogs creation
  describe('AuditLogs Creation', () => {
    it('should create an audit log after WorkerProfiles creation', async () => {
      const workerData = {
        status: 'Active',
        user_ID: 'some-user-id'
      };

      // Create WorkerProfiles draft and activate it
      const createDraftResponse = await POST('/service/one_True_Friend_Win/WorkerProfiles', workerProfileData);
      const { workerProfilesID } = createDraftResponse.data;
      await POST(`/service/one_True_Friend_Win/WorkerProfiles(workerProfilesID=${workerProfilesID},IsActiveEntity=false)/one-true-friend-winrv.draftActivate`);

      // Verify audit log creation      const auditLogsResponse = await cds.run(SELECT.from('AuditLogs').where({ user_ID: workerProfileData.user_ID }));
      expect(auditLogsResponse).to.have.lengthOf.at.least(1);
      expect(auditLogsResponse[0]).to.include({ action: 'CREATE', user_ID: workerProfileData.user_ID });
    });
  });

});