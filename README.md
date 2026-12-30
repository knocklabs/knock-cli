# @knocklabs/cli

A command-line interface for interacting with [Knock](https://knock.app).

Requires Node.js >= 22.

Using a coding agent? Have it run `knock instructions` first.

<!-- toc -->
* [@knocklabs/cli](#knocklabscli)
* [Usage](#usage)
* [Commands](#commands)
<!-- tocstop -->

# Usage

<!-- usage -->
```sh-session
$ npm install -g @knocklabs/cli
$ knock COMMAND
running command...
$ knock (--version)
@knocklabs/cli/1.9.0 linux-x64 node-v22.24.0
$ knock --help [COMMAND]
USAGE
  $ knock COMMAND
...
```
<!-- usagestop -->

# Commands

<!-- commands -->
* [`knock agent [PROMPT]`](#knock-agent-prompt)
* [`knock api-key create`](#knock-api-key-create)
* [`knock api-key list`](#knock-api-key-list)
* [`knock api-key revoke ID`](#knock-api-key-revoke-id)
* [`knock asset archive ASSETID`](#knock-asset-archive-assetid)
* [`knock asset upload FILE`](#knock-asset-upload-file)
* [`knock audience archive AUDIENCEKEY`](#knock-audience-archive-audiencekey)
* [`knock audience discard AUDIENCEKEY`](#knock-audience-discard-audiencekey)
* [`knock audience get AUDIENCEKEY`](#knock-audience-get-audiencekey)
* [`knock audience list`](#knock-audience-list)
* [`knock audience new`](#knock-audience-new)
* [`knock audience open AUDIENCEKEY`](#knock-audience-open-audiencekey)
* [`knock audience pull [AUDIENCEKEY]`](#knock-audience-pull-audiencekey)
* [`knock audience push [AUDIENCEKEY]`](#knock-audience-push-audiencekey)
* [`knock audience validate [AUDIENCEKEY]`](#knock-audience-validate-audiencekey)
* [`knock branch create [SLUG]`](#knock-branch-create-slug)
* [`knock branch delete SLUG`](#knock-branch-delete-slug)
* [`knock branch exit`](#knock-branch-exit)
* [`knock branch list`](#knock-branch-list)
* [`knock branch merge SLUG`](#knock-branch-merge-slug)
* [`knock branch rebase SLUG`](#knock-branch-rebase-slug)
* [`knock branch switch SLUG`](#knock-branch-switch-slug)
* [`knock broadcast archive BROADCASTKEY`](#knock-broadcast-archive-broadcastkey)
* [`knock broadcast cancel BROADCASTKEY`](#knock-broadcast-cancel-broadcastkey)
* [`knock broadcast get BROADCASTKEY`](#knock-broadcast-get-broadcastkey)
* [`knock broadcast list`](#knock-broadcast-list)
* [`knock broadcast new`](#knock-broadcast-new)
* [`knock broadcast open BROADCASTKEY`](#knock-broadcast-open-broadcastkey)
* [`knock broadcast pull [BROADCASTKEY]`](#knock-broadcast-pull-broadcastkey)
* [`knock broadcast push [BROADCASTKEY]`](#knock-broadcast-push-broadcastkey)
* [`knock broadcast run BROADCASTKEY`](#knock-broadcast-run-broadcastkey)
* [`knock broadcast send BROADCASTKEY`](#knock-broadcast-send-broadcastkey)
* [`knock broadcast unarchive BROADCASTKEY`](#knock-broadcast-unarchive-broadcastkey)
* [`knock broadcast validate [BROADCASTKEY]`](#knock-broadcast-validate-broadcastkey)
* [`knock channel list`](#knock-channel-list)
* [`knock commit`](#knock-commit)
* [`knock commit get ID`](#knock-commit-get-id)
* [`knock commit list`](#knock-commit-list)
* [`knock commit promote`](#knock-commit-promote)
* [`knock commit revert ID`](#knock-commit-revert-id)
* [`knock domain create HOSTNAME`](#knock-domain-create-hostname)
* [`knock domain delete HOSTNAME`](#knock-domain-delete-hostname)
* [`knock domain get HOSTNAME`](#knock-domain-get-hostname)
* [`knock domain list`](#knock-domain-list)
* [`knock domain update HOSTNAME`](#knock-domain-update-hostname)
* [`knock domain verify HOSTNAME`](#knock-domain-verify-hostname)
* [`knock environment list`](#knock-environment-list)
* [`knock feedback [NOTE]`](#knock-feedback-note)
* [`knock goal archive GOALKEY`](#knock-goal-archive-goalkey)
* [`knock goal clone GOALKEY NEWGOALKEY`](#knock-goal-clone-goalkey-newgoalkey)
* [`knock goal get GOALKEY`](#knock-goal-get-goalkey)
* [`knock goal list`](#knock-goal-list)
* [`knock goal new GOALKEY`](#knock-goal-new-goalkey)
* [`knock goal open GOALKEY`](#knock-goal-open-goalkey)
* [`knock goal pull [GOALKEY]`](#knock-goal-pull-goalkey)
* [`knock goal push [GOALKEY]`](#knock-goal-push-goalkey)
* [`knock goal validate [GOALKEY]`](#knock-goal-validate-goalkey)
* [`knock guide activate GUIDEKEY`](#knock-guide-activate-guidekey)
* [`knock guide archive GUIDEKEY`](#knock-guide-archive-guidekey)
* [`knock guide discard GUIDEKEY`](#knock-guide-discard-guidekey)
* [`knock guide generate-types`](#knock-guide-generate-types)
* [`knock guide get GUIDEKEY`](#knock-guide-get-guidekey)
* [`knock guide get-group GUIDEGROUPKEY`](#knock-guide-get-group-guidegroupkey)
* [`knock guide list`](#knock-guide-list)
* [`knock guide list-groups`](#knock-guide-list-groups)
* [`knock guide new`](#knock-guide-new)
* [`knock guide open GUIDEKEY`](#knock-guide-open-guidekey)
* [`knock guide pull [GUIDEKEY]`](#knock-guide-pull-guidekey)
* [`knock guide push [GUIDEKEY]`](#knock-guide-push-guidekey)
* [`knock guide unarchive GUIDEKEY`](#knock-guide-unarchive-guidekey)
* [`knock guide validate [GUIDEKEY]`](#knock-guide-validate-guidekey)
* [`knock headless claim`](#knock-headless-claim)
* [`knock headless status`](#knock-headless-status)
* [`knock help [COMMAND]`](#knock-help-command)
* [`knock init`](#knock-init)
* [`knock instructions`](#knock-instructions)
* [`knock layout get EMAILLAYOUTKEY`](#knock-layout-get-emaillayoutkey)
* [`knock layout list`](#knock-layout-list)
* [`knock layout new`](#knock-layout-new)
* [`knock layout open LAYOUTKEY`](#knock-layout-open-layoutkey)
* [`knock layout pull [EMAILLAYOUTKEY]`](#knock-layout-pull-emaillayoutkey)
* [`knock layout push [EMAILLAYOUTKEY]`](#knock-layout-push-emaillayoutkey)
* [`knock layout validate [EMAILLAYOUTKEY]`](#knock-layout-validate-emaillayoutkey)
* [`knock login`](#knock-login)
* [`knock logout`](#knock-logout)
* [`knock mapi PATH`](#knock-mapi-path)
* [`knock mapi list`](#knock-mapi-list)
* [`knock message-type get MESSAGETYPEKEY`](#knock-message-type-get-messagetypekey)
* [`knock message-type list`](#knock-message-type-list)
* [`knock message-type new`](#knock-message-type-new)
* [`knock message-type open MESSAGETYPEKEY`](#knock-message-type-open-messagetypekey)
* [`knock message-type pull [MESSAGETYPEKEY]`](#knock-message-type-pull-messagetypekey)
* [`knock message-type push [MESSAGETYPEKEY]`](#knock-message-type-push-messagetypekey)
* [`knock message-type validate [MESSAGETYPEKEY]`](#knock-message-type-validate-messagetypekey)
* [`knock partial archive PARTIALKEY`](#knock-partial-archive-partialkey)
* [`knock partial discard PARTIALKEY`](#knock-partial-discard-partialkey)
* [`knock partial get PARTIALKEY`](#knock-partial-get-partialkey)
* [`knock partial list`](#knock-partial-list)
* [`knock partial new`](#knock-partial-new)
* [`knock partial open PARTIALKEY`](#knock-partial-open-partialkey)
* [`knock partial pull [PARTIALKEY]`](#knock-partial-pull-partialkey)
* [`knock partial push [PARTIALKEY]`](#knock-partial-push-partialkey)
* [`knock partial unarchive PARTIALKEY`](#knock-partial-unarchive-partialkey)
* [`knock partial validate [PARTIALKEY]`](#knock-partial-validate-partialkey)
* [`knock preference-category get CATEGORYNAME`](#knock-preference-category-get-categoryname)
* [`knock preference-category list`](#knock-preference-category-list)
* [`knock preference-category pull [CATEGORYNAME]`](#knock-preference-category-pull-categoryname)
* [`knock preference-category push [CATEGORYNAME]`](#knock-preference-category-push-categoryname)
* [`knock pull`](#knock-pull)
* [`knock push`](#knock-push)
* [`knock reusable-request archive REUSABLEREQUESTKEY`](#knock-reusable-request-archive-reusablerequestkey)
* [`knock reusable-request discard REUSABLEREQUESTKEY`](#knock-reusable-request-discard-reusablerequestkey)
* [`knock reusable-request get REUSABLEREQUESTKEY`](#knock-reusable-request-get-reusablerequestkey)
* [`knock reusable-request list`](#knock-reusable-request-list)
* [`knock reusable-request new`](#knock-reusable-request-new)
* [`knock reusable-request pull [REUSABLEREQUESTKEY]`](#knock-reusable-request-pull-reusablerequestkey)
* [`knock reusable-request push [REUSABLEREQUESTKEY]`](#knock-reusable-request-push-reusablerequestkey)
* [`knock reusable-request unarchive REUSABLEREQUESTKEY`](#knock-reusable-request-unarchive-reusablerequestkey)
* [`knock reusable-request validate [REUSABLEREQUESTKEY]`](#knock-reusable-request-validate-reusablerequestkey)
* [`knock schema pull [ITEMTYPE]`](#knock-schema-pull-itemtype)
* [`knock schema push [ITEMTYPE]`](#knock-schema-push-itemtype)
* [`knock signing-key create`](#knock-signing-key-create)
* [`knock signing-key list`](#knock-signing-key-list)
* [`knock signup`](#knock-signup)
* [`knock source get SOURCEKEY`](#knock-source-get-sourcekey)
* [`knock source list`](#knock-source-list)
* [`knock tag get TAGNAME`](#knock-tag-get-tagname)
* [`knock tag list`](#knock-tag-list)
* [`knock tag pull [TAGNAME]`](#knock-tag-pull-tagname)
* [`knock tag push [TAGNAME]`](#knock-tag-push-tagname)
* [`knock translation get TRANSLATIONREF`](#knock-translation-get-translationref)
* [`knock translation list`](#knock-translation-list)
* [`knock translation pull [TRANSLATIONREF]`](#knock-translation-pull-translationref)
* [`knock translation push [TRANSLATIONREF]`](#knock-translation-push-translationref)
* [`knock translation validate [TRANSLATIONREF]`](#knock-translation-validate-translationref)
* [`knock variable delete KEY`](#knock-variable-delete-key)
* [`knock variable get KEY`](#knock-variable-get-key)
* [`knock variable list`](#knock-variable-list)
* [`knock variable new`](#knock-variable-new)
* [`knock variable pull [KEY]`](#knock-variable-pull-key)
* [`knock variable push [KEY]`](#knock-variable-push-key)
* [`knock variable set KEY`](#knock-variable-set-key)
* [`knock warehouse-sync get WAREHOUSESYNCKEY`](#knock-warehouse-sync-get-warehousesynckey)
* [`knock warehouse-sync list`](#knock-warehouse-sync-list)
* [`knock warehouse-sync open WAREHOUSESYNCKEY`](#knock-warehouse-sync-open-warehousesynckey)
* [`knock warehouse-sync pull [WAREHOUSESYNCKEY]`](#knock-warehouse-sync-pull-warehousesynckey)
* [`knock warehouse-sync push [WAREHOUSESYNCKEY]`](#knock-warehouse-sync-push-warehousesynckey)
* [`knock warehouse-sync run WAREHOUSESYNCKEY`](#knock-warehouse-sync-run-warehousesynckey)
* [`knock warehouse-sync runs WAREHOUSESYNCKEY`](#knock-warehouse-sync-runs-warehousesynckey)
* [`knock warehouse-sync validate [WAREHOUSESYNCKEY]`](#knock-warehouse-sync-validate-warehousesynckey)
* [`knock warehouse get WAREHOUSEKEY`](#knock-warehouse-get-warehousekey)
* [`knock warehouse list`](#knock-warehouse-list)
* [`knock whoami`](#knock-whoami)
* [`knock workflow activate WORKFLOWKEY`](#knock-workflow-activate-workflowkey)
* [`knock workflow archive WORKFLOWKEY`](#knock-workflow-archive-workflowkey)
* [`knock workflow discard WORKFLOWKEY`](#knock-workflow-discard-workflowkey)
* [`knock workflow generate-types`](#knock-workflow-generate-types)
* [`knock workflow get WORKFLOWKEY`](#knock-workflow-get-workflowkey)
* [`knock workflow list`](#knock-workflow-list)
* [`knock workflow new`](#knock-workflow-new)
* [`knock workflow open WORKFLOWKEY`](#knock-workflow-open-workflowkey)
* [`knock workflow pull [WORKFLOWKEY]`](#knock-workflow-pull-workflowkey)
* [`knock workflow push [WORKFLOWKEY]`](#knock-workflow-push-workflowkey)
* [`knock workflow run WORKFLOWKEY`](#knock-workflow-run-workflowkey)
* [`knock workflow unarchive WORKFLOWKEY`](#knock-workflow-unarchive-workflowkey)
* [`knock workflow validate [WORKFLOWKEY]`](#knock-workflow-validate-workflowkey)

## `knock agent [PROMPT]`

Run a prompt with the Knock agent in your account.

```
USAGE
  $ knock agent [PROMPT] [--json] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--session <value>] [--response-only] [--timeout <value>]

ARGUMENTS
  PROMPT  The prompt to run, or - to read it from stdin. Leave it out in a terminal to chat with the agent.

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --response-only          Print only the agent's response, once it finishes, instead of its activity as it happens.
  --service-token=<value>  The service token to authenticate with.
  --session=<value>        The ID of an agent session to follow up in, or its dashboard URL. Stays in the session's
                           environment or branch unless --environment or --branch is passed.
  --timeout=<value>        [default: 1800] Seconds to wait for the agent to finish. The agent keeps running after this.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Run a prompt with the Knock agent in your account.

  Starts a new agent session and shows what the agent is doing as it happens. The agent can read and change resources in
  your account.

  Run it in a terminal without a prompt to chat with the agent: it waits for your next prompt each time it finishes.
  Press Esc or Ctrl-C to stop the agent mid-run, and Ctrl-D or /exit to quit.

  Pass --session with the ID of an earlier session to follow up in it. The agent keeps what it knows from that session,
  and works in the same environment or branch unless you pass --environment or --branch.

  Pass - as the prompt to read it from stdin. Put -- first if the prompt itself starts with a dash. Pass --response-only
  to print only the agent's response, once it finishes.

EXAMPLES
  $ knock agent "Add an email step to the welcome workflow"

  $ knock agent

  cat prompt.txt | knock agent -

  $ knock agent "Add a new-user guide" --response-only --branch my-feature

  $ knock agent --session 3f2a6c1e-8b4d-4f7a-9c2e-5d1b0a7e6f43 "Now shorten the subject line"

  $ knock agent --session 3f2a6c1e-8b4d-4f7a-9c2e-5d1b0a7e6f43

  $ knock agent -- "- Add an email step"
```

_See code: [src/commands/agent.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/agent.ts)_

## `knock api-key create`

Create an API key in an environment.

```
USAGE
  $ knock api-key create --name <value> --type secret|public [--json] [--service-token <value>] [--region <value>]
    [--environment <value>]

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --name=<value>           (required) The name of the API key.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
  --type=<option>          (required) The type of the API key. Use a secret key on your server, and a public key in
                           client-side code.
                           <options: secret|public>

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Create an API key in an environment.

  Prints the new key, so store it somewhere safe. Later, `knock api-key list` only shows an obfuscated form of it.

EXAMPLES
  $ knock api-key create --name "Backend" --type secret --environment production
```

_See code: [src/commands/api-key/create.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/api-key/create.ts)_

## `knock api-key list`

Display all API keys for an environment.

```
USAGE
  $ knock api-key list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--type
    secret|public] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>          The cursor after which to fetch the next page.
  --before=<value>         The cursor before which to fetch the previous page.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --limit=<value>          The total number of entries to fetch per page.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
  --type=<option>          Filter API keys by type.
                           <options: secret|public>

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Display all API keys for an environment.

  Only an obfuscated form of each key is shown. Branches use the API keys of the environment they're based on.
```

_See code: [src/commands/api-key/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/api-key/list.ts)_

## `knock api-key revoke ID`

Permanently revoke an API key.

```
USAGE
  $ knock api-key revoke ID [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--force]

ARGUMENTS
  ID  The ID of the API key to revoke, as shown by `knock api-key list`.

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --force                  Remove the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Permanently revoke an API key.

  The key stops working immediately, so anything still using it will fail. A revoked key can't be restored.
```

_See code: [src/commands/api-key/revoke.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/api-key/revoke.ts)_

## `knock asset archive ASSETID`

Archive an asset.

```
USAGE
  $ knock asset archive ASSETID [--json] [--service-token <value>] [--region <value>] [--force]

ARGUMENTS
  ASSETID  The id of the asset to archive.

FLAGS
  --force                  Skip confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Archive an asset.


  Archives an asset for the account.

  Assets are account-wide. This command does not take an environment or branch.
```

_See code: [src/commands/asset/archive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/asset/archive.ts)_

## `knock asset upload FILE`

Upload a file into the account as an asset.

```
USAGE
  $ knock asset upload FILE [--json] [--service-token <value>] [--region <value>] [--filename <value>]
    [--mime-type image/jpeg|image/png|image/gif]

ARGUMENTS
  FILE  Path to the file to upload, or - to read stdin.

FLAGS
  --filename=<value>       Display name for the asset. Defaults to the file's basename. Required when reading stdin.
  --mime-type=<option>     MIME type override. One of image/jpeg, image/png, or image/gif.
                           <options: image/jpeg|image/png|image/gif>
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Upload a file into the account as an asset.


  Reads a file, uploads the bytes, and records the asset.

  Pass - to read the file from stdin. Stdin requires --filename.

  Assets are account-wide. This command does not take an environment or branch.
```

_See code: [src/commands/asset/upload.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/asset/upload.ts)_

## `knock audience archive AUDIENCEKEY`

Archive an audience (affects ALL environments).

```
USAGE
  $ knock audience archive AUDIENCEKEY --environment <value> [--service-token <value>] [--region <value>] [--force]

ARGUMENTS
  AUDIENCEKEY  The key of the audience to archive.

FLAGS
  --environment=<value>    (required) The environment to use.
  --force                  Skip confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

DESCRIPTION
  Archive an audience (affects ALL environments).


  WARNING: Archiving an audience affects ALL environments and cannot be undone.
  Use this command with caution.
```

_See code: [src/commands/audience/archive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/audience/archive.ts)_

## `knock audience discard AUDIENCEKEY`

Discard the uncommitted changes to an audience in a given environment.

```
USAGE
  $ knock audience discard AUDIENCEKEY --environment <value> [--json] [--service-token <value>] [--region <value>]
    [--force]

ARGUMENTS
  AUDIENCEKEY  The key of the audience.

FLAGS
  --environment=<value>    (required) The environment to use.
  --force                  Skip the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Discard the uncommitted changes to an audience in a given environment.


  Discards the uncommitted changes to an audience, returning it to its last
  committed version. Only the given environment is changed.

  This cannot be undone. The API refuses the discard when the audience has never
  been committed.
```

_See code: [src/commands/audience/discard.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/audience/discard.ts)_

## `knock audience get AUDIENCEKEY`

Display a single audience from an environment.

```
USAGE
  $ knock audience get AUDIENCEKEY [--json] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--hide-uncommitted-changes]

FLAGS
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/audience/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/audience/get.ts)_

## `knock audience list`

Display all audiences for an environment.

```
USAGE
  $ knock audience list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--hide-uncommitted-changes] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>             The cursor after which to fetch the next page.
  --before=<value>            The cursor before which to fetch the previous page.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --limit=<value>             The total number of entries to fetch per page.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/audience/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/audience/list.ts)_

## `knock audience new`

Create a new audience with a minimal configuration.

```
USAGE
  $ knock audience new [--service-token <value>] [--region <value>] [--environment <value>] [--branch <value>] [-n
    <value>] [-k <value>] [-t static|dynamic] [-d <value>] [--force] [-p]

FLAGS
  -d, --description=<value>    The description of the audience
  -k, --key=<value>            The key of the audience
  -n, --name=<value>           The name of the audience
  -p, --push                   Whether or not to push the audience to Knock after creation.
  -t, --type=<option>          The type of the audience (static, dynamic).
                               <options: static|dynamic>
      --branch=<value>         The slug of the branch to use.
      --environment=<value>    The environment to use. When omitted, the account's default environment is used.
      --force                  Force the creation of the audience directory without confirmation.
      --region=<value>         The Knock region your account is in: us or eu.
      --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/audience/new.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/audience/new.ts)_

## `knock audience open AUDIENCEKEY`

Open an audience in the Knock dashboard.

```
USAGE
  $ knock audience open AUDIENCEKEY [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/audience/open.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/audience/open.ts)_

## `knock audience pull [AUDIENCEKEY]`

Pull one or more audiences from an environment into a local file system.

```
USAGE
  $ knock audience pull [AUDIENCEKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--audiences-dir <value>] [--hide-uncommitted-changes] [--force]

FLAGS
  --all                       Whether to pull all audiences from the specified environment.
  --audiences-dir=<value>     The audiences directory to pull into. Use it with an audience key to pull one audience, or
                              with --all to pull every audience.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --force                     Remove the confirmation prompt.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.
```

_See code: [src/commands/audience/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/audience/pull.ts)_

## `knock audience push [AUDIENCEKEY]`

Push one or more audiences from a local file system to Knock.

```
USAGE
  $ knock audience push [AUDIENCEKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--audiences-dir <value>] [-m <value> --commit] [--force]

FLAGS
  -m, --commit-message=<value>  Use the given value as the commit message
      --all                     Whether to push all audiences from the target directory.
      --audiences-dir=<value>   The audiences directory to push from. Use it with an audience key to push one audience,
                                or with --all to push every audience in it.
      --branch=<value>          The slug of the branch to use.
      --commit                  Push and commit the audience(s) at the same time
      --environment=<value>     The environment to use. When omitted, the account's default environment is used.
      --force                   Force pushes the resource or resources to Knock, overwriting whatever is currently
                                stored. If you're using this on a non-development environment, you should also ensure
                                you `commit` the changes.
      --region=<value>          The Knock region your account is in: us or eu.
      --service-token=<value>   The service token to authenticate with.
```

_See code: [src/commands/audience/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/audience/push.ts)_

## `knock audience validate [AUDIENCEKEY]`

Validate one or more audiences from a local file system.

```
USAGE
  $ knock audience validate [AUDIENCEKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--audiences-dir <value>]

FLAGS
  --all                    Whether to validate all audiences from the target directory.
  --audiences-dir=<value>  The audiences directory to validate from. Use it with an audience key to validate one
                           audience, or with --all to validate every audience in it.
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/audience/validate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/audience/validate.ts)_

## `knock branch create [SLUG]`

Creates a new branch off of an environment.

```
USAGE
  $ knock branch create [SLUG] [--json] [--service-token <value>] [--region <value>] [--environment <value>]

ARGUMENTS
  SLUG  The slug for the new branch

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/branch/create.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/branch/create.ts)_

## `knock branch delete SLUG`

Deletes an existing branch with the given slug.

```
USAGE
  $ knock branch delete SLUG [--service-token <value>] [--region <value>] [--environment <value>] [--force]

ARGUMENTS
  SLUG  The slug of the branch to delete

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --force                  Remove the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/branch/delete.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/branch/delete.ts)_

## `knock branch exit`

Exits the current branch.

```
USAGE
  $ knock branch exit [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/branch/exit.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/branch/exit.ts)_

## `knock branch list`

Display all existing branches off of an environment.

```
USAGE
  $ knock branch list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--after
    <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>          The cursor after which to fetch the next page.
  --before=<value>         The cursor before which to fetch the previous page.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --limit=<value>          The total number of entries to fetch per page.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/branch/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/branch/list.ts)_

## `knock branch merge SLUG`

Merges a branch into the specified environment (defaults to development).

```
USAGE
  $ knock branch merge SLUG [--service-token <value>] [--region <value>] [--environment <value>] [--force]
    [--delete]

ARGUMENTS
  SLUG  The slug of the branch to merge

FLAGS
  --[no-]delete            Delete the branch after merging.
  --environment=<value>    [default: development] The environment the branch merges into.
  --force                  Remove the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/branch/merge.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/branch/merge.ts)_

## `knock branch rebase SLUG`

Rebases a branch onto its parent environment, bringing in changes from the parent while preserving branch commits.

```
USAGE
  $ knock branch rebase SLUG [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--force]

ARGUMENTS
  SLUG  The slug of the branch to rebase

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --force                  Remove the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/branch/rebase.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/branch/rebase.ts)_

## `knock branch switch SLUG`

Switches to an existing branch off of an environment with the given slug.

```
USAGE
  $ knock branch switch SLUG [--service-token <value>] [--region <value>] [--environment <value>] [--create]
    [--force]

ARGUMENTS
  SLUG  The slug of the branch to switch to

FLAGS
  --create                 Create the branch if it doesn't yet exist.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --force                  Remove the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/branch/switch.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/branch/switch.ts)_

## `knock broadcast archive BROADCASTKEY`

Archive a broadcast in a given environment.

```
USAGE
  $ knock broadcast archive BROADCASTKEY --environment <value> [--json] [--service-token <value>] [--region <value>]
    [--branch <value>] [--broadcasts-dir <value>] [--force]

ARGUMENTS
  BROADCASTKEY  The key of the broadcast to archive.

FLAGS
  --branch=<value>          The slug of the branch to use.
  --broadcasts-dir=<value>  The directory to look in for a local copy of the broadcast. Defaults to the broadcasts
                            directory in your knock dir.
  --environment=<value>     (required) The environment to use.
  --force                   Skip the confirmation prompt. A local copy of the broadcast, if found, is still removed.
  --region=<value>          The Knock region your account is in: us or eu.
  --service-token=<value>   The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Archive a broadcast in a given environment.


  Archives a broadcast in a given environment or branch. A broadcast lives in
  one environment, so no other environment is changed. Restore it with `knock
  broadcast unarchive`.

  If a local copy exists in <knock dir>/broadcasts/<key> (or in
  --broadcasts-dir), that directory is removed so a later push does not create
  the broadcast again. Any changes in it that you haven't pushed are lost.
```

_See code: [src/commands/broadcast/archive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/broadcast/archive.ts)_

## `knock broadcast cancel BROADCASTKEY`

Cancel a scheduled broadcast in a given environment.

```
USAGE
  $ knock broadcast cancel BROADCASTKEY --environment <value> [--json] [--service-token <value>] [--region <value>]
    [--branch <value>] [--force]

ARGUMENTS
  BROADCASTKEY  The key of the broadcast to cancel.

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    (required) The environment to use.
  --force                  Skip the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Cancel a scheduled broadcast in a given environment.


  Cancels a broadcast that was scheduled with `knock broadcast send --send-at`.
  The broadcast returns to draft, so it can be edited and sent or scheduled
  again. A broadcast that has already been sent cannot be cancelled.
```

_See code: [src/commands/broadcast/cancel.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/broadcast/cancel.ts)_

## `knock broadcast get BROADCASTKEY`

Display a single broadcast from an environment.

```
USAGE
  $ knock broadcast get BROADCASTKEY [--json] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/broadcast/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/broadcast/get.ts)_

## `knock broadcast list`

Display all broadcasts for an environment.

```
USAGE
  $ knock broadcast list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>          The cursor after which to fetch the next page.
  --before=<value>         The cursor before which to fetch the previous page.
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --limit=<value>          The total number of entries to fetch per page.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/broadcast/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/broadcast/list.ts)_

## `knock broadcast new`

Create a new broadcast with a minimal configuration.

```
USAGE
  $ knock broadcast new [--service-token <value>] [--region <value>] [-n <value>] [-k <value>] [-s <value>]
    [--force]

FLAGS
  -k, --key=<value>            The key of the broadcast
  -n, --name=<value>           The name of the broadcast
  -s, --steps=<value>          Comma-separated list of channel step types to include in the broadcast (e.g.
                               email,in_app_feed). Broadcasts need at least one channel step.
      --force                  Force the creation of the broadcast directory without confirmation.
      --region=<value>         The Knock region your account is in: us or eu.
      --service-token=<value>  The service token to authenticate with.

DESCRIPTION
  Create a new broadcast with a minimal configuration.

  Without a Knock login or service token, channel steps get placeholder channel keys for you to replace before you push
  the broadcast.
```

_See code: [src/commands/broadcast/new.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/broadcast/new.ts)_

## `knock broadcast open BROADCASTKEY`

Open a broadcast in the Knock dashboard.

```
USAGE
  $ knock broadcast open BROADCASTKEY [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/broadcast/open.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/broadcast/open.ts)_

## `knock broadcast pull [BROADCASTKEY]`

Pull one or more broadcasts from an environment into a local file system.

```
USAGE
  $ knock broadcast pull [BROADCASTKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--broadcasts-dir <value>] [--force]

FLAGS
  --all                     Whether to pull all broadcasts from the specified environment.
  --branch=<value>          The slug of the branch to use.
  --broadcasts-dir=<value>  The broadcasts directory to pull into. Use it with a broadcast key to pull one broadcast, or
                            with --all to pull every broadcast.
  --environment=<value>     The environment to use. When omitted, the account's default environment is used.
  --force                   Remove the confirmation prompt.
  --region=<value>          The Knock region your account is in: us or eu.
  --service-token=<value>   The service token to authenticate with.
```

_See code: [src/commands/broadcast/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/broadcast/pull.ts)_

## `knock broadcast push [BROADCASTKEY]`

Push one or more broadcasts from a local file system to Knock.

```
USAGE
  $ knock broadcast push [BROADCASTKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--broadcasts-dir <value>]

FLAGS
  --all                     Whether to push all broadcasts from the target directory.
  --branch=<value>          The slug of the branch to use.
  --broadcasts-dir=<value>  The broadcasts directory to push from. Use it with a broadcast key to push one broadcast, or
                            with --all to push every broadcast in it.
  --environment=<value>     The environment to use. When omitted, the account's default environment is used.
  --region=<value>          The Knock region your account is in: us or eu.
  --service-token=<value>   The service token to authenticate with.
```

_See code: [src/commands/broadcast/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/broadcast/push.ts)_

## `knock broadcast run BROADCASTKEY`

Test run a broadcast for one recipient without publishing it.

```
USAGE
  $ knock broadcast run BROADCASTKEY --recipient <value> [--json] [--service-token <value>] [--region <value>]
    [--environment <value>] [--branch <value>] [--tenant <value>] [--sandbox-mode] [--skip-delay]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --recipient=<value>      (required) The user id to run this broadcast for.
  --region=<value>         The Knock region your account is in: us or eu.
  --sandbox-mode           When enabled, channels generate messages but don't send them to the downstream provider.
  --service-token=<value>  The service token to authenticate with.
  --skip-delay             When enabled, delay steps in this broadcast will be skipped.
  --tenant=<value>         A tenant id for the broadcast run.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Test run a broadcast for one recipient without publishing it.

  Runs the current version of a broadcast for a single recipient. This does not
  publish the broadcast or message its target audience. Use --sandbox-mode to
  generate messages without sending them to downstream providers.
```

_See code: [src/commands/broadcast/run.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/broadcast/run.ts)_

## `knock broadcast send BROADCASTKEY`

Send or schedule a broadcast in a given environment.

```
USAGE
  $ knock broadcast send BROADCASTKEY --environment <value> [--json] [--service-token <value>] [--region <value>]
    [--branch <value>] [--send-at <value>] [--force]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    (required) The environment to use.
  --force                  Remove the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --send-at=<value>        ISO 8601 datetime to schedule the broadcast. Omit to send immediately.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Send or schedule a broadcast in a given environment.

  Sends a broadcast immediately or schedules it for a future time. Use the
  --send-at flag to schedule the broadcast for a specific time.
```

_See code: [src/commands/broadcast/send.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/broadcast/send.ts)_

## `knock broadcast unarchive BROADCASTKEY`

Unarchive a broadcast in a given environment.

```
USAGE
  $ knock broadcast unarchive BROADCASTKEY --environment <value> [--json] [--service-token <value>] [--region <value>]
    [--branch <value>]

ARGUMENTS
  BROADCASTKEY  The original key of the archived broadcast.

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    (required) The environment to use.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Unarchive a broadcast in a given environment.


  Restores an archived broadcast in a given environment or branch by its
  original key. When the key was archived more than once, the most recent
  archive is restored.
```

_See code: [src/commands/broadcast/unarchive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/broadcast/unarchive.ts)_

## `knock broadcast validate [BROADCASTKEY]`

Validate one or more broadcasts from a local file system.

```
USAGE
  $ knock broadcast validate [BROADCASTKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--broadcasts-dir <value>]

FLAGS
  --all                     Whether to validate all broadcasts from the target directory.
  --branch=<value>          The slug of the branch to use.
  --broadcasts-dir=<value>  The broadcasts directory to validate from. Use it with a broadcast key to validate one
                            broadcast, or with --all to validate every broadcast in it.
  --environment=<value>     The environment to use. When omitted, the account's default environment is used.
  --region=<value>          The Knock region your account is in: us or eu.
  --service-token=<value>   The service token to authenticate with.
```

_See code: [src/commands/broadcast/validate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/broadcast/validate.ts)_

## `knock channel list`

Display all channels configured for the account.

```
USAGE
  $ knock channel list [--json] [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/channel/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/channel/list.ts)_

## `knock commit`

Commit all changes in an environment, or only changes for a specific resource type.

```
USAGE
  $ knock commit [--service-token <value>] [--region <value>] [--environment <value>] [--branch <value>] [-m
    <value>] [--force] [--allow-empty] [--resource-type
    audience|partial|email_layout|reusable_request|workflow|message_type|guide|translation] [--resource-id <value>]

FLAGS
  -m, --commit-message=<value>  Use the given value as the commit message.
      --allow-empty             Create an empty commit for an already-published resource (analogous to git commit
                                --allow-empty). Requires --resource-type and --resource-id.
      --branch=<value>          The slug of the branch to use.
      --environment=<value>     The environment to use. When omitted, the account's default environment is used.
      --force                   Remove the confirmation prompt.
      --region=<value>          The Knock region your account is in: us or eu.
      --resource-id=<value>     Commit only changes for the given resource identifier. Must be used together with
                                --resource-type.
      --resource-type=<option>  Commit only changes for the given resource type. Can be used alone or together with
                                --resource-id.
                                <options:
                                audience|partial|email_layout|reusable_request|workflow|message_type|guide|translation>
      --service-token=<value>   The service token to authenticate with.
```

_See code: [src/commands/commit/index.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/commit/index.ts)_

## `knock commit get ID`

Display a single commit

```
USAGE
  $ knock commit get ID [--json] [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/commit/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/commit/get.ts)_

## `knock commit list`

Display all commits in an environment

```
USAGE
  $ knock commit list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--promoted] [--resource-type
    audience|partial|email_layout|reusable_request|workflow|message_type|guide|translation...] [--resource-id <value>]
    [--promote-group-id <value>] [--promoted-from-environment <value>] [--since <value>] [--until <value>] [--after
    <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>                      The cursor after which to fetch the next page.
  --before=<value>                     The cursor before which to fetch the previous page.
  --branch=<value>                     The slug of the branch to use.
  --environment=<value>                The environment to use. When omitted, the account's default environment is used.
  --limit=<value>                      The total number of entries to fetch per page.
  --promote-group-id=<value>           Filter commits to those created by a single promote. A promote's commits live in
                                       the environment they were promoted to, so use together with --environment when
                                       that isn't the default environment.
  --[no-]promoted                      Show only promoted or unpromoted changes between the given environment and the
                                       subsequent environment.
  --promoted-from-environment=<value>  Filter promoted commits by the slug of the environment or branch they were
                                       promoted from.
  --region=<value>                     The Knock region your account is in: us or eu.
  --resource-id=<value>                Filter commits by resource identifier. Must be used together with resource-type.
                                       For most resources, this will be the resource key. In the case of translations,
                                       this will be the locale code and namespace, separated by a /. For example,
                                       en/courses or en.
  --resource-type=<option>...          Filter commits by resource type. Can be used alone or together with resource-id.
                                       Use multiple --resource-type flags for multiple values.
                                       <options: audience|partial|email_layout|reusable_request|workflow|message_type|gu
                                       ide|translation>
  --service-token=<value>              The service token to authenticate with.
  --since=<value>                      Only show commits created at or after this RFC 3339 timestamp. For example,
                                       2026-01-31T09:00:00Z.
  --until=<value>                      Only show commits created at or before this RFC 3339 timestamp. For example,
                                       2026-01-31T09:00:00Z.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/commit/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/commit/list.ts)_

## `knock commit promote`

Promote one or all commits to the subsequent environment.

```
USAGE
  $ knock commit promote [--service-token <value>] [--region <value>] [--to <value>] [--force] [--only <value>]

FLAGS
  --force                  Remove the confirmation prompt.
  --only=<value>           The target commit id to promote to the subsequent environment
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
  --to=<value>             The destination environment to promote all changes from the preceding environment.
```

_See code: [src/commands/commit/promote.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/commit/promote.ts)_

## `knock commit revert ID`

Revert a commit in a given environment.

```
USAGE
  $ knock commit revert ID --environment <value> [--json] [--service-token <value>] [--region <value>] [--branch
    <value>] [--force]

ARGUMENTS
  ID  The ID of the commit to revert.

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    (required) The environment the commit is in.
  --force                  Skip the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Revert a commit in a given environment.


  Reverts a commit by committing the resource's version from before it. The
  revert is a new commit, so it can be promoted like any other commit.

  Any uncommitted changes to the resource are discarded. Most resources can only
  be reverted in the development environment or a branch.
```

_See code: [src/commands/commit/revert.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/commit/revert.ts)_

## `knock domain create HOSTNAME`

Create a custom domain.

```
USAGE
  $ knock domain create HOSTNAME --type preference_center|tracking_link [--json] [--service-token <value>]
    [--region <value>] [--link-type longlink|shortlink|tracking_pixel...]

ARGUMENTS
  HOSTNAME  The domain's hostname, such as links.example.com.

FLAGS
  --link-type=<option>...  A kind of tracking the domain serves. Repeatable. Tracking link domains only.
                           <options: longlink|shortlink|tracking_pixel>
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
  --type=<option>          (required) What the domain is used for.
                           <options: preference_center|tracking_link>

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Create a custom domain.

  Prints the DNS records to publish with your DNS provider. Once they're published, verify the domain with `knock domain
  verify`, then choose where it's active with `knock domain update --active-in`.
```

_See code: [src/commands/domain/create.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/domain/create.ts)_

## `knock domain delete HOSTNAME`

Permanently delete a custom domain.

```
USAGE
  $ knock domain delete HOSTNAME [--json] [--service-token <value>] [--region <value>] [--force]

ARGUMENTS
  HOSTNAME  The domain's hostname, such as links.example.com.

FLAGS
  --force                  Remove the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Permanently delete a custom domain.

  Messages stop using the domain. A preference center domain that's still active in an environment can't be deleted;
  clear its environments first with `knock domain update --active-in none`.
```

_See code: [src/commands/domain/delete.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/domain/delete.ts)_

## `knock domain get HOSTNAME`

Display a custom domain and the DNS records it needs.

```
USAGE
  $ knock domain get HOSTNAME [--json] [--service-token <value>] [--region <value>]

ARGUMENTS
  HOSTNAME  The domain's hostname, such as preferences.example.com.

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Display a custom domain and the DNS records it needs.

  Publish the DNS records with your DNS provider so Knock can verify the domain. Active-in environments are the ones in
  your current project.
```

_See code: [src/commands/domain/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/domain/get.ts)_

## `knock domain list`

Display all custom domains for the account.

```
USAGE
  $ knock domain list [--json] [--service-token <value>] [--region <value>] [--type
    preference_center|tracking_link] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>          The cursor after which to fetch the next page.
  --before=<value>         The cursor before which to fetch the previous page.
  --limit=<value>          The total number of entries to fetch per page.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
  --type=<option>          Filter domains by type.
                           <options: preference_center|tracking_link>

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Display all custom domains for the account.

  Domains belong to the account. Each one's active-in environments are the ones in your current project.
```

_See code: [src/commands/domain/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/domain/list.ts)_

## `knock domain update HOSTNAME`

Change where a custom domain is active, or what it serves.

```
USAGE
  $ knock domain update HOSTNAME [--json] [--service-token <value>] [--region <value>] [--active-in <value>...]
    [--link-type longlink|shortlink|tracking_pixel|none...]

ARGUMENTS
  HOSTNAME  The domain's hostname, such as links.example.com.

FLAGS
  --active-in=<value>...   An environment slug to make the domain active in. Repeatable. Replaces the current ones;
                           `none` clears them.
  --link-type=<option>...  A kind of tracking the domain serves, in every project that uses it. Repeatable. Replaces the
                           current ones; `none` clears them. Tracking link domains only.
                           <options: longlink|shortlink|tracking_pixel|none>
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Change where a custom domain is active, or what it serves.

  Only a verified domain can change. --active-in replaces the domain's environments in your current project;
  environments in other projects are left alone. An environment has one preference center domain, so making one active
  there takes the previous one out of it.
```

_See code: [src/commands/domain/update.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/domain/update.ts)_

## `knock domain verify HOSTNAME`

Check a custom domain's DNS records.

```
USAGE
  $ knock domain verify HOSTNAME [--json] [--service-token <value>] [--region <value>] [--timeout <value> --wait]

ARGUMENTS
  HOSTNAME  The domain's hostname, such as links.example.com.

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
  --timeout=<value>        Seconds to wait with --wait. Defaults to 600.
  --wait                   Wait until the domain is verified or fails.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Check a custom domain's DNS records.

  Starts the check and returns while Knock checks the records. Pass --wait to wait until the domain is verified or
  fails; the command then exits with an error if it fails or times out. DNS changes can take a while to spread, so check
  again later if the records were published recently.
```

_See code: [src/commands/domain/verify.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/domain/verify.ts)_

## `knock environment list`

Display all environments configured for the account.

```
USAGE
  $ knock environment list [--json] [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/environment/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/environment/list.ts)_

## `knock feedback [NOTE]`

Send bugs, friction, and feature requests to the Knock team.

```
USAGE
  $ knock feedback [NOTE] [--json] [--service-token <value>] [--region <value>] [--field <value>...]

ARGUMENTS
  NOTE  Your feedback, or - to read it from stdin.

FLAGS
  --field=<value>...       Context about the feedback as key=value, such as type=bug. Repeatable.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Send bugs, friction, and feature requests to the Knock team.

  Don't include secrets or personally identifiable information (PII) in feedback.

  Pass - as the note to read it from stdin. Put -- first if the note itself starts with a dash.

  Add context with repeatable --field key=value options. Any key is accepted, all values are strings, and the last value
  wins when a key repeats. These keys are recommended:

  type      A category such as bug, friction, or feature.
  product   The Knock product involved, such as workflows or guides.
  model     The name of the model used for the task.
  tool      The tool, command, or endpoint affected.
  task      What you were trying to do.
  expected  What you expected to happen.
  actual    What happened, including any error text.
  impact    The time spent, retries, or workarounds used.

  The CLI version is sent along with your feedback. Agents can use this command to report issues they run into while
  completing a task.

EXAMPLES
  $ knock feedback "The error didn't explain how to fix the issue"

  cat notes.md | knock feedback - --field product=workflows

  $ knock feedback "The validation error didn't name the missing variable" --field type=bug --field tool="knock workflow push" --field expected="An error naming the variable" --field actual="data is invalid"
```

_See code: [src/commands/feedback.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/feedback.ts)_

## `knock goal archive GOALKEY`

Archive a goal in the current environment.

```
USAGE
  $ knock goal archive GOALKEY [--service-token <value>] [--region <value>] [--environment <value>] [--force]

ARGUMENTS
  GOALKEY  The key of the goal to archive.

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --force                  Remove the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

DESCRIPTION
  Archive a goal in the current environment.


  Archives a goal in the current environment. The API refuses the archive if any
  workflow, guide, or broadcast is still attached to the goal.
```

_See code: [src/commands/goal/archive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/goal/archive.ts)_

## `knock goal clone GOALKEY NEWGOALKEY`

Clone a goal to a new goal key.

```
USAGE
  $ knock goal clone GOALKEY NEWGOALKEY [--service-token <value>] [--region <value>] [--environment <value>]
    [--dest-environment <value>] [--name <value>] [--force]

ARGUMENTS
  GOALKEY     The key of the goal to clone.
  NEWGOALKEY  The key for the new cloned goal.

FLAGS
  --dest-environment=<value>  The destination environment for the clone. Defaults to --environment.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --force                     Remove the confirmation prompt.
  --name=<value>              The name for the cloned goal. Defaults to the new goal key.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.
```

_See code: [src/commands/goal/clone.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/goal/clone.ts)_

## `knock goal get GOALKEY`

Display a single goal from an environment.

```
USAGE
  $ knock goal get GOALKEY [--json] [--service-token <value>] [--region <value>] [--environment <value>]

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/goal/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/goal/get.ts)_

## `knock goal list`

Display all goals for an environment.

```
USAGE
  $ knock goal list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--after
    <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>          The cursor after which to fetch the next page.
  --before=<value>         The cursor before which to fetch the previous page.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --limit=<value>          The total number of entries to fetch per page.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/goal/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/goal/list.ts)_

## `knock goal new GOALKEY`

Scaffold a new goal in the local file system.

```
USAGE
  $ knock goal new GOALKEY [--service-token <value>] [--region <value>]

ARGUMENTS
  GOALKEY  The key for the new goal.

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/goal/new.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/goal/new.ts)_

## `knock goal open GOALKEY`

Open a goal in the Knock dashboard.

```
USAGE
  $ knock goal open GOALKEY [--service-token <value>] [--region <value>] [--environment <value>]

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/goal/open.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/goal/open.ts)_

## `knock goal pull [GOALKEY]`

Pull one or more goals from an environment into a local file system.

```
USAGE
  $ knock goal pull [GOALKEY] [--service-token <value>] [--region <value>] [--environment <value>] [--all]
    [--goals-dir <value>] [--force]

FLAGS
  --all                    Whether to pull all goals from the specified environment.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --force                  Remove the confirmation prompt.
  --goals-dir=<value>      The goals directory to pull into. Use it with a goal key to pull one goal, or with --all to
                           pull every goal.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/goal/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/goal/pull.ts)_

## `knock goal push [GOALKEY]`

Push one or more goals from a local file system to Knock.

```
USAGE
  $ knock goal push [GOALKEY] [--service-token <value>] [--region <value>] [--environment <value>] [--all]
    [--goals-dir <value>]

FLAGS
  --all                    Whether to push all goals from the target directory.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --goals-dir=<value>      The goals directory to push from. Use it with a goal key to push one goal, or with --all to
                           push every goal in it.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/goal/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/goal/push.ts)_

## `knock goal validate [GOALKEY]`

Validate one or more goals from a local file system.

```
USAGE
  $ knock goal validate [GOALKEY] [--service-token <value>] [--region <value>] [--environment <value>] [--all]
    [--goals-dir <value>]

FLAGS
  --all                    Whether to validate all goals in the target directory.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --goals-dir=<value>      The goals directory to validate from. Use it with a goal key to validate one goal, or with
                           --all to validate every goal in it.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/goal/validate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/goal/validate.ts)_

## `knock guide activate GUIDEKEY`

Activate or deactivate a guide in a given environment.

```
USAGE
  $ knock guide activate GUIDEKEY --environment <value> [--service-token <value>] [--region <value>] [--branch
    <value>] [--status true|false | --from <value> | --until <value>] [--force]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    (required) The environment to use.
  --force                  Remove the confirmation prompt.
  --from=<value>           Activate the guide from this ISO8601 UTC datetime (e.g., '2024-01-15T10:30:00Z').
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
  --status=<option>        The guide active status to set. Cannot be used with --from/--until.
                           <options: true|false>
  --until=<value>          Deactivate the guide at this ISO8601 UTC datetime (e.g., '2024-01-15T18:30:00Z').

DESCRIPTION
  Activate or deactivate a guide in a given environment.

  This enables or disables a guide in a given environment without
  needing to go through environment promotion.

  You can activate or deactivate a guide immediately or schedule it to be activated
  or deactivated at a later time using the --from and --until flags.
```

_See code: [src/commands/guide/activate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/activate.ts)_

## `knock guide archive GUIDEKEY`

Archive a guide (affects ALL environments).

```
USAGE
  $ knock guide archive GUIDEKEY --environment <value> [--json] [--service-token <value>] [--region <value>]
    [--guides-dir <value>] [--force]

ARGUMENTS
  GUIDEKEY  The key of the guide to archive.

FLAGS
  --environment=<value>    (required) The environment to use.
  --force                  Skip the confirmation prompt. A local copy of the guide, if found, is still removed.
  --guides-dir=<value>     The directory to look in for a local copy of the guide. Defaults to the guides directory in
                           your knock dir.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Archive a guide (affects ALL environments).


  WARNING: Archiving a guide affects ALL environments, not only the one you
  pass. The guide is archived in every environment and its key is freed, so a
  new guide can use it. Restore it with `knock guide unarchive`.

  If a local copy exists in <knock dir>/guides/<key> (or in --guides-dir), that
  directory is removed so a later push does not create the guide again. Any
  changes in it that you haven't pushed are lost.
```

_See code: [src/commands/guide/archive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/archive.ts)_

## `knock guide discard GUIDEKEY`

Discard the uncommitted changes to a guide in a given environment.

```
USAGE
  $ knock guide discard GUIDEKEY --environment <value> [--json] [--service-token <value>] [--region <value>]
    [--branch <value>] [--force]

ARGUMENTS
  GUIDEKEY  The key of the guide.

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    (required) The environment to use.
  --force                  Skip the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Discard the uncommitted changes to a guide in a given environment.


  Discards the uncommitted changes to a guide, returning it to its last
  committed version. Only the given environment or branch is changed.

  This cannot be undone. The API refuses the discard when the guide has never
  been committed.
```

_See code: [src/commands/guide/discard.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/discard.ts)_

## `knock guide generate-types`

Generate types for all guides in an environment and write them to a file.

```
USAGE
  $ knock guide generate-types --output-file <value> [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --output-file=<value>    (required) The output file to write the generated types to. We currently support .ts, .py,
                           .go, .rb files only. Your file extension will determine the target language for the generated
                           types.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

DESCRIPTION
  Generate types for all guides in an environment and write them to a file.
```

_See code: [src/commands/guide/generate-types.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/generate-types.ts)_

## `knock guide get GUIDEKEY`

Display a single guide from an environment.

```
USAGE
  $ knock guide get GUIDEKEY [--json] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--hide-uncommitted-changes]

FLAGS
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/guide/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/get.ts)_

## `knock guide get-group GUIDEGROUPKEY`

Display a single guide group from an environment.

```
USAGE
  $ knock guide get-group GUIDEGROUPKEY [--json] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>]

ARGUMENTS
  GUIDEGROUPKEY  The key of the guide group. Each environment has `default`.

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Display a single guide group from an environment.

  Shows the group's display interval, preview URL, and display sequence. The display sequence lists every guide in the
  environment that isn't archived, unthrottled guides first.
```

_See code: [src/commands/guide/get-group.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/get-group.ts)_

## `knock guide list`

Display all guides for an environment.

```
USAGE
  $ knock guide list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--hide-uncommitted-changes] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>             The cursor after which to fetch the next page.
  --before=<value>            The cursor before which to fetch the previous page.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --limit=<value>             The total number of entries to fetch per page.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/guide/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/list.ts)_

## `knock guide list-groups`

Display all guide groups for an environment.

```
USAGE
  $ knock guide list-groups [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Display all guide groups for an environment.

  Each environment has one guide group, with the key `default`. It sets the order guides are shown in and how long to
  wait between throttled guides.
```

_See code: [src/commands/guide/list-groups.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/list-groups.ts)_

## `knock guide new`

Create a new guide with a minimal configuration.

```
USAGE
  $ knock guide new [--service-token <value>] [--region <value>] [--environment <value>] [--branch <value>] [-n
    <value>] [-k <value>] [-m <value>] [--force] [-p] [-t <value>]

FLAGS
  -k, --key=<value>            The key of the guide
  -m, --message-type=<value>   The message type key to use for the guide. You cannot use this flag with --template.
  -n, --name=<value>           The name of the guide
  -p, --push                   Whether or not to push the guide to Knock after creation.
  -t, --template=<value>       The template to use for the guide. Should be `guides/{key}`. You cannot use this flag
                               with --message-type.
      --branch=<value>         The slug of the branch to use.
      --environment=<value>    The environment to use. When omitted, the account's default environment is used.
      --force                  Force the creation of the guide directory without confirmation.
      --region=<value>         The Knock region your account is in: us or eu.
      --service-token=<value>  The service token to authenticate with.

DESCRIPTION
  Create a new guide with a minimal configuration.

  Without a Knock login or service token, use --template. A guide made from a message type needs one, to look up the
  message type's fields.
```

_See code: [src/commands/guide/new.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/new.ts)_

## `knock guide open GUIDEKEY`

Open a guide in the Knock dashboard.

```
USAGE
  $ knock guide open GUIDEKEY [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/guide/open.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/open.ts)_

## `knock guide pull [GUIDEKEY]`

Pull one or more guides from an environment into a local file system.

```
USAGE
  $ knock guide pull [GUIDEKEY] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--all] [--guides-dir <value>] [--hide-uncommitted-changes] [--force]

FLAGS
  --all                       Whether to pull all guides from the specified environment. Also writes the environment's
                              guide groups (guide order and throttling) to groups.json in the guides directory.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --force                     Remove the confirmation prompt.
  --guides-dir=<value>        The guides directory to pull into. Use it with a guide key to pull one guide, or with
                              --all to pull every guide.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.
```

_See code: [src/commands/guide/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/pull.ts)_

## `knock guide push [GUIDEKEY]`

Push one or more guides from a local file system to Knock.

```
USAGE
  $ knock guide push [GUIDEKEY] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--groups-only --all] [--guides-dir <value>] [-m <value> --commit] [--allow-empty ] [--force]

FLAGS
  -m, --commit-message=<value>  Use the given value as the commit message
      --all                     Whether to push all guides from the target directory. Then pushes groups.json from that
                                directory, if there is one.
      --allow-empty             Create an empty commit for an already-published resource (analogous to git commit
                                --allow-empty).
      --branch=<value>          The slug of the branch to use.
      --commit                  Push and commit the guide(s) at the same time
      --environment=<value>     The environment to use. When omitted, the account's default environment is used.
      --force                   Force pushes the resource or resources to Knock, overwriting whatever is currently
                                stored. If you're using this on a non-development environment, you should also ensure
                                you `commit` the changes.
      --groups-only             Push only groups.json from the guides directory, not the guides. Use it to sync guide
                                order and throttling to an environment the guides were promoted to.
      --guides-dir=<value>      The guides directory to push from. Use it with a guide key to push one guide, or with
                                --all to push every guide in it.
      --region=<value>          The Knock region your account is in: us or eu.
      --service-token=<value>   The service token to authenticate with.
```

_See code: [src/commands/guide/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/push.ts)_

## `knock guide unarchive GUIDEKEY`

Unarchive a guide (affects ALL environments).

```
USAGE
  $ knock guide unarchive GUIDEKEY --environment <value> [--json] [--service-token <value>] [--region <value>]

ARGUMENTS
  GUIDEKEY  The original key of the archived guide.

FLAGS
  --environment=<value>    (required) The environment to use.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Unarchive a guide (affects ALL environments).


  Restores an archived guide by its original key, along with every copy archived
  with it in other environments. When the key was archived more than once, the
  most recent archive is restored.

  The guide comes back inactive in every environment. Run `knock guide activate`
  in each environment to turn it on again.
```

_See code: [src/commands/guide/unarchive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/unarchive.ts)_

## `knock guide validate [GUIDEKEY]`

Validate one or more guides from a local file system.

```
USAGE
  $ knock guide validate [GUIDEKEY] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--all] [--guides-dir <value>]

FLAGS
  --all                    Whether to validate all guides from the target directory.
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --guides-dir=<value>     The guides directory to validate from. Use it with a guide key to validate one guide, or with
                           --all to validate every guide in it.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/guide/validate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/guide/validate.ts)_

## `knock headless claim`

Generate a claim to hand a headless account to a person.

```
USAGE
  $ knock headless claim [--json] [--service-token <value>] [--region <value>] [--email <value>]

FLAGS
  --email=<value>          The email of the person who will own the account.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Generate a claim to hand a headless account to a person.

  Returns a link and a one-time code to show the person. They open the link, sign in or sign up with the given email,
  and type the code to become the account's owner. The link and code last 10 minutes, and generating a new claim
  replaces the previous one. The account's service token keeps working after the claim.
```

_See code: [src/commands/headless/claim.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/headless/claim.ts)_

## `knock headless status`

Show the status of a headless account.

```
USAGE
  $ knock headless status [--json] [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Show the status of a headless account.

  Shows whether the account is still being set up (provisioning), ready to be claimed (unclaimed), claimed by a person
  (claimed), or past its claim window (expired). Accepts one request per second.
```

_See code: [src/commands/headless/status.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/headless/status.ts)_

## `knock help [COMMAND]`

Display help for knock.

```
USAGE
  $ knock help [COMMAND...] [-n]

ARGUMENTS
  COMMAND...  Command to show help for.

FLAGS
  -n, --nested-commands  Include all nested commands in the output.

DESCRIPTION
  Display help for knock.
```

_See code: [@oclif/plugin-help](https://github.com/oclif/plugin-help/blob/6.3.0/src/commands/help.ts)_

## `knock init`

Initialize a new Knock project with a knock.json configuration file.

```
USAGE
  $ knock init [--service-token <value>] [--region <value>] [--knock-dir <value>]

FLAGS
  --knock-dir=<value>      The directory to store your Knock resources in. Skips the prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

DESCRIPTION
  Initialize a new Knock project with a knock.json configuration file.

  Creates a knock.json configuration file in the current directory to store project-level settings like the knock
  resources directory.
```

_See code: [src/commands/init.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/init.ts)_

## `knock instructions`

Print instructions for coding agents that use this CLI.

```
USAGE
  $ knock instructions [--json] [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Print instructions for coding agents that use this CLI.

  Covers authentication, project setup, and how to change and publish resources without prompts. The instructions match
  the installed version.
```

_See code: [src/commands/instructions.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/instructions.ts)_

## `knock layout get EMAILLAYOUTKEY`

Display a single email layout from an environment.

```
USAGE
  $ knock layout get EMAILLAYOUTKEY [--json] [--service-token <value>] [--region <value>] [--environment
    <value>] [--branch <value>] [--hide-uncommitted-changes]

FLAGS
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/layout/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/layout/get.ts)_

## `knock layout list`

Display all email layouts for an environment.

```
USAGE
  $ knock layout list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--hide-uncommitted-changes] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>             The cursor after which to fetch the next page.
  --before=<value>            The cursor before which to fetch the previous page.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --limit=<value>             The total number of entries to fetch per page.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/layout/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/layout/list.ts)_

## `knock layout new`

Create a new email layout with a minimal configuration.

```
USAGE
  $ knock layout new [--service-token <value>] [--region <value>] [--environment <value>] [--branch <value>] [-n
    <value>] [-k <value>] [--force] [-p] [--template <value>]

FLAGS
  -k, --key=<value>            The key of the email layout
  -n, --name=<value>           The name of the email layout
  -p, --push                   Whether or not to push the email layout to Knock after creation.
      --branch=<value>         The slug of the branch to use.
      --environment=<value>    The environment to use. When omitted, the account's default environment is used.
      --force                  Force the creation of the email layout directory without confirmation.
      --region=<value>         The Knock region your account is in: us or eu.
      --service-token=<value>  The service token to authenticate with.
      --template=<value>       The template to use for the email layout. Should be `email-layouts/{key}`.
```

_See code: [src/commands/layout/new.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/layout/new.ts)_

## `knock layout open LAYOUTKEY`

Open a layout in the Knock dashboard.

```
USAGE
  $ knock layout open LAYOUTKEY [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/layout/open.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/layout/open.ts)_

## `knock layout pull [EMAILLAYOUTKEY]`

Pull one or more email layouts from an environment into a local file system.

```
USAGE
  $ knock layout pull [EMAILLAYOUTKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--layouts-dir <value>] [--hide-uncommitted-changes] [--force]

FLAGS
  --all                       Whether to pull all email layouts from the specified environment.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --force                     Remove the confirmation prompt.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --layouts-dir=<value>       The layouts directory to pull into. Use it with a layout key to pull one layout, or with
                              --all to pull every layout.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.
```

_See code: [src/commands/layout/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/layout/pull.ts)_

## `knock layout push [EMAILLAYOUTKEY]`

Push one or more email layouts from a local file system to Knock.

```
USAGE
  $ knock layout push [EMAILLAYOUTKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--layouts-dir <value>] [-m <value> --commit] [--allow-empty ] [--force]

FLAGS
  -m, --commit-message=<value>  Use the given value as the commit message
      --all                     Whether to push all layouts from the target directory.
      --allow-empty             Create an empty commit for an already-published resource (analogous to git commit
                                --allow-empty).
      --branch=<value>          The slug of the branch to use.
      --commit                  Push and commit the layout(s) at the same time
      --environment=<value>     The environment to use. When omitted, the account's default environment is used.
      --force                   Force pushes the resource or resources to Knock, overwriting whatever is currently
                                stored. If you're using this on a non-development environment, you should also ensure
                                you `commit` the changes.
      --layouts-dir=<value>     The layouts directory to push from. Use it with a layout key to push one layout, or with
                                --all to push every layout in it.
      --region=<value>          The Knock region your account is in: us or eu.
      --service-token=<value>   The service token to authenticate with.
```

_See code: [src/commands/layout/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/layout/push.ts)_

## `knock layout validate [EMAILLAYOUTKEY]`

Validate one or more layouts from a local file system.

```
USAGE
  $ knock layout validate [EMAILLAYOUTKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--layouts-dir <value>]

FLAGS
  --all                    Whether to validate all layouts from the target directory.
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --layouts-dir=<value>    The layouts directory to validate from. Use it with a layout key to validate one layout, or
                           with --all to validate every layout in it.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/layout/validate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/layout/validate.ts)_

## `knock login`

Log in with a Knock user account.

```
USAGE
  $ knock login [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/login.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/login.ts)_

## `knock logout`

Log out of a Knock user account, and remove any service token saved by `knock signup`.

```
USAGE
  $ knock logout [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/logout.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/logout.ts)_

## `knock mapi PATH`

Send a request to any Knock management API endpoint.

```
USAGE
  $ knock mapi PATH [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [-X GET|POST|PUT|PATCH|DELETE|get|post|put|patch|delete] [--input <value> | -F <value>... | -f <value>...]
    [-p <value>...] [-H <value>...] [--raw] [--json | -i] [--silent |  | --verbose] [--curl | --dry-run | --paginate]
    [--force] [--max-pages <value> ] [--describe] [--refresh] [--limit <value>]

ARGUMENTS
  PATH  The management API path, relative to /v1 (e.g. /tags).

FLAGS
  -F, --field=<value>...       A typed body field as key=value. Parses true, false, null and integers; @file and @- read
                               a file or stdin.
  -H, --header=<value>...      An extra request header as "Name: value".
  -X, --method=<option>        The HTTP method. Defaults to GET, or POST when a body is given.
                               <options: GET|POST|PUT|PATCH|DELETE|get|post|put|patch|delete>
  -f, --raw-field=<value>...   A string body field as key=value.
  -i, --include                Print the response status and headers before the body.
  -p, --param=<value>...       A query param as key=value. Repeat for more.
      --branch=<value>         The slug of the branch to use.
      --curl                   Print the request as a curl command, without sending it. The token is left as
                               $KNOCK_SERVICE_TOKEN.
      --describe               Show what the API spec says about this endpoint (params, body, scope), without sending
                               anything.
      --dry-run                Print the request that would be sent, without sending it.
      --environment=<value>    Sent as the environment query param. When omitted, the account's default environment is
                               used.
      --force                  Skip the confirmation prompt for destructive requests.
      --input=<value>          Read the JSON request body from a file, or - for stdin.
      --json                   Print only the response body, as compact JSON, for scripts. Same as --raw, and can't be
                               combined with --include.
      --limit=<value>          Sent as the limit query param: the page size.
      --max-pages=<value>      The most pages --paginate fetches. Defaults to 50.
      --paginate               Follow page_info.after to fetch every page, and print one combined list of entries. GET
                               only.
      --raw                    Print compact JSON, even in a terminal.
      --refresh                Fetch the API spec again instead of using the cached copy.
      --region=<value>         The Knock region your account is in: us or eu.
      --service-token=<value>  The service token to authenticate with.
      --silent                 Print nothing. The exit code says whether the request worked.
      --verbose                Print the request and response details to stderr, with the token redacted.

DESCRIPTION
  Send a request to any Knock management API endpoint.

  Sends an authenticated request to the management API and prints the JSON
  response. It uses the same login, service token, environment and branch as
  every other command, so it reaches endpoints that don't have a dedicated
  command yet.

  <path> is relative to /v1, for example /tags or /sources/stripe/logs. A
  leading /v1 is accepted. The path can't leave /v1.

  The method defaults to GET, or POST when you pass a body with --field,
  --raw-field or --input. On GET, fields are sent as query params.

  --field (-F) parses true, false, null and integers, and reads @file or @-
  (stdin). --raw-field (-f) always sends a string. Nested keys use name[key],
  and name[] appends to an array.

  The response body goes to stdout, pretty-printed in a terminal. The command
  exits 1 for any non-2xx response. --paginate follows page_info.after on list
  endpoints and prints every entry in one list.

  Deletes, archives, one-way actions (commit, promote, revert, send, run,
  cancel, discard, reset) and writes with commit=true ask for confirmation
  first. Pass --force to skip it,
  for example in CI.

  Run `knock mapi list` to see every endpoint, and add --describe to a request
  to see its params without sending it.

  The branch and environment in .knockbranch are used only when you pass
  neither, as a flag or as a query param. They aren't sent to endpoints that
  don't take a branch.

EXAMPLES
  $ knock mapi /tags

  $ knock mapi /sources/stripe/logs --environment production -p event=invoice.paid

  $ knock mapi /sources/stripe/events --environment development --paginate

  $ knock mapi /tags/beta -X PUT -f tag[description]='Beta features'

  $ knock mapi /templates/preview -X POST --environment development --input preview.json

  $ knock mapi /webhooks/wh_123 -X DELETE --environment development --force

  $ knock mapi /sources/stripe/rehearse --environment development --input event.json --curl
```

_See code: [src/commands/mapi/index.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/mapi/index.ts)_

## `knock mapi list`

List the management API endpoints `knock mapi` can call.

```
USAGE
  $ knock mapi list [--json] [--service-token <value>] [--region <value>] [--tag <value>] [--search <value>]
    [--refresh]

FLAGS
  --refresh                Fetch the spec again instead of using the cached copy.
  --region=<value>         The Knock region your account is in: us or eu.
  --search=<value>         Only show operations whose path, summary or operation id contains this text.
  --service-token=<value>  The service token to authenticate with.
  --tag=<value>            Only show operations with this tag (case-insensitive).

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  List the management API endpoints `knock mapi` can call.

  Lists every operation in the management API's OpenAPI spec, grouped by tag.
  The spec is fetched from <api origin>/v1/openapi and cached for a day; pass
  --refresh to fetch it again.

EXAMPLES
  $ knock mapi list

  $ knock mapi list --tag Sources

  $ knock mapi list --search preview

  $ knock mapi list --json
```

_See code: [src/commands/mapi/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/mapi/list.ts)_

## `knock message-type get MESSAGETYPEKEY`

Display a single in-app message type.

```
USAGE
  $ knock message-type get MESSAGETYPEKEY [--json] [--service-token <value>] [--region <value>] [--environment
    <value>] [--branch <value>] [--hide-uncommitted-changes]

FLAGS
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/message-type/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/message-type/get.ts)_

## `knock message-type list`

Display all in-app message types.

```
USAGE
  $ knock message-type list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--hide-uncommitted-changes] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>             The cursor after which to fetch the next page.
  --before=<value>            The cursor before which to fetch the previous page.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --limit=<value>             The total number of entries to fetch per page.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/message-type/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/message-type/list.ts)_

## `knock message-type new`

Create a new message type with a minimal configuration.

```
USAGE
  $ knock message-type new [--service-token <value>] [--region <value>] [--environment <value>] [--branch <value>] [-n
    <value>] [-k <value>] [--force] [-p] [--template <value>]

FLAGS
  -k, --key=<value>            The key of the message type
  -n, --name=<value>           The name of the message type
  -p, --push                   Whether or not to push the message type to Knock after creation.
      --branch=<value>         The slug of the branch to use.
      --environment=<value>    The environment to use. When omitted, the account's default environment is used.
      --force                  Force the creation of the message type directory without confirmation.
      --region=<value>         The Knock region your account is in: us or eu.
      --service-token=<value>  The service token to authenticate with.
      --template=<value>       The template to use for the message type. Should be `message-types/{key}`.
```

_See code: [src/commands/message-type/new.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/message-type/new.ts)_

## `knock message-type open MESSAGETYPEKEY`

Open a message type in the Knock dashboard.

```
USAGE
  $ knock message-type open MESSAGETYPEKEY [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/message-type/open.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/message-type/open.ts)_

## `knock message-type pull [MESSAGETYPEKEY]`

Pull one or more in-app message types into a local file system.

```
USAGE
  $ knock message-type pull [MESSAGETYPEKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--message-types-dir <value>] [--hide-uncommitted-changes] [--force]

FLAGS
  --all                        Whether to pull all in-app message types.
  --branch=<value>             The slug of the branch to use.
  --environment=<value>        The environment to use. When omitted, the account's default environment is used.
  --force                      Remove the confirmation prompt.
  --hide-uncommitted-changes   Hide any uncommitted changes.
  --message-types-dir=<value>  The message types directory to pull into. Use it with a message type key to pull one
                               message type, or with --all to pull every message type.
  --region=<value>             The Knock region your account is in: us or eu.
  --service-token=<value>      The service token to authenticate with.
```

_See code: [src/commands/message-type/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/message-type/pull.ts)_

## `knock message-type push [MESSAGETYPEKEY]`

Push one or more message types from a local file system to Knock.

```
USAGE
  $ knock message-type push [MESSAGETYPEKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--message-types-dir <value>] [-m <value> --commit] [--allow-empty ] [--force]
    [--preserve-semver ]

FLAGS
  -m, --commit-message=<value>     Use the given value as the commit message
      --all                        Whether to push all message types from the target directory.
      --allow-empty                Create an empty commit for an already-published resource (analogous to git commit
                                   --allow-empty).
      --branch=<value>             The slug of the branch to use.
      --commit                     Push and commit the message type(s) at the same time
      --environment=<value>        The environment to use. When omitted, the account's default environment is used.
      --force                      Force pushes the resource or resources to Knock, overwriting whatever is currently
                                   stored. If you're using this on a non-development environment, you should also ensure
                                   you `commit` the changes.
      --message-types-dir=<value>  The message types directory to push from. Use it with a message type key to push one
                                   message type, or with --all to push every message type in it.
      --preserve-semver            Commit each message type at the semver in its local file instead of the next one.
                                   Useful for keeping message types in step across accounts.
      --region=<value>             The Knock region your account is in: us or eu.
      --service-token=<value>      The service token to authenticate with.
```

_See code: [src/commands/message-type/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/message-type/push.ts)_

## `knock message-type validate [MESSAGETYPEKEY]`

Validate one or more message types from a local file system.

```
USAGE
  $ knock message-type validate [MESSAGETYPEKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--message-types-dir <value>]

FLAGS
  --all                        Whether to validate all message types from the target directory.
  --branch=<value>             The slug of the branch to use.
  --environment=<value>        The environment to use. When omitted, the account's default environment is used.
  --message-types-dir=<value>  The message types directory to validate from. Use it with a message type key to validate
                               one message type, or with --all to validate every message type in it.
  --region=<value>             The Knock region your account is in: us or eu.
  --service-token=<value>      The service token to authenticate with.
```

_See code: [src/commands/message-type/validate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/message-type/validate.ts)_

## `knock partial archive PARTIALKEY`

Archive a partial (affects ALL environments).

```
USAGE
  $ knock partial archive PARTIALKEY --environment <value> [--json] [--service-token <value>] [--region <value>]
    [--partials-dir <value>] [--force]

ARGUMENTS
  PARTIALKEY  The key of the partial to archive.

FLAGS
  --environment=<value>    (required) The environment to use.
  --force                  Skip the confirmation prompt. A local copy of the partial, if found, is still removed.
  --partials-dir=<value>   The directory to look in for a local copy of the partial. Defaults to the partials directory
                           in your knock dir.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Archive a partial (affects ALL environments).


  WARNING: Archiving a partial affects ALL environments, not only the one you
  pass. The partial is archived in every environment and its key is freed, so a
  new partial can use it. Restore it with `knock partial unarchive`.

  If a local copy exists in <knock dir>/partials/<key> (or in --partials-dir),
  that directory is removed so a later push does not create the partial again.
  Any changes in it that you haven't pushed are lost.
```

_See code: [src/commands/partial/archive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/partial/archive.ts)_

## `knock partial discard PARTIALKEY`

Discard the uncommitted changes to a partial in a given environment.

```
USAGE
  $ knock partial discard PARTIALKEY --environment <value> [--json] [--service-token <value>] [--region <value>]
    [--branch <value>] [--force]

ARGUMENTS
  PARTIALKEY  The key of the partial.

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    (required) The environment to use.
  --force                  Skip the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Discard the uncommitted changes to a partial in a given environment.


  Discards the uncommitted changes to a partial, returning it to its last
  committed version. Only the given environment or branch is changed.

  This cannot be undone. The API refuses the discard when the partial has never
  been committed.
```

_See code: [src/commands/partial/discard.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/partial/discard.ts)_

## `knock partial get PARTIALKEY`

Display a single partial from an environment.

```
USAGE
  $ knock partial get PARTIALKEY [--json] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--hide-uncommitted-changes]

FLAGS
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/partial/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/partial/get.ts)_

## `knock partial list`

Display all partials for an environment.

```
USAGE
  $ knock partial list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--hide-uncommitted-changes] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>             The cursor after which to fetch the next page.
  --before=<value>            The cursor before which to fetch the previous page.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --limit=<value>             The total number of entries to fetch per page.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/partial/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/partial/list.ts)_

## `knock partial new`

Create a new partial with a minimal configuration.

```
USAGE
  $ knock partial new [--service-token <value>] [--region <value>] [--environment <value>] [--branch <value>] [-n
    <value>] [-k <value>] [-t html|json|markdown|text] [--force] [-p] [--template <value>]

FLAGS
  -k, --key=<value>            The key of the partial
  -n, --name=<value>           The name of the partial
  -p, --push                   Whether or not to push the partial to Knock after creation.
  -t, --type=<option>          The type of the partial (html, json, markdown, text). You cannot use this flag with
                               --template.
                               <options: html|json|markdown|text>
      --branch=<value>         The slug of the branch to use.
      --environment=<value>    The environment to use. When omitted, the account's default environment is used.
      --force                  Force the creation of the partial directory without confirmation.
      --region=<value>         The Knock region your account is in: us or eu.
      --service-token=<value>  The service token to authenticate with.
      --template=<value>       The template to use for the partial. Should be `partials/{key}`. You cannot use this flag
                               with --type.
```

_See code: [src/commands/partial/new.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/partial/new.ts)_

## `knock partial open PARTIALKEY`

Open a partial in the Knock dashboard.

```
USAGE
  $ knock partial open PARTIALKEY [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/partial/open.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/partial/open.ts)_

## `knock partial pull [PARTIALKEY]`

Pull one or more partial from an environment into a local file system.

```
USAGE
  $ knock partial pull [PARTIALKEY] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--all] [--partials-dir <value>] [--hide-uncommitted-changes] [--force]

FLAGS
  --all                       Whether to pull all partials from the specified environment.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --force                     Remove the confirmation prompt.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --partials-dir=<value>      The partials directory to pull into. Use it with a partial key to pull one partial, or
                              with --all to pull every partial.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.
```

_See code: [src/commands/partial/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/partial/pull.ts)_

## `knock partial push [PARTIALKEY]`

Push one or more partials from a local file system to Knock.

```
USAGE
  $ knock partial push [PARTIALKEY] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--all] [--partials-dir <value>] [-m <value> --commit] [--allow-empty ] [--force]

FLAGS
  -m, --commit-message=<value>  Use the given value as the commit message
      --all                     Whether to push all partials from the target directory.
      --allow-empty             Create an empty commit for an already-published resource (analogous to git commit
                                --allow-empty).
      --branch=<value>          The slug of the branch to use.
      --commit                  Push and commit the partial(s) at the same time
      --environment=<value>     The environment to use. When omitted, the account's default environment is used.
      --force                   Force pushes the resource or resources to Knock, overwriting whatever is currently
                                stored. If you're using this on a non-development environment, you should also ensure
                                you `commit` the changes.
      --partials-dir=<value>    The partials directory to push from. Use it with a partial key to push one partial, or
                                with --all to push every partial in it.
      --region=<value>          The Knock region your account is in: us or eu.
      --service-token=<value>   The service token to authenticate with.
```

_See code: [src/commands/partial/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/partial/push.ts)_

## `knock partial unarchive PARTIALKEY`

Unarchive a partial (affects ALL environments).

```
USAGE
  $ knock partial unarchive PARTIALKEY --environment <value> [--json] [--service-token <value>] [--region <value>]

ARGUMENTS
  PARTIALKEY  The original key of the archived partial.

FLAGS
  --environment=<value>    (required) The environment to use.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Unarchive a partial (affects ALL environments).


  Restores an archived partial by its original key, along with every copy
  archived with it in other environments. When the key was archived more than
  once, the most recent archive is restored.
```

_See code: [src/commands/partial/unarchive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/partial/unarchive.ts)_

## `knock partial validate [PARTIALKEY]`

Validate one or more partials from a local file system.

```
USAGE
  $ knock partial validate [PARTIALKEY] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--all] [--partials-dir <value>]

FLAGS
  --all                    Whether to validate all partials from the target directory.
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --partials-dir=<value>   The partials directory to validate from. Use it with a partial key to validate one partial,
                           or with --all to validate every partial in it.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/partial/validate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/partial/validate.ts)_

## `knock preference-category get CATEGORYNAME`

Display a single preference category from the project. Preference categories are not tied to an environment.

```
USAGE
  $ knock preference-category get CATEGORYNAME [--json] [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/preference-category/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/preference-category/get.ts)_

## `knock preference-category list`

Display all preference categories in the project. Preference categories are not tied to an environment.

```
USAGE
  $ knock preference-category list [--json] [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/preference-category/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/preference-category/list.ts)_

## `knock preference-category pull [CATEGORYNAME]`

Pull one or all preference categories from the project into preference_categories.json in a local file system. Preference categories are not tied to an environment.

```
USAGE
  $ knock preference-category pull [CATEGORYNAME] [--service-token <value>] [--region <value>] [--all] [--config-dir <value>]
    [--force]

FLAGS
  --all                    Whether to pull all preference categories. Overwrites preference_categories.json in the
                           target directory.
  --config-dir=<value>     The config directory to write preference_categories.json into.
  --force                  Remove the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/preference-category/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/preference-category/pull.ts)_

## `knock preference-category push [CATEGORYNAME]`

Push one or all preference categories from preference_categories.json in a local file system to the project. Preference categories are not tied to an environment.

```
USAGE
  $ knock preference-category push [CATEGORYNAME] [--service-token <value>] [--region <value>] [--all] [--config-dir
  <value>]

FLAGS
  --all                    Whether to push all preference categories in preference_categories.json.
  --config-dir=<value>     The config directory to find preference_categories.json in.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

DESCRIPTION
  Push one or all preference categories from preference_categories.json in a local file system to the project.
  Preference categories are not tied to an environment.

  Creates each preference category that doesn't exist yet. Categories missing from preference_categories.json are left
  as they are.
```

_See code: [src/commands/preference-category/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/preference-category/push.ts)_

## `knock pull`

Pull all resources from an environment into a local file system.

```
USAGE
  $ knock pull [--service-token <value>] [--region <value>] [--environment <value>] [--branch <value>]
    [--knock-dir <value>] [--hide-uncommitted-changes] [--force]

FLAGS
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --force                     Remove the confirmation prompt.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --knock-dir=<value>         The target directory path to pull all resources into.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.
```

_See code: [src/commands/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/pull.ts)_

## `knock push`

Push all resources from a local file system to Knock.

```
USAGE
  $ knock push [--service-token <value>] [--region <value>] [--environment <value>] [--knock-dir <value>]
    [-m <value> --commit] [--allow-empty ] [--force] [--include-config --branch <value>]

FLAGS
  -m, --commit-message=<value>  Use the given value as the commit message
      --allow-empty             Create an empty commit for an already-published resource (analogous to git commit
                                --allow-empty).
      --branch=<value>          The slug of the branch to use.
      --commit                  Push and commit the resource(s) at the same time
      --environment=<value>     The environment to use. When omitted, the account's default environment is used.
      --force                   Force pushes the resource or resources to Knock, overwriting whatever is currently
                                stored. If you're using this on a non-development environment, you should also ensure
                                you `commit` the changes.
      --include-config          With a branch, also push the config directory (tags and preference categories). They are
                                project-wide, so this changes them in every environment right away.
      --knock-dir=<value>       The target directory path to find all resources to push.
      --region=<value>          The Knock region your account is in: us or eu.
      --service-token=<value>   The service token to authenticate with.
```

_See code: [src/commands/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/push.ts)_

## `knock reusable-request archive REUSABLEREQUESTKEY`

Archive a reusable request (affects ALL environments).

```
USAGE
  $ knock reusable-request archive REUSABLEREQUESTKEY --environment <value> [--json] [--service-token <value>] [--region
    <value>] [--reusable-requests-dir <value>] [--force]

ARGUMENTS
  REUSABLEREQUESTKEY  The key of the reusable request to archive.

FLAGS
  --environment=<value>            (required) The environment to use.
  --force                          Skip the confirmation prompt. A local copy of the reusable request, if found, is
                                   still removed.
  --region=<value>                 The Knock region your account is in: us or eu.
  --reusable-requests-dir=<value>  The directory to look in for a local copy of the reusable request. Defaults to the
                                   reusable-requests directory in your knock dir.
  --service-token=<value>          The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Archive a reusable request (affects ALL environments).


  WARNING: Archiving a reusable request affects ALL environments. Restore it with
  `knock reusable-request unarchive`.

  If a local copy exists in <knock dir>/reusable-requests/<key> (or in
  --reusable-requests-dir), that directory is removed so a later push does not
  create the reusable request again. Any changes in it that you haven't pushed
  are lost.
```

_See code: [src/commands/reusable-request/archive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/reusable-request/archive.ts)_

## `knock reusable-request discard REUSABLEREQUESTKEY`

Discard the uncommitted changes to a reusable request in a given environment.

```
USAGE
  $ knock reusable-request discard REUSABLEREQUESTKEY --environment <value> [--json] [--service-token <value>] [--region
    <value>] [--branch <value>] [--force]

ARGUMENTS
  REUSABLEREQUESTKEY  The key of the reusable request.

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    (required) The environment to use.
  --force                  Skip the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Discard the uncommitted changes to a reusable request in a given environment.


  Discards the uncommitted changes to a reusable request, returning it to its
  last committed version. Only the given environment or branch is changed.

  This cannot be undone. The API refuses the discard when the reusable request
  has never been committed.
```

_See code: [src/commands/reusable-request/discard.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/reusable-request/discard.ts)_

## `knock reusable-request get REUSABLEREQUESTKEY`

Display a single reusable request from an environment.

```
USAGE
  $ knock reusable-request get REUSABLEREQUESTKEY [--json] [--service-token <value>] [--region <value>] [--environment
    <value>] [--branch <value>] [--hide-uncommitted-changes]

FLAGS
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/reusable-request/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/reusable-request/get.ts)_

## `knock reusable-request list`

Display all reusable requests for an environment.

```
USAGE
  $ knock reusable-request list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--hide-uncommitted-changes] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>             The cursor after which to fetch the next page.
  --before=<value>            The cursor before which to fetch the previous page.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --limit=<value>             The total number of entries to fetch per page.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/reusable-request/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/reusable-request/list.ts)_

## `knock reusable-request new`

Create a new reusable request with a minimal configuration.

```
USAGE
  $ knock reusable-request new [--service-token <value>] [--region <value>] [--environment <value>] [--branch <value>] [-n
    <value>] [-k <value>] [-t http_fetch] [-d <value>] [--method get|post|put|delete|patch] [--url <value>] [--force]
    [-p]

FLAGS
  -d, --description=<value>    The description of the reusable request
  -k, --key=<value>            The key of the reusable request
  -n, --name=<value>           The name of the reusable request
  -p, --push                   Whether or not to push the reusable request to Knock after creation.
  -t, --type=<option>          [default: http_fetch] The reusable request type. Only http_fetch is supported.
                               <options: http_fetch>
      --branch=<value>         The slug of the branch to use.
      --environment=<value>    The environment to use. When omitted, the account's default environment is used.
      --force                  Force the creation of the reusable request directory without confirmation.
      --method=<option>        [default: get] The HTTP method of the request.
                               <options: get|post|put|delete|patch>
      --region=<value>         The Knock region your account is in: us or eu.
      --service-token=<value>  The service token to authenticate with.
      --url=<value>            [default: https://example.com] The URL of the request.
```

_See code: [src/commands/reusable-request/new.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/reusable-request/new.ts)_

## `knock reusable-request pull [REUSABLEREQUESTKEY]`

Pull one or more reusable requests from an environment into a local file system.

```
USAGE
  $ knock reusable-request pull [REUSABLEREQUESTKEY] [--json] [--service-token <value>] [--region <value>] [--environment
    <value>] [--branch <value>] [--all] [--reusable-requests-dir <value>] [--hide-uncommitted-changes] [--force]

FLAGS
  --all                            Whether to pull all reusable requests from the specified environment.
  --branch=<value>                 The slug of the branch to use.
  --environment=<value>            The environment to use. When omitted, the account's default environment is used.
  --force                          Remove the confirmation prompt.
  --hide-uncommitted-changes       Hide any uncommitted changes.
  --region=<value>                 The Knock region your account is in: us or eu.
  --reusable-requests-dir=<value>  The reusable requests directory to pull into. Use it with a reusable request key to
                                   pull one reusable request, or with --all to pull every reusable request.
  --service-token=<value>          The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/reusable-request/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/reusable-request/pull.ts)_

## `knock reusable-request push [REUSABLEREQUESTKEY]`

Push one or more reusable requests from a local file system to Knock.

```
USAGE
  $ knock reusable-request push [REUSABLEREQUESTKEY] [--json] [--service-token <value>] [--region <value>] [--environment
    <value>] [--branch <value>] [--all] [--reusable-requests-dir <value>] [-m <value> --commit] [--allow-empty ]
    [--force]

FLAGS
  -m, --commit-message=<value>         Use the given value as the commit message
      --all                            Whether to push all reusable requests from the target directory.
      --allow-empty                    Create an empty commit for an already-published resource (analogous to git commit
                                       --allow-empty).
      --branch=<value>                 The slug of the branch to use.
      --commit                         Push and commit the reusable request(s) at the same time
      --environment=<value>            The environment to use. When omitted, the account's default environment is used.
      --force                          Force pushes the resource or resources to Knock, overwriting whatever is
                                       currently stored. If you're using this on a non-development environment, you
                                       should also ensure you `commit` the changes.
      --region=<value>                 The Knock region your account is in: us or eu.
      --reusable-requests-dir=<value>  The reusable requests directory to push from. Use it with a reusable request key
                                       to push one reusable request, or with --all to push every reusable request in it.
      --service-token=<value>          The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/reusable-request/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/reusable-request/push.ts)_

## `knock reusable-request unarchive REUSABLEREQUESTKEY`

Unarchive a reusable request (affects ALL environments).

```
USAGE
  $ knock reusable-request unarchive REUSABLEREQUESTKEY --environment <value> [--json] [--service-token <value>] [--region
    <value>]

ARGUMENTS
  REUSABLEREQUESTKEY  The original key of the archived reusable request.

FLAGS
  --environment=<value>    (required) The environment to use.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Unarchive a reusable request (affects ALL environments).


  Restores an archived reusable request by its original key, along with every
  copy archived with it in other environments. When the key was archived more
  than once, the most recent archive is restored.
```

_See code: [src/commands/reusable-request/unarchive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/reusable-request/unarchive.ts)_

## `knock reusable-request validate [REUSABLEREQUESTKEY]`

Validate one or more reusable requests from a local file system.

```
USAGE
  $ knock reusable-request validate [REUSABLEREQUESTKEY] [--json] [--service-token <value>] [--region <value>] [--environment
    <value>] [--branch <value>] [--all] [--reusable-requests-dir <value>]

FLAGS
  --all                            Whether to validate all reusable requests from the target directory.
  --branch=<value>                 The slug of the branch to use.
  --environment=<value>            The environment to use. When omitted, the account's default environment is used.
  --region=<value>                 The Knock region your account is in: us or eu.
  --reusable-requests-dir=<value>  The reusable requests directory to validate from. Use it with a reusable request key
                                   to validate one reusable request, or with --all to validate every reusable request in
                                   it.
  --service-token=<value>          The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/reusable-request/validate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/reusable-request/validate.ts)_

## `knock schema pull [ITEMTYPE]`

Pull one or more item schemas from an environment into a local file system.

```
USAGE
  $ knock schema pull [ITEMTYPE] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--all] [--collection <value>] [--schemas-dir <value>] [--force]

FLAGS
  --all                    Whether to pull all item schemas from the specified environment.
  --branch=<value>         The slug of the branch to use.
  --collection=<value>     The object collection key for object schemas.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --force                  Remove the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --schemas-dir=<value>    The target schemas directory path.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/schema/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/schema/pull.ts)_

## `knock schema push [ITEMTYPE]`

Push one or more local item schemas to a Knock environment.

```
USAGE
  $ knock schema push [ITEMTYPE] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--all] [--collection <value>] [--schemas-dir <value>]

FLAGS
  --all                    Whether to push all schemas from the target schemas directory.
  --branch=<value>         The slug of the branch to use.
  --collection=<value>     The object collection key for object schemas.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --schemas-dir=<value>    The target schemas directory path.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/schema/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/schema/push.ts)_

## `knock signing-key create`

Create a signing key in an environment, replacing its current one.

```
USAGE
  $ knock signing-key create --environment <value> [--json] [--service-token <value>] [--region <value>]
    [--public-key-file <value>] [--force]

FLAGS
  --environment=<value>      (required) The environment to create the signing key in.
  --force                    Remove the confirmation prompt.
  --public-key-file=<value>  A file with the PEM-encoded RSA public key to use, instead of having Knock generate a key
                             pair.
  --region=<value>           The Knock region your account is in: us or eu.
  --service-token=<value>    The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Create a signing key in an environment, replacing its current one.

  By default, Knock generates the key pair and this prints the private key. That is
  the only time it's shown. To keep the private key out of Knock, generate the key
  pair yourself and pass the public key with --public-key-file.

  User tokens signed with the previous private key may stop being accepted, or may
  keep working for a while. If a private key has leaked, contact support to fully
  revoke it.

EXAMPLES
  $ knock signing-key create --environment development

  $ knock signing-key create --environment production --public-key-file ./public.pem
```

_See code: [src/commands/signing-key/create.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/signing-key/create.ts)_

## `knock signing-key list`

Display all signing keys for an environment.

```
USAGE
  $ knock signing-key list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--after
    <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>          The cursor after which to fetch the next page.
  --before=<value>         The cursor before which to fetch the previous page.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --limit=<value>          The total number of entries to fetch per page.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Display all signing keys for an environment.

  An environment has at most one signing key, and its private key is never shown. Branches use the signing key of the
  environment they're based on.
```

_See code: [src/commands/signing-key/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/signing-key/list.ts)_

## `knock signup`

Sign up for a temporary Knock account.

```
USAGE
  $ knock signup [--json] [--service-token <value>] [--region <value>] [--force]

FLAGS
  --force                  Skip confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Sign up for a temporary Knock account.

  Provisions a new, temporary Knock account without a browser, for an agent to build in right away. The account is
  deleted after 24 hours unless a person claims it with `knock headless claim`. Pass --force to run without the
  confirmation prompt.
```

_See code: [src/commands/signup.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/signup.ts)_

## `knock source get SOURCEKEY`

Display a single source from an environment.

```
USAGE
  $ knock source get SOURCEKEY [--json] [--service-token <value>] [--region <value>] [--environment <value>]

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/source/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/source/get.ts)_

## `knock source list`

Display all sources for an environment.

```
USAGE
  $ knock source list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--after
    <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>          The cursor after which to fetch the next page.
  --before=<value>         The cursor before which to fetch the previous page.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --limit=<value>          The total number of entries to fetch per page.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/source/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/source/list.ts)_

## `knock tag get TAGNAME`

Display a single tag from the project. Tags are not tied to an environment.

```
USAGE
  $ knock tag get TAGNAME [--json] [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/tag/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/tag/get.ts)_

## `knock tag list`

Display all tags in the project. Tags are not tied to an environment.

```
USAGE
  $ knock tag list [--json] [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/tag/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/tag/list.ts)_

## `knock tag pull [TAGNAME]`

Pull one or all tags from the project into tags.json in a local file system. Tags are not tied to an environment.

```
USAGE
  $ knock tag pull [TAGNAME] [--service-token <value>] [--region <value>] [--all] [--config-dir <value>]
    [--force]

FLAGS
  --all                    Whether to pull all tags. Overwrites tags.json in the target directory.
  --config-dir=<value>     The config directory to write tags.json into.
  --force                  Remove the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/tag/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/tag/pull.ts)_

## `knock tag push [TAGNAME]`

Push one or all tags from tags.json in a local file system to the project. Tags are not tied to an environment.

```
USAGE
  $ knock tag push [TAGNAME] [--service-token <value>] [--region <value>] [--all] [--config-dir <value>]

FLAGS
  --all                    Whether to push all tags in tags.json.
  --config-dir=<value>     The config directory to find tags.json in.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

DESCRIPTION
  Push one or all tags from tags.json in a local file system to the project. Tags are not tied to an environment.

  Creates each tag that doesn't exist yet and updates the description and color of each one that does. Tags missing from
  tags.json are left as they are.
```

_See code: [src/commands/tag/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/tag/push.ts)_

## `knock translation get TRANSLATIONREF`

Display a single translation from an environment.

```
USAGE
  $ knock translation get TRANSLATIONREF [--json] [--service-token <value>] [--region <value>] [--environment
    <value>] [--branch <value>] [--hide-uncommitted-changes] [--format json|po]

ARGUMENTS
  TRANSLATIONREF  Translation ref is a identifier string that refers to a unique translation.
                  If a translation has no namespace, it is the same as the locale, e.g. `en`.
                  If namespaced, it is formatted as namespace.locale, e.g. `admin.en`.

FLAGS
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --format=<option>           [default: json] Specify the output format of the returned translations.
                              <options: json|po>
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/translation/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/translation/get.ts)_

## `knock translation list`

Display all translations for an environment.

```
USAGE
  $ knock translation list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--hide-uncommitted-changes] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>             The cursor after which to fetch the next page.
  --before=<value>            The cursor before which to fetch the previous page.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --limit=<value>             The total number of entries to fetch per page.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/translation/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/translation/list.ts)_

## `knock translation pull [TRANSLATIONREF]`

Pull one or more translations from an environment into a local file system.

```
USAGE
  $ knock translation pull [TRANSLATIONREF] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--translations-dir <value>] [--hide-uncommitted-changes] [--force] [--format json|po]

ARGUMENTS
  TRANSLATIONREF  Translation ref is a identifier string that refers to a unique translation.
                  If a translation has no namespace, it is the same as the locale, e.g. `en`.
                  If namespaced, it is formatted as namespace.locale, e.g. `admin.en`.

FLAGS
  --all                       Whether to pull all translations from the specified environment.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --force                     Remove the confirmation prompt.
  --format=<option>           [default: json] Specify the output format of the returned translations.
                              <options: json|po>
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.
  --translations-dir=<value>  The translations directory to pull into. Use it with a translation ref to pull one
                              translation, or with --all to pull every translation.
```

_See code: [src/commands/translation/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/translation/pull.ts)_

## `knock translation push [TRANSLATIONREF]`

Push one or more translations from a local file system to Knock.

```
USAGE
  $ knock translation push [TRANSLATIONREF] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--translations-dir <value>] [-m <value> --commit] [--allow-empty ] [--force]

ARGUMENTS
  TRANSLATIONREF  Translation ref is a identifier string that refers to a unique translation.
                  If a translation has no namespace, it is the same as the locale, e.g. `en`.
                  If namespaced, it is formatted as namespace.locale, e.g. `admin.en`.

FLAGS
  -m, --commit-message=<value>    Use the given value as the commit message
      --all                       Whether to push all translations from the target directory.
      --allow-empty               Create an empty commit for an already-published resource (analogous to git commit
                                  --allow-empty).
      --branch=<value>            The slug of the branch to use.
      --commit                    Push and commit the translation(s) at the same time
      --environment=<value>       The environment to use. When omitted, the account's default environment is used.
      --force                     Force pushes the resource or resources to Knock, overwriting whatever is currently
                                  stored. If you're using this on a non-development environment, you should also ensure
                                  you `commit` the changes.
      --region=<value>            The Knock region your account is in: us or eu.
      --service-token=<value>     The service token to authenticate with.
      --translations-dir=<value>  The translations directory to push from. Use it with a translation ref to push one
                                  translation, or with --all to push every translation in it.
```

_See code: [src/commands/translation/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/translation/push.ts)_

## `knock translation validate [TRANSLATIONREF]`

Validate one or more translations from a local file system.

```
USAGE
  $ knock translation validate [TRANSLATIONREF] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--translations-dir <value>]

ARGUMENTS
  TRANSLATIONREF  Translation ref is a identifier string that refers to a unique translation.
                  If a translation has no namespace, it is the same as the locale, e.g. `en`.
                  If namespaced, it is formatted as namespace.locale, e.g. `admin.en`.

FLAGS
  --all                       Whether to validate all translations from the target directory.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.
  --translations-dir=<value>  The translations directory to validate from. Use it with a translation ref to validate one
                              translation, or with --all to validate every translation in it.
```

_See code: [src/commands/translation/validate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/translation/validate.ts)_

## `knock variable delete KEY`

Delete a variable, or clear one environment override.

```
USAGE
  $ knock variable delete KEY [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--force]

ARGUMENTS
  KEY  The variable key.

FLAGS
  --branch=<value>         Rejected. Variables are not branch-scoped.
  --environment=<value>    Clear only this environment's override. The variable itself is not deleted.
  --force                  Skip the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/variable/delete.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/variable/delete.ts)_

## `knock variable get KEY`

Display a variable and its environment overrides.

```
USAGE
  $ knock variable get KEY [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>]

ARGUMENTS
  KEY  The variable key.

FLAGS
  --branch=<value>         Rejected. Variables are not branch-scoped.
  --environment=<value>    Rejected. Get always shows the default and every environment override.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/variable/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/variable/get.ts)_

## `knock variable list`

Display variables in the project, or the value that applies in one environment.

```
USAGE
  $ knock variable list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--type
    public|secret] [--branch <value>] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>          The cursor after which to fetch the next page.
  --before=<value>         The cursor before which to fetch the previous page.
  --branch=<value>         Rejected. Variables are not branch-scoped.
  --environment=<value>    Show only the value that applies in this environment: the override when one is set, otherwise
                           the default.
  --limit=<value>          The total number of entries to fetch per page.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
  --type=<option>          Filter variables by type.
                           <options: public|secret>

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/variable/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/variable/list.ts)_

## `knock variable new`

Add a variable entry to variables.json.

```
USAGE
  $ knock variable new --key <value> --type public|secret [--service-token <value>] [--region <value>] [--value
    <value>] [--description <value>] [--knock-dir <value>] [--force] [--push] [--branch <value>]

FLAGS
  --branch=<value>         Rejected. Variables are not branch-scoped.
  --description=<value>    Variable description.
  --force                  Skip the confirmation prompt when creating the file.
  --key=<value>            (required) Variable key.
  --knock-dir=<value>      Knock directory used to locate variables.json.
  --push                   Push the new entry after writing it.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
  --type=<option>          (required) public or secret.
                           <options: public|secret>
  --value=<value>          Default value. Public variables only.
```

_See code: [src/commands/variable/new.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/variable/new.ts)_

## `knock variable pull [KEY]`

Pull variables into variables.json.

```
USAGE
  $ knock variable pull [KEY] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--knock-dir <value>] [--force]

ARGUMENTS
  KEY  Update only this entry. Omit to pull every variable.

FLAGS
  --branch=<value>         Rejected. Variables are not branch-scoped.
  --environment=<value>    Rejected. Pull always fetches the project catalog.
  --force                  Skip the confirmation prompt.
  --knock-dir=<value>      Knock directory used to locate variables.json.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/variable/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/variable/pull.ts)_

## `knock variable push [KEY]`

Push variables from variables.json to Knock.

```
USAGE
  $ knock variable push [KEY] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--knock-dir <value>] [--force]

ARGUMENTS
  KEY  Push only this entry. Omit to push every entry.

FLAGS
  --branch=<value>         Rejected. Variables are not branch-scoped.
  --environment=<value>    Rejected. Push writes the project catalog in variables.json.
  --force                  Skip the confirmation prompt.
  --knock-dir=<value>      Knock directory used to locate variables.json.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/variable/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/variable/push.ts)_

## `knock variable set KEY`

Create or update a variable.

```
USAGE
  $ knock variable set KEY [--json] [--service-token <value>] [--region <value>] [--type public|secret] [--value
    <value>] [--value-file <value>] [--value-stdin] [--unset-value] [--description <value>] [--unset-description]
    [--environment-value <value>...] [--environment-value-file <value>...] [--unset-environment <value>...]
    [--environment <value>] [--branch <value>]

ARGUMENTS
  KEY  The variable key.

FLAGS
  --branch=<value>                     Rejected. Variables are not branch-scoped.
  --description=<value>                Variable description.
  --environment=<value>                Rejected. Use --environment-value, --environment-value-file, or
                                       --unset-environment.
  --environment-value=<value>...       Set one environment override as <slug>=<value>. Repeatable. Public variables
                                       only.
  --environment-value-file=<value>...  Set one environment override from a file as <slug>=<path>. Repeatable.
  --region=<value>                     The Knock region your account is in: us or eu.
  --service-token=<value>              The service token to authenticate with.
  --type=<option>                      public or secret. Required when creating a variable.
                                       <options: public|secret>
  --unset-description                  Clear the description.
  --unset-environment=<value>...       Clear one environment override. Repeatable.
  --unset-value                        Clear the default value.
  --value=<value>                      Default value. Public variables only.
  --value-file=<value>                 Read the default value from a file. The bytes are not trimmed.
  --value-stdin                        Read the default value from stdin until EOF. The bytes are not trimmed.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/variable/set.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/variable/set.ts)_

## `knock warehouse-sync get WAREHOUSESYNCKEY`

Display a single warehouse sync from an environment.

```
USAGE
  $ knock warehouse-sync get WAREHOUSESYNCKEY [--json] [--service-token <value>] [--region <value>] [--environment
    <value>] [--hide-uncommitted-changes]

FLAGS
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/warehouse-sync/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/warehouse-sync/get.ts)_

## `knock warehouse-sync list`

Display all warehouse syncs for an environment.

```
USAGE
  $ knock warehouse-sync list [--json] [--service-token <value>] [--region <value>] [--environment <value>]
    [--hide-uncommitted-changes] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>             The cursor after which to fetch the next page.
  --before=<value>            The cursor before which to fetch the previous page.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --limit=<value>             The total number of entries to fetch per page.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/warehouse-sync/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/warehouse-sync/list.ts)_

## `knock warehouse-sync open WAREHOUSESYNCKEY`

Open a warehouse sync in the Knock dashboard.

```
USAGE
  $ knock warehouse-sync open WAREHOUSESYNCKEY [--service-token <value>] [--region <value>] [--environment <value>]

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/warehouse-sync/open.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/warehouse-sync/open.ts)_

## `knock warehouse-sync pull [WAREHOUSESYNCKEY]`

Pull one or more warehouse syncs from an environment into a local file system.

```
USAGE
  $ knock warehouse-sync pull [WAREHOUSESYNCKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--all] [--warehouse-syncs-dir <value>] [--hide-uncommitted-changes] [--force]

FLAGS
  --all                          Whether to pull all warehouse syncs from the specified environment.
  --environment=<value>          The environment to use. When omitted, the account's default environment is used.
  --force                        Remove the confirmation prompt.
  --hide-uncommitted-changes     Hide any uncommitted changes.
  --region=<value>               The Knock region your account is in: us or eu.
  --service-token=<value>        The service token to authenticate with.
  --warehouse-syncs-dir=<value>  The warehouse syncs directory to pull into. Use it with a warehouse sync key to pull
                                 one warehouse sync, or with --all to pull every warehouse sync.
```

_See code: [src/commands/warehouse-sync/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/warehouse-sync/pull.ts)_

## `knock warehouse-sync push [WAREHOUSESYNCKEY]`

Push one or more warehouse syncs from a local file system to Knock.

```
USAGE
  $ knock warehouse-sync push [WAREHOUSESYNCKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--all] [--warehouse-syncs-dir <value>] [-m <value> --commit]

FLAGS
  -m, --commit-message=<value>       Use the given value as the commit message
      --all                          Whether to push all warehouse syncs from the target directory.
      --commit                       Push and publish the warehouse sync(s) at the same time
      --environment=<value>          The environment to use. When omitted, the account's default environment is used.
      --region=<value>               The Knock region your account is in: us or eu.
      --service-token=<value>        The service token to authenticate with.
      --warehouse-syncs-dir=<value>  The warehouse syncs directory to push from. Use it with a warehouse sync key to
                                     push one warehouse sync, or with --all to push every warehouse sync in it.

DESCRIPTION
  Push one or more warehouse syncs from a local file system to Knock.

  Saves each warehouse sync as a draft. Pass --commit to publish it too. Push leaves a sync's schedule as it is, and a
  sync that push creates starts with the default schedule.
```

_See code: [src/commands/warehouse-sync/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/warehouse-sync/push.ts)_

## `knock warehouse-sync run WAREHOUSESYNCKEY`

Run a published warehouse sync now, instead of waiting for its schedule.

```
USAGE
  $ knock warehouse-sync run WAREHOUSESYNCKEY [--json] [--service-token <value>] [--region <value>] [--environment
    <value>]

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/warehouse-sync/run.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/warehouse-sync/run.ts)_

## `knock warehouse-sync runs WAREHOUSESYNCKEY`

Display the most recent runs of a warehouse sync.

```
USAGE
  $ knock warehouse-sync runs WAREHOUSESYNCKEY [--json] [--service-token <value>] [--region <value>] [--environment
    <value>]

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/warehouse-sync/runs.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/warehouse-sync/runs.ts)_

## `knock warehouse-sync validate [WAREHOUSESYNCKEY]`

Validate one or more warehouse syncs from a local file system.

```
USAGE
  $ knock warehouse-sync validate [WAREHOUSESYNCKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--all] [--warehouse-syncs-dir <value>]

FLAGS
  --all                          Whether to validate all warehouse syncs in the target directory.
  --environment=<value>          The environment to use. When omitted, the account's default environment is used.
  --region=<value>               The Knock region your account is in: us or eu.
  --service-token=<value>        The service token to authenticate with.
  --warehouse-syncs-dir=<value>  The warehouse syncs directory to validate from. Use it with a warehouse sync key to
                                 validate one warehouse sync, or with --all to validate every warehouse sync in it.
```

_See code: [src/commands/warehouse-sync/validate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/warehouse-sync/validate.ts)_

## `knock warehouse get WAREHOUSEKEY`

Display a single warehouse connected to your account.

```
USAGE
  $ knock warehouse get WAREHOUSEKEY [--json] [--service-token <value>] [--region <value>] [--environment <value>]

FLAGS
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/warehouse/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/warehouse/get.ts)_

## `knock warehouse list`

Display all warehouses connected to your account.

```
USAGE
  $ knock warehouse list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--after
    <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>          The cursor after which to fetch the next page.
  --before=<value>         The cursor before which to fetch the previous page.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --limit=<value>          The total number of entries to fetch per page.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/warehouse/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/warehouse/list.ts)_

## `knock whoami`

Verify authentication and show the current account and user.

```
USAGE
  $ knock whoami [--json] [--service-token <value>] [--region <value>]

FLAGS
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/whoami.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/whoami.ts)_

## `knock workflow activate WORKFLOWKEY`

Activate or deactivate a workflow in a given environment.

```
USAGE
  $ knock workflow activate WORKFLOWKEY --environment <value> [--service-token <value>] [--region <value>] [--branch
    <value>] [--status true|false] [--force]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    (required) The environment to use.
  --force                  Remove the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
  --status=<option>        [default: true] The workflow active status to set.
                           <options: true|false>

DESCRIPTION
  Activate or deactivate a workflow in a given environment.

  This immediately enables or disables a workflow in a given environment without
  needing to go through environment promotion.

  By default, this command activates a given workflow. Pass in the --status flag
  with `false` in order to deactivate it.
```

_See code: [src/commands/workflow/activate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/activate.ts)_

## `knock workflow archive WORKFLOWKEY`

Archive a workflow (affects ALL environments).

```
USAGE
  $ knock workflow archive WORKFLOWKEY --environment <value> [--json] [--service-token <value>] [--region <value>]
    [--workflows-dir <value>] [--force]

ARGUMENTS
  WORKFLOWKEY  The key of the workflow to archive.

FLAGS
  --environment=<value>    (required) The environment to use.
  --force                  Skip the confirmation prompt. A local copy of the workflow, if found, is still removed.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
  --workflows-dir=<value>  The directory to look in for a local copy of the workflow. Defaults to the workflows
                           directory in your knock dir.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Archive a workflow (affects ALL environments).


  WARNING: Archiving a workflow affects ALL environments, not only the one you
  pass. The workflow is archived in every environment and its key is freed, so a
  new workflow can use it. Restore it with `knock workflow unarchive`.

  If a local copy exists in <knock dir>/workflows/<key> (or in --workflows-dir),
  that directory is removed so a later push does not create the workflow again.
  Any changes in it that you haven't pushed are lost.
```

_See code: [src/commands/workflow/archive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/archive.ts)_

## `knock workflow discard WORKFLOWKEY`

Discard the uncommitted changes to a workflow in a given environment.

```
USAGE
  $ knock workflow discard WORKFLOWKEY --environment <value> [--json] [--service-token <value>] [--region <value>]
    [--branch <value>] [--force]

ARGUMENTS
  WORKFLOWKEY  The key of the workflow.

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    (required) The environment to use.
  --force                  Skip the confirmation prompt.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Discard the uncommitted changes to a workflow in a given environment.


  Discards the uncommitted changes to a workflow, returning it to its last
  committed version. Only the given environment or branch is changed.

  This cannot be undone. The API refuses the discard when the workflow has never
  been committed.
```

_See code: [src/commands/workflow/discard.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/discard.ts)_

## `knock workflow generate-types`

Generate types for all workflows in an environment and write them to a file.

```
USAGE
  $ knock workflow generate-types --output-file <value> [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --output-file=<value>    (required) The output file to write the generated types to. We currently support .ts, .rb,
                           .go, .py files only. Your file extension will determine the target language for the generated
                           types.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

DESCRIPTION
  Generate types for all workflows in an environment and write them to a file.
```

_See code: [src/commands/workflow/generate-types.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/generate-types.ts)_

## `knock workflow get WORKFLOWKEY`

Display a single workflow from an environment.

```
USAGE
  $ knock workflow get WORKFLOWKEY [--json] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--hide-uncommitted-changes]

FLAGS
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/workflow/get.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/get.ts)_

## `knock workflow list`

Display all workflows for an environment.

```
USAGE
  $ knock workflow list [--json] [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>] [--hide-uncommitted-changes] [--after <value>] [--before <value>] [--limit <value>]

FLAGS
  --after=<value>             The cursor after which to fetch the next page.
  --before=<value>            The cursor before which to fetch the previous page.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --limit=<value>             The total number of entries to fetch per page.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/workflow/list.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/list.ts)_

## `knock workflow new`

Create a new workflow with a minimal configuration.

```
USAGE
  $ knock workflow new [--service-token <value>] [--region <value>] [--environment <value>] [--branch <value>] [-n
    <value>] [-k <value>] [-s <value>] [--force] [-p] [-t <value>]

FLAGS
  -k, --key=<value>            The key of the workflow
  -n, --name=<value>           The name of the workflow
  -p, --push                   Whether or not to push the workflow to Knock after creation.
  -s, --steps=<value>          Comma-separated list of step types to include in the workflow
  -t, --template=<value>       The template repository to use for the workflow. Should be `workflows/{type}`. You cannot
                               use this flag with --steps.
      --branch=<value>         The slug of the branch to use.
      --environment=<value>    The environment to use. When omitted, the account's default environment is used.
      --force                  Force the creation of the workflow directory without confirmation.
      --region=<value>         The Knock region your account is in: us or eu.
      --service-token=<value>  The service token to authenticate with.

DESCRIPTION
  Create a new workflow with a minimal configuration.

  Without a Knock login or service token, channel steps get placeholder channel keys for you to replace before you push
  the workflow.
```

_See code: [src/commands/workflow/new.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/new.ts)_

## `knock workflow open WORKFLOWKEY`

Open a workflow in the Knock dashboard.

```
USAGE
  $ knock workflow open WORKFLOWKEY [--service-token <value>] [--region <value>] [--environment <value>] [--branch
    <value>]

FLAGS
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
```

_See code: [src/commands/workflow/open.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/open.ts)_

## `knock workflow pull [WORKFLOWKEY]`

Pull one or more workflows from an environment into a local file system.

```
USAGE
  $ knock workflow pull [WORKFLOWKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--workflows-dir <value>] [--hide-uncommitted-changes] [--force]

FLAGS
  --all                       Whether to pull all workflows from the specified environment.
  --branch=<value>            The slug of the branch to use.
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --force                     Remove the confirmation prompt.
  --hide-uncommitted-changes  Hide any uncommitted changes.
  --region=<value>            The Knock region your account is in: us or eu.
  --service-token=<value>     The service token to authenticate with.
  --workflows-dir=<value>     The workflows directory to pull into. Use it with a workflow key to pull one workflow, or
                              with --all to pull every workflow.
```

_See code: [src/commands/workflow/pull.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/pull.ts)_

## `knock workflow push [WORKFLOWKEY]`

Push one or more workflows from a local file system to Knock.

```
USAGE
  $ knock workflow push [WORKFLOWKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--workflows-dir <value>] [-m <value> --commit] [--allow-empty ] [--force]

FLAGS
  -m, --commit-message=<value>  Use the given value as the commit message
      --all                     Whether to push all workflows from the target directory.
      --allow-empty             Create an empty commit for an already-published resource (analogous to git commit
                                --allow-empty).
      --branch=<value>          The slug of the branch to use.
      --commit                  Push and commit the workflow(s) at the same time
      --environment=<value>     The environment to use. When omitted, the account's default environment is used.
      --force                   Force pushes the resource or resources to Knock, overwriting whatever is currently
                                stored. If you're using this on a non-development environment, you should also ensure
                                you `commit` the changes.
      --region=<value>          The Knock region your account is in: us or eu.
      --service-token=<value>   The service token to authenticate with.
      --workflows-dir=<value>   The workflows directory to push from. Use it with a workflow key to push one workflow,
                                or with --all to push every workflow in it.
```

_See code: [src/commands/workflow/push.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/push.ts)_

## `knock workflow run WORKFLOWKEY`

Test run a workflow using the latest version from Knock.

```
USAGE
  $ knock workflow run WORKFLOWKEY --recipients <value> [--json] [--service-token <value>] [--region <value>]
    [--environment <value>] [--branch <value>] [--actor <value>] [--tenant <value>] [--data <value>] [--sandbox-mode]
    [--skip-delay] [--cancellation-key <value>] [--step-id <value>]

FLAGS
  --actor=<value>             An actor id, or a JSON string of an actor object reference for the workflow run.
  --branch=<value>            The slug of the branch to use.
  --cancellation-key=<value>  A key for this workflow run, used to cancel the run later with the same key.
  --data=<value>              A JSON string of the data for this workflow
  --environment=<value>       The environment to use. When omitted, the account's default environment is used.
  --recipients=<value>        (required) One or more recipient user ids separated by comma, or a JSON string containing
                              one or more recipient object references for this workflow run.
  --region=<value>            The Knock region your account is in: us or eu.
  --sandbox-mode              When enabled, channels in this workflow generate messages but don't send them to the
                              downstream provider.
  --service-token=<value>     The service token to authenticate with.
  --skip-delay                When enabled, delay steps in this workflow will be skipped
  --step-id=<value>           The id (UUID, not the step ref) of a message-sending channel step. When set, runs only
                              that step.
  --tenant=<value>            A tenant id for the workflow run.

GLOBAL FLAGS
  --json  Format output as json.
```

_See code: [src/commands/workflow/run.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/run.ts)_

## `knock workflow unarchive WORKFLOWKEY`

Unarchive a workflow (affects ALL environments).

```
USAGE
  $ knock workflow unarchive WORKFLOWKEY --environment <value> [--json] [--service-token <value>] [--region <value>]

ARGUMENTS
  WORKFLOWKEY  The original key of the archived workflow.

FLAGS
  --environment=<value>    (required) The environment to use.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.

GLOBAL FLAGS
  --json  Format output as json.

DESCRIPTION
  Unarchive a workflow (affects ALL environments).


  Restores an archived workflow by its original key, along with every copy
  archived with it in other environments. When the key was archived more than
  once, the most recent archive is restored.

  The workflow comes back inactive in every environment. Run `knock workflow
  activate` in each environment to turn it on again.
```

_See code: [src/commands/workflow/unarchive.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/unarchive.ts)_

## `knock workflow validate [WORKFLOWKEY]`

Validate one or more workflows from a local file system.

```
USAGE
  $ knock workflow validate [WORKFLOWKEY] [--service-token <value>] [--region <value>] [--environment <value>]
    [--branch <value>] [--all] [--workflows-dir <value>]

FLAGS
  --all                    Whether to validate all workflows from the target directory.
  --branch=<value>         The slug of the branch to use.
  --environment=<value>    The environment to use. When omitted, the account's default environment is used.
  --region=<value>         The Knock region your account is in: us or eu.
  --service-token=<value>  The service token to authenticate with.
  --workflows-dir=<value>  The workflows directory to validate from. Use it with a workflow key to validate one
                           workflow, or with --all to validate every workflow in it.
```

_See code: [src/commands/workflow/validate.ts](https://github.com/knocklabs/knock-cli/blob/v1.9.0/src/commands/workflow/validate.ts)_
<!-- commandsstop -->
