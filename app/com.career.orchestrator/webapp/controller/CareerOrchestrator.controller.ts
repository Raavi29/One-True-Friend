import BaseController from "./BaseController";
import JSONModel from "sap/ui/model/json/JSONModel";
import MessageBox from "sap/m/MessageBox";
import MessageToast from "sap/m/MessageToast";
import { ListBase$SelectionChangeEvent } from "sap/m/ListBase";
import { Route$PatternMatchedEvent } from "sap/ui/core/routing/Route";
import { AgentRun, Orchestration, toView } from "../model/orchestration";

const EMPTY_RUN = { ...toView({ ID: "", status: "" }), selectedAgent: null as AgentRun };

/**
 * Runs the agent pipeline for a worker and an optional target job, shows what
 * each agent found, and lets a person approve or reject a run that needs a review.
 *
 * @namespace com.career.orchestrator.controller
 */
export default class CareerOrchestrator extends BaseController {
	public onInit(): void {
		this.setModel(new JSONModel({ ...EMPTY_RUN, workerID: "", jobID: "", note: "", running: false }), "orchestration");
		this.getRouter().getRoute("careerOrchestrator").attachPatternMatched((event) => this.onRouteMatched(event));
	}

	private getState(): JSONModel {
		return this.getModel("orchestration") as JSONModel;
	}

	/** Other pages link here with a worker and a job already chosen. */
	private onRouteMatched(event: Route$PatternMatchedEvent): void {
		const query = (event.getParameter("arguments") as { "?query"?: { worker?: string; job?: string } })["?query"];
		if (query?.worker) this.getState().setProperty("/workerID", query.worker);
		if (query?.job) this.getState().setProperty("/jobID", query.job);
	}

	public async onRunOrchestration(): Promise<void> {
		const { workerID, jobID } = this.getState().getData() as { workerID: string; jobID: string };
		if (!workerID) {
			MessageBox.warning(await this.getText("selectWorkerFirst"));
			return;
		}
		this.getState().setData(EMPTY_RUN, true);
		await this.update(() => this.callService<Orchestration>("runOrchestration", { workerID, jobID }));
	}

	public async onRefreshStatus(): Promise<void> {
		await this.update(() => this.loadStatus());
	}

	/** Run the selected agent again, for example after the worker added detail to their narrative. */
	public async onRerunAgent(): Promise<void> {
		const agentName = this.getState().getProperty("/selectedAgent/agentName") as string;
		await this.update(async () => {
			await this.callService("runSingleAgent", { orchestrationID: this.getOrchestrationID(), agentName });
			return this.loadStatus();
		});
		const rerun = (this.getState().getProperty("/agentRuns") as AgentRun[]).find((run) => run.agentName === agentName);
		this.getState().setProperty("/selectedAgent", rerun);
	}

	public async onApprove(): Promise<void> {
		await this.review("approved");
	}

	public async onReject(): Promise<void> {
		if (!(this.getState().getProperty("/note") as string)?.trim()) {
			MessageBox.warning(await this.getText("rejectionNeedsNote"));
			return;
		}
		await this.review("rejected");
	}

	public onAgentSelected(event: ListBase$SelectionChangeEvent): void {
		const item = event.getParameter("listItem");
		this.getState().setProperty("/selectedAgent", item.getBindingContext("orchestration").getObject());
	}

	private getOrchestrationID(): string {
		return this.getState().getProperty("/orchestrationID") as string;
	}

	private loadStatus(): Promise<Orchestration> {
		return this.callService<Orchestration>("getOrchestrationStatus", { orchestrationID: this.getOrchestrationID() });
	}

	private async review(decision: string): Promise<void> {
		const note = this.getState().getProperty("/note") as string;
		await this.update(() =>
			this.callService<Orchestration>("completeReview", { orchestrationID: this.getOrchestrationID(), decision, note })
		);
		this.getState().setProperty("/note", "");
	}

	/** Block the buttons while the service works, then show the run it returns. */
	private async update(request: () => Promise<Orchestration>): Promise<void> {
		this.getState().setProperty("/running", true);
		try {
			const view = toView(await request());
			this.getState().setData(view, true);
			MessageToast.show(await this.getText("runStatus", [view.status]));
		} catch (error) {
			this.showError(error);
		} finally {
			this.getState().setProperty("/running", false);
		}
	}
}
