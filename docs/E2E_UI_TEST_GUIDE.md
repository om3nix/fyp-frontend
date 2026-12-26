# AgentVault — End-to-End UI Test Guide

A click-by-click script that tests the whole product against the FYP proposal
(`Updated_FYP_Proposal_Distributed_AI_Agents (2).docx`, modules 6.1–6.16). Every label below
was taken from the source code (October 2026, commit `28473ce`).

**How to use it**

- Run the sections **in order**. Each one uses what the previous ones created.
- Tick each box as you go. If a step fails, note it and keep going.
- A full run takes about **3 hours**. The presentation script at the end takes about 20 minutes.
- Buttons, tabs and menu items are in **bold**, field names are in "quotes", and what you type is in `code`.
- **A/B/C/D** are the four browser windows set up in §0.4.
- Use invented data only. The backend writes to the team's shared cloud database (Supabase, R2, Qdrant), so everything you create is real and stays there.

Before you start: `npm run build`, `npm run lint` and `npm test` already pass (390 tests).

---

## 0. Setup (30 min)

### 0.1 Backend settings (ask the backend owner first)

Edit `D:\fyp_backend_nest\.env`, then restart the backend:

| Setting | Value | Why |
|---|---|---|
| `TOOL_HTTP_ALLOWED_HOSTS` | `postman-echo.com,httpbin.org` | It is empty now, so creating any HTTP tool is refused (§12.3) |
| `THROTTLE_AUTH_LIMIT` | `100` | The default allows only 10 sign-ins per 15 minutes, which you will exceed |
| `AGENT_CIRCUIT_MAX_TOKENS` *(optional, only for §15.3)* | `1500` | Lets you trip an agent circuit breaker on purpose. Remove it afterwards |

### 0.2 Start everything (three PowerShell terminals)

```powershell
# 1. AI service: embeddings, reranking and PII detection
cd D:\fyp_backend_nest\ai-service
.venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# 2. Backend API (it also runs the queue workers)
cd D:\fyp_backend_nest
npm run start:dev

# 3. Frontend
cd D:\fyp-frontend
npm run dev
```

Open **http://localhost:5173**. Use `localhost`, never `127.0.0.1`: CORS and the session cookie only allow `localhost`.

### 0.3 Health check

- [ ] **0.3.1** Open `http://localhost:5173/status`. **Expect:** all three cards say **Passing**.
- [ ] **0.3.2** Open `http://localhost:3000/health`. **Expect:** `ai_service` and `pii_detector` are `up`, `realtime.eventBus` is `"subscribed"`, and `workflow_engine.workersEnabled` is `true`.
  - If `ai_service` is down, uploads, search and masking fail. Start terminal 1 and wait about 15 s for the models to load.

### 0.4 Four browser windows (one signed-in person each)

Each window needs its own cookie store. Two tabs in the same window share one session.

| Window | Browser | Person | Email | Role |
|---|---|---|---|---|
| **A** | Chrome (normal) | Ali Owner | `ali.owner@acme.test` | Owner |
| **B** | Chrome Incognito | Sara Admin | `sara.admin@acme.test` | Administrator |
| **C** | Edge (normal) | Bilal Member | `bilal.member@acme.test` | Member |
| **D** *(optional)* | Edge InPrivate | Vera Viewer | `vera.viewer@acme.test` | Viewer; this account is erased in §20 |

- Password for every account: `Granite!Harbor42`. It needs 12+ characters, upper and lower case, a digit, must not appear in a known breach, and must not contain your name.
- If an email address "already exists", add a number (e.g. `ali.owner2@acme.test`).

### 0.5 Mailbox

The backend sends every email to **Ethereal**, a fake inbox; nothing is really delivered.

1. Open https://ethereal.email/login.
2. Sign in with `SMTP_USER` and `SMTP_PASS` from the backend `.env`.
3. Open **Messages**. Verification, password-reset and invitation links arrive here for **any** address.

### 0.6 Test files

They are ready in **`D:v-test-files`** (real PDF and DOCX files, already checked with the AI service's own parsers):

| File | Upload to | What it tests |
|---|---|---|
| `01-company-handbook.pdf` | Company Handbook, Internal | Normal ingestion and RAG (leave, hours, expenses) |
| `02-hr-policy.docx` | HR Policies (restricted), Internal | Invented personal data for redaction; access control |
| `03-salary-bands.txt` | Company Handbook, **Confidential** | Clearance: a Member must not see it |
| `04-it-security-policy.md` | Company Handbook, Internal | The fourth accepted type |
| `bad-1-empty.txt`, `bad-2-fake.pdf`, `bad-3-program.exe` | anywhere | Must be refused |
| `00-what-to-type.txt` | — | Every name, question and input to copy and paste |

---

## 1. Sign up and email verification — module 6.1 (10 min)

- [ ] **1.1** **A** · go to `localhost:5173`. **Expect:** redirect to sign-in, with the tabs **Sign in** | **Create account**.
- [ ] **1.2** **A** · **Create account**. Type password `password12345`. **Expect:** the rules list under "Password" marks rules as failed (e.g. "An uppercase letter"), and **Create account** shows "This password does not meet every rule below."
- [ ] **1.3** **A** · fill in the form:
  - "First name" `Ali`, "Last name" `Owner`, "Work email" `ali.owner@acme.test`
  - "Password" and "Confirm password" `Granite!Harbor42`

  Click **Create account**. **Expect:** toast "Account created", then the page "Create your first workspace".
- [ ] **1.4** **A** · notice the yellow banner "Please verify your email address…".
- [ ] **1.5** **Ethereal** · open the verification email and paste its link into **A**. **Expect:**
  - "Your email is verified" with a **Continue to AgentVault** button.
  - The address bar loses `?token=`.
  - The banner is gone.
- [ ] **1.6** **A** · open the same link again. **Expect:** "This link has already been used".

## 2. Workspaces and tenancy — module 6.2 (10 min)

- [ ] **2.1** **A** · fill in the workspace form:
  - "Workspace name" `Acme Test`. "URL" fills itself as `acme-test`.
  - "Description" `FYP end-to-end test`.

  Click **Create workspace**. **Expect:** toast "Workspace created", then the dashboard "Welcome, Ali."
- [ ] **2.2** **A** · the dashboard shows a "Getting started" checklist and, under "Your access", every permission granted.
- [ ] **2.3** **A** · the sidebar shows:
  - **Chat**, **Runs**, **Approvals**
  - BUILD: **AI agents**, **Playground**, **Tools**, **Workflows**, **Documents**
  - GOVERN: **Command Centre**, **Supervision**, **Usage**, **Governance**, **Audit logs**, **Team**, **Settings**
- [ ] **2.4** **A** · open the workspace switcher (top of the sidebar) → **Create workspace** → name it `Beta Test`. In "URL", try `admin` first. **Expect:** "That URL is reserved." Change the URL to `beta-test` → **Create workspace**.
- [ ] **2.5** **A** · open the switcher → choose **Acme Test**. **Expect:** that workspace's dashboard. (§19 uses Beta Test for the isolation test.)

## 3. Account security: MFA, password, devices — module 6.1 (15 min)

- [ ] **3.1** **A** · avatar (top right) → **Account settings** → Profile → change "Display name" → **Save changes**. **Expect:** toast "Profile saved", and the name in the top bar changes.
- [ ] **3.2** **A** · **Security**. In the two-step verification card, set up MFA:
  1. **Enable** → enter your password → **Continue**.
  2. Scan the QR code with Google or Microsoft Authenticator.
  3. Type the 6-digit code; it submits by itself.
  4. Click **Download .txt** to save the recovery codes.
  5. Tick "I've saved my recovery codes" → **Done**.

  **Expect:** the badge **On** and "Recovery codes: 10 codes left".
- [ ] **3.3** **A** · avatar → **Sign out**. Sign in with your email and password → **Sign in to workspace**. **Expect:** the "Two-step verification" step. Type a **wrong** code: "That code is not valid." Then type the right code. **Expect:** you are back in Acme Test.
- [ ] **3.4** **A** · sign out and sign in again. At the code step, click **Use a recovery code instead** → paste one code from the .txt file. **Expect:** you are signed in. Account → Security now shows 9 codes left.
- [ ] **3.5** **A** · Security → **Change password**. Enter the current password and a new one (e.g. `Granite!Harbor43`; **write it down**). **Expect:** toast "Password changed".
- [ ] **3.6** *(optional)* sign in as Ali in another browser (e.g. Firefox). **A** · Security → "Devices" lists two devices. Click **Sign out** on the other device → **Sign out device**. **Expect:** toast "Device signed out".
- [ ] **3.7** **A** · avatar → **Service status**. **Expect:** the `/status` page. Click **Run checks again**.

## 4. Team, invitations and RBAC — modules 6.2 and 6.3 (25 min)

- [ ] **4.1** **A** · **Team** → **Invite people** → "Email address" `sara.admin@acme.test`, "Role" **Administrator** → **Send invitation**. **Expect:** toast "Invitation created for sara.admin@acme.test".
- [ ] **4.2** **A** · invite `bilal.member@acme.test` as **Member**. *(Optional:* also `vera.viewer@acme.test` as **Viewer**.)
- [ ] **4.3** **A** · Team → **Invitations**. **Expect:** the rows show **Pending**. On Bilal's row, click ⋯ → **Resend**. **Expect:** toast "New link for…". Only the newest email works from now on.
- [ ] **4.4** **B** · open Sara's invitation link from Ethereal. **Expect:** a card headed "WORKSPACE INVITATION" with "Ali invited you to join Acme Test as Administrator".
  1. Click **Create account**.
  2. Sign up with **the invited email**. You return to the invitation page.
  3. Click **Accept invitation**.

  **Expect:** toast "Welcome to Acme Test — You joined as Administrator".
- [ ] **4.5** **B** · open the verification email for Sara in Ethereal and click its link. (§12.2 sends email only to verified members.)
- [ ] **4.6** **C** · repeat 4.4 and 4.5 for Bilal (Member). *(Optional: D for Vera.)*
- [ ] **4.7** **C** · compare the sidebar with A's. **Expect:** there is **no** Approvals, Supervision or Audit logs; Team has no **Invite people** button. Type `/w/acme-test/audit` in the address bar. **Expect:** "You don't have access to this section".
- [ ] **4.8** **A** · Team → **Members**. **Expect:** three or four rows. Type `bil` in the search box, then pick **Member** in the role dropdown; the list filters. Click **Clear filters**.
- [ ] **4.9** **A** · Team → **Roles**. **Expect:** the built-in roles Owner 100, Administrator 80, Member 50 ("Default for invitations"), Viewer 20.
- [ ] **4.10** **A** · create a custom role:
  1. On the Member row, click ⋯ → **Duplicate as custom role**.
  2. "Name" `HR Manager`, "Priority" `60`.
  3. In "Filter permissions" type `clearance` and tick `clearance:confidential`.
  4. Type `approve` and tick `workflow:approve`.
  5. Click **Create role**.

  **Expect:** toast "Created the HR Manager role".
- [ ] **4.11** **B** (Admin) · Team → Roles → **New role**. **Expect:** permissions Sara doesn't hold (e.g. `pii:reveal`, `workspace:delete`, `clearance:restricted`) are locked, with the tooltip "You don't hold this permission, so you can't grant it." This is the anti-escalation rule. Leave the page.
- [ ] **4.12** **A** · Members → click Bilal → in the drawer, **Suspend…** → **Suspend member**. **Expect:** toast "Bilal Member is suspended". In **C**, reload. **Expect:** "Your access to this workspace is suspended".
- [ ] **4.13** **A** · Bilal's drawer → **Reactivate**. In **C**, click **Check again**. **Expect:** Bilal is back in.

## 5. Workspace settings: security, networks, API keys — modules 6.1 and 6.3 (15 min)

- [ ] **5.1** **A** · **Settings** → **General** → change "Description" → **Save changes**. **Expect:** toast "Workspace saved".
- [ ] **5.2** **A** · Settings → **Security** → turn on "Require two-step verification" → **Require it**.
  - This only works because Ali signed in with a code in §3.
  - **Expect:** **B** and **C** reload to "Two-step verification required".
  - Then switch it off again → **Make it optional**, and click **Check again** in B and C. **Do not leave it on.**
- [ ] **5.3** **A** · Settings → **Networks** → "Address or range" `203.0.113.0/24`, "Label" `Head office` → **Add rule**. **Expect:** toast "Added to the allowlist".
- [ ] **5.4** **A** · turn on **Enforcement**. **Expect:** the warning "This would lock you out", because your own IP isn't covered. That is the lock-out protection. **Do not add your IP or turn enforcement on.** Delete the rule with the trash icon → **Remove rule**.
- [ ] **5.5** **A** · Settings → **API keys** → **Create key**:
  1. "Name" `Ingestion bot`.
  2. Under "Scopes", tick `knowledgebase:read` and `document:read`.
  3. "Expires" **30 days** → **Review** → **Create key**.

  **Expect:** "Save your new API key" shows the secret **once**. Click **Copy key**, tick "I have saved this key" → **Done**.
- [ ] **5.6** **A** · on that row, click the ban icon (**Revoke**) → **Revoke key**. **Expect:** toast "Revoked Ingestion bot", and the status changes to **Revoked**.

## 6. Privacy and the PII redaction engine — module 6.12, the research component (10 min)

- [ ] **6.1** **A** · Settings → **Privacy**. **Expect:** "Personal-data redaction **On**" and "Name detection: AI service · configured".
- [ ] **6.2** **A** · under "Test the policy", click **Try a sample** → **HR record** → **Show what a model receives**. **Expect:** a "SENT TO THE MODEL" box with chips such as `[PERSON_1]`, `[EMAIL_ADDRESS_1]`, `[PHONE_NUMBER_1]` and `[SALARY_1]`, and a "Detections" table with score and detector.
- [ ] **6.3** **A** · paste the "PRIVACY TEST TEXT" from `00-what-to-type.txt` → **Show what a model receives**. **Expect:** the types `PK_CNIC` and `CREDIT_CARD` are detected as well.
- [ ] **6.4** **A** (Owner only) · **Show with real values…** → **Reveal values**. **Expect:** the real values appear and hide again after about 60 s. The reveal is audited as CRITICAL (checked in §16).
- [ ] **6.5** **A** · in "Terms" → "Always mask", type `Falcon` and press Enter. Use **one word only**: spaces split a term in two. Click **Review and save** → **Save policy**. **Expect:** toast "Policy saved · version 1".
  - Test the text `Project Falcon launches soon`. **Expect:** `[CUSTOM_1]`.

## 7. Knowledge bases, ingestion, vectors, secure RAG — modules 6.3–6.6 (30 min)

- [ ] **7.1** **A** · **Documents** → **Knowledge bases** → **New knowledge base**:
  - "Name" `Company Handbook`, Access **Workspace**, "Default classification" **Internal**.
  - Click **Create knowledge base**. **Expect:** toast "Created Company Handbook".
- [ ] **7.2** **A** · create a second base:
  - **New knowledge base** → "Name" `HR Policies`, Access **Restricted**, "Default classification" **Internal** → **Create knowledge base**.
  - **Expect:** "Only you can see it so far", then the **Access** tab opens.
  - Click **Add access** → **Roles** → **HR Manager** → **Read** → **Grant access**.
- [ ] **7.3** **A** · Documents → **Upload documents** → **Choose files** → `01-company-handbook.pdf`.
  - "Knowledge base" **Company Handbook**, "Classification" **Internal** → **Upload**.
  - **Expect:** the row goes **Queued** → **Processing** ("Reading text", then "Saving chunks", then "Indexing") → **Ready**.
  - Click the row and follow the "RAG pipeline status" panel.
- [ ] **7.4** **A** · upload `02-hr-policy.docx` into **HR Policies** (Internal), and `03-salary-bands.txt` into **Company Handbook** with Classification **Confidential**. Wait for **Ready**.
- [ ] **7.5** **A** · try the four bad uploads (module 6.4 error handling). **Expect:**

  | File | Expected result |
  |---|---|
  | `bad-1-empty.txt` | "The file is empty." (blocked before sending) |
  | `bad-2-fake.pdf` | "The file is damaged or isn't what its extension says…" |
  | `bad-3-program.exe` | ".exe files aren't accepted. Use PDF, Word (.docx), text or Markdown." |
  | `01-company-handbook.pdf` again | "Already in this knowledge base as …" with an **Open it** button |
- [ ] **7.6** **A** · open `hr-policy` (click its title) → tab **Chunks**. **Expect:** "N chunks of version 1", with the raw text (unmasked by design).
- [ ] **7.7** **A** · tab **Redaction** ("What an AI model receives"). **Expect:** `[PERSON_1]`, `[EMAIL_ADDRESS_1]`, `[PK_CNIC_1]` and `[CREDIT_CARD_1]` chips. Click **Show real values…** → **Reveal values**, then **Hide values**.
- [ ] **7.8** **A** · Documents → **Search** → "Question" `How many days of annual leave do new employees get?` → **Search**. **Expect:**
  - Passages from 01-company-handbook.pdf with a score bar, "Chunk #n" and the knowledge base name.
  - Clicking the "N ms" footer shows "Where the time went" (embedding, vector + keyword search, rerank).
- [ ] **7.9** **A** · in the Documents toolbar, switch **Titles** → **Ask**, ask the same question and press **Ask**. **Expect:** the same passages, plus an **Open in Search** button.
- [ ] **7.10** **C** (Member) · **Documents**. **Expect:**
  - `01-company-handbook.pdf` is visible.
  - `salary-bands` (Confidential) and the whole "HR Policies" base are **invisible**.
  - Searching `maternity leave` returns nothing from HR Policies.

  This proves RBAC is enforced inside the vector search.
- [ ] **7.11** **C** · paste the URL of the hr-policy document (copy it from A). **Expect:** "This document doesn't exist or you don't have access to it".
- [ ] **7.12** **A** · Team → Bilal → **Roles** → **Change** → tick **HR Manager** (keep Member) → **Save roles**. **Expect:** toast "…roles were replaced".
  - **C** · reload Documents. **Expect:** HR Policies and salary-bands now appear.
  - **A** · remove HR Manager from Bilal again (**Change** → untick → **Save roles**).
- [ ] **7.13** **A** · open `handbook` → **Reclassify** → **Confidential** → **Reclassify**. **Expect:** toast "Reclassified as Confidential". **C** reloads: the document is gone. Reclassify it back to **Internal**.
- [ ] **7.14** **A** · on the handbook drawer, click **Reindex**. **Expect:** toast "Reindexing…", then **Ready** again. Click **Download original**. **Expect:** the file downloads.

## 8. Models, LLM gateway and playground — module 6.7 (10 min)

- [ ] **8.1** **A** · Settings → **Models**. **Expect:** "Model catalogue" lists the configured model as **Allowed** and **Default**.
- [ ] **8.2** **A** · **Playground** → **Try an example** → send. **Expect:**
  - Staged progress, then a streamed answer.
  - Under the reply, **Details** shows "N details masked" and "N placeholders put back into the answer".
  - The model never saw the real names, but you do (unmasking, 6.12).
- [ ] **8.3** **A** · turn off "Stream the answer" and ask again. **Expect:** the whole answer arrives at once. Change "Temperature" to `0.2` (parameter tuning).
- [ ] **8.4** **A** · ask `Write a 600-word essay about leave policies` → click the square **Stop** button mid-answer. **Expect:** "Stopped: partial answer."

## 9. Agent builder and persona engine — modules 6.8 and 6.10 (20 min)

- [ ] **9.1** **A** · **AI agents** → **New agent**. Fill in the sections:
  - **Identity:** "Name" `HR Helpdesk`.
  - **Persona:** "Role" `HR policy assistant`, "Tone" **Friendly**, "Greeting" `Hi! Ask me about leave and HR policies.`
  - **Instructions:** `Answer only from the provided documents. If the answer is not there, say you don't know. Keep answers short.`
  - **Knowledge:** "Retrieval" on; tick **Company Handbook** and **HR Policies**.
  - **Model:** "Workspace default", "Temperature" `0.2`.
  - **Memory:** "Messages remembered" `10`.
  - **Answers:** **Strict**; "Cite sources" ticked.
  - **Access:** **Everyone who can use agents**.
  - **Tools:** tick **Calculator** and **Current date and time**; "Maximum tool rounds per answer" `2`.

  Click **Create agent**. **Expect:** toast "HR Helpdesk created — A private draft at version 1…".
- [ ] **9.2** **C** · AI agents. **Expect:** HR Helpdesk is **not** listed, because drafts are private.
- [ ] **9.3** **A** · tab **Prompt preview** → "Question" `How many leave days do I get? I am Ayesha Raza, ayesha.raza@acme.test` → **Build the prompt**. **Expect:**
  - Messages labelled "System prompt" (persona + instructions) and "This question, with its retrieved context".
  - Masked chips `PERSON_1` and `EMAIL_ADDRESS_1`.
  - A "Masking" card and a "Context budget" bar.
- [ ] **9.4** **A** · **Publish** → **Publish**. **Expect:** toast "Agent published". **C** reloads: the card appears with **Published** and a **Chat** button.
- [ ] **9.5** **A** · tab **Configure** → change "Temperature" to `0.3`. **Expect:** the save bar reads "Saving will create version 2". Add a change note → **Save changes**. **Expect:** toast "Saved as version 2" (no downtime: 6.8).
- [ ] **9.6** **A** · tab **Versions** → click **v1** → **Compare**. **Expect:** a diff table. Click **Restore** → **Restore as v3**. **Expect:** toast "Restored as version 3".

## 10. Chat: RAG, memory, tools, PII — modules 6.6, 6.10, 6.11, 6.12 (20 min)

Space your questions about 10 s apart. The hosted model allows about 8,000 tokens a minute, one request at a time.

- [ ] **10.1** **C** · **Chat** → **New chat** → choose **HR Helpdesk** → type `How many days of annual leave do new employees get?` → Enter. **Expect:**
  - The stages "Searching knowledge…" → "Protecting personal data…" → "Waiting for the model…" → "Writing…".
  - A streamed answer ("20 days") with a superscript citation and **Sources** cards.
- [ ] **10.2** **C** · click a source card. **Expect:** the cited document opens.
- [ ] **10.3** **C** · `How many of those can I carry over?` **Expect:** "5 days". The agent remembered the earlier message (memory, 6.10).
- [ ] **10.4** **C** · `What is 1234 * 5678?` **Expect:** a tool chip "calculator · N ms · ok" and the answer `7006652` (ReAct tool use, 6.11). Then ask `What is today's date?` **Expect:** a "current_datetime" chip.
- [ ] **10.5** **C** · `How long is maternity leave?` **Expect:** "I don't know". Bilal can't read HR Policies, so the agent can't either: retrieval runs as the user (6.3 and 6.6).
- [ ] **10.6** **C** · `Write a short note to Ayesha Raza (ayesha.raza@acme.test) about her leave.` **Expect:** the footer shows "N details masked". The answer shows the real name; it was put back after the model replied.
- [ ] **10.7** **C** · `Explain the full leave policy in 500 words`, then click the square **Stop** button. **Expect:** "Stopped: partial answer."
- [ ] **10.8** **C** · reload the page. **Expect:** the whole conversation is still there (persistent history).
- [ ] **10.9** **C** · in the conversation's ⋯ menu:
  - **Rename** → `Leave questions` → **Save**.
  - **Archive**. **Expect:** "This conversation is archived. Unarchive it to continue."
  - **Unarchive**.

## 11. Supervision and usage — modules 6.12, 6.14 and 6.15 (10 min)

- [ ] **11.1** **B** (Admin) · **Supervision**. **Expect:** Bilal's "Leave questions" row and the callout "Viewing is audited". Open it. **Expect:**
  - "Read-only. Personal data is masked…"
  - `PERSON_1` chips.
  - **No** "Reveal" button, because Admin has no `pii:reveal`.
- [ ] **11.2** **A** (Owner) · Supervision → the same conversation → **Reveal personal data** → **Reveal**. **Expect:** the real values, with "Personal data revealed"; then click **Mask again**.
- [ ] **11.3** **A** · **Usage**. **Expect:**
  - Tiles: "Model calls", "Tokens", "Answer time (median)", "Time to first token (median)".
  - The "Outcomes" bar and a "Personal-data masking" timing.
  - The tables "By model" and "By agent" (including a "Direct chat" row).

## 12. Tool execution engine — module 6.11 (20 min)

- [ ] **12.1** **A** · **Tools**. **Expect:** the built-ins **Calculator**, **Current date and time**, **Knowledge search** and **Send email to a member**. Switch the filter between **All tools**, **Built-in** and **HTTP integrations**.
- [ ] **12.2** **A** · test two built-ins:
  - Calculator → "Test console" → "expression" `17*2+1` → **Run test**. **Expect:** **Succeeded**, `35`.
  - **Send email to a member** → "to" `bilal.member@acme.test`, plus a subject and body → **Send real email**. **Expect:** **Succeeded**. Window **C** shows the toast "Agent email sent", and the email appears in Ethereal. An unverified address is **Denied**.
- [ ] **12.3** **A** · Tools → **New HTTP tool** (needs §0.1). Fill in:
  - "Tool name" `echo_lookup`, "Display name" `Echo lookup`, "Description" `Echoes a query back for testing.`
  - "Method" **GET**, "URL" `https://postman-echo.com/get`
  - Under "Query parameters", click **Add row** → key `q`, value `{{q}}`
  - "Response path" `/args`
  - "Parameters (JSON Schema)":
    ```json
    {"type":"object","properties":{"q":{"type":"string","minLength":1,"maxLength":200}},"required":["q"],"additionalProperties":false}
    ```
  - Leave "Auth type" **None**, and leave the data boundaries at their defaults (PUBLIC, deny personal data).

  Click **Create tool**. **Expect:** toast "HTTP tool created".
  - If the allowlist is not set you get "… is not on the platform egress allowlist". That refusal is itself the egress control at work.
- [ ] **12.4** **A** · test the HTTP tool twice:
  - "q" `hello` → **Run test**. **Expect:** **Succeeded**, `{"q":"hello"}`.
  - "q" `Contact imran.siddiqui@acme.test` → **Run test**. **Expect:** **Denied** `TOOL_PII_BLOCKED`. Personal data was stopped before leaving the platform.
- [ ] **12.5** **A** · **Edit** → tick **Require approval** → **Save changes**. **Expect:** toast "Tool updated" and "v2". (§13 puts this tool behind an approval.)
- [ ] **12.6** **A** · Tools → **Execution ledger**. **Expect:** **SUCCEEDED** and **DENIED** rows with codes. **View metadata** shows a digest, never the arguments.

## 13. Workflow canvas — modules 6.13 and 6.9 (30 min)

How the canvas works:
- **Add a step:** click it in the "Add a step" palette. There is no drag from the palette.
- **Arrange:** drag the nodes around.
- **Connect:** drag from the coloured dot on the right of a node (`out`, `approved`, `error`…) to the left dot of the next node.
- **Configure:** click a node to edit it in the right panel. Use **Insert a data reference** to add `{{…}}` values instead of typing node IDs.

### Workflow 1: "Leave answer with sign-off"

Trigger → Knowledge source → Agent → Approval → Tool → Output

- [ ] **13.1** **A** · **Workflows** → **New workflow** → "Name" `Leave answer with sign-off` → **Create workflow**. **Expect:** toast "Workflow created", and a canvas with **Trigger** → **Output**.
- [ ] **13.2** **A** · click the Trigger→Output line → **Remove connection**. In the palette click **Knowledge source**, **Agent**, **Approval** and **Tool**. Drag them into a left-to-right row.
- [ ] **13.3** **A** · connect: Trigger `out` → Knowledge source → Agent `out` → Approval. Approval `approved` → Tool `out` → Output. **Expect:**
  - The validation bar shows "N problems to resolve" and the unconfigured nodes have red borders.
  - Clicking an issue zooms to its node.
- [ ] **13.4** **A** · configure each node:
  - **Knowledge source:** "Query": insert `{{input.input}}`; tick **Company Handbook** under "Knowledge bases"; "Top K" `3`.
  - **Agent:** "Agent" **HR Helpdesk**; "Prompt" `Answer this employee question in two sentences: ` + insert `{{input.input}}`.
  - **Approval:** "Message" `Please approve this answer: ` + insert the Agent's `{{nodes.….output}}`; leave "Timeout Ms" and "On Timeout" at their defaults.
  - **Tool:** "Tool" **Echo lookup**, "arguments" `{"q": "approved"}`. If HTTP tools are off, use **Calculator** with `{"expression": "20 - 5"}`.
  - **Output:** "Value": insert the Agent's `{{nodes.….output}}`.
- [ ] **13.5** **A** · **Expect:** "Graph is valid", with "Worst case: N / platform limit steps".
- [ ] **13.6** **A** · try the validator:
  - Add a second **Output** with no connection. **Expect:** an `UNREACHABLE` error. Remove it with **Remove step**.
  - Remove the Trigger→Knowledge source line. **Expect:** an error appears. Reconnect it.
- [ ] **13.7** **A** · **Save draft** → "Change note" `First version` → **Save version**. **Expect:** toast "Saved version N".
  - **Panning or zooming counts as an unsaved change.** If the header says "Unsaved changes", click **Save draft** again before Run or Publish.
- [ ] **13.8** **A** · **Publish vN**. **Expect:** toast "Version N is published" and the badge **Published**.
- [ ] **13.9** **A** · **Versions**. **Expect:** the history shows **Current**, **Published** and **Valid** badges.

### Workflow 2: "Leave days calculator" (branching and failure)

Trigger → Tool → Condition → two Outputs

- [ ] **13.10** **A** · create the workflow, remove the default line, and add a **Tool**, a **Condition** and a second **Output**. Configure:
  - **Tool:** **Calculator**, "arguments" `{"expression": "{{input.input}}"}`.
  - **Condition:** "Rule / handle ID" `many`; "Value to check": insert the Tool's `{{nodes.….output}}`; "Operator" **gt**; "Compare with" `15`.
  - Connect Condition `many` → Output 1, with "Value" `More than 15 days`.
  - Connect Condition `else` → Output 2, with "Value" `15 days or fewer`.

  Then **Save draft** → **Publish**.

## 14. Runs, live updates, approvals, dead letters — modules 6.9 and 6.16 (30 min)

- [ ] **14.1** **C** (Member) · **Workflows** → open **Leave answer with sign-off**. **Expect:** "Read-only canvas…".
  - Click **Run** → "input" `How many days of annual leave do new employees get?` → **Start run**.
  - **Expect:** the run page with the badge **Live updates**. The nodes turn green one by one, and the Approval node turns amber: "Waiting for approval".
- [ ] **14.2** **B** (Admin) · **Approvals**. **Expect:** a card with the message, which arrived live (it refreshes on events). Click **Approve** → comment `OK` → **Approve step**.
- [ ] **14.3** **C** · **Expect:**
  - Without a reload, the Tool and Output nodes turn green and the run is **completed**.
  - **Steps** lists each step; click one to see its duration, tokens and outcome.
  - **Input & output** shows **VISIBLE**, because it is Bilal's own run.
- [ ] **14.4** **C** · run it again with "input" `Ayesha Raza (ayesha.raza@acme.test) asks how many leave days she has.` **B** approves it.
- [ ] **14.5** **B** · **Runs** → select **Everyone** → open Bilal's PII run → **Input & output**. **Expect:** **MASKED** (`[PERSON_1]`), and no Reveal button.
- [ ] **14.6** **A** (Owner) · open the same run → **Reveal personal data** → confirm. **Expect:** the real values, then click **Hide personal data**. Then open the **Trace** tab. **Expect:** "Audit-derived trace · Complete".
- [ ] **14.7** **A** · run Workflow 1 as Ali. **Approvals** shows "You started this run. Someone else must decide." Self-approval is blocked.
- [ ] **14.8** **A** · open that waiting run → **Cancel run** → **Cancel run**. **Expect:** status **cancelled**.
- [ ] **14.9** **C** · run **Leave days calculator** three times:
  - input `20 - 3`: **Expect:** completed, with "More than 15 days".
  - input `10 / 2`: **Expect:** completed, with "15 days or fewer". The other branch shows as skipped.
  - input `abc`: **Expect:** the tool step fails, possibly after retries (up to about a minute), and the run is **failed**, with an error callout.
- [ ] **14.10** **A** · Runs → **Dead letters**. **Expect:** a row for the failed calculator step with its error code and attempt count. Click **Inspect & recover** → **Resume run**. **Expect:** the run restarts. It fails again because the input is still `abc`, but the resume mechanism works.
- [ ] **14.11** **A** · on a finished run, click **Delete** → **Delete run**. **Expect:** you return to the run list.

## 15. Governance: token throttling and circuit breakers — module 6.14 (15 min)

- [ ] **15.1** **A** · **Governance**. **Expect:** platform rows marked "Set by the platform": the monthly budget (2,000,000) and the per-minute rate.
- [ ] **15.2** **A** · **Create quota**:
  - "Scope" **Member** → choose Bilal.
  - "Period" **Daily budget (UTC)**, "Token limit" `100`, "Enforcement" **Hard — refuse calls above the limit**.
  - Click **Create quota**. **Expect:** toast "Quota created". Bilal already used more than 100 tokens today, so it counts as exhausted.

  **C** · ask HR Helpdesk anything. **Expect:** a "Please wait" card, "…used its model allowance…", and a **Try again in m:ss** countdown. Then **A** → **Remove** the quota → **Remove quota**.
- [ ] **15.3** *(optional; needs `AGENT_CIRCUIT_MAX_TOKENS=1500`)* **C** · ask two long questions. **Expect:**
  - The chat card "This agent is paused…", and an "An agent has been paused" toast for Ali.
  - **A** · Governance → "Agent circuit breakers" shows HR Helpdesk **Open** with a countdown. Click **Close now** → **Close circuit**.
  - Without the setting, use "Inspect an agent…" → **Inspect circuit**. **Expect:** "All agent circuits are closed". Explain the mechanism verbally.
- [ ] **15.4** **C** · Governance → **My quotas**. **Expect:** Bilal's own limits.

## 16. Secure audit logging — module 6.15 (10 min)

- [ ] **16.1** **A** · **Audit logs**. **Expect:** the cards "Records retained", "Chain head", "Warnings" and "Critical events".
- [ ] **16.2** **A** · **Verify chain**. **Expect:** "Verified N records — Integrity confirmed…" (a tamper-evident hash chain).
- [ ] **16.3** **A** · **Filters** → "Severity" **CRITICAL** → **Apply filters**. **Expect:** the reveal events from §6.4, §7.7, §11.2 and §14.6. Click one → **Show this request's trail**.
- [ ] **16.4** **A** · **Export NDJSON**. **Expect:** `audit-log.ndjson` downloads, with the toast "Audit download ready".
- [ ] **16.5** Any error card shows "Reference: xxxxxxxx". Click it to copy, then paste it into Audit → Filters → "Request ID" to find exactly what happened.

## 17. Command Centre (the proposal's main dashboard) (5 min)

- [ ] **17.1** **A** · **Command Centre**. **Expect:**
  - The cards "Tokens consumed", "Workflow runs", "Personal details protected" and "Controls needing attention".
  - Change the window (**7 days**, **24 hours**).
  - In "Activity over time", switch the metric between Tokens consumed, Workflow runs and Tool denials.
- [ ] **17.2** **A** · "Who uses what" → "Rank by" **Agents** / **Members**. Under "Security event feed", click **View trail** on a row.

## 18. Real-time engine — module 6.16 (checked along the way)

- [ ] **18.1** The badge **Live updates** appeared on Runs, Approvals and the run page (§14).
- [ ] **18.2** Steps turned green and approval cards appeared **without reloading** (§14.1–14.3).
- [ ] **18.3** The notification toasts appeared: "Agent email sent" (§12.2), the quota toast (§15.2), and "An agent has been paused" (§15.3).
- [ ] **18.4** Turn off Wi-Fi for 10 s on a run page. **Expect:** the badge changes to **REST recovery**, then back to **Live updates**.

## 19. Tenant isolation — module 6.2 (5 min)

- [ ] **19.1** **C** · open `localhost:5173/w/beta-test`. **Expect:** "Workspace unavailable"; Bilal is not a member.
- [ ] **19.2** **A** · switch to **Beta Test**. **Expect:** no documents, agents, workflows or runs from Acme Test.
- [ ] **19.3** **A** · copy the HR Helpdesk agent URL from Acme Test, then replace `acme-test` with `beta-test`. **Expect:** "This agent doesn't exist or isn't available to you".

## 20. Personal data rights, leaving and deleting (10 min, do last)

- [ ] **20.1** **C** · avatar → **Account settings** → **Privacy & data** → **Download my data**. **Expect:** a JSON file containing Bilal's conversations and runs, with the toast "Your data is downloading".
- [ ] **20.2** *(optional)* **A** · Privacy & data → **Erase my account…** → password, code and `ERASE MY ACCOUNT`. **Expect:** it is refused with "You own workspaces other people belong to". **Cancel.**
  - ⚠ Do this **only** while Acme Test still has other members. If Ali owned only solo workspaces, this would **really erase Ali**.
- [ ] **20.3** **D** (Vera, disposable) · **Erase my account…** → password and `ERASE MY ACCOUNT` → **Erase my account**. **Expect:** the `/goodbye` page. Signing in as Vera fails.
- [ ] **20.4** **A** · switch to Beta Test → Settings → **Danger zone** → **Delete…** → type `Beta Test` → **Delete workspace**. **Expect:** toast "Deleted Beta Test".

---

## Known issues: avoid these in the demo

| # | Where | What happens | What to do |
|---|---|---|---|
| 1 | Every page | Old quota, circuit and email toasts **replay on each reload**, because the live socket replays the last 24 h | A small frontend fix is possible. Until then, ignore repeated toasts |
| 2 | Workflow canvas | Panning or zooming shows "Unsaved changes" and disables **Run** and **Publish** | Click **Save draft** before Run or Publish |
| 3 | Workflow canvas | Steps are added by **clicking** in the palette, not dragging | Say "click to add, drag to arrange and connect" |
| 4 | Workflow canvas | A tool with "Require approval" placed without an Approval node passes validation but is denied at run time | Always put the Approval node before it (§13) |
| 5 | Approvals | No countdown and no success toast; the card disappears after a refresh | Expected |
| 6 | Approvals | The run's initiator can't approve their own run | Approve from another account, or tick "Allow Self Approval" |
| 7 | Settings → Privacy | Multi-word terms ("Project Falcon") split into two | Use one word |
| 8 | Settings → Networks | **Add my address** can fail on `::ffff:127.0.0.1` | Type the rule by hand. Don't turn on enforcement in the demo |
| 9 | Agent → Overview | The Tools card says "Tools are managed in a later release" (outdated text) | One-line text fix, or don't open that card |
| 10 | Create workspace | Side text "Team invitations arrive with workspace administration" (outdated) | One-line text fix |
| 11 | Dashboard | "Getting started" never reaches 100% (the workflow item is hard-coded) | Don't point at the counter |
| 12 | Search and Chunks | Text is shown **unmasked** on purpose: masking applies only to what is sent to the model | Show masking on the **Redaction** tab, Prompt preview and Supervision |
| 13 | Chat answers | Confidential documents never reach the model (`LLM_MAX_CLASSIFICATION=INTERNAL`) | By design: say "the model endpoint is cleared for Internal only" |
| 14 | Chat | The hosted model is rate limited; "Please wait" appears under fast questions | Space out questions; short waits retry by themselves |
| 15 | Agent editor | After searching tools, granted tool chips may show IDs instead of names | Don't search in the Tools section during the demo |
| 16 | `/w/…/analytics` | The breadcrumb says "Not found" | Use **Command Centre** in the sidebar |
| 17 | Repo root | A stray file named `how --name-status --format= 1b9aa9…` | Delete it before submission |

## Proposal module → where to show it

| Module | Show it at | Sections |
|---|---|---|
| 6.1 Authentication & IAM | Sign up/in, MFA, devices, API keys, rate-limit errors | 1, 3, 5 |
| 6.2 Organization workspace | Create workspace, switcher, invitations, isolation | 2, 4, 19 |
| 6.3 Strict RBAC | Roles, custom role, locked permissions, restricted KB, Member sidebar | 4, 7.10–7.12 |
| 6.4 Document ingestion | Upload dialog, pipeline status, refused files | 7.3–7.5 |
| 6.5 Vector embedding & storage | Chunks tab, "Embedding" step, Search timings | 7.6, 7.8 |
| 6.6 Secure RAG retrieval | Search, Ask, chat citations, "I don't know" for a Member | 7.8–7.10, 10.1, 10.5 |
| 6.7 Local LLM gateway | Settings → Models, Playground parameters | 8 |
| 6.8 Agent builder & persona | New agent, versions, publish | 9 |
| 6.9 Multi-agent workflow engine | Runs, retries, dead letters, resume, cancel | 14 |
| 6.10 Agent memory & context | Follow-up question, history after reload | 10.3, 10.8 |
| 6.11 Tool execution engine | Tool chips in chat, test console, ledger | 10.4, 12 |
| 6.12 PII redaction (research) | Privacy test, Redaction tab, Prompt preview, Supervision, tool PII block | 6, 7.7, 9.3, 11, 12.4 |
| 6.13 Interactive workflow canvas | React Flow editor, live validation, versions | 13 |
| 6.14 Token throttling & rate limiting | Quotas, the "Please wait" countdown, circuit breakers | 15 |
| 6.15 Secure audit logging | Audit search, verify chain, export | 16 |
| 6.16 Real-time WebSocket engine | Live badge, live run, live approvals, toasts | 18 |

Not visible in the UI: mTLS, encrypted Redis queues and database schema separation. Explain them verbally, and use §19 (isolation) and `/status` (health) as evidence.

## 20-minute presentation run

Rehearse it once with the data from the full run. **A** = Owner, **B** = Admin, **C** = Member.

1. **(2 min)** In A, sign in with MFA (3.3). Show the dashboard, the switcher, and the shorter Member sidebar in C (4.7).
2. **(2 min)** Team: members, the HR Manager role, and an Admin's locked permissions in B (4.9–4.11).
3. **(3 min)** Documents: upload 02-hr-policy.docx and watch it reach Ready, then open the Redaction tab (7.3, 7.7). Run Search (7.8). Show that C can't see HR Policies (7.10).
4. **(1 min)** Privacy: Try a sample → HR record (6.2).
5. **(4 min)** Agents: Prompt preview with masking (9.3). In C, chat: grounded answer with citations, a follow-up, the calculator, then Stop (10.1–10.7). In B, Supervision is masked; in A, reveal (11.1–11.2).
6. **(5 min)** Tools: the PII-blocked test (12.4). Workflow canvas and validation (13.3–13.5). C runs the workflow live, B approves, the run completes; show masked vs revealed content and the trace (14.1–14.6).
7. **(2 min)** Governance: the tiny quota refusal (15.2). Audit: Verify chain and Export (16.2–16.4). Command Centre (17.1).
8. **(1 min)** Download my data (20.1).
