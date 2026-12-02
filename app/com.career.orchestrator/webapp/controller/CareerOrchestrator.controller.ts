import BaseController from "./BaseController";
import History from "sap/ui/core/routing/History";
import UIComponent from "sap/ui/core/UIComponent";
import JSONModel from "sap/ui/model/json/JSONModel";
import ODataModel from "sap/ui/model/odata/v4/ODataModel";
import MessageBox from "sap/m/MessageBox";
import MessageToast from "sap/m/MessageToast";
import Event from "sap/ui/base/Event";

/**
 * Career Orchestrator controller.
 *
 * Invokes the backend orchestration pipeline (unbound OData V4 action
 * `runOrchestration`) and displays live agent execution status in the
 * timeline / table.
 *
 * Backend contract:
 *   - Action:   POST  /odata/v4/one_True_Friend_WinSrv/runOrchestration
 *               Body: { workerID: UUID, jobID: UUID | null }
 *               Returns: OrchestrationRuns with expanded agentRuns
 *   - Function: GET   /odata/v4/one_True_Friend_WinSrv/getOrchestrationStatus(...)
 *               Returns: OrchestrationRuns with agentRuns + parsed output
 *
 * @namespace com.career.orchestrator.controller
 */
export default class CareerOrchestrator extends BaseController {

    private static readonly AGENT_SEQUENCE = [
        "SkillsDiscovery",
        "MarketIntelligence",
        "LearningPathway",
        "InclusiveMatching",
        "EmployerReadiness",
        "Compliance"
    ];

    public onInit(): void {
        const router = UIComponent.getRouterFor(this);
        router.getRoute("careerOrchestrator")!.attachPatternMatched(this.onRouteMatched, this);

        // Local view-scoped model tracks the currently-viewed orchestration
        const orchestrationModel = new JSONModel({
            workerID: null,
            jobID: null,
            orchestrationID: null,
            status: null,
            currentAgent: null,
            startedAt: null,
            completedAt: null,
            agentRuns: [],
            progressPercent: 0,
            progressLabel: "",
            running: false,
            selectedAgent: null
        });
        this.getView()!.setModel(orchestrationModel, "orchestration");
    }

    public onNavBack(): void {
        const sPreviousHash = History.getInstance().getPreviousHash();
        if (sPreviousHash !== undefined) {
            window.history.go(-1);
        } else {
            this.getRouter().navTo("main", {}, undefined, true);
        }
    }

    private onRouteMatched(): void {
        // Nothing to do — data is loaded by the OData model as ComboBoxes bind.
    }

    /**
     * Trigger a full orchestration run against the backend.
     */
    public async onRunOrchestration(): Promise<void> {
        const model = this.getView()!.getModel("orchestration") as JSONModel;
        const data = model.getData();

        if (!data.workerID) {
            MessageBox.warning("Please select a worker before running the orchestration.");
            return;
        }

        model.setProperty("/running", true);
        model.setProperty("/status", "running");
        model.setProperty("/agentRuns", []);
        model.setProperty("/orchestrationID", null);
        model.setProperty("/selectedAgent", null);
        model.setProperty("/progressPercent", 0);
        model.setProperty("/progressLabel", "Starting…");

        try {
            const oDataModel = this.getView()!.getModel() as ODataModel;
            const actionBinding = oDataModel.bindContext("/runOrchestration(...)");
            actionBinding.setParameter("workerID", data.workerID);
            if (data.jobID) actionBinding.setParameter("jobID", data.jobID);

            await actionBinding.invoke();
            const result: any = actionBinding.getBoundContext().getObject();

            // Result is the OrchestrationRuns entity — we now have an ID.
            const orchestrationID = result?.ID;
            if (!orchestrationID) {
                throw new Error("Backend returned no orchestration ID");
            }
            model.setProperty("/orchestrationID", orchestrationID);
            MessageToast.show("Orchestration launched");

            // Fetch the full status (with agent runs) from the function import
            await this.loadOrchestrationStatus(orchestrationID);
        } catch (err) {
            const msg = (err as Error)?.message || String(err);
            MessageBox.error(`Orchestration failed: ${msg}`);
            model.setProperty("/status", "failed");
        } finally {
            model.setProperty("/running", false);
        }
    }

    /**
     * Refresh the current orchestration status from the backend.
     */
    public async onRefreshStatus(): Promise<void> {
        const model = this.getView()!.getModel("orchestration") as JSONModel;
        const orchestrationID = model.getProperty("/orchestrationID");
        if (!orchestrationID) return;
        await this.loadOrchestrationStatus(orchestrationID);
        MessageToast.show("Status refreshed");
    }

    /**
     * Load the OrchestrationRun record + expanded agent runs from the
     * `getOrchestrationStatus` function import.
     */
    private async loadOrchestrationStatus(orchestrationID: string): Promise<void> {
        const oDataModel = this.getView()!.getModel() as ODataModel;
        const fnBinding = oDataModel.bindContext(
            `/getOrchestrationStatus(orchestrationID=${orchestrationID})`
        );
        await fnBinding.requestObject();
        const result: any = fnBinding.getBoundContext().getObject();

        this.applyOrchestrationResult(result);
    }

    /**
     * Apply a status response to the view model.
     */
    private applyOrchestrationResult(result: any): void {
        const model = this.getView()!.getModel("orchestration") as JSONModel;

        const agentRuns = Array.isArray(result?.agentRuns) ? [...result.agentRuns] : [];

        // Sort by pipeline order for deterministic display
        agentRuns.sort((a: any, b: any) => {
            const ai = CareerOrchestrator.AGENT_SEQUENCE.indexOf(a.agentName);
            const bi = CareerOrchestrator.AGENT_SEQUENCE.indexOf(b.agentName);
            return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
        });

        // Pre-parse outputData JSON for the detail pane
        for (const run of agentRuns) {
            try {
                const parsed = run.outputData ? JSON.parse(run.outputData) : {};
                run.outputDataPretty = JSON.stringify(parsed, null, 2);
            } catch {
                run.outputDataPretty = run.outputData || "";
            }
        }

        const total = CareerOrchestrator.AGENT_SEQUENCE.length;
        const done = agentRuns.filter((r: any) =>
            r.status === "completed" || r.status === "failed"
        ).length;
        const progressPercent = Math.round((done / total) * 100);

        model.setProperty("/orchestrationID", result?.ID);
        model.setProperty("/status", result?.status || "pending");
        model.setProperty("/currentAgent", result?.currentAgent || "");
        model.setProperty("/startedAt", result?.startedAt || "");
        model.setProperty("/completedAt", result?.completedAt || "");
        model.setProperty("/agentRuns", agentRuns);
        model.setProperty("/progressPercent", progressPercent);
        model.setProperty("/progressLabel", `${done} / ${total} agents complete`);
    }

    /**
     * Show the details panel for the agent selected in the table.
     */
    public onAgentSelected(event: Event): void {
        const item = (event.getParameters() as any).listItem;
        if (!item) return;
        const ctx = item.getBindingContext("orchestration");
        if (!ctx) return;
        const model = this.getView()!.getModel("orchestration") as JSONModel;
        model.setProperty("/selectedAgent", ctx.getObject());
    }
}
