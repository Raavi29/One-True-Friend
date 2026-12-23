import BaseController from "./BaseController";

/**
 * @namespace com.career.orchestrator.controller
 */
export default class Main extends BaseController {
	public onNavToCareerOrchestrator(): void {
		this.navTo("careerOrchestrator");
	}

	public onNavToEmployerDashboard(): void {
		this.navTo("employerDashboard");
	}

	public onNavToCreateOpportunity(): void {
		this.navTo("createOpportunity");
	}
}
