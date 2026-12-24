# Career Orchestrator

The main screen of One True Friend, written in TypeScript with SAPUI5.

- **Career Orchestrator**: choose a worker and, if you like, a target job, then run the six agents. The page shows their progress, the matches, skills, learning pathways and bias findings, and lets you run one agent again. When an agent asks for a person, you approve or reject the run here.
- **Employer Dashboard**: key figures for one employer, its postings, the workers recommended for them, and the bias findings waiting for a decision.
- **Create Opportunity**: post a job, see at once which wording is biased, and get a ranked list of workers for it.

The home page also links to the six Fiori elements apps.

## Run the App

The app needs the CAP service, so start it from the project root:

```bash
npm install
npm run dev
```

Then open http://localhost:4004/com.career.orchestrator/index.html and sign in as `alice` with an empty password.

## Layout

```
webapp/controller/   one controller per view; BaseController calls the service
webapp/model/        formatters, and orchestration.ts, which turns a run into what the page shows
webapp/view/         XML views
webapp/test/         QUnit tests for the model code and OPA journeys for the home page
```

With the server running, the tests are at http://localhost:4004/com.career.orchestrator/test/testsuite.qunit.html.

## Debug the App

In the browser, you can directly debug the original TypeScript code, which is supplied via sourcemaps (need to be enabled in the browser's developer console if it does not work straight away). If the browser doesn't automatically jump to the TypeScript code when setting breakpoints, use e.g. `Ctrl`/`Cmd` + `P` in Chrome to open the `*.ts` file you want to debug.

## Build the App

### Unoptimized (but quick)

Execute the following command to build the project and get an app that can be deployed:

```sh
npm run build
```

The result is placed into the `dist` folder. To start the generated package, just run

```sh
npm run start:dist
```

Note that `index.html` still loads the UI5 framework from the relative URL `resources/...`, which does not physically exist, but is only provided dynamically by the UI5 tooling. So for an actual deployment you should change this URL to either [the CDN](https://sdk.openui5.org/#/topic/2d3eb2f322ea4a82983c1c62a33ec4ae) or your local deployment of UI5.

(When using yarn, do `yarn build` and `yarn start:dist` instead.)

### Optimized

For an optimized self-contained build (takes longer because the UI5 resources are built, too), do:

```sh
npm run build:opt
```

To start the generated package, again just run:

```sh
npm run start:dist
```

In this case, all UI5 framework resources are also available within the `dist` folder, so the folder can be deployed as-is to any static web server, without changing the bootstrap URL.

With the self-contained build, the bootstrap URL in `index.html` has already been modified to load the newly created `sap-ui-custom.js` for bootstrapping, which contains all app resources as well as all needed UI5 JavaScript resources. Most UI5 resources inside the `dist` folder are for this reason actually **not** needed to run the app. Only the non-JS-files, like translation texts and CSS files, are used and must also be deployed. (Only when for some reason JS files are missing from the optimized self-contained bundle, they are also loaded separately.)

(When using yarn, do `yarn build:opt` and `yarn start:dist` instead.)

## Check the Code

Do the following to run a TypeScript check:

```sh
npm run ts-typecheck
```

This checks the application code for any type errors (but will also complain in case of fundamental syntax issues which break the parsing).

To lint the TypeScript code, do:

```sh
npm run lint
```

(Again, when using yarn, do `yarn ts-typecheck` and `yarn lint` instead.)

## License

This project is licensed under the Apache Software License, version 2.0 except as noted otherwise in the [LICENSE](LICENSE) file.
