export interface SyntheticSample {
  id: string;
  title: string;
  description: string;
  fileType: 'txt' | 'csv';
  filename: string;
  content: string;
}

// Synthetic test fixtures ONLY — zero real personal data.
export const SYNTHETIC_SAMPLES: SyntheticSample[] = [
  {
    id: 'support-ticket',
    title: 'Customer Support Ticket (TXT)',
    description:
      'Contains synthetic emails, Indian phone numbers, PAN, Aadhaar-format ID, Luhn-valid test card, and IP addresses.',
    fileType: 'txt',
    filename: 'synthetic_support_ticket.txt',
    content: `Ticket ID: SUP-2026-4419
Name: Aarav Sharma
Email: aarav.sharma+support@example.co.in
Phone: +91 98765 43210 (Alternate: 9876543210)
Secondary Contact: aarav.sharma+support@example.co.in
Address: Flat 402, Lotus Residency, MG Road, Bengaluru 560001
DOB: 14/08/1992
PAN: ABCDE1234F
Aadhaar: 2345 6789 0123
Bank A/C: 458901234567
IFSC: HDFC0001234
Card Charged (Test Visa): 4532-0151-1283-0366
Invalid Checksum Sample: 4532-7153-8901-2340
Client IPv4: 192.168.10.42
Client IPv6: 2001:db8:85a3::8a2e:370:7334
Notes: Mr. Aarav Sharma requested a billing receipt re-issue.`,
  },
  {
    id: 'clinical-note',
    title: 'Clinical Intake Note (TXT)',
    description:
      'Synthetic healthcare intake snippet with name, DOB, contact details, and employee/staff ID.',
    fileType: 'txt',
    filename: 'synthetic_clinical_note.txt',
    content: `Patient Name: Meera Krishnan
Date of Birth: 1988-03-22
Phone: 91234-56789
Email: meera.k@demohealth.org
Aadhaar: 3456-7890-1234
Emergency Contact: Dr. Vikram Nair
Employee ID: EMP-40921
Address: 18 Parkview Enclave, Sector 14, Gurugram 122001
Summary: Follow-up scheduled; lab portal accessed from 10.24.88.19.`,
  },
  {
    id: 'customer-csv',
    title: 'Customer Directory Export (CSV)',
    description:
      'Synthetic CSV table with quoted fields, embedded commas, and multi-row repeated values.',
    fileType: 'csv',
    filename: 'synthetic_customers.csv',
    content: `customer_id,full_name,email,phone,pan,notes
101,"Rohan Verma","rohan.verma@example.com","+91 98111 22334","BNZAA2318J","Billing city: Mumbai, MH"
102,"Ananya Iyer","ananya.iyer@corp.example.org","9822233445","CDEFA5678K","Escalated from 172.16.0.14"
103,"Rohan Verma","rohan.verma@example.com","+91 98111 22334","BNZAA2318J","Duplicate ticket, see row 101"`,
  },
  {
    id: 'app-logs',
    title: 'Application Auth Logs (TXT)',
    description:
      'Synthetic server log lines with IPv4, IPv6, user emails, and passport/employee metadata.',
    fileType: 'txt',
    filename: 'synthetic_auth_logs.txt',
    content: `[2026-11-27T09:14:11Z] INFO auth.login user=priya.nair@internal.example.net src_ip=203.0.113.45
[2026-11-27T09:15:02Z] WARN mfa.retry user=priya.nair@internal.example.net src_ip=2001:0db8:0000:0000:0000:ff00:0042:8329
[2026-11-27T09:16:30Z] INFO kyc.submit Passport: Z1234567 Emp ID: ST-99412 phone=+1-415-555-0192`,
  },
];
