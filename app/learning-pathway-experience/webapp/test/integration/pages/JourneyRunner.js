sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"learningpathwayexperience/test/integration/pages/LearningPathwaysList.gen",
	"learningpathwayexperience/test/integration/pages/LearningPathwaysObjectPage.gen"
], function (JourneyRunner, LearningPathwaysListGenerated, LearningPathwaysObjectPageGenerated) {
    'use strict';

    const runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('learningpathwayexperience') + '/test/flp.html#app-preview',
        pages: {
			onTheLearningPathwaysListGenerated: LearningPathwaysListGenerated,
			onTheLearningPathwaysObjectPageGenerated: LearningPathwaysObjectPageGenerated
        },
        async: true
    });

    return runner;
});

