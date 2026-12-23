import Opa5 from "sap/ui/test/Opa5";
import Press from "sap/ui/test/actions/Press";
import Dialog from "sap/m/Dialog";
import UI5Element from "sap/ui/core/Element";

const view = (name: string) => `com.career.orchestrator.view.${name}`;

export default class MainPage extends Opa5 {
	// Actions
	iPressTheTile(id: string) {
		this.waitFor({
			id,
			viewName: view("Main"),
			actions: new Press(),
			errorMessage: `Did not find the tile ${id} on the home page`
		});
	}

	iPressRunWithoutAWorker() {
		this.waitFor({
			id: "runButton",
			viewName: view("CareerOrchestrator"),
			actions: new Press(),
			errorMessage: "Did not find the Run Orchestration button"
		});
	}

	// Assertions
	iShouldSeeAWarning() {
		this.waitFor({
			controlType: "sap.m.Dialog",
			searchOpenDialogs: true,
			success: (dialogs: UI5Element[]) => {
				Opa5.assert.strictEqual((dialogs[0] as Dialog).getTitle(), "Warning", "The page asks for a worker");
			},
			errorMessage: "No warning was shown"
		});
	}

	iShouldSeeTheView(viewName: string, id: string) {
		this.waitFor({
			id,
			viewName: view(viewName),
			success: () => Opa5.assert.ok(true, `${viewName} is open`),
			errorMessage: `${viewName} did not open`
		});
	}
}
