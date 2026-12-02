import BaseController from "./BaseController";
import MessageBox from "sap/m/MessageBox";
import UIComponent from "sap/ui/core/UIComponent";

/**
 * @namespace com.career.orchestrator.controller
 */
export default class Main extends BaseController {
    public sayHello(): void {
        MessageBox.show("Hello World!");
    }

    public onNavToEmployerDashboard(): void {
        const oRouter = UIComponent.getRouterFor(this);
        oRouter.navTo("employerDashboard");
    }

    public onNavToCareerOrchestrator(): void {
        const oRouter = UIComponent.getRouterFor(this);
        oRouter.navTo("careerOrchestrator");
    }
}
