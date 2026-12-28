import '@fontsource-variable/archivo/wdth.css';
import './landing.css';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router';
import { LogoMark } from '@/components/brand/logo';
import { useDocumentTitle } from '@/lib/hooks';
import { APPROVAL_LIMIT, chainHashes, LOG, READERS, type LogRecord } from './landing-data';

/** The public front page. Every panel on it behaves the way the product does. */
export function LandingPage() {
  useDocumentTitle('AI agents for private company documents');
  return (
    <div className="lp">
      <a className="lp-skip" href="#main">
        Skip to content
      </a>
      <div className="lp-top">
        <header className="lp-wrap lp-header">
          <Link to="/" className="lp-brand">
            <LogoMark className="size-7" />
            AgentVault
          </Link>
          <nav aria-label="On this page">
            <a href="#access">Access</a>
            <a href="#masking">Masking</a>
            <a href="#workflows">Workflows</a>
            <a href="#audit">Audit log</a>
          </nav>
          <div className="lp-account">
            <Link to="/auth/sign-in">Sign in</Link>
            <Link to="/auth/sign-up" className="lp-button lp-button-light">
              Create account
            </Link>
          </div>
        </header>
        <div className="lp-wrap lp-hero">
          <h1>AI agents that only tell you what you’re cleared to know</h1>
          <div className="lp-hero-side">
            <p>
              AgentVault puts AI agents on top of your company’s own documents. Each answer is limited to the files the
              person asking may open, and personal details are masked before a model reads them.
            </p>
            <Link to="/auth/sign-up" className="lp-button lp-button-light lp-button-large">
              Create a workspace
            </Link>
          </div>
        </div>
      </div>

      <main id="main">
        <Access />
        <Masking />
        <Approval />
        <AuditLog />
        <Details />
      </main>

      <footer className="lp-foot">
        <div className="lp-wrap lp-close">
          <h2>Start with one folder of policies and one agent</h2>
          <Link to="/auth/sign-up" className="lp-button lp-button-light lp-button-large">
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

function Access() {
  const [reader, setReader] = useState(READERS[0]);
  return (
    <section id="access" className="lp-wrap lp-access" aria-labelledby="access-title">
      <div className="lp-sheet">
        <div className="lp-readers" role="group" aria-label="Who is searching">
          <p>Searching as</p>
          {READERS.map((item) => (
            <button key={item.role} type="button" aria-pressed={item.role === reader.role} onClick={() => setReader(item)}>
              {item.role}
            </button>
          ))}
        </div>
        <div className="lp-search">
          <p className="lp-query">What is the monthly salary of Ayesha Raza?</p>
          <article key={reader.role} className="lp-result" aria-live="polite">
            <header>
              <strong>{reader.file}</strong>
              <span className={reader.level === 'Confidential' ? 'lp-level lp-level-high' : 'lp-level'}>{reader.level}</span>
            </header>
            <pre>{reader.passage}</pre>
            <p>{reader.note}</p>
          </article>
        </div>
      </div>
      <div className="lp-access-copy">
        <h2 id="access-title">Pick a different person and the same search returns something else</h2>
        <p>
          Folders are opened to people and roles, and every file carries a classification. Both are checked inside the
          search itself, so a file you can’t open is never found, listed or counted. Running the workspace doesn’t get you
          around that: the administrator above can’t see payroll either.
        </p>
      </div>
    </section>
  );
}

const CONTACTS = [
  { title: 'HR Business Partner', values: [['Ayesha Raza', 'PERSON_1'], ['ayesha.raza@acme.test', 'EMAIL_ADDRESS_1'], ['+92 300 1234567', 'PHONE_NUMBER_1']] },
  { title: 'IT Helpdesk', values: [['Bilal Ahmed', 'PERSON_2'], ['bilal.ahmed@acme.test', 'EMAIL_ADDRESS_2']] },
  { title: 'Finance Officer', values: [['Usman Tariq', 'PERSON_3'], ['usman.tariq@acme.test', 'EMAIL_ADDRESS_3']] },
] as const;

function Masking() {
  const [active, setActive] = useState<string | null>(null);
  const page = (masked: boolean) => (
    <dl>
      {CONTACTS.map((contact) => (
        <div key={contact.title}>
          <dt>{contact.title}</dt>
          {contact.values.map(([value, token]) => (
            <dd key={token}>
              <span
                className={masked ? 'lp-token' : 'lp-value'}
                data-active={active === token || undefined}
                onPointerEnter={() => setActive(token)}
                onPointerLeave={() => setActive(null)}
              >
                {masked ? token : value}
              </span>
            </dd>
          ))}
        </div>
      ))}
    </dl>
  );
  return (
    <section id="masking" className="lp-masking" aria-labelledby="masking-title">
      <div className="lp-wrap">
        <div className="lp-lead">
          <h2 id="masking-title">The model reads a copy with the people taken out</h2>
          <p>
            Names, emails, phone numbers, ID and bank details are found on your server and swapped for placeholders. When
            the answer comes back, the real values are put in again for the person who asked.
          </p>
        </div>
        <div className="lp-pages">
          <figure>
            <figcaption>In your handbook</figcaption>
            {page(false)}
          </figure>
          <figure className="lp-page-masked">
            <figcaption>Sent to the model</figcaption>
            {page(true)}
          </figure>
        </div>
      </div>
    </section>
  );
}

type FlowState = 'direct' | 'held' | 'approved';

const OUTCOME: Record<FlowState, string> = {
  direct: 'No approval needed. The travel agent checks the policy and answers straight away.',
  held: 'Waiting for approval. Whoever sent the request can’t approve it themselves.',
  approved: 'Approved. The run picks up where it stopped, and the decision goes into the audit log.',
};

const FLOW_LABEL: Record<FlowState, string> = {
  direct: 'The request skips approval and goes to the travel agent, then the answer.',
  held: 'The request passes the condition and stops at approval.',
  approved: 'The request goes through approval to the travel agent, then the answer.',
};

const rupees = new Intl.NumberFormat('en-US');

function Approval() {
  const id = useId();
  const [cost, setCost] = useState(90_000);
  const [approved, setApproved] = useState(false);
  const state: FlowState = cost <= APPROVAL_LIMIT ? 'direct' : approved ? 'approved' : 'held';
  return (
    <section id="workflows" className="lp-wrap lp-section" aria-labelledby="workflows-title">
      <div className="lp-lead">
        <h2 id="workflows-title">A workflow can stop and wait for a person</h2>
        <p>
          Draw the process on a canvas: agents, tools, conditions and approvals. This one checks travel requests. Change the
          cost to see which way it goes.
        </p>
      </div>
      <div className="lp-cost">
        <label htmlFor={id}>Trip cost</label>
        <input
          id={id}
          type="range"
          min={10_000}
          max={150_000}
          step={5_000}
          value={cost}
          aria-valuetext={`${rupees.format(cost)} rupees`}
          onChange={(event) => {
            setCost(Number(event.target.value));
            setApproved(false);
          }}
        />
        <output htmlFor={id}>PKR {rupees.format(cost)}</output>
      </div>
      <Flow state={state} />
      <div className="lp-outcome">
        <p aria-live="polite">{OUTCOME[state]}</p>
        {state === 'held' && (
          <button type="button" className="lp-button lp-button-dark" onClick={() => setApproved(true)}>
            Approve as administrator
          </button>
        )}
      </div>
    </section>
  );
}

/** The same five steps drawn across the page, or down it on a phone. */
function Flow({ state }: { state: FlowState }) {
  return (
    <>
      <FlowDrawing
        state={state}
        className="lp-flow lp-flow-wide"
        size={[1120, 270]}
        at={{ request: [0, 160], check: [235, 160], approval: [470, 10], agent: [705, 160], answer: [940, 160] }}
        lines={{
          start: 'M180 200H235',
          up: 'M325 160V50H470',
          down: 'M650 50H795V160',
          direct: 'M415 200H705',
          end: 'M885 200H940',
        }}
      />
      <FlowDrawing
        state={state}
        className="lp-flow lp-flow-tall"
        size={[340, 560]}
        at={{ request: [0, 0], check: [0, 120], approval: [160, 240], agent: [0, 360], answer: [0, 480] }}
        lines={{
          start: 'M50 80V120',
          up: 'M180 160H250V240',
          down: 'M250 320V400H180',
          direct: 'M50 200V360',
          end: 'M50 440V480',
        }}
      />
    </>
  );
}

type Step = 'request' | 'check' | 'approval' | 'agent' | 'answer';
type Line = 'start' | 'up' | 'down' | 'direct' | 'end';

const STEP_TEXT: Record<Step, [string, string]> = {
  request: ['Request', 'An employee sends it'],
  check: ['Condition', `Over ${rupees.format(APPROVAL_LIMIT)}?`],
  approval: ['Approval', 'Someone else decides'],
  agent: ['Travel agent', 'Reads the policy'],
  answer: ['Answer', 'Cites its source'],
};

function FlowDrawing({ state, className, size, at, lines }: { state: FlowState; className: string; size: [number, number]; at: Record<Step, [number, number]>; lines: Record<Line, string> }) {
  const lineState = (line: Line) => {
    if (line === 'start') return 'on';
    if (line === 'up') return state === 'direct' ? 'off' : 'on';
    if (line === 'down') return state === 'approved' ? 'on' : 'off';
    if (line === 'direct') return state === 'direct' ? 'on' : 'off';
    return state === 'held' ? 'off' : 'on';
  };
  const stepState = (step: Step) => {
    if (step === 'request' || step === 'check') return 'on';
    if (step === 'approval') return state === 'direct' ? 'off' : state === 'held' ? 'held' : 'on';
    return state === 'held' ? 'off' : 'on';
  };
  return (
    <svg
      className={className}
      viewBox={`-1 -1 ${size[0] + 2} ${size[1] + 2}`}
      role="img"
      aria-label={FLOW_LABEL[state]}
    >
      {(Object.keys(lines) as Line[])
        .sort((a, b) => Number(lineState(a) === 'on') - Number(lineState(b) === 'on'))
        .map((line) => (
          <path key={line} d={lines[line]} data-state={lineState(line)} />
        ))}
      {(Object.keys(at) as Step[]).map((step) => (
        <g key={step} transform={`translate(${at[step].join(' ')})`} data-state={stepState(step)}>
          <rect width="180" height="80" rx="4" />
          <text x="16" y="34" className="lp-flow-name">
            {STEP_TEXT[step][0]}
          </text>
          <text x="16" y="57">{STEP_TEXT[step][1]}</text>
        </g>
      ))}
    </svg>
  );
}

const ALTERED_LOG: LogRecord[] = LOG.map((record, i) => (i === 2 ? { ...record, action: 'Approved a trip costing PKR 9,000' } : record));

function AuditLog() {
  const [altered, setAltered] = useState(false);
  const [hashes, setHashes] = useState<{ stored: string[]; now: string[] } | null>(null);
  const records = altered ? ALTERED_LOG : LOG;

  useEffect(() => {
    let current = true;
    void Promise.all([chainHashes(LOG), chainHashes(records)]).then(
      ([stored, next]) => current && setHashes({ stored, now: next }),
      () => undefined, // No Web Crypto here: the table still reads fine without its hashes.
    );
    return () => {
      current = false;
    };
  }, [records]);

  const broken = (index: number) => !!hashes && hashes.stored[index] !== hashes.now[index];
  return (
    <section id="audit" className="lp-wrap lp-section lp-audit" aria-labelledby="audit-title">
      <div className="lp-lead">
        <h2 id="audit-title">Edit one old record and the log stops adding up</h2>
        <p>
          Every action is written down, and each entry is sealed with the one before it. Quietly changing history breaks
          every seal that follows. This table does the same calculation in your browser.
        </p>
        <button type="button" className="lp-button lp-button-dark" onClick={() => setAltered(!altered)}>
          {altered ? 'Put record 3 back' : 'Alter record 3'}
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
              <tr key={record.who + i} data-broken={broken(i) || undefined}>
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
  ['Documents', 'PDF, Word, text and Markdown. Files are encrypted before they are stored, then indexed for search by keyword and by meaning.'],
  ['Answers', 'Each one links to the file it came from. If your documents don’t cover the question, the agent can be told to say so and stop.'],
  ['Roles', 'Owner, administrator, member and viewer to begin with, plus any role you define yourself.'],
  ['Tools', 'A calculator, workspace records, email to colleagues, and your own HTTP APIs on the hosts you allow.'],
  ['Spending', 'A monthly token budget and a rate limit for each workspace. An agent that overspends or keeps failing is paused for a while.'],
  ['Separation', 'Workspaces never share data. The database enforces it row by row, underneath the application.'],
  ['Sign-in', 'Two-step verification, a list of signed-in devices, and a way to sign out all of them.'],
  ['Models', 'Point it at the language model endpoint you choose. Search and masking models run on your own server.'],
];

function Details() {
  return (
    <section className="lp-wrap lp-section lp-details" aria-labelledby="details-title">
      <h2 id="details-title">What comes with a workspace</h2>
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
