/**
 * Compliance Agent
 * 
 * Validates that the orchestration pipeline results comply with
 * regulatory requirements, data governance rules, and platform policies.
 * 
 * AI Integration Boundary:
 *   - The `evaluateCompliance` function is the LLM integration point.
 *   - Currently uses rule-based checks against a compliance ruleset.
 *   - To connect an LLM: replace with a prompt that evaluates regulatory
 *     compliance given the full orchestration context.
 *   - Input contract:  { orchestrationContext: object, previousAgentOutputs: object }
 *   - Output contract: { violations: Violation[], warnings: Warning[], passed: boolean }
 */
const cds = require('@sap/cds');

// ─── Compliance rules ───────────────────────────────────────────────
const COMPLIANCE_RULES = [
  {
    id: 'DATA-001',
    name: 'Worker consent required',
    category: 'data-governance',
    check: (ctx) => {
      // Worker profile must be in 'active' status (implies consent)
      if (ctx.workerProfile && ctx.workerProfile.status !== 'active') {
        return { passed: false, message: 'Worker profile is not active — consent may not be given' };
      }
      return { passed: true };
    }
  },
  {
    id: 'MATCH-001',
    name: 'Minimum skill evidence for matching',
    category: 'matching-quality',
    check: (ctx) => {
      if (ctx.workerSkillCount < 1) {
        return { passed: false, message: 'Worker has no verified skills — matching cannot proceed safely' };
      }
      return { passed: true };
    }
  },
  {
    id: 'MATCH-002',
    name: 'Match score transparency',
    category: 'matching-quality',
    check: (ctx) => {
      if (ctx.inclusiveMatchingOutput && ctx.inclusiveMatchingOutput.matches) {
        const noRationale = ctx.inclusiveMatchingOutput.matches.filter(m => !m.rationale);
        if (noRationale.length > 0) {
          return { passed: false, message: `${noRationale.length} matches lack scoring rationale` };
        }
      }
      return { passed: true };
    }
  },
  {
    id: 'BIAS-001',
    name: 'High-severity bias must be reviewed',
    category: 'bias-prevention',
    check: (ctx) => {
      if (ctx.employerReadinessOutput && ctx.employerReadinessOutput.highSeverityCount > 0) {
        return {
          passed: false,
          message: `${ctx.employerReadinessOutput.highSeverityCount} high-severity bias indicators not yet reviewed`
        };
      }
      return { passed: true };
    }
  },
  {
    id: 'BIAS-002',
    name: 'Employer readiness threshold',
    category: 'bias-prevention',
    check: (ctx) => {
      if (ctx.employerReadinessOutput && ctx.employerReadinessOutput.averageReadinessScore < 40) {
        return {
          passed: false,
          message: `Employer readiness score (${ctx.employerReadinessOutput.averageReadinessScore}%) below minimum threshold of 40%`
        };
      }
      return { passed: true };
    }
  },
  {
    id: 'AUDIT-001',
    name: 'Audit trail completeness',
    category: 'audit',
    check: (ctx) => {
      const requiredAgents = ['SkillsDiscovery', 'MarketIntelligence', 'InclusiveMatching'];
      const completedAgents = ctx.completedAgents || [];
      const missing = requiredAgents.filter(a => !completedAgents.includes(a));
      if (missing.length > 0) {
        return { passed: false, message: `Required agents not completed: ${missing.join(', ')}` };
      }
      return { passed: true };
    }
  },
  {
    id: 'QUALITY-001',
    name: 'Minimum confidence threshold',
    category: 'quality',
    check: (ctx) => {
      const lowConfidenceAgents = (ctx.agentConfidences || []).filter(a => a.confidence < 30);
      if (lowConfidenceAgents.length > 0) {
        return {
          passed: false,
          message: `Low confidence agents: ${lowConfidenceAgents.map(a => `${a.name}(${a.confidence}%)`).join(', ')}`
        };
      }
      return { passed: true };
    }
  },
];

/**
 * AI Integration Point — evaluateCompliance
 */
async function evaluateCompliance(context) {
  const violations = [];
  const warnings = [];
  let passedCount = 0;

  for (const rule of COMPLIANCE_RULES) {
    try {
      const result = rule.check(context);
      if (result.passed) {
        passedCount++;
      } else {
        const entry = {
          ruleID: rule.id,
          ruleName: rule.name,
          category: rule.category,
          message: result.message
        };
        // Data governance and bias prevention failures are violations; others are warnings
        if (['data-governance', 'bias-prevention'].includes(rule.category)) {
          violations.push(entry);
        } else {
          warnings.push(entry);
        }
      }
    } catch (err) {
      warnings.push({
        ruleID: rule.id,
        ruleName: rule.name,
        category: rule.category,
        message: `Rule evaluation error: ${err.message}`
      });
    }
  }

  return {
    violations,
    warnings,
    passed: violations.length === 0,
    checkedRules: COMPLIANCE_RULES.length,
    passedRules: passedCount
  };
}

/**
 * Main agent execution function.
 */
async function execute({ workerID, jobID, db, previousOutputs }) {
  const { WorkerProfiles, WorkerSkills, AgentRuns } = db.entities('One_True_Friend_Win');

  // 1. Build compliance context from previous agent outputs
  const worker = await SELECT.one.from(WorkerProfiles).where({ ID: workerID });
  const workerSkillCount = await SELECT.from(WorkerSkills).where({ worker_ID: workerID }).columns('ID');

  const context = {
    workerProfile: worker,
    workerSkillCount: workerSkillCount.length,
    completedAgents: [],
    agentConfidences: []
  };

  // Extract outputs from previous agents in this orchestration
  if (previousOutputs) {
    if (previousOutputs.SkillsDiscovery) {
      context.completedAgents.push('SkillsDiscovery');
      context.agentConfidences.push({
        name: 'SkillsDiscovery',
        confidence: previousOutputs.SkillsDiscovery.confidence || 0
      });
    }
    if (previousOutputs.MarketIntelligence) {
      context.completedAgents.push('MarketIntelligence');
      context.marketIntelligenceOutput = previousOutputs.MarketIntelligence.outputData || {};
      context.agentConfidences.push({
        name: 'MarketIntelligence',
        confidence: previousOutputs.MarketIntelligence.confidence || 0
      });
    }
    if (previousOutputs.LearningPathway) {
      context.completedAgents.push('LearningPathway');
      context.agentConfidences.push({
        name: 'LearningPathway',
        confidence: previousOutputs.LearningPathway.confidence || 0
      });
    }
    if (previousOutputs.InclusiveMatching) {
      context.completedAgents.push('InclusiveMatching');
      context.inclusiveMatchingOutput = previousOutputs.InclusiveMatching.outputData || {};
      context.agentConfidences.push({
        name: 'InclusiveMatching',
        confidence: previousOutputs.InclusiveMatching.confidence || 0
      });
    }
    if (previousOutputs.EmployerReadiness) {
      context.completedAgents.push('EmployerReadiness');
      context.employerReadinessOutput = previousOutputs.EmployerReadiness.outputData || {};
      context.agentConfidences.push({
        name: 'EmployerReadiness',
        confidence: previousOutputs.EmployerReadiness.confidence || 0
      });
    }
  }

  // 2. Evaluate compliance (AI integration point)
  const result = await evaluateCompliance(context);

  // 3. Build result
  const flags = [];
  if (result.violations.length > 0) flags.push(`violations:${result.violations.length}`);
  if (result.warnings.length > 0) flags.push(`warnings:${result.warnings.length}`);
  if (result.passed) flags.push('all-clear');
  const needsReview = result.violations.length > 0;

  return {
    status: 'completed',
    outputData: result,
    resultSummary: result.passed
      ? `Compliance passed (${result.passedRules}/${result.checkedRules} rules, ${result.warnings.length} warnings)`
      : `Compliance FAILED: ${result.violations.length} violations, ${result.warnings.length} warnings`,
    confidence: result.passed ? 90 : 40,
    flags: flags.join(','),
    requiresHumanReview: needsReview,
    humanReviewNote: needsReview
      ? `Compliance violations: ${result.violations.map(v => v.ruleID).join(', ')}`
      : ''
  };
}

module.exports = { execute, evaluateCompliance };
