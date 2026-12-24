/**
 * Opens all seven apps in a real browser against a running CAP server and
 * uses them the way a person would. Run with: npm run test:ui
 *
 * The apps load SAPUI5 from the SAP CDN. Without access to it, set
 * UI5_MIRROR to the address of a local copy, for example http://localhost:8136
 */
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { chromium } = require('playwright');

const PORT = process.env.PORT || 4104;
const BASE = `http://localhost:${PORT}`;
const { UI5_MIRROR, SCREENSHOTS } = process.env;
const TIMEOUT = 60_000;

let server, browser;

before(async () => {
  server = spawn(process.execPath, [require.resolve('@sap/cds/bin/serve.js')], {
    cwd: path.join(__dirname, '../..'),
    env: { ...process.env, PORT, CDS_PLUGIN_UI5_LAZY_LOADING: 'true' }
  });
  await new Promise((resolve, reject) => {
    let log = '';
    const read = chunk => { log += chunk; if (log.includes('launched in')) resolve(); };
    server.stdout.on('data', read);
    server.stderr.on('data', read);
    server.on('exit', code => reject(new Error(`The server stopped with code ${code}\n${log}`)));
  });
  browser = await chromium.launch();
}, { timeout: TIMEOUT });

after(async () => {
  await browser?.close();
  server?.kill();
});

/** Open an app, hand its page to the test and fail on any error the page or the service reports. */
async function withApp(app, use) {
  const context = await browser.newContext({ httpCredentials: { username: 'alice', password: '' }, viewport: { width: 1360, height: 900 } });
  context.setDefaultTimeout(TIMEOUT);
  if (UI5_MIRROR) {
    await context.route(/^https:\/\/ui5\.sap\.com\//, async route => {
      const response = await fetch(route.request().url().replace(/^https:\/\/ui5\.sap\.com\/([\d.]+\/)?/, `${UI5_MIRROR}/`));
      await route.fulfill({
        status: response.status,
        headers: { 'content-type': response.headers.get('content-type') || '', 'access-control-allow-origin': '*' },
        body: Buffer.from(await response.arrayBuffer())
      });
    });
  }
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', error => problems.push(String(error)));
  page.on('response', async response => {
    if (!response.url().includes('/service/') || response.status() === 401) return;
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
    // A batch answers 200 even when a request in it failed
    else if (response.url().endsWith('$batch')) {
      const failed = (await response.text().catch(() => '')).match(/^HTTP\/1\.1 [45]\d\d.*$/m);
      if (failed) problems.push(`${failed[0].trim()} in ${response.url()}`);
    }
  });
  try {
    await page.goto(`${BASE}/${app}/index.html`);
    await use(page);
    assert.deepEqual(problems, []);
  } finally {
    if (SCREENSHOTS) await page.screenshot({ path: path.join(SCREENSHOTS, `${app}.png`) });
    await context.close();
  }
}

const row = (page, text) => page.locator('tr.sapMLIB').filter({ hasText: text }).locator('visible=true').first();
const button = (page, name) => page.getByRole('button', { name, exact: true }).locator('visible=true').first();
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).locator('visible=true').first();
const see = (page, text) => page.getByText(text).locator('visible=true').first().waitFor();

describe('Apps in the browser', { concurrency: 3, timeout: 5 * TIMEOUT }, () => {
  it('Career Orchestrator: runs the six agents and lets a person approve the result', () => withApp('com.career.orchestrator', async page => {
    await page.locator('[id$=tileOrchestrator]').click();
    await page.locator('[id$=workerSelect-arrow]').click();
    await page.getByRole('option', { name: /Alice Johnson/ }).click();
    await page.locator('[id$=runButton]').click();
    await see(page, 'review-needed');
    await see(page, '6 / 6');
    await button(page, 'Approve').click();
    await see(page, 'completed');
  }));

  it('Skills Discovery Agent: finds skills in a worker\'s background', () => withApp('skillsdiscoveryagent', async page => {
    await row(page, 'Bob Smith').click();
    await heading(page, 'Bob Smith').waitFor();
    await button(page, 'Discover Skills').click();
    await row(page, 'agent-discovered').waitFor();
  }));

  it('Learning Pathways: shows whose gap a course closes and how far they are', () => withApp('learningpathwayexperience', async page => {
    await row(page, 'Digital Marketing Basics').click();
    await heading(page, 'Digital Marketing Basics').waitFor();
    await see(page, '60 of 100');
  }));

  it('Employer Readiness Audit: decides a bias finding', () => withApp('employerreadinessbiasaudit', async page => {
    await row(page, 'Creative Designs Co.').click();
    await heading(page, 'Creative Designs Co.').waitFor();
    await row(page, 'rockstar').locator('[role=checkbox], [role=radio]').first().click();
    await button(page, 'Confirm').click();
    await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click();
    await row(page, 'confirmed').waitFor();
  }));

  it('Surveyor Dashboard: registers a surveyed person as a worker', () => withApp('surveyordashboard', async page => {
    await row(page, '12 Lake Road').click();
    await heading(page, '12 Lake Road').waitFor();
    await row(page, 'Meera Das').click();
    await heading(page, 'Meera Das').waitFor();
    await button(page, 'Register as Worker').click();
    await page.locator('[id*=workerProfile_ID]').filter({ hasText: 'Meera Das' }).first().waitFor();
  }));

  it('Workforce Intelligence: shows workers, matches, gaps and pipeline runs', () => withApp('workforceintelligencedashboard', async page => {
    await row(page, 'Alice Johnson').waitFor();
    for (const tab of ['Matches', 'Skill Gaps', 'Pipeline Runs']) await page.getByRole('tab', { name: new RegExp(tab) }).click();
  }));

  it('Workforce Data: shows workers, skills, jobs and the audit log', () => withApp('workforceintelligencedashboard1', async page => {
    await row(page, 'Alice Johnson').waitFor();
    await page.getByRole('tab', { name: /Jobs/ }).click();
    await row(page, 'Community Kitchen Coordinator').click();
    await heading(page, 'Community Kitchen Coordinator').waitFor();
  }));
});
