/** Content for the landing page demos. Every organisation, person and document here is made up. */

export interface Example {
  kind: string;
  tint: string;
  workspace: string;
  agent: string;
  recent: string[];
  file: string;
  title: string;
  /** Paragraphs of the document. The one at `source` is what the answer rests on. */
  text: string[];
  source: number;
  asker: string;
  question: string;
  answer: string;
}

export const EXAMPLES: Example[] = [
  {
    kind: 'University',
    tint: '#6ea8ff',
    workspace: 'Northfield University',
    agent: 'Student helpdesk',
    recent: ['Exam dates', 'Hostel rules'],
    file: 'academic-regulations.pdf',
    title: 'Course registration and withdrawal',
    text: [
      'Students may add or drop a course without penalty until the end of week 2.',
      'A student may withdraw from a course until the end of week 10. The course stays on the transcript with grade W and doesn’t affect the GPA.',
      'After week 10, withdrawal needs the approval of the dean and a documented reason.',
    ],
    source: 1,
    asker: 'A student',
    question: 'It’s week 9. Can I still drop Calculus without hurting my GPA?',
    answer: 'Yes. You can withdraw until the end of week 10. It will show as a W on your transcript and won’t count towards your GPA.',
  },
  {
    kind: 'Hospital',
    tint: '#3fd0bd',
    workspace: 'City Hospital',
    agent: 'Ward assistant',
    recent: ['Visiting hours', 'Glove stock'],
    file: 'ward-procedures.docx',
    title: 'Storage of vaccines',
    text: [
      'Vaccines are kept between 2 and 8 °C. The ward nurse records the temperature twice a day.',
      'If the refrigerator goes above 8 °C, move the stock to the backup unit, label it “do not use” and call the pharmacy before giving any dose.',
      'The pharmacist decides whether the stock can be used and signs the incident form.',
    ],
    source: 1,
    asker: 'A nurse',
    question: 'The vaccine fridge is reading 11 degrees. What do I do?',
    answer: 'Move the vaccines to the backup unit, label them “do not use”, and call the pharmacy. Don’t give any dose until the pharmacist has decided.',
  },
  {
    kind: 'Law firm',
    tint: '#ff7f8c',
    workspace: 'Malik & Shah',
    agent: 'Contracts agent',
    recent: ['Lease renewal', 'Notice periods'],
    file: 'supply-agreement.pdf',
    title: 'Term and termination',
    text: [
      '7.1 This Agreement runs for twenty-four (24) months from the Effective Date.',
      '7.2 Either party may end this Agreement at any time by giving sixty (60) days’ written notice to the other.',
      '7.3 Sums already due on the date of termination remain payable.',
    ],
    source: 1,
    asker: 'An associate',
    question: 'Can our client get out of the supply contract early?',
    answer: 'Yes, under clause 7.2, with 60 days’ written notice. Anything already due by then still has to be paid.',
  },
  {
    kind: 'Bank',
    tint: '#6fdc97',
    workspace: 'Harbour Bank',
    agent: 'Branch operations',
    recent: ['Cheque limits', 'Form R-4'],
    file: 'branch-operations-manual.pdf',
    title: 'Dormant accounts',
    text: [
      'An account with no customer transaction for 12 months is marked dormant.',
      'To reactivate it, the account holder visits any branch with their original identity card and signs form R-4. No fee is charged.',
      'Staff must not reactivate an account by phone or email.',
    ],
    source: 1,
    asker: 'A teller',
    question: 'A customer’s account has gone dormant. How do we reopen it?',
    answer: 'They need to come to a branch with their original identity card and sign form R-4. There’s no fee, and it can’t be done by phone or email.',
  },
  {
    kind: 'Factory',
    tint: '#ffa15c',
    workspace: 'Delta Pressing',
    agent: 'Maintenance agent',
    recent: ['E12 on press 1', 'Oil change'],
    file: 'press-line-maintenance.md',
    title: 'Error codes, hydraulic press',
    text: [
      'E12: door sensor open. Close the guard and reset.',
      'E17: oil pressure low. Stop the press, lock out the power, then check the level and the filter. Replace the filter if it is dark.',
      'E21: motor over temperature. Allow 30 minutes to cool.',
    ],
    source: 1,
    asker: 'An operator',
    question: 'Press 3 stopped with E17. What’s wrong with it?',
    answer: 'E17 means low oil pressure. Lock out the power first, then check the oil level and the filter. If the filter is dark, replace it.',
  },
  {
    kind: 'Shop',
    tint: '#ff8fc7',
    workspace: 'Corner Clothing',
    agent: 'Shop floor agent',
    recent: ['Sale dates', 'Gift cards'],
    file: 'returns-policy.txt',
    title: 'Returns and exchanges',
    text: [
      'Items can be returned within 14 days with the receipt.',
      'Without a receipt, offer an exchange or store credit at today’s price. Don’t refund cash.',
      'Sale items can be exchanged for another size only.',
    ],
    source: 1,
    asker: 'A shop assistant',
    question: 'The customer has lost the receipt. Can I give the money back?',
    answer: 'No cash refund without a receipt. You can offer an exchange, or store credit at today’s price.',
  },
];

export const APPROVAL_LIMIT = 50_000;

/** A record seen three ways: [label, real value, what the model receives]. */
export const RECORD: [label: string, value: string, placeholder: string][] = [
  ['Name', 'Ayesha Raza', 'PERSON_1'],
  ['Phone', '+92 300 1234567', 'PHONE_NUMBER_1'],
  ['Email', 'ayesha.raza@acme.test', 'EMAIL_ADDRESS_1'],
  ['Identity card', '35202-1234567-8', 'PK_CNIC_1'],
];

export interface LogRecord {
  who: string;
  action: string;
}

export const LOG: LogRecord[] = [
  { who: 'Owner', action: 'Uploaded purchasing-policy.pdf' },
  { who: 'Employee', action: 'Asked to buy a laptop for PKR 90,000' },
  { who: 'Manager', action: 'Approved PKR 90,000' },
  { who: 'Purchasing agent', action: 'Emailed the decision to the employee' },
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
