import { useEffect, useRef, useState } from 'react';
import { EXAMPLES, type Example } from './landing-data';

const TICK = 40;
const QUESTION_PER_TICK = 1.6;
const SEARCH_TICKS = 26;
const ANSWER_PER_TICK = 2.6;
const REST_TICKS = 130;

/** The product's chat, playing one example at a time. It moves on by itself until the visitor picks one. */
export function AppWindow({ example, onPick }: { example: Example; onPick: (example: Example) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const watch = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.15 });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={ref}>
      <div className="lp-kinds" role="group" aria-label="Kind of organisation">
        {EXAMPLES.map((item) => (
          <button
            key={item.kind}
            type="button"
            aria-pressed={item === example}
            onClick={() => {
              setPicked(true);
              onPick(item);
            }}
          >
            {item.kind}
          </button>
        ))}
      </div>
      <div className="lp-tilt">
        <div className="lp-window">
          <div className="lp-side" aria-hidden="true">
            <strong>{example.workspace}</strong>
            <span data-current>Chat</span>
            <span>Agents</span>
            <span>Knowledge</span>
            <span>Workflows</span>
            <span>Audit log</span>
            <em>Recent</em>
            {example.recent.map((title) => (
              <span key={title}>{title}</span>
            ))}
          </div>
          <Conversation
            key={example.kind}
            example={example}
            playing={visible}
            onEnd={picked ? undefined : () => onPick(EXAMPLES[(EXAMPLES.indexOf(example) + 1) % EXAMPLES.length])}
          />
        </div>
      </div>
    </div>
  );
}

function Conversation({ example, playing, onEnd }: { example: Example; playing: boolean; onEnd?: () => void }) {
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [tick, setTick] = useState(0);
  const askTicks = Math.ceil(example.question.length / QUESTION_PER_TICK);
  const searched = askTicks + SEARCH_TICKS;
  const answered = searched + Math.ceil(example.answer.length / ANSWER_PER_TICK);
  const now = still ? answered : tick;
  const over = tick >= answered + REST_TICKS;

  useEffect(() => {
    if (!playing || still || over) return;
    const timer = setInterval(() => setTick((value) => value + 1), TICK);
    return () => clearInterval(timer);
  }, [playing, still, over]);

  useEffect(() => {
    if (over) onEnd?.();
    // Fires once, when this conversation has been on screen long enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  const asking = now < askTicks;
  const reply = example.answer.slice(0, Math.max(0, Math.floor((now - searched) * ANSWER_PER_TICK)));
  return (
    <>
      <div className="lp-chat">
        <p className="lp-chat-title">
          <strong>{example.agent}</strong>
          <span>{example.asker}</span>
        </p>
        <p className="lp-sr">
          {example.asker} asks: {example.question} {example.agent} answers: {example.answer} Source: {example.file}.
        </p>
        <div className="lp-messages" aria-hidden="true">
          {!asking && <p className="lp-said">{example.question}</p>}
          {!asking && now < searched && (
            <p className="lp-searching">Searching the documents {example.asker.toLowerCase()} can open</p>
          )}
          {reply && (
            <p className="lp-reply">
              {reply}
              {now < answered && <i className="lp-caret" />}
            </p>
          )}
          {now >= answered && <p className="lp-cite">{example.file}</p>}
        </div>
        <p className="lp-box" aria-hidden="true">
          {asking ? (
            <>
              {example.question.slice(0, Math.floor(now * QUESTION_PER_TICK))}
              <i className="lp-caret" />
            </>
          ) : (
            <span>Ask {example.agent}</span>
          )}
        </p>
      </div>
      <article className="lp-doc" data-found={now >= searched || undefined}>
        <p className="lp-doc-name">{example.file}</p>
        <h3>{example.title}</h3>
        {example.text.map((paragraph, i) => (
          <p key={paragraph}>{i === example.source ? <mark>{paragraph}</mark> : paragraph}</p>
        ))}
      </article>
    </>
  );
}
