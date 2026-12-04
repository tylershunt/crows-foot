import assert from "node:assert/strict";
import { test } from "node:test";
import type { PullRequest, SectionResult } from "../../shared/types.js";
import { allAuthoredBy, requestedOnAll, selectedPullRequests, toggledSelection } from "./selection.js";

function pullRequest(id: string, author: string | null = "crow", requestedReviewers: string[] = []): PullRequest {
  return { id, author: author ? { login: author } : null, requestedReviewers } as unknown as PullRequest;
}

function section(...pullRequests: PullRequest[]): SectionResult {
  return { pullRequests } as unknown as SectionResult;
}

const ids = (pullRequests: PullRequest[]) => pullRequests.map((one) => one.id);

test("selected pull requests come in dashboard order, each once across sections", () => {
  const sections = [section(pullRequest("a"), pullRequest("b")), section(pullRequest("c"), pullRequest("a"))];

  assert.deepEqual(ids(selectedPullRequests(sections, new Set(["c", "a"]))), ["a", "c"]);
});

test("a selected id no longer on the dashboard is left out", () => {
  assert.deepEqual(ids(selectedPullRequests([section(pullRequest("a"))], new Set(["a", "gone"]))), ["a"]);
});

test("pull requests are all the viewer's only when the viewer wrote each one", () => {
  assert.equal(allAuthoredBy([pullRequest("a"), pullRequest("b")], "crow"), true);
  assert.equal(allAuthoredBy([pullRequest("a"), pullRequest("b", "raven")], "crow"), false);
  assert.equal(allAuthoredBy([pullRequest("a", null)], "crow"), false);
  assert.equal(allAuthoredBy([pullRequest("a")], null), false);
  assert.equal(allAuthoredBy([], "crow"), false);
});

test("a reviewer counts as requested only when requested on every pull request", () => {
  const requested = requestedOnAll([
    pullRequest("a", "crow", ["rook", "jay"]),
    pullRequest("b", "crow", ["jay", "magpie"]),
  ]);

  assert.deepEqual([...requested], ["jay"]);
});

const order = ["a", "b", "c", "d", "e"];
const sorted = (ids: Set<string>) => [...ids].sort();

test("a plain click toggles only the clicked row", () => {
  assert.deepEqual(sorted(toggledSelection(new Set(["a"]), "c", "a", null)), ["a", "c"]);
  assert.deepEqual(sorted(toggledSelection(new Set(["a", "c"]), "c", "a", null)), ["a"]);
});

test("a shift-click ticks every row from the last clicked row to the clicked one, either direction", () => {
  assert.deepEqual(sorted(toggledSelection(new Set(["b"]), "d", "b", order)), ["b", "c", "d"]);
  assert.deepEqual(sorted(toggledSelection(new Set(["d"]), "b", "d", order)), ["b", "c", "d"]);
});

test("a shift-click on a ticked row unticks the whole range", () => {
  assert.deepEqual(sorted(toggledSelection(new Set(["a", "b", "c", "d"]), "d", "b", order)), ["a"]);
});

test("a shift-click with no last clicked row in the section toggles only the clicked row", () => {
  assert.deepEqual(sorted(toggledSelection(new Set(), "c", null, order)), ["c"]);
  assert.deepEqual(sorted(toggledSelection(new Set(["x"]), "c", "x", order)), ["c", "x"]);
});
