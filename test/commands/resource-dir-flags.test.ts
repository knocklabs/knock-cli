import * as path from "node:path";

import KnockMgmt from "@knocklabs/mgmt";
import * as fs from "fs-extra";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import AudienceValidate from "@/commands/audience/validate";
import BroadcastValidate from "@/commands/broadcast/validate";
import GoalValidate from "@/commands/goal/validate";
import GuideValidate from "@/commands/guide/validate";
import EmailLayoutValidate from "@/commands/layout/validate";
import MessageTypeValidate from "@/commands/message-type/validate";
import PartialValidate from "@/commands/partial/validate";
import ReusableRequestValidate from "@/commands/reusable-request/validate";
import TranslationValidate from "@/commands/translation/validate";
import WarehouseSyncValidate from "@/commands/warehouse-sync/validate";
import WorkflowValidate from "@/commands/workflow/validate";
import KnockApiV1 from "@/lib/api-v1";
import { sandboxDir } from "@/lib/helpers/const";

import { expect, test } from "../support/oclif-test";

// Covers using a resource directory flag (e.g. --workflows-dir) with a single
// resource, for every resource that has one.

type Methods = {
  target: any;
  pull: string;
  push: string;
  validate: string;
};

type ResourceCase = {
  command: string;
  flag: string;
  file: string;
  validateCommand: any;
  methods: Methods;
  // The resource as the API returns it.
  data: any;
  // Wraps the resource in a push or validate response.
  wrap: (data: any) => any;
  // Wraps the resource in a pull response.
  wrapPull?: (data: any) => any;
  key?: string;
  missingKeyError?: string;
};

const v1Methods = (name: string): Methods => ({
  target: KnockApiV1.prototype,
  pull: `get${name}`,
  push: `upsert${name}`,
  validate: `validate${name}`,
});

const mgmtMethods = (target: any): Methods => ({
  target,
  pull: "retrieve",
  push: "upsert",
  validate: "validate",
});

const v1Wrap = (name: string) => (data: any) =>
  factory.resp({ data: { [name]: data } });

const KEY = "my-resource";
const OTHER_KEY = "other-resource";
const CUSTOM_DIR = "custom-dir";

const missingKey = (arg: string, flag: string) =>
  `Provide a ${arg} arg or the --all flag when using --${flag}`;

const goalData = {
  key: KEY,
  name: "Goal",
  condition: { event: { event_type: "integration_source" } },
};

const cases: ResourceCase[] = [
  {
    command: "audience",
    flag: "audiences-dir",
    file: "audience.json",
    validateCommand: AudienceValidate,
    methods: mgmtMethods(KnockMgmt.Audiences.prototype),
    data: factory.audience({ key: KEY }),
    wrap: (audience) => ({ audience }),
    wrapPull: (audience) => audience,
    missingKeyError: missingKey("audienceKey", "audiences-dir"),
  },
  {
    command: "broadcast",
    flag: "broadcasts-dir",
    file: "broadcast.json",
    validateCommand: BroadcastValidate,
    methods: v1Methods("Broadcast"),
    data: factory.broadcast({ key: KEY }),
    wrap: v1Wrap("broadcast"),
    missingKeyError: missingKey("broadcastKey", "broadcasts-dir"),
  },
  {
    command: "goal",
    flag: "goals-dir",
    file: "goal.json",
    validateCommand: GoalValidate,
    methods: mgmtMethods(KnockMgmt.Goals.prototype),
    data: goalData,
    wrap: (goal) => ({ goal }),
    wrapPull: (goal) => goal,
    missingKeyError: missingKey("goalKey", "goals-dir"),
  },
  {
    command: "guide",
    flag: "guides-dir",
    file: "guide.json",
    validateCommand: GuideValidate,
    methods: v1Methods("Guide"),
    data: factory.guide({ key: KEY }),
    wrap: v1Wrap("guide"),
    missingKeyError: missingKey("guideKey", "guides-dir"),
  },
  {
    command: "layout",
    flag: "layouts-dir",
    file: "layout.json",
    validateCommand: EmailLayoutValidate,
    methods: v1Methods("EmailLayout"),
    data: factory.emailLayout({ key: KEY }),
    wrap: v1Wrap("email_layout"),
    missingKeyError: missingKey("emailLayoutKey", "layouts-dir"),
  },
  {
    command: "message-type",
    flag: "message-types-dir",
    file: "message_type.json",
    validateCommand: MessageTypeValidate,
    methods: v1Methods("MessageType"),
    data: factory.messageType({ key: KEY }),
    wrap: v1Wrap("message_type"),
    missingKeyError: missingKey("messageTypeKey", "message-types-dir"),
  },
  {
    command: "partial",
    flag: "partials-dir",
    file: "partial.json",
    validateCommand: PartialValidate,
    methods: v1Methods("Partial"),
    data: factory.partial({ key: KEY }),
    wrap: v1Wrap("partial"),
    missingKeyError: missingKey("partialKey", "partials-dir"),
  },
  {
    command: "reusable-request",
    flag: "reusable-requests-dir",
    file: "reusable_request.json",
    validateCommand: ReusableRequestValidate,
    methods: v1Methods("ReusableRequest"),
    data: factory.reusableRequest({ key: KEY }),
    wrap: v1Wrap("reusable_request"),
    missingKeyError: missingKey("reusableRequestKey", "reusable-requests-dir"),
  },
  {
    // Translations are keyed by locale, and live in <locale>/<ref>.json.
    command: "translation",
    flag: "translations-dir",
    file: "en.json",
    validateCommand: TranslationValidate,
    methods: v1Methods("Translation"),
    data: factory.translation(),
    wrap: v1Wrap("translation"),
    key: "en",
    missingKeyError:
      "At least one of translation ref arg or --all flag must be given",
  },
  {
    command: "warehouse-sync",
    flag: "warehouse-syncs-dir",
    file: "warehouse_sync.json",
    validateCommand: WarehouseSyncValidate,
    methods: v1Methods("WarehouseSync"),
    data: factory.warehouseSync({ key: KEY }),
    wrap: v1Wrap("warehouse_sync"),
    missingKeyError: missingKey("warehouseSyncKey", "warehouse-syncs-dir"),
  },
  {
    command: "workflow",
    flag: "workflows-dir",
    file: "workflow.json",
    validateCommand: WorkflowValidate,
    methods: v1Methods("Workflow"),
    data: factory.workflow({ key: KEY }),
    wrap: v1Wrap("workflow"),
    missingKeyError: missingKey("workflowKey", "workflows-dir"),
  },
];

const assertSentFromCustomDir = (stub: any) => {
  sinon.assert.calledOnce(stub);

  const sent = JSON.stringify(stub.firstCall.args);
  expect(sent).to.contain("From custom dir");
  expect(sent).to.not.contain("From default dir");
};

const currCwd = process.cwd();

describe("commands with a resource directory flag, for a single resource", () => {
  beforeEach(() => {
    fs.removeSync(sandboxDir);
    fs.ensureDirSync(sandboxDir);
    process.chdir(sandboxDir);
  });
  afterEach(() => {
    process.chdir(currCwd);
    fs.removeSync(sandboxDir);
  });

  for (const c of cases) {
    const key = c.key ?? KEY;
    const otherKey = c.command === "translation" ? "fr" : OTHER_KEY;
    const otherFile = c.command === "translation" ? "fr.json" : c.file;
    const flag = `--${c.flag}`;
    const { target, pull, push, validate } = c.methods;
    const wrapPull = c.wrapPull ?? ((data) => factory.resp({ data }));

    const setup = () =>
      test
        .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
        .stub(KnockApiV1.prototype, "whoami", (stub) =>
          stub.resolves(factory.resp({ data: factory.whoami() })),
        )
        .stub(target, pull, (stub) => stub.resolves(wrapPull(c.data)))
        .stub(target, push, (stub) => stub.resolves(c.wrap(c.data)))
        .stub(target, validate, (stub) => stub.resolves(c.wrap(c.data)));

    // The same resource in the default location and in the custom directory,
    // plus another resource to run the command from.
    const writeLocalFiles = () => {
      fs.outputJsonSync(path.resolve(sandboxDir, key, c.file), {
        name: "From default dir",
      });
      fs.outputJsonSync(path.resolve(sandboxDir, CUSTOM_DIR, key, c.file), {
        name: "From custom dir",
      });
      fs.outputJsonSync(path.resolve(sandboxDir, otherKey, otherFile), {
        name: "From another resource",
      });
    };

    describe(`knock ${c.command}`, () => {
      setup()
        .do(writeLocalFiles)
        .stub(c.validateCommand, "validateAll", (stub) => stub.resolves([]))
        .stdout()
        .command([`${c.command} push`, key, flag, CUSTOM_DIR])
        .it(`push reads one from ${flag}`, () => {
          assertSentFromCustomDir(target[push]);
        });

      setup()
        .do(writeLocalFiles)
        .stdout()
        .command([`${c.command} validate`, key, flag, CUSTOM_DIR])
        .it(`validate reads one from ${flag}`, () => {
          assertSentFromCustomDir(target[validate]);
        });

      setup()
        .do(writeLocalFiles)
        .do(() => process.chdir(path.resolve(sandboxDir, otherKey)))
        .stdout()
        .command([`${c.command} validate`, key, flag, `../${CUSTOM_DIR}`])
        .it(`validate uses ${flag} over the current directory`, () => {
          assertSentFromCustomDir(target[validate]);
        });

      setup()
        .stdout()
        .command([`${c.command} pull`, key, flag, CUSTOM_DIR, "--force"])
        .it(`pull writes one into ${flag}`, () => {
          sinon.assert.calledOnce(target[pull]);

          const written = path.resolve(sandboxDir, CUSTOM_DIR, key, c.file);
          expect(fs.pathExistsSync(written)).to.equal(true);
          expect(fs.pathExistsSync(path.resolve(sandboxDir, key))).to.equal(
            false,
          );
        });

      setup()
        .do(writeLocalFiles)
        .do(() => fs.removeSync(path.resolve(sandboxDir, CUSTOM_DIR)))
        .do(() => process.chdir(path.resolve(sandboxDir, otherKey)))
        .stdout()
        .command([
          `${c.command} pull`,
          key,
          flag,
          `../${CUSTOM_DIR}`,
          "--force",
        ])
        .it(`pull uses ${flag} over the current directory`, () => {
          const written = path.resolve(sandboxDir, CUSTOM_DIR, key, c.file);
          expect(fs.pathExistsSync(written)).to.equal(true);
        });

      for (const verb of ["push", "validate", "pull"]) {
        setup()
          .stdout()
          .command([`${c.command} ${verb}`, flag, CUSTOM_DIR])
          .catch((error) => expect(error.message).to.equal(c.missingKeyError))
          .it(`${verb} errors with ${flag} but no key or --all`);
      }
    });
  }
});
