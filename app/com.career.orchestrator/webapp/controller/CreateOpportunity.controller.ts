import BaseController from "./BaseController";
import JSONModel from "sap/ui/model/json/JSONModel";
import MessageBox from "sap/m/MessageBox";
import MessageToast from "sap/m/MessageToast";
import { Button$PressEvent } from "sap/m/Button";
import { Route$PatternMatchedEvent } from "sap/ui/core/routing/Route";

interface TalentSearch {
	jobID: string;
	jobTitle: string;
	readinessScore: number;
	biasFindings: object[];
	candidates: { workerID: string }[];
}

const EMPTY_FORM = {
	title: "",
	description: "",
	requiredSkills: "",
	requiredProficiency: 3,
	openings: 1,
	location: "",
	deadline: null as string,
	availability: "",
	workConditions: "",
	payInformation: ""
};

/**
 * Post a job, see what the bias audit says about its wording, and get workers
 * ranked for it. Also shows the ranking for a job that is already posted.
 *
 * @namespace com.career.orchestrator.controller
 */
export default class CreateOpportunity extends BaseController {
	public onInit(): void {
		this.setModel(new JSONModel({ employerID: "", form: { ...EMPTY_FORM }, talent: null, busy: false }), "opportunity");
		this.getRouter().getRoute("createOpportunity").attachPatternMatched((event) => this.onRouteMatched(event));
	}

	private getState(): JSONModel {
		return this.getModel("opportunity") as JSONModel;
	}

	private onRouteMatched(event: Route$PatternMatchedEvent): void {
		const query = (event.getParameter("arguments") as { "?query"?: { employer?: string; job?: string } })["?query"];
		this.getState().setProperty("/form", { ...EMPTY_FORM });
		this.getState().setProperty("/talent", null);
		if (query?.employer) this.getState().setProperty("/employerID", query.employer);
		if (query?.job) void this.findTalent(query.job);
	}

	public async onAnalyzeAndFindTalent(): Promise<void> {
		const { employerID, form } = this.getState().getData() as { employerID: string; form: typeof EMPTY_FORM };
		if (!employerID || !form.title.trim()) {
			MessageBox.warning(await this.getText("opportunityNeedsBasics"));
			return;
		}
		this.getState().setProperty("/busy", true);
		try {
			const job = await this.callService<{ ID: string }>("createOpportunity", {
				employerID,
				opportunity: { ...form, deadline: form.deadline || null }
			});
			MessageToast.show(await this.getText("opportunityPosted"));
			await this.findTalent(job.ID);
		} catch (error) {
			this.showError(error);
		} finally {
			this.getState().setProperty("/busy", false);
		}
	}

	public onNewOpportunity(): void {
		this.getState().setProperty("/form", { ...EMPTY_FORM });
		this.getState().setProperty("/talent", null);
	}

	public onRunAgents(event: Button$PressEvent): void {
		const candidate = event.getSource().getBindingContext("opportunity").getObject() as { workerID: string };
		const job = this.getState().getProperty("/talent/jobID") as string;
		this.navTo("careerOrchestrator", { "?query": { worker: candidate.workerID, job } });
	}

	private async findTalent(jobID: string): Promise<void> {
		try {
			this.getState().setProperty("/talent", await this.callService<TalentSearch>("findTalent", { jobID }));
		} catch (error) {
			this.showError(error);
		}
	}
}
