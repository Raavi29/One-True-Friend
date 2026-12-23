import { AgentRun, latestRuns, toView } from "com/career/orchestrator/model/orchestration";

const run = (agentName: string, more: Partial<AgentRun> = {}): AgentRun => ({
	ID: `${agentName}-${more.startedAt ?? ""}`,
	agentName,
	status: "completed",
	...more
});

QUnit.module("orchestration");

QUnit.test("keeps the newest run of each agent, in pipeline order", (assert) => {
	const runs = latestRuns([
		run("Compliance"),
		run("SkillsDiscovery", { startedAt: "2026-01-01T10:00:05Z" }),
		run("SkillsDiscovery", { startedAt: "2026-01-01T10:00:00Z", status: "failed" })
	]);
	assert.deepEqual(
		runs.map((r) => [r.agentName, r.status]),
		[
			["SkillsDiscovery", "completed"],
			["Compliance", "completed"]
		]
	);
});

QUnit.test("collects results, review reasons and progress", (assert) => {
	const view = toView({
		ID: "1",
		status: "review-needed",
		agentRuns: [
			run("SkillsDiscovery", { outputData: JSON.stringify({ discoveredSkills: [{ name: "Python" }] }) }),
			run("InclusiveMatching", { outputData: JSON.stringify({ matches: [{ jobTitle: "Dev", score: 90 }] }) }),
			run("EmployerReadiness", {
				requiresHumanReview: true,
				humanReviewNote: "Look at this",
				outputData: JSON.stringify({
					audits: [{ jobTitle: "Dev", employerName: "Acme", biasIndicators: [{ matchedText: "young" }] }]
				})
			})
		]
	});
	assert.strictEqual(view.progressLabel, "3 / 6");
	assert.strictEqual(view.progressPercent, 50);
	assert.strictEqual(view.skills[0].name, "Python");
	assert.strictEqual(view.matches[0].score, 90);
	assert.deepEqual(view.reviewReasons, [{ agentName: "EmployerReadiness", note: "Look at this" }]);
	assert.strictEqual(view.findings[0].matchedText, "young");
	assert.strictEqual(view.findings[0].jobTitle, "Dev");
	assert.strictEqual(view.findings[0].employerName, "Acme");
});

QUnit.test("copes with a run that has no results", (assert) => {
	const view = toView({ ID: "1", status: "failed", agentRuns: [run("SkillsDiscovery", { status: "failed", outputData: "not json" })] });
	assert.deepEqual(view.skills, []);
	assert.deepEqual(view.matches, []);
	assert.strictEqual(view.agentRuns[0].outputDataPretty, "{}");
	assert.deepEqual(toView({ ID: "1", status: "running" }).agentRuns, []);
});
