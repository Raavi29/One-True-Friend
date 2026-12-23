import opaTest from "sap/ui/test/opaQunit";
import MainPage from "./pages/MainPage";

const onTheMainPage = new MainPage();

QUnit.module("Home page");

opaTest("Opens the orchestrator and asks for a worker before it runs", function () {
	onTheMainPage.iStartMyUIComponent({ componentConfig: { name: "com.career.orchestrator" } });

	onTheMainPage.iPressTheTile("tileOrchestrator");
	onTheMainPage.iPressRunWithoutAWorker();

	onTheMainPage.iShouldSeeAWarning();

	onTheMainPage.iTeardownMyApp();
});

opaTest("Opens the employer dashboard", function () {
	onTheMainPage.iStartMyUIComponent({ componentConfig: { name: "com.career.orchestrator" } });

	onTheMainPage.iPressTheTile("tileEmployer");

	onTheMainPage.iShouldSeeTheView("EmployerDashboard", "employerSelect");

	onTheMainPage.iTeardownMyApp();
});

opaTest("Opens the form for a new opportunity", function () {
	onTheMainPage.iStartMyUIComponent({ componentConfig: { name: "com.career.orchestrator" } });

	onTheMainPage.iPressTheTile("tileOpportunity");

	onTheMainPage.iShouldSeeTheView("CreateOpportunity", "analyzeButton");

	onTheMainPage.iTeardownMyApp();
});
