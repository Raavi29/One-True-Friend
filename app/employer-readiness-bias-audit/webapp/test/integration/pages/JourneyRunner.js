sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"employerreadinessbiasaudit/test/integration/pages/EmployersList.gen",
	"employerreadinessbiasaudit/test/integration/pages/EmployersObjectPage.gen"
], function (JourneyRunner, EmployersListGenerated, EmployersObjectPageGenerated) {
    'use strict';

    const runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('employerreadinessbiasaudit') + '/test/flp.html#app-preview',
        pages: {
			onTheEmployersListGenerated: EmployersListGenerated,
			onTheEmployersObjectPageGenerated: EmployersObjectPageGenerated
        },
        async: true
    });

    return runner;
});

