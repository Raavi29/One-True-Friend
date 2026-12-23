import formatter from "com/career/orchestrator/model/formatter";

QUnit.module("formatter");

QUnit.test("colours statuses by what they mean", (assert) => {
	assert.strictEqual(formatter.statusState("completed"), "Success");
	assert.strictEqual(formatter.statusState("review-needed"), "Warning");
	assert.strictEqual(formatter.statusState("failed"), "Error");
	assert.strictEqual(formatter.statusState("something else"), "None");
});

QUnit.test("colours scores at 40 and 70", (assert) => {
	assert.strictEqual(formatter.scoreState(70), "Success");
	assert.strictEqual(formatter.scoreState(40), "Warning");
	assert.strictEqual(formatter.scoreState(39), "Error");
	assert.strictEqual(formatter.scoreState(undefined), "None");
});

QUnit.test("makes names and lists readable", (assert) => {
	assert.strictEqual(formatter.agentTitle("SkillsDiscovery"), "Skills Discovery");
	assert.strictEqual(formatter.list(["Python", "SEO"]), "Python, SEO");
	assert.strictEqual(formatter.list(null), "");
	assert.strictEqual(formatter.percent(null), "0%");
	assert.strictEqual(formatter.dateTime(""), "");
});
