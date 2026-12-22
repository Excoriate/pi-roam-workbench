import { useMessages } from "@earendil-works/pi-roam/v1/web";
import type { AnswerFootProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { useMemo, useState } from "react";
import { messages } from "./messages.ts";
import { type Exchange, route, sequence } from "./trace.ts";
import css from "./workbench.module.css";

export function Walkthrough(props: AnswerFootProps) {
	const steps = useMemo(
		() => sequence(props.answer.markdown).map((step, i) => ({ ...step, number: i + 1 })),
		[props.answer.markdown],
	);
	return (
		<>
			{steps.length > 0 && <Player key={props.answer.key} steps={steps} />}
			<props.BuiltIn {...props} />
		</>
	);
}

type Step = Exchange & { number: number };

function Detail({ step, hidden }: { step: Step; hidden: boolean }) {
	const { t } = useMessages(messages);
	const { sample } = step;
	return (
		<>
			<div className={css.exchange} dir="auto">
				{hidden ? t("guess") : step.label}
			</div>
			{!hidden && sample && (
				<div className={css.sample}>
					<strong>
						{sample.title && (
							<>
								<bdi>{sample.title}</bdi> ·{" "}
							</>
						)}
						{sample.language}
					</strong>
					<pre dir="ltr">
						<code>{sample.code}</code>
					</pre>
				</div>
			)}
		</>
	);
}

function Player({ steps }: { steps: Step[] }) {
	const { t } = useMessages(messages);
	const [index, show] = useState(-1);
	const [predict, setPredict] = useState(false);
	const [revealed, reveal] = useState(false);
	const [pinned, setPin] = useState<Step>();
	const pin = pinned && steps.includes(pinned) ? pinned : undefined;
	const current = steps[index];
	const comparing = pin && pin !== current;
	const path = route(steps);
	const hidden = predict && !revealed;
	function visit(step: number) {
		if (step < 0) setPin(undefined);
		show(step);
		reveal(false);
	}
	return (
		<div className={css.player}>
			<button type="button" className={css.start} aria-expanded={!!current} onClick={() => visit(current ? -1 : 0)}>
				{current ? t("collapse") : `${t("walk")} · ${steps.length} ${t("steps")}`}
			</button>
			{current && (
				<div className={css.trace}>
					<div className={css.controls}>
						<div className={css.stops}>
							{steps.map((step, n) => (
								<button
									type="button"
									key={step.number}
									aria-current={index === n ? "step" : undefined}
									aria-label={`${t("step")} ${n + 1} · ${step.from} → ${step.to}`}
									title={`${step.from} → ${step.to}`}
									onClick={() => visit(n)}
								>
									{n + 1}
								</button>
							))}
						</div>
						{!predict && (
							<button type="button" onClick={() => setPin(pin ? undefined : current)}>
								{pin ? `${t("clear")} ${pin.number}` : t("pin")}
							</button>
						)}
						<label>
							<input
								type="checkbox"
								checked={predict}
								onChange={(e) => {
									setPredict(e.target.checked);
									setPin(undefined);
									reveal(false);
								}}
							/>{" "}
							{t("predict")}
						</label>
					</div>
					<div aria-live="polite" aria-atomic="true">
						{pin && !comparing && <div className={css.note}>{t("choose")}</div>}
						{comparing ? (
							<div className={css.pair}>
								{[pin, current].map((step) => (
									<div key={step.number}>
										<small>
											{step === pin ? t("pinned") : t("step")} {step.number}
										</small>
										<b dir="ltr">
											<bdi>{step.from}</bdi> → <bdi>{step.to}</bdi>
										</b>
										<Detail step={step} hidden={false} />
									</div>
								))}
							</div>
						) : path ? (
							<div className={css.pathway} dir="ltr">
								{path.map((name, i) => {
									const next = path[i + 1];
									const sending = name === current.from;
									const receiving = name === current.to;
									const arrow =
										sending && next === current.to ? "→" : receiving && next === current.from ? "←" : "–";
									return (
										<div key={name}>
											<b data-active={sending || receiving}>
												<small>{sending ? t("from") : receiving ? t("to") : ""}</small>
												{name}
											</b>
											{next && <span aria-hidden="true">{arrow}</span>}
										</div>
									);
								})}
							</div>
						) : (
							<div className={css.actors}>
								<b>
									<small>{t("from")}</small>
									{current.from}
								</b>
								<span aria-hidden="true">→</span>
								<b>
									<small>{t("to")}</small>
									{current.to}
								</b>
							</div>
						)}
						{!comparing && <Detail step={current} hidden={hidden} />}
					</div>
					<div className={css.bar}>
						<button type="button" disabled={index === 0} onClick={() => visit(index - 1)}>
							‹ {t("previous")}
						</button>
						{hidden ? (
							<button type="button" className={css.start} onClick={() => reveal(true)}>
								{t("reveal")}
							</button>
						) : (
							<span>
								{index + 1} / {steps.length}
							</span>
						)}
						<button type="button" disabled={index === steps.length - 1} onClick={() => visit(index + 1)}>
							{t("next")} ›
						</button>
					</div>
				</div>
			)}
		</div>
	);
}
