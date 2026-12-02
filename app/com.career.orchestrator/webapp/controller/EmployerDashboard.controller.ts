import BaseController from "./BaseController";
import History from "sap/ui/core/routing/History";
import UIComponent from "sap/ui/core/UIComponent";

/**
 * @namespace com.career.orchestrator.controller
 */
export default class EmployerDashboard extends BaseController {
    public onInit(): void {
        const router = UIComponent.getRouterFor(this);
        router.getRoute("employerDashboard").attachPatternMatched(this.onRouteMatched, this);
    }

    public onNavBack(): void {
        const sPreviousHash = History.getInstance().getPreviousHash();
        if (sPreviousHash !== undefined) {
            window.history.go(-1);
        } else {
            this.getRouter().navTo("main", {}, undefined, true);
        }
    }

    private onRouteMatched(event: any): void {
        this.getView().bindElement({
            path: "/Employers('current')",
            model: ""
        });
    }

    public onCreateOpportunity(): void {
        const oRouter = UIComponent.getRouterFor(this);
        oRouter.navTo("createOpportunity");
    }

    public onViewMatches(): void {
        // Implement view matches functionality
    }

    public onReviewBiasAudit(): void {
        // Implement review bias audit functionality
    }

    public onReviewOpportunityStatus(): void {
        // Implement review opportunity status functionality
    }
}
