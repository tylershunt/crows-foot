# Changelog

Each `## x.y.z` section is the release notes GitHub shows for that version. A
release does not build without a section for its version.

Write for someone using the app: what they will see or can now do, one bullet
per change. Name the control or screen it is on. Leave out refactors, tests and
CI unless they change what a user sees.

## 0.13.3

## 0.13.2

- An empty section keeps showing **Nothing in this section** while the
  dashboard refreshes, where it used to swap in placeholder rows and jump in
  size.
- Shift-click a row's checkbox to tick, or untick, every row between it and
  the checkbox you clicked last in that section.

## 0.13.1

- The update banner appears while Crow's Foot is running: it checks for a new
  release every hour and when its window comes back into focus, not only when
  it opens. A dismissed banner stays away until a newer release is published.

## 0.13.0

- Each row has a checkbox. Tick several pull requests and the top bar offers
  **Copy links** and **Copy Markdown links** for them, and **Request
  reviewers**, **Convert to draft** and **Mark ready for review** when you
  wrote them all. The dashboard does not refresh until you clear the selection
  with **×** or `Esc`. The unread dot is smaller and sits on the checkbox's
  corner.

## 0.12.5

- A stack's bar in a section breaks with a zig-zag wherever part of the stack
  is missing: above, below, or between rows whose links sit in another section
  or are not on the dashboard.

## 0.12.4

- Dragging or shift-clicking across rows no longer leaves them highlighted as
  selected text.
- Automatic refreshes no longer move rows while you click: the dashboard holds
  their results until 10 seconds after your last click and while a row menu or
  reviewer picker is open. The **Refresh** button and `r` still update at once.

## 0.12.3

- Stacks on the dashboard take hues spread around the color wheel, so two
  stacks never land on neighboring colors, and the stack bar is bolder.
- When GitHub cannot be reached, the dashboard keeps its last results and the
  top bar shows a small **Offline** mark in place of an error banner.
- **Burn down stack** in a stacked row's menu opens just that stack's pull
  requests in the section, base first.

## 0.12.2

- **Copy branch name** in a row's menu copies the pull request's branch.
- **Write queries with a model** uses a Corvic API key and room, through
  Corvic's LLM router, in place of Anthropic and OpenAI keys.
- New query qualifiers `approved-by:`, `changes-requested-by:`, and
  `commented-by:` filter by a reviewer's latest review; each takes a login or
  `@me`.

## 0.12.1

- **Copy branch name** in a row's menu copies the pull request's branch.
- Stack bars and icons use seven clearly different colors, and two stacks on the
  dashboard no longer share or nearly share a color.

## 0.12.0

- **Write queries with a model** in Settings stores an Anthropic or OpenAI API
  key in the Keychain and lets you pick the model.
- The sparkles button on a section opens a chat that writes its query from a
  description. Reply to refine it; each answer shows its **Runs as** preview
  before you use it.
- **New section from a description** writes a new section's title and query.
- The flame on a section header opens the section's first pull request too, and
  opens every tab in the order the section shows.

## 0.11.2

- The reviewer picker offers teams: yours until you search, then the
  organization's teams matching the search.
- **Copy reviewers from #N** copies the teams requested on the parent too.
- **Copy stack links** in a stacked row's menu copies a Markdown list linking
  each pull request of that stack in the section, base first.

## 0.11.1

- Pull requests from one stack sit together in a section, base first, even when
  a pull request between them is in another section.
- A stack takes its place in a section from its most recently updated member.

## 0.11.0

- The update banner, and the update row in Settings, list what changed in each
  version between yours and the one offered.
- Rows stay the same height when a pull request becomes a draft or gains a
  conflict.

## 0.10.1

- The pull request list spans the whole window.
- The top bar stays put when you over-scroll; the list still bounces under it.
- The list's scrollbar shows only while you scroll.
- The top bar is taller, without the logo, and the window controls and the
  wordmark are centred on it.
- The search field fills the top bar's free width.

## 0.10.0

- **Request reviewers…** in a row's menu, on open pull requests you authored,
  picks reviewers from GitHub's suggestions or the repository's collaborators.
- On a pull request stacked on another, the reviewer picker offers **Copy
  reviewers from #N**, for everyone requested on or reviewing the parent.
- Each row shows a copy-link button and a menu. The menu holds Request
  reviewers, Convert to draft or Mark ready for review, and Snooze until
  updated or Wake now.
- Section headers drop their gear; Settings opens from the gear in the top bar.
