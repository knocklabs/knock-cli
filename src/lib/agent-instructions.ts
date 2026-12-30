/*
 * What a coding agent needs to know to use this version of the CLI, printed by
 * `knock instructions`. Keep it short, and update it when a command here
 * changes. A test checks that every command and flag in it exists.
 */
export const AGENT_INSTRUCTIONS = `
# Knock CLI instructions for agents

Knock sends messages across email, SMS, push, chat, and in-app channels. This CLI
manages the workflows, templates, and other resources behind them as local files.

## Rules

- \`--force\` skips a command's confirmation, not the user's approval. It can also
  overwrite work: on \`push\` it replaces what is stored in Knock, and on \`new\` and
  \`pull\` it replaces local files. Don't add it to a push unless the user asks.
- Get the user's approval before you publish, send, or delete anything. The one
  exception is a temporary account that nobody has claimed, which has no real users
  yet. There, a request to build or set something up covers publishing it and
  sending test messages. \`knock headless status --json\` shows \`unclaimed\` for one.
- Local edits do nothing until you push them. A push saves a draft, and a commit
  publishes it. Goals, tags, and preference categories have no draft: a push
  publishes them.
- Pass \`--json\` for output you can parse, where \`knock <command> --help\` lists it.
- Some \`list\` commands print one page. If the \`--json\` output has
  \`page_info.after\`, pass it to \`--after\` to get the next one.

## 1. Authenticate

Run \`knock whoami\` first. If it fails:

- The user has a service token: set \`KNOCK_SERVICE_TOKEN\`. For an account in the
  EU, also set \`KNOCK_REGION=eu\`.
- The user has an account but no token: ask them to run \`knock login\`, which opens
  a browser.
- The user has no account: make a temporary one, which needs no browser.

    knock signup --force --json

  Check \`token_saved\` in the output. If it is false, older credentials are still
  in place: set \`KNOCK_SERVICE_TOKEN\` to the returned \`token\` for every later
  command. Keep the token out of your messages and files. Then run \`knock whoami\`
  to check that you are in the new account, and make a claim:

    knock headless claim --email <email>

  The account is deleted after 24 hours unless a person claims it, so give the
  user the claim link and code.

## 2. Set up the project

Check for a \`.knockbranch\` file here or in a parent folder first. If it names a
branch, commands use that branch, not the default environment. Ask the user if it's
the right one before you pull or push. \`knock branch exit\` stops using it.

\`knock init\` and most \`new\` commands work without an account.

    knock init --knock-dir ./knock
    knock pull --force

Skip \`knock init\` if there is already a \`knock.json\`. \`knock pull\` overwrites local
files, so check for edits you haven't pushed.

## 3. Check environments and channels

    knock environment list --json
    knock channel list --json

With one environment, a commit publishes to production. With several, commit in
development, then promote. Commands use the default environment unless
\`.knockbranch\` names a branch, or you pass \`--environment\` or \`--branch\`.

## 4. Make a change

This example needs an email channel. Use the channel types from step 3 in \`--steps\`.
Before \`new --force\`, check that the key is free: \`knock workflow get welcome\` finds
nothing, and there is no local folder with that name.

    knock workflow new --name "Welcome" --key welcome --steps email --force
    knock workflow validate welcome
    knock workflow push welcome
    knock workflow run welcome --recipients <user-id> --sandbox-mode

If you ran \`new\` without an account, replace the placeholder channel keys in the
files before you push. \`--sandbox-mode\` runs the workflow without sending real
messages. Layouts, partials, guides, and other resources have the same \`new\`,
\`pull\`, \`validate\`, and \`push\` commands.

## 5. Publish, then test from the app

Get the user's approval first, unless the account is temporary and unclaimed. The
app can't trigger a workflow that has never been published. Commit only what you
changed:

    knock commit -m "Add welcome workflow" --resource-type workflow --resource-id welcome --force

If you worked on a branch, merge it before you promote, then stop using it. The
merge goes to development. If the branch came from another environment, add
\`--environment <parent>\`. The merge also deletes the branch, unless you pass
\`--no-delete\`:

    knock branch merge <branch> --force
    knock branch exit

With several environments, find that commit and promote it:

    knock commit list --resource-type workflow --resource-id welcome --json
    knock commit promote --only <commit-id> --force

Then trigger it from the app's own code, and check that Knock created the message.
A new account's test email channel only delivers to account members. In an unclaimed
account that is enough for this test, so don't wait for an email provider. Tell the
user what they need to add before real users get messages.

## When you need more

- \`knock --help\` lists every command. \`knock <command> --help\` lists its flags.
- \`knock mapi list --search <text>\` finds a management API endpoint, for anything
  without a command. \`knock mapi <path> --describe\` shows its params.
- \`knock feedback <message>\` reports a bug or missing feature to the Knock team.
- Docs: https://docs.knock.app/llms.txt. Add \`.md\` to a docs URL for Markdown.
- Agent skills: \`npx skills add knocklabs/skills\`
- Accounts and authentication: https://knock.app/auth.md
`.trim();
