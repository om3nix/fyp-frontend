# AgentVault: FYP-II Presentation Brief

A short, honest summary for the presentation. It covers what we built, where each module lives in the code, what we did **not** build from the scope document, and how to show everything in the UI.

There are two longer guides if you need detail:
- `D:\fyp\fyp_backend_nest\docs\FYP_DEFENCE_GUIDE.md`: the full viva guide, with 25 tough questions and answers.
- `docs/E2E_UI_TEST_GUIDE.md`: the full 3-hour click-by-click test.

---

## 1. The project in one minute

Companies want to use AI on their private documents (HR policies, salaries, contracts). They are afraid to, because tools like ChatGPT send that data to someone else's servers.

**AgentVault** is a web platform where a company can:
1. **Upload its documents** into a private vault. Each person sees only what their role allows.
2. **Build AI agents** ("digital employees") that answer questions from those documents.
3. **Chain agents and tools** into automated workflows on a visual canvas, with human approval steps.
4. **Hide personal data from the AI model.** Every action is recorded in a tamper-proof audit log.

**Our research component** is the **PII Redaction Engine**. Before any text reaches the AI model, it replaces personal data with placeholders: "Ayesha Raza" becomes `[PERSON_1]` and a card number becomes `[CREDIT_CARD_1]`. When the answer comes back, it puts the real values in again, so the user reads a normal answer and the model never saw the real data.

## 2. How the system fits together

```
 Browser: React app (localhost:5173)
   │ normal API calls      │ chat answer, word by word (SSE)      │ live updates (WebSocket)
   ▼
 NestJS backend (localhost:3000). Every request is checked in order:
 rate limit → logged in? → member of this workspace? → has the permission?
   ├── PostgreSQL (local, over TLS) all data, encrypted; Row-Level Security per company
   ├── Redis (local, over TLS)   background job queue, rate-limit counters, live events
   ├── Qdrant (local)            vectors for meaning-based search; one collection per company
   ├── Cloudflare R2              uploaded files, encrypted
   ├── Python AI service (:8000)  reads PDF/DOCX, cuts it into chunks, makes embeddings, finds names
   └── LLM: Qwen model on Groq    only ever receives masked text
```

| Presenter | Part | Modules |
|---|---|---|
| Ameer Abdullah | Frontend and security access | 6.1, 6.2, 6.3, 6.8, 6.13, 6.16 |
| Ahmad Hanbal | Orchestration backend | 6.9, 6.10, 6.11, 6.14, 6.15 |
| Mohammad Mehran Chaudhary | AI and data layer | 6.4, 6.5, 6.6, 6.7, 6.12 |

## 3. Difficult words, explained simply

| Word | Plain meaning |
|---|---|
| **LLM** | The AI model that writes text, like ChatGPT. We use **Qwen**, an open model, hosted on **Groq**. |
| **Token** | A piece of a word (about 4 characters). Models read, write and charge in tokens. |
| **RAG** (Retrieval-Augmented Generation) | Before the AI answers, we search *our own documents* and paste the best passages into the question. The answer comes from company documents, not the model's memory. |
| **Chunking** | Cutting a long document into small pieces (about 512 tokens) so they can be searched and fit into a prompt. |
| **Embedding / vector** | Turning a piece of text into a list of 768 numbers. Texts with similar *meaning* get similar numbers, so you can search by meaning, not exact words. |
| **Vector database (Qdrant)** | A database that quickly finds the stored vectors closest to the question: "find the passages that mean the same thing". |
| **Hybrid search + rerank** | Meaning search and keyword search are combined. A second small model then re-orders the top 32 results and keeps the best 8. |
| **PII** | Personally Identifiable Information: names, emails, phone numbers, CNIC, card numbers, salaries. |
| **Masking / unmasking** | Swapping real values for `[PERSON_1]`-style placeholders before the AI sees them, then swapping them back in the answer. |
| **NER** | Named Entity Recognition: an AI that spots people's names in text. We use **Microsoft Presidio** with the **spaCy** and **BERT** models. |
| **Egress check** | A last scan of the exact text just before it leaves for the AI. If any personal data slipped through, the request is blocked. |
| **Multi-tenant** | Many companies share one system, each in its own "workspace", and none can see another's data. |
| **Row-Level Security (RLS)** | A PostgreSQL feature: the database itself hides other companies' rows, even if our code forgets a filter. |
| **RBAC** | Role-Based Access Control: what you can do depends on your role (Owner, Admin, Member, Viewer or a custom role). |
| **Clearance** | Document levels Public < Internal < Confidential < Restricted. You only see documents at or below your level. |
| **JWT** | A signed digital pass the browser sends with each request to prove who you are. Ours expires after 15 minutes, and a secure cookie fetches a new one. |
| **Argon2id** | A deliberately slow way to scramble passwords, so a stolen password database is very hard to crack. |
| **MFA / TOTP** | The 6-digit code from Google Authenticator that changes every 30 seconds. |
| **Rate limiting** | "At most N requests per minute", to stop abuse and overload. |
| **Circuit breaker** | Like a fuse in a house. If an agent burns too many tokens or fails 5 times in a row, it is automatically paused for 5 minutes. This stops infinite loops. |
| **Message queue (Redis + BullMQ)** | A to-do list for background workers. The server drops a job in and a worker picks it up, so slow work (processing a document, a workflow step) never blocks the user. |
| **Retry with backoff** | If a step fails for a temporary reason, try again after 10 s, then a longer wait each time. |
| **Dead Letter Queue (DLQ)** | The list of jobs that still failed after all retries. An admin can inspect them and resume the run. We store only IDs and error codes, never the private data. |
| **Supervisor pattern** | A "manager" node in a workflow that decides which worker agent goes next. |
| **ReAct** | Reason + Act. The AI writes "I want to use the calculator with 1234×5678". Our server runs the tool and gives back the result, then the AI writes the final answer. |
| **SSE** | Server-Sent Events: a one-way stream from server to browser. We use it to show the chat answer word by word. |
| **WebSocket (Socket.IO)** | An always-open two-way connection. We use it to push live updates: run steps turning green, approval requests, alerts. |
| **Hash chain (audit)** | Each audit record contains a fingerprint of the previous record. If anyone edits or deletes an old record, **Verify chain** detects it. It is like a blockchain without the currency. |
| **HMAC** | A fingerprint made with a secret key. Only someone holding the key can produce or check it. |
| **AES-256-GCM** | Standard strong encryption. We use it for files, chunks, chats and workflow data. |
| **mTLS** | "Mutual TLS". In normal HTTPS only the server shows a certificate; in mTLS both sides must show one. |
| **React Flow** | A React library for drawing boxes connected by lines. It powers our workflow canvas. |

## 4. Module by module (proposal section 6)

Backend paths are inside `D:\fyp\fyp_backend_nest`. Frontend paths are inside `D:\fyp\fyp-frontend`.

### 6.1 Authentication & IAM: **Done** (mTLS is on between the backend and the AI service)
- **What:** sign up, email verification, sign in and out, forgot password, the 6-digit MFA code with recovery codes, a list of signed-in devices, API keys, a per-workspace IP allowlist, and rate limits on sign-in. Passwords use Argon2id, sessions use JWT, and 5 wrong passwords lock the account for 15 minutes.
- **Code:** backend `src/modules/auth`, `src/modules/api-keys`, `src/common/guards/rate-limit.guard.ts` · frontend `src/features/auth`, `src/features/account`, `src/features/settings` (Networks, API keys)
- **Show:** sign in and get asked for the code. Then avatar → **Security and devices**, and **Settings → Networks / API keys**.

### 6.2 Organization Workspace: **Done** (with Row-Level Security instead of separate schemas)
- **What:** each company is a workspace. You can create one, switch between them, invite people by email (the link is valid 7 days), and suspend or remove members.
- **Code:** backend `src/modules/organizations`, `src/modules/memberships`, `src/modules/invitations`, `src/common/guards/organization-context.guard.ts` · frontend `src/features/workspaces`, `src/features/invitations`, `src/features/team`
- **Show:** the workspace switcher at the top of the sidebar, and **Team → Invite people**. As a user from another company, open `/w/acme-corp`. **Expect:** "Workspace unavailable".

### 6.3 Strict RBAC: **Done**
- **What:** 4 built-in roles plus custom roles (e.g. HR Manager), built from 64 permissions. The server checks every API call. You cannot grant a permission you don't hold yourself (anti-escalation). Restricted knowledge bases and clearance levels are applied **inside** the vector search.
- **Code:** backend `src/modules/rbac`, `src/common/guards/permissions.guard.ts`, `src/modules/knowledge/domain/access.ts` · frontend `src/features/team` (Roles tab), `src/lib/rbac`, `src/lib/permissions`
- **Show:** **Team → Roles**. The employee's sidebar is shorter, and the employee cannot see "HR Policies".

### 6.4 Document Ingestion & Parsing: **Done** (no OCR for scanned PDFs)
- **What:** upload PDF, DOCX, TXT and MD files (up to 50 MB). The real file bytes are checked, so a renamed fake PDF is refused, and duplicates are detected. The file is stored encrypted. A background worker then extracts the text and cleans it: headers, footers, page numbers and junk characters are removed. The status updates live: Queued → Processing → Ready, or Failed.
- **Code:** backend `src/modules/knowledge/documents`, `src/modules/knowledge/ingestion` · Python `ai-service/app/parsing` · frontend `src/features/knowledge/upload`, `src/features/knowledge/document`
- **Show:** **Documents → Upload documents**. Also try `05-fake-pdf.pdf` (refused) and `06-scanned-blank.pdf` (Failed: needs OCR).

### 6.5 Vector Embedding & Storage: **Done**
- **What:** chunks of 512 tokens with a 64-token overlap. Each chunk starts with its section heading ("Handbook > Annual Leave"). Embeddings come from the EmbeddingGemma model (768 numbers per chunk) and are stored in Qdrant. **Qdrant holds no text**, only numbers and IDs; the text itself is encrypted in PostgreSQL.
- **Code:** Python `ai-service/app/chunking.py`, `ai-service/app/models` · backend `src/shared/vector-store/vector-store.service.ts` · frontend `src/features/knowledge/document` (Chunks tab)
- **Show:** open a document → **Chunks** tab.

### 6.6 Secure RAG Retrieval: **Done**
- **What:** a question is turned into a vector, and Qdrant finds the closest chunks. The filter "only this company, only knowledge bases you may read, only up to your clearance" is built on the server and applied **during** the search. Each hit is checked again in SQL before its text is decrypted. Passages go into the prompt as tagged sources, so answers carry citations `[S1]`.
- **Code:** backend `src/modules/knowledge/retrieval` · frontend `src/features/knowledge/search`, `src/features/chat`
- **Show:** **Documents → Search** as the owner, then the same salary question as the employee. **Expect:** the employee gets no HR passages.

### 6.7 Local LLM Gateway: **Changed** (the gateway is built, but the demo model runs on Groq, not locally)
- **What:** one gateway that can talk to **Ollama** (a local model) *or* any OpenAI-style API. It handles the prompt format, temperature, max tokens, streaming, retries, a busy limit and a timeout.
- **Code:** backend `src/modules/llm/llm-gateway.service.ts`, `src/modules/llm/providers/ollama.provider.ts`, `src/modules/llm/providers/openai-compatible.provider.ts` · frontend `src/features/models`, `src/features/playground`
- **Show:** **Settings → Models**, then **Playground** → **Try an example**. Change the temperature and ask again.

### 6.8 Agent Builder & Persona Engine: **Done**
- **What:** create, edit, publish and delete agents. Each agent has a persona (role, tone, greeting), instructions, knowledge bases, a model and settings, memory size, tools and access. The instructions are stored encrypted. Every change creates a new **version**, and you can compare or restore versions, with no restart needed.
- **Code:** backend `src/modules/agents/agents.service.ts` · frontend `src/features/agents`, `src/lib/agents`
- **Show:** **AI agents → New agent**. Then the **Prompt preview** tab, which shows exactly what the model would receive with names masked. Then **Publish**, and **Versions → Compare / Restore**.

### 6.9 Multi-Agent Workflow Engine: **Done**
- **What:** workflow steps run as background jobs on Redis (BullMQ). Each step's output becomes the next step's input. The engine supports conditions, a **Supervisor** node, approval steps, retries with backoff, timeouts, cancel, and a **Dead Letter Queue** with **Resume**. Jobs in Redis carry only IDs and a signature; the data is encrypted in PostgreSQL, and Redis runs over TLS.
- **Code:** backend `src/modules/workflows/engine`, `src/modules/workflows/domain` · frontend `src/features/runs`, `src/lib/runs`
- **Show:** run a workflow. The steps turn green live. Approve it from another account, then open **Runs → Dead letters**.

### 6.10 Agent Memory & Context: **Done**
- **What:** chats are saved (encrypted) per user and per agent. Each new question includes the last N messages (default 20, set per agent), cut to fit a token budget.
- **Code:** backend `src/modules/agents/conversations.service.ts`, `src/modules/agents/agent-runtime.service.ts` · frontend `src/features/chat`
- **Show:** ask a question, then a follow-up ("What is her email?"). Reload the page: the chat is still there.

### 6.11 Tool Execution Engine: **Done**
- **What:** built-in tools (Calculator, Current date and time, **Database query**, Knowledge search, Send email to a member) plus your own **HTTP API tools**. The AI asks for a tool using the **ReAct** loop. Before a tool runs, it must pass a 9-step check: is it granted, does the user have permission, are the arguments valid, does it need approval, does it contain personal data, and so on. HTTP tools can only call allowlisted HTTPS sites. The ledger stores a fingerprint of the arguments, never the arguments themselves.
- **Code:** backend `src/modules/agents/tool-loop.service.ts`, `src/modules/tools` · frontend `src/features/tools`, `src/lib/tools`
- **Show:** in chat, ask "What is 1234 * 5678?". **Expect:** a calculator chip. Then **Tools → Calculator → Run test**. In an HTTP tool test, pass an email address. **Expect:** **Denied** (personal data blocked). Finally open the **Execution ledger**.

### 6.12 PII Redaction Engine (research): **Done**
- **What:** detection has two layers:
  - **Exact patterns:** email, phone (+92 / 03xx), CNIC, card number (Luhn check), IBAN, salary, passwords and API keys.
  - **AI name finding:** Presidio, spaCy and BERT, combined so a name found by any one model is masked.

  Masking works like this:
  1. Every value gets a placeholder. The same value always gets the same placeholder, such as `[PERSON_1]`.
  2. The mapping lives only in memory, encrypted, for that one request.
  3. An egress check runs before the text leaves.
  4. The answer is unmasked while it streams back.
  5. If name detection is down, the request is **refused**, never sent unmasked.
  6. Only the Owner can "reveal" masked data, and each reveal is audited as CRITICAL.
- **Result:** a benchmark on 2,000 synthetic documents found 15,806 personal values with **0 leaks**, F1 = 99.79%, and about 1.4 ms of extra time per document.
- **Code:** backend `src/modules/privacy`, Python `ai-service/app/pii.py`, benchmark `docs/benchmarks/pii-redaction.md` · frontend `src/features/privacy`, `src/features/supervision`
- **Show:** **Settings → Privacy → Try a sample → Show what a model receives**. Then a document's **Redaction** tab, the agent **Prompt preview**, and **Supervision** (masked, with Reveal for the Owner only).

### 6.13 Interactive Workflow Canvas: **Done**
- **What:** a React Flow canvas with 8 node types: Trigger, Agent, Tool, Knowledge source, Condition, Supervisor, Approval and Output. Lines connect the nodes. The server checks the graph live: unconnected nodes and missing settings show as red issues. The canvas is saved as **JSON**, with versions and Publish.
- **Code:** frontend `src/features/workflows`, `src/lib/workflows` · backend `src/modules/workflows/domain` (graph validation), contract `docs/contracts/workflow-graph-v1.md`
- **Show:** **Workflows → New workflow**. Drag steps from the palette onto the canvas (or click them), connect the dots and watch "Graph is valid". Then **Save draft → Publish**.

### 6.14 Token Throttling & Rate Limiting: **Done**
- **What:**
  - Redis counts requests per minute.
  - A token "bucket" limits tokens per minute.
  - Daily and monthly token budgets can be set per workspace, member, agent or API key.
  - A circuit breaker pauses an agent that runs away.
  - When a limit is hit, the user sees "Please wait" with a countdown, and nothing is sent to the model.
- **Code:** backend `src/modules/quotas` (`governor.service.ts`, `agent-circuit.service.ts`), `src/common/guards/rate-limit.guard.ts` · frontend `src/features/governance`, `src/features/usage`
- **Show:** in **Governance → Create quota**, set a tiny daily limit for one member. That member's chat then shows "Please wait". **Remove** the quota afterwards.

### 6.15 Secure Audit Logging: **Done**
- **What:** every important action is recorded (146 action types): logins, permission denials, document access, tool runs, PII reveals and workflow steps. The records are **hash-chained**, and the database refuses to edit or delete them. You can filter, verify and export.
- **Code:** backend `src/modules/audit`, `src/common/interceptors/audit.interceptor.ts` · frontend `src/features/audit`
- **Show:** **Audit logs → Verify chain** ("Integrity confirmed"). Then **Filters → Severity CRITICAL**, and **Export NDJSON**.

### 6.16 Real-Time Notification & WebSocket Engine: **Done**
- **What:** Socket.IO pushes events: run and step progress, approval requests, tool results, and alerts (quota used up, agent paused, email sent). If the connection drops, the page falls back to normal refresh and reconnects by itself.
- **Code:** backend `src/modules/realtime` · frontend `src/features/realtime`, `src/lib/runs/realtime.ts`
- **Show:** the **Live updates** badge on a run page. Steps turn green and approval cards appear **without reloading**.

**Extra (from the proposal mockups):** the **Command Centre** dashboard (`src/features/analytics`) shows tokens used, workflow runs, personal details protected and a security event feed.

## 5. What we did NOT build, or built differently (be honest; say it before they ask)

| Proposal said | What we actually did | What to say |
|---|---|---|
| **Local LLM via Ollama** | Built an Ollama provider **and** an OpenAI-style provider. The demo uses **Groq** (cloud) running the open **Qwen** model. | "We have no GPU; local models took minutes per answer. Switching to Ollama is one setting. To stay safe, only masked text leaves, an egress check blocks leaks, and Confidential documents are **never** sent to this model (the endpoint is cleared for Internal only)." |
| **Separate database schema per company** | Shared tables + PostgreSQL **Row-Level Security** (28 policies). Qdrant **is** separated (one collection per company). | "RLS makes the database itself block other companies' rows, even if our code has a bug. Separate schemas don't protect against a forgotten filter." |
| **mTLS between backend and LLM** | mTLS is **on** between the backend and the Python AI service: without our client certificate, the connection is refused. It is **not** on for the LLM, because Groq is a cloud API. | "Groq does not accept client certificates. The gateway supports mTLS, and we switch it on with a self-hosted Ollama." |
| **SSO / SAML / LDAP** (shown in mockup 1) | Not built. Email + password + MFA + API keys. | "Not in the module list; it can be added later." |
| **LangChain** (tech-stack table) | Not used. We wrote our own RAG, ReAct loop and gateway. | "Every AI call must pass masking, quotas and audit; a library would hide that path." |
| **OCR** | Not installed. Scanned PDFs fail with a clear message. | Listed as a limitation. |
| **"100% data privacy"** | Measured 0 leaks on 15,806 synthetic values. | "No NLP model is 100%; the proposal's own limitations (section 7) say so." |
| **Encrypted messages over Redis with TLS** | Done, and stronger: Redis jobs carry only IDs, and the data is encrypted in PostgreSQL. | "Even if Redis were hacked, nothing private is in it." |

## 6. Before the demo (do this first)

Everything except the AI model (Groq) and file storage (Cloudflare R2) runs on this laptop. **You need internet for those two.**

1. Start everything with one command, about 5 minutes before the panel arrives:
   ```powershell
   D:\fyp\local-stack\start-demo.ps1
   ```
   Wait for `Health: ok`.
2. Open **http://localhost:5173**. Use `localhost`, **never** `127.0.0.1`, or live updates and sign-in break.
3. Emails (verification, invitations) appear at **http://localhost:8025**.
4. The accounts are `owner@acme.test`, `admin@acme.test`, `hr@acme.test`, `employee@acme.test` and `auditor@acme.test`. The password of each is `Demo-Workspace-2026!`.
5. Already uploaded: 01, 02 and 04 from the demo files. For steps 5 and 6 below, upload only `03-travel-policy.docx` and `05-fake-pdf.pdf` live. To stop everything: `D:\fyp\local-stack\stop-demo.ps1`.
6. Use separate windows for separate people: **Chrome** = owner, **Chrome Incognito** = employee, **Edge** = admin.
7. The demo files are in `D:\fyp\fyp_backend_nest\docs\demo-files\`.

## 7. Quick UI test (about 40 minutes; one pass covers all 16 modules)

| # | Who | Do | Expect | Module |
|---|---|---|---|---|
| 1 | Owner | Sign in (with MFA, if it is set up) | Dashboard "Acme Corporation · Owner" | 6.1 |
| 2 | Owner | **Team → Roles** | Owner 100, Admin 80, HR Manager 60, Member 50… | 6.3 |
| 3 | Admin | **Team → Roles → New role**, look for `pii:reveal` | Locked: "You don't hold this permission…" | 6.3 |
| 4 | Employee | Look at the sidebar, then open `/w/acme-corp/audit` | No Audit/Supervision/Approvals; "You don't have access to this section" | 6.3 |
| 5 | Owner | **Documents → Upload documents**: `01-company-handbook.md`, `03-travel-policy.docx`, `04-it-security-policy.pdf` → Company Handbook, Internal | Queued → Processing → **Ready** | 6.4 |
| 6 | Owner | Upload `02-hr-salary-records.txt` → HR Policies, Confidential; then try `05-fake-pdf.pdf` | Salary file Ready; the fake PDF is refused | 6.4 |
| 7 | Owner | Open the PDF → **Chunks** tab | Section headings shown; page numbers removed | 6.5 |
| 8 | Owner | Open the salary file → **Redaction** tab | `[PERSON_1]`, `[PK_CNIC_1]`, `[SALARY_1]`… | 6.12 |
| 9 | Owner | **Documents → Search** `What is the monthly salary of Ayesha Raza?` | An HR passage is found | 6.6 |
| 10 | Employee | Run the same search | **No HR passage** (RBAC inside the vector search) | 6.6, 6.3 |
| 11 | Owner | **Settings → Privacy → Try a sample → HR record → Show what a model receives** | Placeholders + a detections table | 6.12 |
| 12 | Owner | **Playground → Try an example**, then send | Streamed answer with the real names; "N details masked" | 6.7, 6.12 |
| 13 | Owner | **AI agents → New agent** (Persona, Instructions, Knowledge: Company Handbook, Tools: Calculator) → **Create agent** → **Prompt preview** → **Publish** | Masked chips in the preview; "Agent published" | 6.8 |
| 14 | Owner | **Configure** → change Temperature → **Save changes**; then **Versions → Compare** | "Saved as version 2"; a diff table | 6.8 |
| 15 | Owner | **Chat → New chat** → your agent: ask `Who is the HR business partner and how many annual leave days do I get?`, then `What is her email address?` | Answer with [S1] sources; the follow-up works (memory) | 6.6, 6.10 |
| 16 | Owner | Same chat: `What is 1234 * 5678?` | Calculator chip, answer 7006652 | 6.11 |
| 17 | Owner | **Tools → New HTTP tool** (echo tool, see the backend guide, Act 10) → test with an email address | **Denied**: personal data blocked | 6.11, 6.12 |
| 18 | Owner | **Workflows → New workflow**: drag in Knowledge source, Agent, Approval; connect them; set Output → **Save draft → Publish** | "Graph is valid"; published | 6.13 |
| 19 | Employee | Open that workflow → **Run** | Steps turn green **live**; Approval turns amber | 6.9, 6.16 |
| 20 | Admin | **Approvals → Approve** | The employee's run finishes without a reload | 6.9, 6.16 |
| 21 | Owner | Open the run → **Trace** tab; then **Runs → Dead letters** | A trace rebuilt from the audit log; the failed-steps list | 6.9, 6.15 |
| 22 | Owner | **Governance → Create quota** (Member, employee, Daily, 100 tokens, Hard); the employee chats | "Please wait" with a countdown. Then **Remove** the quota | 6.14 |
| 23 | Owner | **Supervision** → the employee's chat → **Reveal personal data** | Masked by default; reveal works for the Owner only | 6.12 |
| 24 | Owner | **Audit logs → Verify chain**, Severity CRITICAL, **Export NDJSON** | "Integrity confirmed"; the reveals are listed; a file downloads | 6.15 |
| 25 | Owner | **Command Centre** | Tokens, runs, personal details protected, security feed | dashboard |
| 26 | Employee | Open `/w/<a workspace she is not in>` | "Workspace unavailable" (tenant isolation) | 6.2 |

## 8. Things to know during the demo

- **Privacy terms:** press Enter after each term. Terms may have several words, such as "Project Falcon".
- **Networks:** do **not** turn on IP enforcement during the demo; it can lock you out on some network setups.
- **Approvals:** you cannot approve your own run (by design). Approve it as the admin.
- **Chat with HR documents:** it says "I don't know" for Confidential files. This is **by design**: the cloud model is cleared for Internal data only.
- **Chat "Please wait":** the Groq free tier allows about 8,000 tokens a minute. Leave about 10 s between questions; this is our throttling module working.

## 9. Numbers to remember

- **16 of 16 modules** built. 6.7 has the change listed in section 5.
- **Tests:**
  - backend: 774 unit tests, 110 AI-service tests, and four live verification suites against the running system;
  - frontend: 390 unit tests.
- **Data model:** 36 database tables, 28 Row-Level Security policies, 64 permissions, 146 audit action types.
- **PII engine:** 0 leaks out of 15,806 values, F1 99.79%, about 1.4 ms per document.
- **Limits:** JWT 15 min · chunks 512 tokens · embeddings 768 numbers · memory 20 messages by default · workflow limits 100 steps, 30 min, 3 retries per step.
