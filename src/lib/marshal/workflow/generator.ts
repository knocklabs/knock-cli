import * as path from "node:path";

import { Channel } from "@knocklabs/mgmt/resources/channels";
import { assign, get, zip } from "lodash";

import { FILEPATH_MARKER } from "@/lib/marshal/shared/const.isomorphic";
import { WorkflowDirContext } from "@/lib/run-context";
import * as Templates from "@/lib/templates";

import { WithAnnotation } from "../shared/types";
import { WORKFLOW_JSON, WorkflowDirBundle } from "./processor.isomorphic";
import { readWorkflowDir } from "./reader";
import {
  ChannelStepData,
  StepType,
  WorkflowData,
  WorkflowStepData,
} from "./types";
import { writeWorkflowDirFromBundle, writeWorkflowDirFromData } from "./writer";

const newTemplateFilePath = (
  stepRef: string,
  fileName: string,
  fileExt: string,
): string => path.join(stepRef, `${fileName}.${fileExt}`).toLowerCase();

/*
 * The key of the first channel, or a placeholder to replace by hand when the
 * account has no channel of the type, or its channels weren't looked up.
 */
const channelKeyOrPlaceholder = (
  channelType: Channel["type"],
  channels: Channel[] = [],
): string => channels[0]?.key ?? `<${channelType.toUpperCase()} CHANNEL KEY>`;

export const placeholderChannelKeysNotice = (fileName: string): string =>
  "‣ You aren't logged in, so your account's channels weren't looked up. " +
  `Replace any placeholder channel keys, such as \`<EMAIL CHANNEL KEY>\`, in ${fileName} before you push.`;

// The channel types a step can be scaffolded for.
export const CHANNEL_TYPES: Channel["type"][] = [
  "email",
  "in_app_feed",
  "sms",
  "push",
  "chat",
];

/*
 * Step scaffold functions for each step and channel type.
 *
 * Channel steps can have a second item in the return tuple for a workflow
 * directory bundle "fragment".
 */
type StepScaffoldFuncRet = [WorkflowStepData, WorkflowDirBundle];

const scaffoldDelayStep = (refSuffix: number): StepScaffoldFuncRet => {
  const scaffoldedStep: WorkflowStepData = {
    ref: `${StepType.Delay}_${refSuffix}`,
    type: StepType.Delay,
    settings: {
      delay_for: {
        unit: "seconds",
        value: 30,
      },
    },
  };

  return [scaffoldedStep, {}];
};

const scaffoldBatchStep = (refSuffix: number): StepScaffoldFuncRet => {
  const scaffoldedStep: WorkflowStepData = {
    ref: `${StepType.Batch}_${refSuffix}`,
    type: StepType.Batch,
    settings: {
      batch_order: "asc",
      batch_window_type: "sliding",
      batch_window: {
        unit: "seconds",
        value: 30,
      },
    },
  };

  return [scaffoldedStep, {}];
};

const scaffoldHttpFetchStep = (refSuffix: number): StepScaffoldFuncRet => {
  const scaffoldedStep: WorkflowStepData = {
    ref: `${StepType.HttpFetch}_${refSuffix}`,
    type: StepType.HttpFetch,
    settings: {
      method: "get",
      url: "https://example.com",
    },
  };

  return [scaffoldedStep, {}];
};

const scaffoldEmailChannelStep = (
  refSuffix: number,
  channels: Channel[],
): StepScaffoldFuncRet => {
  const stepRef = `email_${refSuffix}`;
  const templateFilePath = newTemplateFilePath(stepRef, "html_body", "html");

  const scaffoldedStep: WorkflowStepData = {
    ref: stepRef,
    type: StepType.Channel,
    channel_key: channelKeyOrPlaceholder("email", channels),
    template: {
      settings: {
        layout_key: "default",
      },
      subject: "You've got mail!",
      ["html_body" + FILEPATH_MARKER]: templateFilePath,
    },
  };

  const bundleFragment: WorkflowDirBundle = {
    [templateFilePath]: "<p>Hello, <strong>{{ recipient.name }}</strong>!</p>",
  };

  return [scaffoldedStep, bundleFragment];
};

const scaffoldInAppFeedChannelStep = (
  refSuffix: number,
  channels: Channel[],
): StepScaffoldFuncRet => {
  const stepRef = `in_app_feed_${refSuffix}`;
  const templateFilePath = newTemplateFilePath(stepRef, "markdown_body", "md");

  const scaffoldedStep: WorkflowStepData = {
    ref: stepRef,
    type: StepType.Channel,
    channel_key: channelKeyOrPlaceholder("in_app_feed", channels),
    template: {
      action_url: "{{ vars.app_url }}",
      ["markdown_body" + FILEPATH_MARKER]: templateFilePath,
    },
  };

  const bundleFragment: WorkflowDirBundle = {
    [templateFilePath]: "Hello, **{{ recipient.name }}**!",
  };

  return [scaffoldedStep, bundleFragment];
};

const scaffoldSmsChannelStep = (
  refSuffix: number,
  channels: Channel[],
): StepScaffoldFuncRet => {
  const stepRef = `sms_${refSuffix}`;
  const templateFilePath = newTemplateFilePath(stepRef, "text_body", "txt");

  const scaffoldedStep: WorkflowStepData = {
    ref: stepRef,
    type: StepType.Channel,
    channel_key: channelKeyOrPlaceholder("sms", channels),
    template: {
      ["text_body" + FILEPATH_MARKER]: templateFilePath,
    },
  };

  const bundleFragment: WorkflowDirBundle = {
    [templateFilePath]: "Hello, {{ recipient.name }}!",
  };

  return [scaffoldedStep, bundleFragment];
};

const scaffoldPushChannelStep = (
  refSuffix: number,
  channels: Channel[],
): StepScaffoldFuncRet => {
  const stepRef = `push_${refSuffix}`;
  const templateFilePath = newTemplateFilePath(stepRef, "text_body", "txt");

  const scaffoldedStep: WorkflowStepData = {
    ref: stepRef,
    type: StepType.Channel,
    channel_key: channelKeyOrPlaceholder("push", channels),
    template: {
      settings: {
        delivery_type: "content",
      },
      ["text_body" + FILEPATH_MARKER]: templateFilePath,
    },
  };

  const bundleFragment: WorkflowDirBundle = {
    [templateFilePath]: "Hello, {{ recipient.name }}!",
  };

  return [scaffoldedStep, bundleFragment];
};

const scaffoldInAppGuideChannelStep = (
  refSuffix: number,
): StepScaffoldFuncRet => {
  const scaffoldedStep: WorkflowStepData = {
    ref: `in_app_guide_${refSuffix}`,
    type: StepType.Channel,
    channel_type: "in_app_guide",
    guide_key: "<GUIDE KEY>",
  };

  return [scaffoldedStep, {}];
};

const scaffoldChatChannelStep = (
  refSuffix: number,
  channels: Channel[],
): StepScaffoldFuncRet => {
  const stepRef = `chat_${refSuffix}`;
  const templateFilePath = newTemplateFilePath(stepRef, "markdown_body", "md");

  const scaffoldedStep: WorkflowStepData = {
    ref: stepRef,
    type: StepType.Channel,
    channel_key: channelKeyOrPlaceholder("chat", channels),
    template: {
      ["markdown_body" + FILEPATH_MARKER]: templateFilePath,
    },
  };

  const bundleFragment: WorkflowDirBundle = {
    [templateFilePath]: "Hello, **{{ recipient.name }}**!",
  };

  return [scaffoldedStep, bundleFragment];
};

const STEP_TAGS = [
  "delay",
  "batch",
  "fetch",
  "email",
  "in_app_feed",
  "in_app_guide",
  "sms",
  "push",
  "chat",
] as const;

export const StepTagChoices = {
  delay: "Delay step",
  batch: "Batch step",
  fetch: "HTTP Fetch step",
  email: "Email channel step",
  in_app_feed: "In-app feed channel step",
  in_app_guide: "In-app guide channel step",
  sms: "SMS channel step",
  push: "Push channel step",
  chat: "Chat channel step",
} as const;

export type StepTag = (typeof STEP_TAGS)[number];

type StepScaffoldFunc = (refSuffix: number) => StepScaffoldFuncRet;

type StepScaffoldChannelFunc = (
  refSuffix: number,
  channels: Channel[],
) => StepScaffoldFuncRet;

const stepScaffoldFuncs: Record<
  StepTag,
  StepScaffoldFunc | StepScaffoldChannelFunc
> = {
  // Function steps
  delay: scaffoldDelayStep,
  batch: scaffoldBatchStep,
  fetch: scaffoldHttpFetchStep,

  // Channel steps
  email: scaffoldEmailChannelStep,
  in_app_feed: scaffoldInAppFeedChannelStep,
  in_app_guide: scaffoldInAppGuideChannelStep,
  sms: scaffoldSmsChannelStep,
  push: scaffoldPushChannelStep,
  chat: scaffoldChatChannelStep,
};

// Accept hyphenated aliases for backward compatibility, but normalize to the
// snake case ones as the canonical tags.
const normalizeStepTag = (tag: string): string => {
  switch (tag) {
    case "in-app-feed":
      return "in_app_feed";
    case "in-app-guide":
      return "in_app_guide";
    default:
      return tag;
  }
};

/*
 * Takes a comma seperated string of step tags, then parses and returns a list
 * of valid step tags.
 */
type ParseStepsInputResult = [StepTag[], undefined] | [undefined, string];

export const parseStepsInput = (
  input: string,
  availableStepTypes: StepTag[],
): ParseStepsInputResult => {
  const tags = input
    .split(",")
    .filter((x) => x)
    .map((tag) => normalizeStepTag(tag));

  const invalidTags = tags.filter(
    (tag) => !availableStepTypes.includes(tag as StepTag),
  );

  if (invalidTags.length > 0) {
    return [undefined, `Invalid step type: ${invalidTags.join(", ")}`];
  }

  return [tags as StepTag[], undefined];
};

export const getAvailableStepTypes = (
  channelTypes: Channel["type"][],
): StepTag[] => {
  // Return a list of step
  return STEP_TAGS.filter((stepTag) => {
    switch (stepTag) {
      case "email":
        return channelTypes.includes("email");
      case "in_app_feed":
        return channelTypes.includes("in_app_feed");
      case "sms":
        return channelTypes.includes("sms");
      case "push":
        return channelTypes.includes("push");
      case "chat":
        return channelTypes.includes("chat");
      default:
        return true;
    }
  });
};

/*
 * Generates a new workflow directory with a scaffolded workflow.json file.
 * Assumes the given workflow directory context is valid and correct.
 */
type NewWorkflowAttrs = {
  name: string;
  steps?: StepTag[] | undefined;
};

export const groupChannelsByType = (
  channels: Channel[],
): Record<Channel["type"], Channel[]> =>
  // eslint-disable-next-line unicorn/no-array-reduce
  channels.reduce(
    (acc, channel) => ({
      ...acc,
      [channel.type]: [...(acc[channel.type] || []), channel],
    }),
    {} as Record<Channel["type"], Channel[]>,
  );

/*
 * Scaffolds step data for the given step tags, along with a directory bundle
 * fragment holding any extracted template files. Shared by resources that
 * have workflow-style steps (workflows and broadcasts).
 */
export const scaffoldSteps = (
  stepTags: StepTag[],
  channelsByType: Record<Channel["type"], Channel[]>,
): [WorkflowStepData[], WorkflowDirBundle] => {
  // A map of 1-based counters to track the number of each step tag seen, used
  // for formatting step refs.
  const stepCountByTag = assign({}, ...STEP_TAGS.map((tag) => ({ [tag]: 0 })));

  const [scaffoldedSteps = [], bundleFragments = []] = zip(
    ...stepTags.map((tag) => {
      const stepCount = ++stepCountByTag[tag];

      switch (tag) {
        case "email":
        case "in_app_feed":
        case "sms":
        case "push":
        case "chat":
          return stepScaffoldFuncs[tag](
            stepCount,
            get(channelsByType, tag, []),
          );
        case "in_app_guide":
          return (stepScaffoldFuncs[tag] as StepScaffoldFunc)(stepCount);
        default:
          return (stepScaffoldFuncs[tag] as StepScaffoldFunc)(stepCount);
      }
    }),
  );

  return [
    scaffoldedSteps as WorkflowStepData[],
    assign({}, ...bundleFragments) as WorkflowDirBundle,
  ];
};

const scaffoldWorkflowDirBundle = (
  attrs: NewWorkflowAttrs,
  channelsByType: Record<Channel["type"], Channel[]>,
): WorkflowDirBundle => {
  const [steps, bundleFragment] = scaffoldSteps(
    attrs.steps || [],
    channelsByType,
  );

  // Build a workflow directory bundle with scaffolded steps data, plus other
  // workflow attributes.
  const workflowJson = { ...attrs, steps };
  return assign({ [WORKFLOW_JSON]: workflowJson }, bundleFragment);
};

export const generateWorkflowDir = async (
  workflowDirCtx: WorkflowDirContext,
  attrs: NewWorkflowAttrs,
  channelsByType: Record<Channel["type"], Channel[]>,
): Promise<void> => {
  const bundle = scaffoldWorkflowDirBundle(attrs, channelsByType);

  return writeWorkflowDirFromBundle(workflowDirCtx, bundle);
};

function swapChannelReferences(
  step: ChannelStepData,
  channelsByType: Record<Channel["type"], Channel[]>,
): WorkflowStepData {
  if (step.channel_type === "in_app_guide") {
    return step;
  }

  const withChannelKey = (channelType: Channel["type"]): WorkflowStepData => ({
    ...step,
    channel_key: channelKeyOrPlaceholder(
      channelType,
      channelsByType[channelType],
    ),
  });

  // Temporary until we start shipping the `channel_type` field on channel steps
  // so that we can then branch by that value.
  switch (step.channel_key) {
    case "postmark":
    case "sendgrid":
    case "resend":
    case "email":
    case "knock-email":
      return withChannelKey("email");
    case "in_app_feed":
    case "in-app-feed":
    case "knock-in-app-feed":
    case "knock-feed":
      return withChannelKey("in_app_feed");
    case "sms":
    case "knock-sms":
    case "twilio":
      return withChannelKey("sms");
    case "push":
    case "apns":
    case "fcm":
      return withChannelKey("push");
    case "chat":
      return withChannelKey("chat");
    default:
      throw new Error(`Unknown channel type: ${step.channel_key}`);
  }
}

function walkWorkflowSteps(
  steps: WorkflowStepData[],
  channelsByType: Record<Channel["type"], Channel[]>,
): WorkflowStepData[] {
  return steps.map((step) => {
    switch (step.type) {
      case StepType.Channel:
        if (step.channel_type === "in_app_guide") {
          return step;
        }

        return swapChannelReferences(step, channelsByType);
      case StepType.Branch:
        return {
          ...step,
          branches: (step.branches ?? []).map((branch) => {
            return {
              ...branch,
              steps: walkWorkflowSteps(branch.steps ?? [], channelsByType),
            };
          }),
        };
      default:
        return step;
    }
  });
}

export const generateWorkflowFromTemplate = async (
  workflowDirCtx: WorkflowDirContext,
  templateString: string,
  attrs: NewWorkflowAttrs,
  channelsByType: Record<Channel["type"], Channel[]>,
): Promise<void> => {
  let tempDir: string | undefined;
  try {
    // Download the template directory into a temp directory
    tempDir = await Templates.downloadTemplate(templateString);

    // Create a workflow directory context for the temp directory
    const tempWorkflowDirCtx: WorkflowDirContext = {
      type: "workflow",
      key: "temp",
      abspath: tempDir,
      exists: true,
    };

    // Read the workflow.json from the temp directory we downloaded
    const [workflow, errors] = await readWorkflowDir(tempWorkflowDirCtx, {
      withExtractedFiles: true,
    });

    if (errors.length > 0 || !workflow) {
      throw new Error(`Invalid workflow template: ${errors.join(", ")}`);
    }

    // Modify the workflow data with the new attributes
    workflow.name = attrs.name;

    // Parse the workflow steps, and replace any channel steps with the correct `channel_key`
    workflow.steps = walkWorkflowSteps(
      (workflow.steps ?? []) as WorkflowStepData[],
      channelsByType,
    );

    // Finally, we write the workflow into the target workflow directory
    writeWorkflowDirFromData(
      workflowDirCtx,
      workflow as WorkflowData<WithAnnotation>,
    );

    return;
  } finally {
    await Templates.cleanupTempDir(tempDir);
  }
};

// Exported for tests.
export { scaffoldWorkflowDirBundle };
