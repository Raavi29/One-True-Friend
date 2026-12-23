import { ValueState } from "sap/ui/core/library";

const STATES: Record<string, ValueState> = {
	completed: ValueState.Success,
	hired: ValueState.Success,
	dismissed: ValueState.Success,
	failed: ValueState.Error,
	rejected: ValueState.Error,
	"review-needed": ValueState.Warning,
	confirmed: ValueState.Warning,
	running: ValueState.Information,
	open: ValueState.Information,
	interview: ValueState.Information
};

const SEVERITIES: Record<string, ValueState> = {
	high: ValueState.Error,
	medium: ValueState.Warning,
	low: ValueState.Information
};

export default {
	/** Colour for the status of a run, a posting, an application or a bias flag. */
	statusState: (status: string): ValueState => STATES[status] ?? ValueState.None,

	severityState: (severity: string): ValueState => SEVERITIES[severity] ?? ValueState.None,

	/** Colour for a score or confidence from 0 to 100. */
	scoreState: (score: number): ValueState => {
		if (score === null || score === undefined) return ValueState.None;
		return score >= 70 ? ValueState.Success : score >= 40 ? ValueState.Warning : ValueState.Error;
	},

	percent: (value: number): string => `${value ?? 0}%`,

	list: (values: string[]): string => (values ?? []).join(", "),

	/** "SkillsDiscovery" to "Skills Discovery" */
	agentTitle: (name: string): string => (name ?? "").replace(/([a-z])([A-Z])/g, "$1 $2"),

	dateTime: (timestamp: string): string => (timestamp ? new Date(timestamp).toLocaleString() : "")
};
