# Crow's Foot

A desktop dashboard for the GitHub pull requests that need your attention,
grouped into sections you configure. Each section is a query in a language that
takes GitHub's issue search whole and adds what it is missing: `or`, `not`,
parentheses, and qualifiers GitHub has no answer for, such as "I reviewed this
and they asked again".

Crow's Foot is a [Tauri](https://tauri.app) app: a React interface over a Rust
core that talks to GitHub. Everything stays on your machine, and the built app
has no runtime of its own to install.

## Download

Grab the `.dmg` from [the latest
release](https://github.com/tylershunt/crows-foot/releases/latest) — one
universal build for Apple Silicon and Intel — and drag Crow's Foot to
Applications. Later versions install from inside the app.

It is ad-hoc signed but not notarized, so macOS asks about it once: open it the
first time with right-click → **Open**, or **System Settings → Privacy &
Security → Open Anyway**. Every launch after that is an ordinary one.

## Requirements

To run the app:

- The [`gh` CLI](https://cli.github.com), authenticated: `gh auth login`

Crow's Foot borrows the token `gh` already stores, so there is nothing else to set
up and no secret to paste anywhere. To use a different credential, set
`GITHUB_TOKEN` (or `GH_TOKEN`) and it takes precedence. The token needs the
`repo` scope to see private pull requests and `read:org` for team review
requests.

To build it, add [Node 20 or newer](https://nodejs.org) and a
[Rust toolchain](https://rustup.rs).

## Running

```bash
npm install
npm run dev     # the app, with the interface hot-reloading
npm run build   # Crow's Foot.app and a .dmg, in src-tauri/target/release/bundle
```

A packaged build signs an updater payload. Set `TAURI_SIGNING_PRIVATE_KEY` to
the private key (or a path to it) before `npm run build`.

`npm test` runs both suites: the interface's tests under Node's test runner and
the core's under `cargo test`. The tests that call GitHub are ignored by
default; `cargo test --manifest-path src-tauri/Cargo.toml -- --ignored` runs
them against your own credential.

`main` carries the version its next release will ship, and `CHANGELOG.md` holds
a section for it. Add a bullet there with each change a user would notice. To
release, tag the version and push the tag:

```bash
git tag v$(node -p 'require("./package.json").version')
git push origin main --tags
```

The tag builds the universal `.dmg` on CI and publishes it as a release, once
`codesign` confirms the bundle is sealed. The same release holds `latest.json`
and a `.app.tar.gz`, which a running copy reads to update itself. The release
notes are the version's `CHANGELOG.md` section, followed by
`.github/release-install.md`. The build fails when the tag differs from the
version in `package.json` or when the version's section is empty.

Once the release is published, CI commits the next patch version to `main`,
with an empty section for it in `CHANGELOG.md`. For a minor or major release,
set the version before tagging:

```bash
npm run set-version minor   # or major, or an exact x.y.z
```

The script writes the version to `package.json`, `package-lock.json`,
`src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and `src-tauri/Cargo.lock`.
In `CHANGELOG.md` it renames the section of a version that was never tagged, and
otherwise opens an empty section for the new version.

### Where things live

| Variable               | Default                  | Purpose               |
| ---------------------- | ------------------------ | --------------------- |
| `CROWS_FOOT_CONFIG`    | `<app data>/config.json` | Sections and filters  |
| `CROWS_FOOT_SNOOZE_DB` | `<app data>/snoozes.db`  | Snoozed pull requests |
| `CROWS_FOOT_WEB_PORT`  | 5273                     | Vite dev server       |

`<app data>` is `~/Library/Application Support/dev.tylershunt.crows-foot` on
macOS.

## Configuring sections

Click the gear at the right of the top bar. You can rename sections, edit their query, reorder
them, set a per-section result limit and accent color, and choose whether a
section starts collapsed and whether it counts on the dock badge. A section
whose query currently matches nothing starts collapsed on its own, so empty
sections stay out of the way until they have something in them.

Changes are written to `config.json` in the app's data directory, which Settings
prints at the top and which you can also edit by hand. It is created on first
run from the defaults in `src-tauri/src/config.rs`.

The defaults are:

| Section              | Query                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| Needs your review    | `is:open is:pr archived:false -is:draft (user-review-requested:@me or (review-requested:@me -user-review-requested:@me -reviewed-by:@me))` |
| Changes requested    | `is:open is:pr author:@me review:changes-requested archived:false`                               |
| Ready to merge       | `is:open is:pr author:@me review:approved -is:draft archived:false`                              |
| Waiting on reviewers | `is:open is:pr author:@me -review:approved -review:changes-requested -is:draft archived:false`   |
| Mentions you         | `is:open is:pr mentions:@me -author:@me archived:false`                                          |
| Your drafts          | `is:open is:pr author:@me is:draft archived:false`                                               |
| Recently merged      | `is:pr author:@me is:merged archived:false`                                                      |

All but the first are ordinary GitHub searches. *Needs your review* asks for two
kinds of request at once, because GitHub tells them apart:
`user-review-requested:@me` is a request made of you, while
`review-requested:@me` also counts requests made of a team you belong to. A
request is cleared the moment you submit a review, so an open one of your own
always wants something from you; a team's request can outlive your review, and
the second branch drops those rather than asking you twice.

Useful things to add: `org:your-org` to scope to one organization, `repo:o/r`
for a single repo, `label:urgent`, `team-review-requested:org/team`, or
`updated:>2026-01-01`.

Under each query, Settings shows what it compiles to: every search that will be
sent to GitHub, as a link that runs it on github.com, and whatever the query
asks of the results afterwards. That is the fastest way to check a query does
what you meant.

## Writing queries with a model

Settings can have a model write a section's query from a description, through
Corvic's hosted LLM router. Under **Write queries with a model**, paste a Corvic
API key and the id of the room whose organization pays for the completions.
**Connect** checks both with the router and stores the key in the macOS
Keychain; it never enters `config.json`. The model list is what the router
offers the room, and **The room's default** leaves the choice to the room.
`CROWS_FOOT_LLM_ROUTER_URL` points the app at another router, such as
`https://api.corvic.dev/v1/llm`.

The sparkles button on a section opens a chat under its query. Describe what
the section should hold, or how to change the query it has, and the model
answers with a query, a sentence on what it finds, and its **Runs as** preview.
Reply to ask for changes; each answer revises the last. **Use this query** on
any answer puts it in the section, and **Save changes** keeps it as with any
edit. **Start over** clears the chat. **New section from a description**,
beside **Add section**, does the same for a section that does not exist yet,
title included.

The model is given a description of this query language. Its query is compiled
with your enabled global filters, and a query that fails to compile goes back to
the model with the error, up to three times.

## The query language

Anything GitHub's issue search understands means the same thing here and is sent
to GitHub untouched, so nothing you already know stops working. On top of it:

**Booleans.** A space still means *and*, as it does on GitHub. `or` and `not`
join and negate whole expressions, `-` still negates a single term, and
parentheses group. Quote a word (`"or"`) to search for it rather than mean it.

```
is:open is:pr (review-requested:@me or assignee:@me) -author:@me
```

**Shorthands** for searches GitHub can run but has no single word for:

| Qualifier                             | Runs as                                     |
| ------------------------------------- | ------------------------------------------- |
| `review:re-requested`                 | `review-requested:@me reviewed-by:@me`      |
| `checks:failing`, `passing`, `pending`| `status:failure`, `success`, `pending`      |
| `idle:>1w`, `idle:<2d`                | `updated:<` or `updated:>` that date        |

**Qualifiers GitHub cannot answer**, which are asked of the pull requests a
search brings back: `unread:yes`, `conflicts:yes`, `stacked:yes` (merges into a
branch that is not the default), `reviewers:0` (review requests still
outstanding), `approvals:>=2` (reviewers whose latest review approves),
`size:>500` (lines moved either way), and `files:>20`. Each takes `yes`/`no` or
a count, and a count may lead with `>`, `>=`, `<`, or `<=`.

**A reviewer's result.** `approved-by:alice`, `changes-requested-by:alice`, and
`commented-by:alice` hold when alice's latest review on the pull request
approves, asks for changes, or only comments. A later review replaces an
earlier one, so a reviewer who approved and then asked for changes matches
`changes-requested-by:` alone. Each takes a login or `@me`. GitHub's own
`reviewed-by:` cannot tell these apart, so the app searches `reviewed-by:alice`
and checks the result itself, which also lets `approved-by:alice` stand as the
GitHub half of an `or` branch. Negated, as `-approved-by:alice`, it is checked
locally alone.

`approvals:` counts, where GitHub's own `review:approved` only says whether a
pull request cleared review as a whole, so `approvals:1 review:approved` finds
what one person waved through.

A query with an `or` in it becomes several GitHub searches, run at once and
unioned by pull request, ordered by what moved last. Two rules follow from that,
and Settings reports both against the query as you type:

- Every branch needs something GitHub can search for. `author:@me or
  conflicts:yes` is refused, because its second branch would mean reading all of
  GitHub to answer.
- A query that spreads into more than eight searches is refused as well.

A section's count is GitHub's own so long as GitHub answered the whole query. If
a local qualifier had to sift a search that came back capped by the section's
limit, the count is what was found among those and is shown as `19+`.

## Global filters

Global filters are queries ANDed into *every* section's query, so one rule can
narrow the whole dashboard. They live at the top of Settings, are written in the
same language as a section, and can only remove pull requests from a section,
never add them.

The usual use is exclusions:

| Filter                    | Effect                                  |
| ------------------------- | --------------------------------------- |
| `-author:app/dependabot`  | Hide Dependabot pull requests everywhere |
| `-author:app/renovate`    | Hide Renovate pull requests everywhere   |
| `org:your-org`            | Restrict the whole dashboard to one org  |
| `-repo:owner/noisy-repo`  | Drop one repo from every section         |
| `-label:wip`              | Hide anything labelled `wip`             |

Each filter has a checkbox, so you can switch one off temporarily without
deleting it. Disabled filters are ignored entirely.

When any global filter is active, a chip appears in the top bar showing how many
are applied; hovering it lists them and clicking it opens Settings. This exists
so that pull requests are never missing for invisible reasons. In Settings, the
**Runs as** line under each section is the combined query, so a filter's effect
on that section is there to read.

Two things worth knowing. A global filter applies to *every* section including
`Recently merged`, so scope filters like `org:` affect your history view as
well. And a global filter that contradicts a section's own query (for example a
global `-is:draft` against the `Your drafts` section, which asks for
`is:draft`) produces a self-contradictory search; GitHub does not error on
these, it just returns something you probably did not intend.

## What each row shows

Left to right: a checkbox, the pull request state, the author's avatar, the
title, and then the repo,
number, author, and diff size. Titles too long for the window get a tooltip
with the full text. On the right: labels, comment count, reviewer
avatars (a green ring approved, a red ring requested changes, a gray ring
commented, and gray initials still owe a review), the overall review decision, the CI check rollup, and how long ago the
pull request was last updated. A small black dot ringed in violet on the
checkbox's upper-left corner marks activity you have not seen.

Clicking a row opens it in your browser, where you are already signed in to
GitHub. Every link in the app leaves for the browser this way; the window itself
only ever shows the dashboard.

Each row ends in two controls. The link button copies the pull request's URL to
the clipboard and shows a check for a moment. The menu button holds the rest of
its actions, among them **Snooze until updated** and **Copy branch name**,
which copies the pull request's head branch.

On a row whose stack shows two or more pull requests in its section, the menu
offers **Burn down stack**, which opens each of them in its own tab, base first,
and **Copy stack links**, which copies a Markdown list of them, base first, one
per line as `- [#123 Title](url)`.

On an open pull request you authored, the menu offers **Convert to draft**, or
**Mark ready for review** on a draft. The dashboard then refetches, so the pull
request moves to the sections that now match it. A refusal from GitHub appears
at the top of the dashboard.

On an open pull request you authored, **Request reviewers…** in the menu opens a
reviewer picker. Until you type, it lists GitHub's suggested reviewers and the
teams you belong to in the repository's organization. Once you type, it lists
the repository's collaborators and the organization's teams matching what you
typed. A team shows a square avatar and its `org/slug`. Tick one or more and
press **Request review**; reviewers already requested are shown ticked. Requests
add to the ones already open, and GitHub's refusal, when it refuses, appears in
the picker. A team GitHub will not ask, such as one without access to the
repository, is refused that way.

On a pull request stacked on another open one, the picker lists the parent's
reviewers first and offers **Copy reviewers from #1234**, which ticks every
person and team requested on the parent and everyone who has reviewed it. The
parent is found by branch, so it need not be on the dashboard.

## Acting on several pull requests

Tick the checkboxes of the pull requests you want to act on together. A pull
request listed in two sections is ticked in both. Shift-click a checkbox to
give every row between it and the checkbox you clicked last in that section the
same state. While any are ticked, the top
bar trades the filter box, global filter count and **Refresh** for the count
selected and these actions:

- **Copy links** copies the selected pull requests' URLs, in dashboard order,
  one per line.
- **Copy Markdown links** copies them as a Markdown list, one per line as
  `- [#123 Title](url)`.
- **Request reviewers**, when you wrote every selected pull request, opens the
  reviewer picker and asks the reviewers you tick on each of them. Suggestions
  and searches come from the first selected pull request's repository. Any
  pull request GitHub refuses is named in the picker.
- **Convert to draft** and **Mark ready for review**, when you wrote every
  selected pull request, change each one not already in that state.

The dashboard does not refresh while pull requests are ticked; a refresh that
comes due waits and lands when you clear the selection. The **×** at the left
of the top bar, or `Esc`, clears it. Clicking a row still opens the pull
request in your browser.

## Burning down a section

The flame on a section header opens every pull request in that section as its
own browser tab, in the order shown. Filter the section down first if you want a
smaller pile.

## The dock badge

Each section carries an **On the dock badge** switch in Settings, and the badge
on the app's icon is the total held by the sections that have it on. Out of the
box that is *Needs your review* and *Changes requested*; with none of them on,
the icon wears no badge at all.

It counts what a section holds rather than what is on screen, so a section
capped by its limit still contributes every match, and typing in the filter box
narrows the view without pretending the rest of the pile went away. Snoozed pull
requests are already out of their sections by the time the badge is added up, so
they do not count until they wake. A badged section whose count is partial (see
[the query language](#the-query-language)) contributes the part it is sure of.

## Snoozing

**Snooze until updated** in a row's menu snoozes that pull request: it leaves
every section, and the burn down, at once. Section
counts drop with it, so `N more match this filter` keeps meaning what it says.

A snooze lasts until the pull request is next touched. Any activity with a
timestamp after the moment you snoozed brings it back on the following refresh,
so a snooze cannot outlive the thing it was hiding from you.

Whatever is currently hidden collects in a **Snoozed** section that the app
maintains at the bottom of the list, marked with a sleeping face rather than a
crow's foot. It is not in your config, so it has no filter to edit, and
it starts collapsed. Each row there leads with the crow's foot of the section
that would be showing it, in that section's color, so you can see what you are
holding off without opening anything; hovering names the section. Their menus
offer **Wake now**, which returns the pull request to the sections it belongs to
immediately.

A pull request only appears here while some section's query still returns
it — one that has fallen out of every query is not shown, since the dashboard
would not have shown it anyway.

Snoozes live in `snoozes.db`, a SQLite file beside your config, keyed by the
pull request's GitHub node id. Deleting the file un-snoozes everything.

## Overgrowth

A pull request nobody has updated for a week starts to grow moss along the
bottom of its row. More moss grows, reaching farther across, at two, four, and
eight weeks. Cobwebs appear in the right-hand corner at two weeks and in the
left-hand one at four, and from eight weeks a spider hangs beside them. Each
pull request's moss grows in its own pattern, the same on every refresh. Any
update to the pull request clears it. Turn off **Overgrow untouched pull
requests** in Settings to keep every row clean.

## Stacks

Pull requests stacked on one another are moved next to each other and joined by
a bar in the stack's own color, drawn in the gutter left of the checkboxes. Rows are not indented; instead each one names the
pull request it sits on, as `on #1234`. Hovering that gives the parent's title.

A stack's rows run from its base upwards. The stack sits among the section's
other pull requests by its most recently updated member.

A stack's color is drawn for the pull request at the bottom of the stack, so a
stack that spreads across sections — one member approved, another still
waiting — wears one color in all of them. The palette holds eight hues, none of
them the violet of the unread marker. In order of bottom number, the first stack
on the dashboard takes the hue its number picks, and each stack after it takes
the free hue farthest around the color wheel from those already taken. Two
stacks land on opposite sides of the wheel, and no two share a color until there
are more than eight.

Naming the parent rather than indenting means sibling branches read correctly:
two pull requests that both build on `#1234` each say `on #1234`, which says
they are siblings, where indentation would have implied one sat on the other.

A stack is detected structurally: a pull request is stacked on another when it
merges into that one's branch in the same repository. That is how Graphite,
`gh`, and hand-built stacks all express the relationship, so no extra tooling
or token is involved.

Only the members a section's own query returned are joined as one bar, and all
of them are, including members whose link runs through a pull request in
another section. The bar breaks with a zig-zag wherever part of the stack is
missing from the section: above the first row when its parent is in another
section or not on the dashboard, between two rows when the pull request linking
them is in another section, and below the last row when a child is in another
section. A member sitting in a section by itself still carries its zig-zags. A
pull request built on a branch whose pull request is not on the dashboard is
marked with a stack icon alone, in its stack's color; hover it to see the
branch it builds on.

## Keyboard shortcuts

| Key   | Action                          |
| ----- | ------------------------------- |
| `/`   | Focus the filter box            |
| `r`   | Refresh                         |
| `Esc` | Close the settings panel, or clear the selection |

The filter box narrows the pull requests already on screen; it does not re-query
GitHub. Change a section's query when you want different results.

## Refreshing

The dashboard refetches on the interval set in Settings (120 seconds by
default), whenever the window regains focus, and when you press `r`.

The interval and focus refreshes hold their results until 10 seconds after your
last click, and while a row menu or reviewer picker is open, so rows stay put
while you work. The **Refresh** button and `r` show results as soon as they
arrive.

When a refresh cannot reach GitHub, the dashboard keeps what it last showed and
the top bar reads **Offline** with how long ago that was; hover it for the
error. A section whose own search fails, where the same query answered before,
keeps its last rows and shows the same mark beside its count. A section whose
query changed shows its failure in place.

## Updating

A packaged build checks GitHub's latest release when it opens, every hour while
it runs, and when its window comes back into focus, at most once every ten
minutes. If a newer one is published, a banner offers to install it and
restart. Dismissing the banner hides that version until a newer one is
published or the app restarts. Settings can ask the same question on demand.

Both list the changes in every version between the running one and the one
offered, read from `CHANGELOG.md` at the offered version's tag. Without that
file, they list the offered release's own notes.

## Theme

Each section is marked by a crow's track in its accent color on the section header. The color is per-section and set in Settings.

The palette follows a crow: `ink` for the cool near-black neutrals, `sheen` for
the violet iridescence on the wing, `plume` for its teal edge, and `glint` for
the gold catchlight in the eye. These are defined in `src/index.css` and are
ordinary Tailwind color scales, so `bg-ink-900` and `text-sheen-400` work the
way you would expect. Light and dark modes are both supported; the switch is
in Settings.

The wordmark is set in Great Vibes (loaded from Google Fonts, falling back to
Snell Roundhand and Apple Chancery) with the iridescence clipped into the
letterforms. To use a different script face, change `--font-script` in
`src/index.css` and the stylesheet link in `index.html`.

## License

[MIT](LICENSE).
