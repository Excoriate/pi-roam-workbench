import { IconButton } from "@earendil-works/elanor-react";
import {
	defineFacet,
	lastName,
	mayMake,
	type SessionId,
	Translations,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { BoardKind } from "@earendil-works/pi-roam/v1/canvas";
import { Files, FolderListing } from "@earendil-works/pi-roam/v1/files";
import type { Location } from "@earendil-works/pi-roam/v1/harness";
import { WidgetKind } from "@earendil-works/pi-roam/v1/html-widgets";
import {
	AppsIcon,
	Components,
	componentOf,
	Popover,
	useAction,
	useHeld,
	useMakeIn,
	useMessages,
	usePopup,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { FilePane } from "@earendil-works/pi-roam/v1/web/files";
import { useConversationLocation } from "@earendil-works/pi-roam/v1/web/sessions";
import {
	AnswerFoot,
	type ComposerButtonProps,
	composerPart,
	useSessionSide,
} from "@earendil-works/pi-roam/v1/web/transcript";
import { useEffect, useRef, useState } from "react";
import { board } from "./board.ts";
import { type DocumentName, inspect, type Reader, taskRoot } from "./files.ts";
import { messages } from "./messages.ts";
import { type ActionName, draft, type Evidence, matches } from "./model.ts";
import { workbench } from "./plugin.ts";
import { Walkthrough } from "./replay.tsx";
import css from "./workbench.module.css";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	self.contribute(Components, [componentOf(AnswerFoot, Walkthrough, { replaces: true })]);
	composerPart(self, { slot: "controls", part: workbench.id("open"), component: Workbench });
});

type Command = { pick: (action: ActionName, task?: string, docs?: Evidence) => void; close: () => void };
const quick = ["build", "debug", "review", "verify", "resume", "handoff"] as const;
const everyday = ["learn", "compare", "opportunity", "research", "write", "plan", "brief", "challenge"] as const;
const groups = {
	visual: ["code", "contract", "map", "trace", "layers", "feedback", "change", "simulate", "sketch"],
	everyday,
	engineering: ["failure", "impact", ...quick],
} as const;

function Workbench({ where, insert, focus }: ComposerButtonProps) {
	const popup = usePopup();
	const { t } = useMessages(messages);
	const close = () => popup.onOpenChange(false);
	function pick(action: ActionName, name?: string, docs?: Evidence) {
		insert(draft(action, name, docs));
		close();
		focus();
	}
	return (
		<Popover.Root popup={popup}>
			<Popover.Trigger render={<IconButton aria-label={t("title")} title={t("title")} hierarchy="tertiary" />}>
				<AppsIcon />
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner side="top" align="end" sideOffset={8}>
					<Popover.Popup className={css.popup} finalFocus={false} aria-label={t("title")}>
						{popup.open && (
							<Panel
								key={JSON.stringify([where.workspace, where.session, where.conversation])}
								where={where}
								pick={pick}
								close={close}
							/>
						)}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}

function Panel({ where, pick, close }: Command & Pick<ComposerButtonProps, "where">) {
	const { t } = useMessages(messages);
	const [browse, setBrowse] = useState(false);
	const [tab, choose] = useState<keyof typeof groups>("visual");
	return (
		<div className={css.content}>
			<div className={css.bar}>
				{browse && (
					<button type="button" onClick={() => setBrowse(false)}>
						‹ {t("back")}
					</button>
				)}
				<strong>{t(browse ? "tasks" : "title")}</strong>
				<button type="button" aria-label={t("close")} onClick={close}>
					×
				</button>
			</div>
			{browse && where.session ? (
				<Session session={where.session} where={where} pick={pick} close={close} />
			) : (
				<>
					<div className={css.tabs}>
						{(["visual", "everyday", "engineering"] as const).map((key) => (
							<button key={key} type="button" aria-pressed={tab === key} onClick={() => choose(key)}>
								{t(key)}
							</button>
						))}
					</div>
					<div className={css.note}>{t("intro")}</div>
					<div className={css.grid}>
						{groups[tab].map((k) => (
							<button type="button" key={k} onClick={() => pick(k)}>
								{t(k)}
								<small>{t(`${k}Hint`)}</small>
							</button>
						))}
					</div>
					{tab !== "engineering" && where.session && (
						<NewBoard key={tab} canvas={tab === "visual"} session={where.session} close={close} />
					)}
					{where.session ? (
						<button className={css.banner} type="button" onClick={() => setBrowse(true)}>
							{t("tasks")} <span>.ai/tasks ›</span>
						</button>
					) : (
						<div className={css.note}>{t("folderNeeded")}</div>
					)}
				</>
			)}
		</div>
	);
}

const makes = ["makes"] as const;
function NewBoard({ session, close, canvas }: { session: SessionId; close: () => void; canvas: boolean }) {
	const held = useWorkspace(session, makes);
	const { t } = useMessages(messages);
	const side = useSessionSide();
	const make = useMakeIn();
	const { run, pending, error } = useAction();
	if (
		!side ||
		held.kind !== "ready" ||
		!(canvas ? mayMake(held.held.data.makes, BoardKind) : mayMake(held.held.data.makes, WidgetKind))
	)
		return null;
	async function create() {
		const result = await run((ctx) =>
			canvas
				? make(session, BoardKind, { name: t("canvas"), input: {} }, ctx)
				: make(session, WidgetKind, { name: t("board"), input: { html: board } }, ctx),
		);
		if (result.kind === "done") {
			side?.open(result.value.thing);
			close();
		}
	}
	return (
		<div className={css.rows}>
			<button className={css.banner} type="button" onClick={create} disabled={pending || !!error}>
				{t(canvas ? "canvas" : "board")} <span>{t(pending ? "creating" : "create")}</span>
			</button>
			<small>{t(error ? "createError" : canvas ? "canvasHint" : "boardHint")}</small>
		</div>
	);
}

function Session({
	where,
	session,
	...command
}: Command & Pick<ComposerButtonProps, "where"> & { session: SessionId }) {
	const { t } = useMessages(messages);
	const state = useConversationLocation(session, where.conversation);
	const [rev, refresh] = useState(0);
	if (state.kind === "loading") return <p>{t("loading")}</p>;
	if (state.kind !== "ready" || !state.chosen) return <p>{t("folderNeeded")}</p>;
	const at = state.chosen;
	return (
		<>
			<div className={css.bar}>
				<span className={css.path} title={at.folder}>
					{lastName(at.folder) || at.folder}
				</span>
				<button type="button" onClick={() => refresh(rev + 1)}>
					{t("refresh")}
				</button>
			</div>
			<Browser
				key={JSON.stringify([at.machine, at.folder, rev])}
				workspace={where.workspace}
				at={at}
				reread={rev > 0}
				{...command}
			/>
		</>
	);
}

type Place = Command & { workspace: WorkspaceId; at: Location; reread: boolean };
function Browser(props: Place) {
	const { t } = useMessages(messages);
	const hold = useHeld(Files, { workspace: props.workspace, machine: props.at.machine }, [] as const);
	if (hold.kind !== "ready") return <p>{t(hold.kind === "loading" ? "loading" : "failed")}</p>;
	return <Tasks {...props} files={hold.held.plain} />;
}

type TaskProps = Place & { files: Reader };
function Tasks(props: TaskProps) {
	const { t } = useMessages(messages);
	const { files, at } = props;
	const [root, setRoot] = useState<string | null>();
	const { overlap, error } = useAction();
	useEffect(() => {
		let current = true;
		void overlap((ctx) => taskRoot(files, at.folder, ctx)).then((result) => {
			if (current && result.kind === "done") setRoot(result.value ?? null);
		});
		return () => {
			current = false;
		};
	}, [overlap, files, at.folder]);
	if (error) return <p>{t("failed")}</p>;
	if (!root) return <p>{t(root === null ? "missing" : "loading")}</p>;
	return <Listing {...props} root={root} />;
}

const pageSize = 6;
function Listing(props: TaskProps & { root: string }) {
	const { t } = useMessages(messages);
	const [query, search] = useState("");
	const [page, go] = useState(0);
	const [selected, select] = useState<string>();
	const [screen] = useState(() => crypto.randomUUID());
	const hold = useHeld(
		FolderListing,
		{ workspace: props.workspace, machine: props.at.machine, path: props.root, folders: true, hidden: false, screen },
		["entries", "status"] as const,
	);
	const calls = hold.kind === "ready" ? hold.held.plain : undefined;
	const { run, error, pending } = useAction(calls);
	// Keying by screen resets selection. Roam can still share a cached folder listing.
	const reread = useRef(props.reread);
	const [refreshing, setRefreshing] = useState(props.reread);
	useEffect(() => {
		if (!reread.current || !calls) return;
		reread.current = false;
		void run((ctx) => calls.refresh({}, ctx)).then(() => setRefreshing(false));
	}, [calls, run]);
	// Roam returns folders oldest first, in windows of 200. Fill ordinary repos
	// before sorting and leave a manual continuation for very large archives.
	const automatic =
		hold.kind === "ready" &&
		hold.held.data.status.kind === "read" &&
		hold.held.data.entries.moreAfter &&
		hold.held.data.entries.rows.length < 1000;
	const count = hold.kind === "ready" ? hold.held.data.entries.rows.length : 0;
	useEffect(() => {
		if (!refreshing && automatic && count > 0 && calls && !pending && !error) void run((ctx) => calls.more({}, ctx));
	}, [refreshing, automatic, count, calls, pending, error, run]);
	if (hold.kind === "loading") return <p>{t("loading")}</p>;
	if (hold.kind !== "ready" || hold.held.data.status.kind === "failed" || error) return <p>{t("failed")}</p>;
	const { entries, status } = hold.held.data;
	if (refreshing || status.kind === "reading" || automatic) return <p>{t("loading")}</p>;
	if (selected) return <Detail {...props} name={selected} back={() => select(undefined)} />;
	const list = matches(
		entries.rows.filter((e) => e.kind === "directory").map((e) => e.name),
		query,
	);
	const visiblePage = Math.min(page, Math.max(0, Math.ceil(list.length / pageSize) - 1));
	const start = visiblePage * pageSize;
	return (
		<>
			<input
				type="search"
				aria-label={t("search")}
				placeholder={t("search")}
				value={query}
				onChange={(event) => {
					search(event.target.value);
					go(0);
				}}
			/>
			{entries.moreAfter && calls && (
				<div className={css.note}>
					{t("partial")}{" "}
					<button type="button" disabled={pending} onClick={() => void run((ctx) => calls.more({}, ctx))}>
						{t("more")}
					</button>
				</div>
			)}
			{list.length === 0 && <p>{t(query ? "noMatches" : "empty")}</p>}
			<div className={css.rows}>
				{list.slice(start, start + pageSize).map((name) => (
					<button key={name} type="button" onClick={() => select(name)}>
						<span>{name.slice(15).replaceAll("-", " ")}</span>
						<small>{name.slice(0, 14)}</small>
					</button>
				))}
			</div>
			{list.length > pageSize && (
				<div className={css.bar}>
					<button type="button" disabled={!visiblePage} onClick={() => go(visiblePage - 1)}>
						{t("previous")}
					</button>
					<small>
						{start + 1}–{Math.min(list.length, start + pageSize)} / {list.length}
					</small>
					<button type="button" disabled={start + pageSize >= list.length} onClick={() => go(visiblePage + 1)}>
						{t("next")}
					</button>
				</div>
			)}
		</>
	);
}

function Detail({ files, at, name, pick, close, back }: TaskProps & { name: string; back: () => void }) {
	const { t } = useMessages(messages);
	const side = useSessionSide();
	const [item, show] = useState<Awaited<ReturnType<typeof inspect>>>();
	const { overlap, error } = useAction();
	useEffect(() => {
		let current = true;
		void overlap((ctx) => inspect(files, at.folder, name, ctx)).then((result) => {
			if (current && result.kind === "done") show(result.value);
		});
		return () => {
			current = false;
		};
	}, [overlap, files, at.folder, name]);
	const s = item?.summary;
	const docs: DocumentName[] = ["request", "manifest", "results"];
	return (
		<>
			<button type="button" className={css.task} onClick={back}>
				‹ {name}
			</button>
			{error ? (
				<p>{t("failed")}</p>
			) : !item ? (
				<p>{t("loading")}</p>
			) : (
				<>
					{s ? (
						<div className={css.stats}>
							<div>
								{t("recorded")} <b>{[s.phase, s.status].filter(Boolean).join(" · ") || t("unknown")}</b>
							</div>
							<div>
								{t("pending")} <b>{s.pending ?? t("unknown")}</b>
							</div>
							<div>
								{t("unconfirmed")} <b>{s.unconfirmed ?? t("unknown")}</b>
							</div>
						</div>
					) : (
						<p>{t("unreadable")}</p>
					)}
					{side && (
						<>
							<div className={css.note}>{t("files")}</div>
							<div className={css.links}>
								{docs.map((key) => {
									const path = item.docs[key];
									return path ? (
										<button
											type="button"
											key={key}
											onClick={() => {
												side.open(FilePane, { machine: at.machine, path });
												close();
											}}
										>
											{t(key)}
										</button>
									) : null;
								})}
								{Object.keys(item.docs).length === 0 && t("noFiles")}
							</div>
						</>
					)}
					{s && (
						<>
							<div className={css.note}>{t("draft")}</div>
							<div className={css.links}>
								{(["resume", "review", "verify", "handoff"] as const).map((k) => (
									<button key={k} type="button" onClick={() => pick(k, name, item.docs)}>
										{t(k)}
									</button>
								))}
							</div>
						</>
					)}
					<small>{t("hint")}</small>
				</>
			)}
		</>
	);
}
