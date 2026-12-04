import { type ReactNode, type SVGProps, useCallback, useEffect, useState } from "react";
import type {
  CheckState,
  PullRequest,
  ReviewDecision,
  ReviewerCandidate,
  ReviewState,
  SectionConfig,
} from "../../shared/types.js";
import { COPY_CONFIRMATION_MS, copyText } from "../lib/external.js";
import { absoluteTime, readableTextColor, relativeAge } from "../lib/format.js";
import { overgrowth } from "../lib/overgrowth.js";
import { markdownLinkList } from "../lib/stackLinks.js";
import { Overgrowth } from "./Overgrowth.js";
import { Popover } from "./Popover.js";
import { ReviewerPicker } from "./ReviewerPicker.js";
import { useOverflowTitle } from "../lib/useOverflowTitle.js";
import { SectionMarker } from "./SectionMarker.js";
import {
  BranchIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CommentIcon,
  DashCircleIcon,
  DraftIcon,
  FlameIcon,
  LinkIcon,
  LockIcon,
  MenuIcon,
  UserPlusIcon,
  MergeIcon,
  PullRequestIcon,
  StackIcon,
  XCircleIcon,
} from "./icons.js";

/** The gap between a row's last control and its right edge, which a section header's last control keeps too. */
export const ROW_EDGE_INSET = "pr-1.5";

interface PullRequestRowProps {
  pr: PullRequest;
  /** Whether this row is listed as snoozed, where its control wakes instead. */
  snoozed: boolean;
  onToggleSnooze: (pullRequest: PullRequest, snoozed: boolean) => void;
  /**
   * Converts an open pull request to a draft, or marks a draft ready for review.
   * The row offers no draft button without it.
   */
  onToggleDraft?: (pullRequest: PullRequest) => Promise<void>;
  /** Rejects with a message the reviewer picker shows. */
  onRequestReviewers?: (pullRequest: PullRequest, reviewers: ReviewerCandidate[]) => Promise<void>;
  /** Whether the row grows moss and cobwebs as it goes untouched. */
  overgrowthShown: boolean;
  /** The section this row would sit in, shown in place of the unread marker when set. */
  homeSection?: SectionConfig;
  /** The pull request this one is stacked on, when that one is on the dashboard. */
  stackedOn?: PullRequest | null;
  /** Marks a pull request stacked on a branch whose pull request is not shown here. */
  detached?: boolean;
  /** The color of the stack this row belongs to, worn by its stack marker. */
  stackColor: string;
  /**
   * The rows of this row's stack shown in its section, base first. The menu
   * offers to copy their links, and to burn them down, when there are two or more.
   */
  stackMembers?: PullRequest[];
  /** Opens each pull request given in a browser tab, in the order given. */
  onBurnDown: (pullRequests: PullRequest[]) => void;
  /** Whether the row's checkbox is ticked. */
  selected: boolean;
  /** Toggles the row's checkbox; `shift` says the shift key was held, to select a range. */
  onToggleSelected: (pullRequest: PullRequest, shift: boolean) => void;
}

export function PullRequestRow({
  pr,
  snoozed,
  onToggleSnooze,
  onToggleDraft,
  onRequestReviewers,
  overgrowthShown,
  homeSection,
  stackedOn = null,
  detached = false,
  stackColor,
  stackMembers = [],
  onBurnDown,
  selected,
  onToggleSelected,
}: PullRequestRowProps) {
  const { ref: titleRef, title: titleTooltip } = useOverflowTitle<HTMLSpanElement>(pr.title);
  const [row, setRow] = useState<HTMLDivElement | null>(null);

  return (
    <div
      ref={setRow}
      className={`group relative flex select-none items-center ${ROW_EDGE_INSET} border-b border-ink-100 transition-colors dark:border-ink-800/70 ${
        selected ? "bg-sheen-500/10 dark:bg-sheen-500/15" : "hover:bg-sheen-500/5 dark:hover:bg-sheen-500/10"
      }`}
    >
      <label
        className="flex shrink-0 cursor-pointer items-center self-stretch pl-5 pr-3"
        title={`Select #${pr.number}; shift-click to select a range`}
        onClick={(event) => {
          // Every toggle, by mouse or by Space on the checkbox, reaches here as a click; the input's own change
          // event carries no shift key.
          event.preventDefault();
          onToggleSelected(pr, event.shiftKey);
        }}
      >
        <input
          type="checkbox"
          checked={selected}
          readOnly
          aria-label={`Select #${pr.number} ${pr.title}`}
          className="peer sr-only"
        />
        <span
          className={`relative grid h-3.5 w-3.5 place-items-center rounded border transition peer-focus-visible:ring-2 peer-focus-visible:ring-sheen-400 ${
            selected
              ? "border-sheen-500 bg-sheen-500 text-white"
              : "border-ink-300 group-hover:border-ink-400 dark:border-ink-700 dark:group-hover:border-ink-500"
          }`}
        >
          {selected && <CheckIcon className="h-2.5 w-2.5" strokeWidth={3} />}
          <CornerMarker pr={pr} homeSection={homeSection} />
        </span>
      </label>

      <a href={pr.url} target="_blank" rel="noreferrer" className="flex min-w-0 flex-1 items-center gap-3 py-2.5">
        <StateIcon pr={pr} />

        {pr.author && (
          <img
            src={pr.author.avatarUrl}
            alt={pr.author.login}
            title={pr.author.login}
            className="h-5 w-5 shrink-0 rounded-full ring-1 ring-ink-200 dark:ring-ink-700"
          />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              ref={titleRef}
              title={titleTooltip}
              className={`truncate text-xs leading-4 ${
                pr.isRead ? "font-medium text-ink-700 dark:text-ink-200" : "font-semibold text-ink-900 dark:text-white"
              }`}
            >
              {pr.title}
            </span>
            {pr.isDraft && <Chip className="bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400">Draft</Chip>}
            {pr.mergeable === "CONFLICTING" && (
              <Chip className="bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300">
                Conflicts
              </Chip>
            )}
          </div>

          <div className="mt-0.5 flex items-center gap-1.5 truncate text-[10px] leading-3 text-ink-500 dark:text-ink-400">
            {(stackedOn || detached) && (
              <span
                title={
                  stackedOn
                    ? `Stacked on #${stackedOn.number} — ${stackedOn.title}`
                    : `Stacked on ${pr.baseRef}`
                }
                className="flex shrink-0 items-center gap-1"
              >
                <StackIcon className="h-3 w-3" style={{ color: stackColor }} />
                {stackedOn && <span className="tabular-nums">on #{stackedOn.number}</span>}
              </span>
            )}
            {pr.isPrivate && <LockIcon className="h-3 w-3 shrink-0" />}
            <span className="truncate">{pr.repo}</span>
            <span className="text-ink-300 dark:text-ink-600">#{pr.number}</span>
            {pr.author && (
              <>
                <Separator />
                <span className="truncate">{pr.author.login}</span>
              </>
            )}
            <Separator />
            <span className="tabular-nums text-emerald-600 dark:text-emerald-400">+{pr.additions}</span>
            <span className="tabular-nums text-rose-600 dark:text-rose-400">-{pr.deletions}</span>
          </div>
        </div>

        <div className="hidden shrink-0 items-center gap-1 lg:flex">
          {pr.labels.slice(0, 3).map((label) => (
            <span
              key={label.name}
              className="rounded-full px-2 py-0.5 text-[10px] font-medium"
              style={{ backgroundColor: `#${label.color}`, color: readableTextColor(`#${label.color}`) }}
            >
              {label.name}
            </span>
          ))}
        </div>

        {pr.commentCount > 0 && (
          <span className="hidden shrink-0 items-center gap-1 text-[10px] text-ink-400 sm:flex dark:text-ink-500">
            <CommentIcon className="h-3 w-3" />
            <span className="tabular-nums">{pr.commentCount}</span>
          </span>
        )}

        <ReviewerStack pr={pr} />

        <ReviewDecisionChip decision={pr.reviewDecision} />

        <CheckStateIcon state={pr.checkState} />

        <time
          dateTime={pr.updatedAt}
          title={`Updated ${absoluteTime(pr.updatedAt)}`}
          className="w-9 shrink-0 text-right text-[10px] tabular-nums text-ink-400 dark:text-ink-500"
        >
          {relativeAge(pr.updatedAt)}
        </time>
      </a>

      <CopyLinkButton pr={pr} />

      <RowMenu
        pr={pr}
        row={row}
        snoozed={snoozed}
        onToggleSnooze={onToggleSnooze}
        onToggleDraft={onToggleDraft}
        onRequestReviewers={onRequestReviewers}
        stackMembers={stackMembers}
        onBurnDown={onBurnDown}
      />

      {overgrowthShown && <Overgrowth seed={pr.id} stage={overgrowth(pr.updatedAt)} />}
    </div>
  );
}

/**
 * Sits on the checkbox's upper-left corner: the section a snoozed pull request
 * waits to return to, or a glowing dot for unread activity.
 */
function CornerMarker({ pr, homeSection }: { pr: PullRequest; homeSection?: SectionConfig }) {
  if (homeSection) {
    return (
      <span title={`Waiting in ${homeSection.title}`} className="absolute -left-1.5 -top-1.5 flex">
        <SectionMarker config={homeSection} glow className="h-2 w-2 text-[8px]" />
      </span>
    );
  }
  if (pr.isRead) return null;
  return (
    <span
      title="Unread activity"
      className="absolute -left-1 -top-1 h-1.5 w-1.5 rounded-full bg-ink-950 ring-1 ring-sheen-400 shadow-[0_0_4px_1px_#8b6cf677]"
    />
  );
}

/** Every action on a pull request beyond opening it and copying its link. */
function RowMenu({
  pr,
  row,
  snoozed,
  onToggleSnooze,
  onToggleDraft,
  onRequestReviewers,
  stackMembers,
  onBurnDown,
}: {
  pr: PullRequest;
  /** The row whose right edge the menu and the reviewer picker line up with. */
  row: HTMLElement | null;
  snoozed: boolean;
  onToggleSnooze: (pullRequest: PullRequest, snoozed: boolean) => void;
  onToggleDraft?: (pullRequest: PullRequest) => Promise<void>;
  onRequestReviewers?: (pullRequest: PullRequest, reviewers: ReviewerCandidate[]) => Promise<void>;
  stackMembers: PullRequest[];
  onBurnDown: (pullRequests: PullRequest[]) => void;
}) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState<"menu" | "reviewers" | null>(null);
  const [togglingDraft, setTogglingDraft] = useState(false);
  const close = useCallback(() => setOpen(null), []);

  const item =
    "flex w-full items-center gap-2 px-3 py-1.5 text-left text-ink-700 hover:bg-sheen-500/10 dark:text-ink-200";

  return (
    <>
      <button
        ref={setAnchor}
        type="button"
        onClick={() => setOpen((current) => (current ? null : "menu"))}
        title="More actions"
        aria-label={`More actions for ${pr.title}`}
        aria-haspopup="menu"
        aria-expanded={open !== null}
        className={`my-1.5 ml-0.5 shrink-0 cursor-pointer rounded-md p-1.5 text-ink-400 transition hover:bg-sheen-500/15 hover:text-ink-800 dark:hover:text-ink-100 ${
          open ? "bg-sheen-500/15 text-ink-800 dark:text-ink-100" : ""
        } ${togglingDraft ? "animate-pulse" : ""}`}
      >
        <MenuIcon className="h-3.5 w-3.5" />
      </button>

      {anchor && open === "menu" && (
        <Popover anchor={anchor} edge={row} onClose={close} label={`Actions for ${pr.title}`} width={210} maxHeight={210}>
          <div role="menu" className="py-1">
            {pr.state === "OPEN" && onRequestReviewers && (
              <button type="button" role="menuitem" className={item} onClick={() => setOpen("reviewers")}>
                <UserPlusIcon className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                Request reviewers…
              </button>
            )}
            {pr.state === "OPEN" && onToggleDraft && (
              <button
                type="button"
                role="menuitem"
                disabled={togglingDraft}
                className={`${item} disabled:cursor-wait disabled:opacity-50`}
                onClick={() => {
                  setOpen(null);
                  setTogglingDraft(true);
                  void onToggleDraft(pr).finally(() => setTogglingDraft(false));
                }}
              >
                {pr.isDraft ? (
                  <PullRequestIcon className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                ) : (
                  <DraftIcon className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                )}
                {pr.isDraft ? "Mark ready for review" : "Convert to draft"}
              </button>
            )}
            {stackMembers.length > 1 && (
              <button
                type="button"
                role="menuitem"
                title="Opens each pull request of this stack in this section in its own tab, base first"
                className={item}
                onClick={() => {
                  setOpen(null);
                  onBurnDown(stackMembers);
                }}
              >
                <FlameIcon className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                {`Burn down stack (${stackMembers.length})`}
              </button>
            )}
            {stackMembers.length > 1 && (
              <CopyMenuItem
                className={item}
                text={() => markdownLinkList(stackMembers)}
                title="Copies a Markdown list linking each pull request of this stack in this section, base first"
                icon={StackIcon}
                label={`Copy stack links (${stackMembers.length})`}
                copiedLabel={`Copied ${stackMembers.length} links`}
                failedLabel="Could not copy the links"
                onDone={close}
              />
            )}
            <CopyMenuItem
              className={item}
              text={() => pr.headRef}
              title={pr.headRef}
              icon={BranchIcon}
              label="Copy branch name"
              copiedLabel="Copied branch name"
              failedLabel="Could not copy the branch"
              onDone={close}
            />
            <button
              type="button"
              role="menuitem"
              className={item}
              onClick={() => {
                setOpen(null);
                onToggleSnooze(pr, snoozed);
              }}
            >
              <span className="w-3.5 shrink-0 text-center leading-none">{snoozed ? <>&#9200;</> : <>&#128564;</>}</span>
              {snoozed ? "Wake now" : "Snooze until updated"}
            </button>
          </div>
        </Popover>
      )}

      {anchor && open === "reviewers" && onRequestReviewers && (
        <ReviewerPicker
          pullRequests={[pr]}
          anchor={anchor}
          edge={row}
          onRequest={(reviewers) => onRequestReviewers(pr, reviewers)}
          onClose={close}
        />
      )}
    </>
  );
}


/** A menu item that copies `text`, confirms in place, then calls `onDone`. */
function CopyMenuItem({
  className,
  text,
  title,
  icon: Icon,
  label,
  copiedLabel,
  failedLabel,
  onDone,
}: {
  className: string;
  text: () => string;
  title: string;
  icon: (props: SVGProps<SVGSVGElement>) => ReactNode;
  label: string;
  copiedLabel: string;
  failedLabel: string;
  onDone: () => void;
}) {
  const [outcome, setOutcome] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (!outcome) return;
    const timeout = setTimeout(onDone, COPY_CONFIRMATION_MS);
    return () => clearTimeout(timeout);
  }, [outcome, onDone]);

  return (
    <button
      type="button"
      role="menuitem"
      disabled={outcome !== null}
      title={title}
      className={`${className} disabled:cursor-default`}
      onClick={() =>
        copyText(text()).then(
          () => setOutcome("copied"),
          () => setOutcome("failed"),
        )
      }
    >
      {outcome === "copied" ? (
        <CheckIcon className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
      ) : (
        <Icon className={`h-3.5 w-3.5 shrink-0 ${outcome === "failed" ? "text-rose-500" : "text-ink-400"}`} />
      )}
      <span className="truncate">{outcome === "copied" ? copiedLabel : outcome === "failed" ? failedLabel : label}</span>
    </button>
  );
}

function CopyLinkButton({ pr }: { pr: PullRequest }) {
  const [outcome, setOutcome] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (!outcome) return;
    const timeout = setTimeout(() => setOutcome(null), COPY_CONFIRMATION_MS);
    return () => clearTimeout(timeout);
  }, [outcome]);

  const label = outcome === "copied" ? "Copied" : outcome === "failed" ? "Could not copy the link" : "Copy link";

  return (
    <button
      type="button"
      onClick={() =>
        copyText(pr.url).then(
          () => setOutcome("copied"),
          () => setOutcome("failed"),
        )
      }
      title={label}
      aria-label={`Copy link to ${pr.title}`}
      className={`my-1.5 ml-1.5 shrink-0 cursor-pointer rounded-md p-1.5 transition hover:bg-sheen-500/15 hover:text-ink-800 dark:hover:text-ink-100 ${
        outcome === "failed" ? "text-rose-500" : outcome === "copied" ? "text-emerald-500" : "text-ink-400"
      }`}
    >
      {outcome === "copied" ? <CheckIcon className="h-3.5 w-3.5" /> : <LinkIcon className="h-3.5 w-3.5" />}
    </button>
  );
}

function Separator() {
  return <span className="text-ink-300 dark:text-ink-600">·</span>;
}

function Chip({ children, className }: { children: ReactNode; className: string }) {
  return (
    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-3 tracking-wide ${className}`}>
      {children}
    </span>
  );
}

function StateIcon({ pr }: { pr: PullRequest }) {
  const className = "h-3.5 w-3.5 shrink-0";
  if (pr.state === "MERGED") return <MergeIcon className={`${className} text-sheen-400`} />;
  if (pr.state === "CLOSED") return <XCircleIcon className={`${className} text-rose-500`} />;
  if (pr.isDraft) return <DraftIcon className={`${className} text-ink-400`} />;
  return <PullRequestIcon className={`${className} text-emerald-500`} />;
}

const CHECK_PRESENTATION: Record<CheckState, { Icon: typeof CheckCircleIcon; className: string; label: string }> = {
  SUCCESS: { Icon: CheckCircleIcon, className: "text-emerald-500", label: "Checks passing" },
  FAILURE: { Icon: XCircleIcon, className: "text-rose-500", label: "Checks failing" },
  ERROR: { Icon: XCircleIcon, className: "text-rose-500", label: "Checks errored" },
  PENDING: { Icon: ClockIcon, className: "text-glint-500", label: "Checks running" },
  EXPECTED: { Icon: ClockIcon, className: "text-glint-500", label: "Checks expected" },
  NONE: { Icon: DashCircleIcon, className: "text-ink-300 dark:text-ink-700", label: "No checks" },
};

function CheckStateIcon({ state }: { state: CheckState }) {
  const { Icon, className, label } = CHECK_PRESENTATION[state];
  return (
    <Icon className={`h-3.5 w-3.5 shrink-0 ${className}`} role="img" aria-label={label}>
      <title>{label}</title>
    </Icon>
  );
}

const REVIEW_PRESENTATION: Record<ReviewDecision, { label: string; className: string } | null> = {
  APPROVED: {
    label: "Approved",
    className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  CHANGES_REQUESTED: {
    label: "Changes",
    className: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  },
  REVIEW_REQUIRED: {
    label: "Review",
    className: "bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400",
  },
  NONE: null,
};

function ReviewDecisionChip({ decision }: { decision: ReviewDecision }) {
  const presentation = REVIEW_PRESENTATION[decision];
  if (!presentation) return <span className="hidden w-[68px] shrink-0 md:block" />;
  return (
    <span className="hidden w-[68px] shrink-0 md:block">
      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${presentation.className}`}>
        {presentation.label}
      </span>
    </span>
  );
}

const REVIEW_RING: Record<ReviewState, string> = {
  APPROVED: "ring-emerald-400 dark:ring-emerald-500",
  CHANGES_REQUESTED: "ring-rose-400 dark:ring-rose-500",
  COMMENTED: "ring-ink-300 dark:ring-ink-500",
  DISMISSED: "ring-ink-300 dark:ring-ink-600",
  PENDING: "ring-glint-400 dark:ring-glint-500",
};

const REVIEW_VERDICT: Record<ReviewState, string> = {
  APPROVED: "approved",
  CHANGES_REQUESTED: "requested changes",
  COMMENTED: "commented",
  DISMISSED: "dismissed",
  PENDING: "has a pending review",
};

function ReviewerStack({ pr }: { pr: PullRequest }) {
  const reviewed = pr.latestReviews.filter((review) => review.author);
  const pending = pr.requestedReviewers;
  if (reviewed.length === 0 && pending.length === 0) return null;

  return (
    <div className="flex shrink-0 items-center -space-x-1.5" aria-label={reviewerTooltip(pr)}>
      {reviewed.map((review) => (
        <img
          key={`review-${review.author!.login}`}
          src={review.author!.avatarUrl}
          alt={review.author!.login}
          title={`${review.author!.login} ${REVIEW_VERDICT[review.state]}`}
          className={`h-5 w-5 rounded-full ring-2 ${REVIEW_RING[review.state]}`}
        />
      ))}
      {pending.map((login) => (
        <span
          key={`request-${login}`}
          title={`${login} owes a review`}
          className="flex h-5 w-5 items-center justify-center rounded-full bg-ink-200 text-[8px] font-semibold uppercase text-ink-600 ring-2 ring-ink-100 dark:bg-ink-700 dark:text-ink-300 dark:ring-ink-900"
        >
          {login.slice(0, 2)}
        </span>
      ))}
    </div>
  );
}

function reviewerTooltip(pr: PullRequest): string {
  const parts = (Object.keys(REVIEW_VERDICT) as ReviewState[]).flatMap((state) => {
    const names = pr.latestReviews
      .filter((review) => review.state === state && review.author)
      .map((review) => review.author!.login);
    return names.length ? [`${REVIEW_VERDICT[state]}: ${names.join(", ")}`] : [];
  });
  if (pr.requestedReviewers.length) parts.push(`awaiting: ${pr.requestedReviewers.join(", ")}`);
  return parts.join(" · ");
}
