/**
 * Turns the service's answer about an orchestration into what the page shows.
 * No UI5 in here, so it can be tested on its own.
 */

export const AGENT_SEQUENCE = [
	"SkillsDiscovery",
	"MarketIntelligence",
	"LearningPathway",
	"InclusiveMatching",
	"EmployerReadiness",
	"Compliance"
];

export interface AgentRun {
	ID: string;
	agentName: string;
	status: string;
	startedAt?: string;
	completedAt?: string;
	outputData?: string;
	resultSummary?: string;
	confidence?: number;
	flags?: string;
	requiresHumanReview?: boolean;
	humanReviewNote?: string;
	errorMessage?: string;
	outputDataPretty?: string;
}

export interface Orchestration {
	ID: string;
	status: string;
	startedAt?: string;
	completedAt?: string;
	reviewDecision?: string;
	reviewNote?: string;
	reviewedBy?: string;
	agentRuns?: AgentRun[];
}

interface Skill {
	name: string;
	type: string;
	confidence: number;
	evidence: string;
}

interface Match {
	jobTitle: string;
	score: number;
	traditionalScore: number;
	rationale: string;
}

interface Recommendation {
	skillName: string;
	pathwayName: string;
	provider: string;
	durationDays: number;
	url: string;
	priority: string;
}

interface Finding {
	jobTitle: string;
	employerName: string;
	type: string;
	severity: string;
	matchedText: string;
	suggestion: string;
	status: string;
}

export interface OrchestrationView {
	orchestrationID: string;
	status: string;
	startedAt: string;
	completedAt: string;
	reviewDecision: string;
	reviewNote: string;
	reviewedBy: string;
	agentRuns: AgentRun[];
	progressPercent: number;
	progressLabel: string;
	reviewReasons: { agentName: string; note: string }[];
	skills: Skill[];
	matches: Match[];
	recommendations: Recommendation[];
	findings: Finding[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Output = Record<string, any>;

function parseOutput(run?: AgentRun): Output {
	try {
		return (JSON.parse(run?.outputData || "{}") as Output) ?? {};
	} catch {
		return {};
	}
}

/** The newest run of each agent, in pipeline order. */
export function latestRuns(runs: AgentRun[]): AgentRun[] {
	return AGENT_SEQUENCE.map((name) =>
		runs
			.filter((run) => run.agentName === name)
			.sort((a, b) => (a.startedAt ?? "").localeCompare(b.startedAt ?? ""))
			.at(-1)
	).filter(Boolean);
}

export function toView(orchestration: Orchestration): OrchestrationView {
	const agentRuns = latestRuns(orchestration.agentRuns ?? []).map((run) => ({
		...run,
		outputDataPretty: JSON.stringify(parseOutput(run), null, 2)
	}));
	const outputOf = (name: string) => parseOutput(agentRuns.find((run) => run.agentName === name));
	const finished = agentRuns.filter((run) => run.status === "completed" || run.status === "failed").length;

	return {
		orchestrationID: orchestration.ID,
		status: orchestration.status,
		startedAt: orchestration.startedAt ?? "",
		completedAt: orchestration.completedAt ?? "",
		reviewDecision: orchestration.reviewDecision ?? "",
		reviewNote: orchestration.reviewNote ?? "",
		reviewedBy: orchestration.reviewedBy ?? "",
		agentRuns,
		progressPercent: Math.round((finished / AGENT_SEQUENCE.length) * 100),
		progressLabel: `${finished} / ${AGENT_SEQUENCE.length}`,
		reviewReasons: agentRuns
			.filter((run) => run.requiresHumanReview)
			.map((run) => ({ agentName: run.agentName, note: run.humanReviewNote || run.resultSummary || "" })),
		skills: (outputOf("SkillsDiscovery").discoveredSkills ?? []) as Skill[],
		matches: (outputOf("InclusiveMatching").matches ?? []) as Match[],
		recommendations: (outputOf("LearningPathway").recommendations ?? []) as Recommendation[],
		findings: ((outputOf("EmployerReadiness").audits ?? []) as Output[]).flatMap((audit) =>
			(audit.biasIndicators as Finding[]).map((finding) => ({
				...finding,
				jobTitle: audit.jobTitle as string,
				employerName: audit.employerName as string
			}))
		)
	};
}
