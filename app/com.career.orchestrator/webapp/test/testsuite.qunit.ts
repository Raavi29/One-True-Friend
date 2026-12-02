import type {SuiteConfiguration} from "sap/ui/test/starter/config";
export default {
	name: "QUnit test suite for the UI5 Application: com.career.orchestrator",
	defaults: {
		page: "ui5://test-resources/com/career/orchestrator/Test.qunit.html?testsuite={suite}&test={name}",
		qunit: {
			version: 2
		},
		sinon: {
			version: 4
		},
		ui5: {
			language: "EN",
			theme: "sap_horizon"
		},
		coverage: {
			only: ["com/career/orchestrator/"],
			never: ["test-resources/com/career/orchestrator/"]
		},
		loader: {
			paths: {
				"com/career/orchestrator": "../"
			}
		}
	},
	tests: {
		"unit/unitTests": {
			title: "Unit tests for com.career.orchestrator"
		},
		"integration/opaTests": {
			title: "Integration tests for com.career.orchestrator"
		}
	}
} satisfies SuiteConfiguration;
