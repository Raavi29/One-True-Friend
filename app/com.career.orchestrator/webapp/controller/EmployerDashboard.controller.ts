import BaseController from "./BaseController";
import JSONModel from "sap/ui/model/json/JSONModel";
import Filter from "sap/ui/model/Filter";
import FilterOperator from "sap/ui/model/FilterOperator";
import ODataListBinding from "sap/ui/model/odata/v4/ODataListBinding";
import Context from "sap/ui/model/odata/v4/Context";
import Control from "sap/ui/core/Control";
import Dialog from "sap/m/Dialog";
import Table from "sap/m/Table";
import IconTabBar from "sap/m/IconTabBar";
import MessageToast from "sap/m/MessageToast";
import { Select$ChangeEvent } from "sap/m/Select";
import { Button$PressEvent } from "sap/m/Button";
import { GenericTile$PressEvent } from "sap/m/GenericTile";

/**
 * Everything about one employer: key figures, postings, recommended workers
 * and the wording the bias audit wants a person to look at.
 *
 * @namespace com.career.orchestrator.controller
 */
export default class EmployerDashboard extends BaseController {
	/** The finding the open dialog is about. */
	private dismissing: Context;

	public onInit(): void {
		const state = new JSONModel({ employerID: "" });
		this.setModel(state, "employer");
		// The select picks the first employer by itself once the list has loaded, so this covers that and every later choice
		state.bindProperty("/employerID").attachChange((): void => void this.refresh());
		this.getRouter().getRoute("employerDashboard").attachPatternMatched(() => void this.refresh());
	}

	private getEmployerID(): string {
		return (this.getModel("employer") as JSONModel).getProperty("/employerID") as string;
	}

	/** A key figure opens the tab with the rows behind it. */
	public onTilePress(event: GenericTile$PressEvent): void {
		(this.byId("tabs") as IconTabBar).setSelectedKey(event.getSource().data("tab") as string);
	}

	public onCreateOpportunity(): void {
		this.navTo("createOpportunity", { "?query": { employer: this.getEmployerID() } });
	}

	public onFindTalent(event: Button$PressEvent): void {
		const { ID } = this.rowOf(event.getSource()).getObject() as { ID: string };
		this.navTo("createOpportunity", { "?query": { employer: this.getEmployerID(), job: ID } });
	}

	public async onApplicationStatusChange(event: Select$ChangeEvent): Promise<void> {
		const select = event.getSource();
		const { ID } = this.rowOf(select).getObject() as { ID: string };
		await this.perform(() => this.callService("setApplicationStatus", { applicationID: ID, status: select.getSelectedKey() }));
	}

	public async onConfirmFlag(event: Button$PressEvent): Promise<void> {
		const row = this.rowOf(event.getSource());
		await this.perform(() => this.callService("one_True_Friend_WinSrv.confirmFlag", {}, row));
	}

	public onDismissFlag(event: Button$PressEvent): void {
		const state = this.getModel("employer") as JSONModel;
		state.setProperty("/dismissNote", "");
		this.dismissing = this.rowOf(event.getSource());
		(this.byId("dismissDialog") as Dialog).open();
	}

	public async onDismissConfirmed(): Promise<void> {
		const note = (this.getModel("employer") as JSONModel).getProperty("/dismissNote") as string;
		this.onDismissCancelled();
		await this.perform(() => this.callService("one_True_Friend_WinSrv.dismissFlag", { note }, this.dismissing));
	}

	public onDismissCancelled(): void {
		(this.byId("dismissDialog") as Dialog).close();
	}

	private rowOf(control: Control): Context {
		return control.getBindingContext() as Context;
	}

	private async perform(change: () => Promise<unknown>): Promise<void> {
		try {
			await change();
			MessageToast.show(await this.getText("saved"));
		} catch (error) {
			this.showError(error);
		}
		await this.refresh();
	}

	/** Load the key figures and point the three tables at the chosen employer. */
	private async refresh(): Promise<void> {
		const employerID = this.getEmployerID();
		if (!employerID) return;

		for (const [tableId, path] of [["jobsTable", "employer_ID"], ["matchesTable", "job/employer_ID"], ["flagsTable", "employer_ID"]]) {
			const binding = (this.byId(tableId) as Table).getBinding("items") as ODataListBinding;
			binding.filter(new Filter(path, FilterOperator.EQ, employerID));
			if (binding.isSuspended()) binding.resume();
			else binding.refresh();
		}
		try {
			const figures = await this.callService<object>("getEmployerDashboard", { employerID });
			(this.getModel("employer") as JSONModel).setProperty("/figures", figures);
		} catch (error) {
			this.showError(error);
		}
	}
}
