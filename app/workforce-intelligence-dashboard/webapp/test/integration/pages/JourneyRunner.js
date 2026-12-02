sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"workforceintelligencedashboard/test/integration/pages/WorkerProfilesList.gen",
	"workforceintelligencedashboard/test/integration/pages/WorkerProfilesObjectPage.gen"
], function (JourneyRunner, WorkerProfilesListGenerated, WorkerProfilesObjectPageGenerated) {
    'use strict';

    const runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('workforceintelligencedashboard') + '/test/flp.html#app-preview',
        pages: {
			onTheWorkerProfilesListGenerated: WorkerProfilesListGenerated,
			onTheWorkerProfilesObjectPageGenerated: WorkerProfilesObjectPageGenerated
        },
        async: true
    });

    return runner;
});

