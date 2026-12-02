sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"skillsdiscoveryagent/test/integration/pages/WorkerProfilesObjectPage.gen"
], function (JourneyRunner, WorkerProfilesObjectPageGenerated) {
    'use strict';

    const runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('skillsdiscoveryagent') + '/test/flp.html#app-preview',
        pages: {
			onTheWorkerProfilesObjectPageGenerated: WorkerProfilesObjectPageGenerated
        },
        async: true
    });

    return runner;
});

