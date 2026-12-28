/** Content for the landing page demos. It mirrors the seeded Acme sample workspace; nobody here is real. */

export const APPROVAL_LIMIT = 50_000;

interface Reader {
  role: string;
  file: string;
  level: 'Confidential' | 'Internal';
  passage: string;
  note: string;
}

const PAYROLL = {
  file: 'hr-salary-records.txt',
  level: 'Confidential',
  passage: 'Employee: Ayesha Raza\nDesignation: HR Business Partner\nMonthly salary: PKR 950,000',
} as const;

const HANDBOOK = {
  file: 'company-handbook.md',
  level: 'Internal',
  passage: 'Key contacts\nHR Business Partner: Ayesha Raza\nayesha.raza@acme.test',
} as const;

export const READERS: Reader[] = [
  { role: 'HR manager', ...PAYROLL, note: 'HR has been given the payroll folder and is cleared for confidential files.' },
  { role: 'Owner', ...PAYROLL, note: 'The owner can open every folder in the workspace.' },
  { role: 'Administrator', ...HANDBOOK, note: 'The administrator gets the contact list. Nobody has opened the payroll folder to them.' },
  { role: 'Employee', ...HANDBOOK, note: 'An employee gets the contact list, and nothing that hints at a payroll file.' },
];

export interface LogRecord {
  who: string;
  action: string;
}

export const LOG: LogRecord[] = [
  { who: 'Owner', action: 'Uploaded travel-policy.md' },
  { who: 'Employee', action: 'Requested a trip costing PKR 90,000' },
  { who: 'Administrator', action: 'Approved a trip costing PKR 90,000' },
  { who: 'Travel agent', action: 'Answered from travel-policy.md' },
  { who: 'Owner', action: 'Exported the audit log' },
];

/** hash(n) = HMAC-SHA256(key, record(n) + hash(n-1)), the construction the API's audit log uses. */
export async function chainHashes(records: readonly LogRecord[]): Promise<string[]> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode('landing-page-demo'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const hashes: string[] = [];
  for (const record of records) {
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(JSON.stringify(record) + (hashes.at(-1) ?? '')));
    hashes.push(Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join(''));
  }
  return hashes;
}
