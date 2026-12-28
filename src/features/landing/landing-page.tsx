import '@fontsource-variable/archivo/wdth.css';
import './landing.css';
import { type CSSProperties, useEffect, useId, useState } from 'react';
import { Link } from 'react-router';
import { LogoMark } from '@/components/brand/logo';
import { useDocumentTitle } from '@/lib/hooks';
import { APPROVAL_LIMIT, chainHashes, EXAMPLES, LOG, RECORD, type LogRecord } from './landing-data';

/** The public front page. Every panel on it behaves the way the product does. */
export function LandingPage() {
  useDocumentTitle('AI agents for your company’s own documents');
  return (
    <div className="lp">
      <a className="lp-skip" href="#main">
        Skip to content
      </a>
      <Hero />
      <main id="main">
        <Build />
        <Views />
        <Workflow />
        <AuditLog />
        <Details />
      </main>
      <footer className="lp-foot">
        <div className="lp-wrap lp-close">
          <h2>
            Upload a document.
            <br />
            Ask it something.
          </h2>
          <Link to="/auth/sign-up" className="lp-button">
            Create a workspace
          </Link>
        </div>
        <div className="lp-wrap lp-legal">
          <span>© {new Date().getFullYear()} AgentVault</span>
          <Link to="/status">Service status</Link>
          <Link to="/auth/sign-in">Sign in</Link>
        </div>
      </footer>
    </div>
  );
}

/** The whole top of the page takes on the kind of organisation the visitor picks. */
function Hero() {
  const [example, setExample] = useState(EXAMPLES[0]);
  return (
    <div className="lp-hero" style={{ '--field': example.colour } as CSSProperties}>
      <header className="lp-wrap lp-header">
        <Link to="/" className="lp-brand">
          <LogoMark className="size-7" />
          AgentVault
        </Link>
        <nav aria-label="On this page">
          <a href="#build">Build an agent</a>
          <a href="#privacy">Privacy</a>
          <a href="#workflows">Workflows</a>
          <a href="#audit">Audit log</a>
        </nav>
        <Link to="/auth/sign-in" className="lp-signin">
          Sign in
        </Link>
      </header>

      <div className="lp-wrap lp-intro">
        <h1>AI agents that know your work and keep it private</h1>
        <div>
          <p>
            Give AgentVault your documents and build agents that answer from them, for any kind of organisation. People only
            get answers from files they’re allowed to open.
          </p>
          <Link to="/auth/sign-up" className="lp-button">
            Create a workspace
          </Link>
        </div>
      </div>

      <section className="lp-wrap" aria-label="Examples">
        <div className="lp-kinds" role="group" aria-label="Kind of organisation">
          {EXAMPLES.map((item) => (
            <button key={item.kind} type="button" aria-pressed={item === example} onClick={() => setExample(item)}>
              {item.kind}
            </button>
          ))}
        </div>
        <div className="lp-stage">
          <div key={example.kind} className="lp-talk" aria-live="polite">
            <p className="lp-asker">{example.asker}</p>
            <p className="lp-question">{example.question}</p>
            <p className="lp-answer">{example.answer}</p>
            <p className="lp-source">
              From <strong>{example.file}</strong>
            </p>
          </div>
          <article key={example.file} className="lp-paper">
            <h3>{example.title}</h3>
            {example.text.map((paragraph, i) => (
              <p key={paragraph}>{i === example.source ? <mark>{paragraph}</mark> : paragraph}</p>
            ))}
          </article>
        </div>
      </section>
    </div>
  );
}

function Build() {
  const [strict, setStrict] = useState(true);
  return (
    <section id="build" className="lp-wrap lp-section" aria-labelledby="build-title">
      <div className="lp-lead">
        <h2 id="build-title">If you can write a job description, you can build one</h2>
        <p>
          Describe the job in plain words, choose the documents, and decide who may use it. There’s nothing to code, and you
          can change any of it later.
        </p>
      </div>
      <div className="lp-build">
        <dl className="lp-form">
          <div>
            <dt>Name</dt>
            <dd>New starter guide</dd>
          </div>
          <div>
            <dt>Instructions</dt>
            <dd>Help people in their first month. Keep it short and friendly. If they need a person, say who to ask.</dd>
          </div>
          <div>
            <dt>Documents</dt>
            <dd>Handbook, IT setup, Site map</dd>
          </div>
          <div>
            <dt>Tools</dt>
            <dd>Email a colleague, Calculator</dd>
          </div>
          <div>
            <dt>Who can use it</dt>
            <dd>Everyone in the workspace</dd>
          </div>
          <div>
            <dt>Answers from</dt>
            <dd className="lp-choice" role="group" aria-label="Answers from">
              <button type="button" aria-pressed={strict} onClick={() => setStrict(true)}>
                Documents only
              </button>
              <button type="button" aria-pressed={!strict} onClick={() => setStrict(false)}>
                Documents and general knowledge
              </button>
            </dd>
          </div>
        </dl>
        <div className="lp-try">
          <p className="lp-said">Where do I collect my access card?</p>
          <p className="lp-reply">Reception, ground floor, before 11:00 on your first day. Bring your identity card.</p>
          <p className="lp-said">And how do I make a pivot table?</p>
          <p className="lp-reply" key={String(strict)} aria-live="polite">
            {strict
              ? 'I don’t know. The documents I have don’t cover that. The IT helpdesk may be able to help.'
              : 'That isn’t in your company’s documents, but in general: select your data, open the Insert menu and choose PivotTable.'}
          </p>
        </div>
      </div>
    </section>
  );
}

const VIEWS = [
  { id: 'cleared', label: 'Someone with access', note: 'They were given this folder, so they see the record as it was written.' },
  { id: 'model', label: 'The AI model', note: 'Personal details are swapped for placeholders before the text is sent. The real ones are put back in the answer.' },
  { id: 'other', label: 'Everyone else', note: 'No result, no file name, and no hint that there was something to find.' },
] as const;

function Views() {
  const [view, setView] = useState<(typeof VIEWS)[number]>(VIEWS[1]);
  return (
    <section id="privacy" className="lp-privacy" aria-labelledby="privacy-title">
      <div className="lp-wrap">
        <h2 id="privacy-title">One file, seen three ways</h2>
        <div className="lp-views" role="group" aria-label="Who is looking">
          {VIEWS.map((item) => (
            <button key={item.id} type="button" aria-pressed={item.id === view.id} onClick={() => setView(item)}>
              <strong>{item.label}</strong>
              <span>{item.note}</span>
            </button>
          ))}
        </div>
        <div className="lp-record" data-view={view.id} aria-live="polite">
          {view.id === 'other' ? (
            <p className="lp-nothing">No results</p>
          ) : (
            <>
              <h3>Employee record</h3>
              <dl>
                {RECORD.map(([label, value, placeholder]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{view.id === 'model' ? <code>{placeholder}</code> : value}</dd>
                  </div>
                ))}
              </dl>
              <p>
                {view.id === 'model' ? <code>PERSON_1</code> : 'Ayesha Raza'} has asked to work from home on Thursdays until
                the end of March.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

const money = new Intl.NumberFormat('en-US');

type Phase = 'ready' | 'reading' | 'checking' | 'waiting' | 'approved' | 'direct';

const PHASE_TEXT: Record<Phase, string> = {
  ready: 'Set a price and run it.',
  reading: 'The agent is reading the purchasing policy.',
  checking: 'Is it over the limit?',
  waiting: 'Over the limit. The run waits here until a manager decides, and nobody can approve their own request.',
  approved: 'Approved. The run carried on from where it stopped and the employee has their answer.',
  direct: 'Under the limit, so nobody had to be asked. The employee has their answer.',
};

function Workflow() {
  const id = useId();
  const [cost, setCost] = useState(90_000);
  const [phase, setPhase] = useState<Phase>('ready');

  useEffect(() => {
    if (phase !== 'reading' && phase !== 'checking') return;
    const next: Phase = phase === 'reading' ? 'checking' : cost > APPROVAL_LIMIT ? 'waiting' : 'direct';
    const timer = setTimeout(() => setPhase(next), 1000);
    return () => clearTimeout(timer);
  }, [phase, cost]);

  const running = phase === 'reading' || phase === 'checking';
  return (
    <section id="workflows" className="lp-workflow" aria-labelledby="workflows-title">
      <div className="lp-wrap">
        <div className="lp-lead">
          <h2 id="workflows-title">Let agents do the steps and people make the calls</h2>
          <p>
            Join agents, documents, tools and approvals on a canvas. This one handles purchase requests: try a cheap one, then
            an expensive one.
          </p>
        </div>
        <div className="lp-controls">
          <label htmlFor={id}>Laptop for a new employee</label>
          <input
            id={id}
            type="range"
            min={10_000}
            max={150_000}
            step={5_000}
            value={cost}
            aria-valuetext={`${money.format(cost)} rupees`}
            onChange={(event) => {
              setCost(Number(event.target.value));
              setPhase('ready');
            }}
          />
          <output htmlFor={id}>PKR {money.format(cost)}</output>
          {phase === 'waiting' ? (
            <button type="button" className="lp-button lp-approve" onClick={() => setPhase('approved')}>
              Approve as manager
            </button>
          ) : (
            <button type="button" className="lp-button" disabled={running} onClick={() => setPhase('reading')}>
              {phase === 'ready' || running ? 'Run' : 'Run again'}
            </button>
          )}
        </div>
        <FlowDrawing
          phase={phase}
          className="lp-flow lp-flow-wide"
          size={[1120, 240]}
          at={{ request: [0, 160], agent: [235, 160], check: [470, 160], approval: [705, 0], email: [940, 160] }}
          lines={{ start: 'M180 200H235', read: 'M415 200H470', up: 'M560 160V40H705', down: 'M885 40H1030V160', direct: 'M650 200H940' }}
        />
        <FlowDrawing
          phase={phase}
          className="lp-flow lp-flow-tall"
          size={[340, 560]}
          at={{ request: [0, 0], agent: [0, 120], check: [0, 240], approval: [160, 360], email: [0, 480] }}
          lines={{ start: 'M50 80V120', read: 'M50 200V240', up: 'M180 280H250V360', down: 'M250 440V520H180', direct: 'M50 320V480' }}
        />
        <p className="lp-phase" aria-live="polite">
          {PHASE_TEXT[phase]}
        </p>
      </div>
    </section>
  );
}

type Step = 'request' | 'agent' | 'check' | 'approval' | 'email';
type Line = 'start' | 'read' | 'up' | 'down' | 'direct';

const STEPS: Record<Step, { name: string; detail: string; on: Phase[] }> = {
  request: { name: 'Request', detail: 'From an employee', on: ['reading', 'checking', 'waiting', 'approved', 'direct'] },
  agent: { name: 'Purchasing agent', detail: 'Reads the policy', on: ['reading', 'checking', 'waiting', 'approved', 'direct'] },
  check: { name: 'Condition', detail: `Over ${money.format(APPROVAL_LIMIT)}?`, on: ['checking', 'waiting', 'approved', 'direct'] },
  approval: { name: 'Approval', detail: 'A manager decides', on: ['waiting', 'approved'] },
  email: { name: 'Email', detail: 'Sends the answer', on: ['approved', 'direct'] },
};

const LINE_ON: Record<Line, Phase[]> = {
  start: STEPS.agent.on,
  read: STEPS.check.on,
  up: STEPS.approval.on,
  down: ['approved'],
  direct: ['direct'],
};

interface FlowDrawingProps {
  phase: Phase;
  className: string;
  size: [number, number];
  at: Record<Step, [number, number]>;
  lines: Record<Line, string>;
}

function FlowDrawing({ phase, className, size, at, lines }: FlowDrawingProps) {
  const current: Partial<Record<Phase, Step>> = { reading: 'agent', checking: 'check', waiting: 'approval' };
  return (
    <svg className={className} viewBox={`-1 -1 ${size[0] + 2} ${size[1] + 2}`} role="img" aria-label={`Workflow. ${PHASE_TEXT[phase]}`}>
      {(Object.keys(lines) as Line[]).map((line) => (
        <path key={line} d={lines[line]} data-on={LINE_ON[line].includes(phase) || undefined} />
      ))}
      {(Object.keys(at) as Step[]).map((step) => (
        <g
          key={step}
          transform={`translate(${at[step].join(' ')})`}
          data-on={STEPS[step].on.includes(phase) || undefined}
          data-current={current[phase] === step || undefined}
        >
          <rect width="180" height="80" rx="4" />
          <text x="16" y="34" className="lp-flow-name">
            {STEPS[step].name}
          </text>
          <text x="16" y="57">
            {STEPS[step].detail}
          </text>
        </g>
      ))}
    </svg>
  );
}

const ALTERED_LOG: LogRecord[] = LOG.map((record, i) => (i === 2 ? { ...record, action: 'Approved PKR 9,000' } : record));

function AuditLog() {
  const [altered, setAltered] = useState(false);
  const [hashes, setHashes] = useState<{ stored: string[]; now: string[] } | null>(null);
  const records = altered ? ALTERED_LOG : LOG;

  useEffect(() => {
    let current = true;
    void Promise.all([chainHashes(LOG), chainHashes(records)]).then(
      ([stored, now]) => current && setHashes({ stored, now }),
      () => undefined, // No Web Crypto here: the table still reads fine without its hashes.
    );
    return () => {
      current = false;
    };
  }, [records]);

  const broken = (index: number) => !!hashes && hashes.stored[index] !== hashes.now[index];
  return (
    <section id="audit" className="lp-wrap lp-section lp-audit" aria-labelledby="audit-title">
      <div>
        <h2 id="audit-title">Try to rewrite history</h2>
        <p>
          Everything people and agents do is recorded, and each record is sealed together with the one before it. Change one
          and every seal after it stops matching.
        </p>
        <button type="button" className="lp-button lp-button-ink" onClick={() => setAltered(!altered)}>
          {altered ? 'Put record 3 back' : 'Change record 3'}
        </button>
      </div>
      <div className="lp-ledger">
        <table>
          <thead>
            <tr>
              <th scope="col">No.</th>
              <th scope="col">Who</th>
              <th scope="col">What happened</th>
              <th scope="col">Seal</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record, i) => (
              <tr key={i} data-broken={broken(i) || undefined}>
                <td>{i + 1}</td>
                <td>{record.who}</td>
                <td>{record.action}</td>
                <td>
                  <code>{hashes?.now[i]?.slice(0, 12) ?? '............'}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p aria-live="polite" data-broken={altered || undefined}>
          {altered ? 'Check failed. Records 3 to 5 no longer match their seals.' : 'Check passed. All 5 records match their seals.'}
        </p>
      </div>
    </section>
  );
}

const DETAILS: [string, string][] = [
  ['Documents', 'PDF, Word, text and Markdown, encrypted before they are stored.'],
  ['Roles', 'Owner, administrator, member and viewer, plus any you define.'],
  ['Tools', 'A calculator, workspace records, email to colleagues, and your own HTTP APIs on hosts you allow.'],
  ['Spending', 'A monthly token budget and a rate limit for each workspace. An agent that overspends or keeps failing is paused.'],
  ['Separation', 'Workspaces never share data. The database enforces it on every row.'],
  ['Sign-in', 'Two-step verification, and a list of devices you can sign out.'],
];

function Details() {
  return (
    <section className="lp-wrap lp-details" aria-labelledby="details-title">
      <h2 id="details-title">Also in every workspace</h2>
      <dl>
        {DETAILS.map(([term, text]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
