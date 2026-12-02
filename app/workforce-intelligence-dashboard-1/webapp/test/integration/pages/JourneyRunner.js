sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"workforceintelligencedashboard1/test/integration/pages/WorkerProfilesList.gen",
	"workforceintelligencedashboard1/test/integration/pages/WorkerProfilesObjectPage.gen"
], function (JourneyRunner, WorkerProfilesListGenerated, WorkerProfilesObjectPageGenerated) {
    'use strict';

    const runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('workforceintelligencedashboard1') + '/test/flp.html#app-preview',
        pages: {
			onTheWorkerProfilesListGenerated: WorkerProfilesListGenerated,
			onTheWorkerProfilesObjectPageGenerated: WorkerProfilesObjectPageGenerated
        },
        async: true
    });

    return runner;
});

