import { PIICategory, RiskLevel } from '../types';

export interface CategoryMeta {
  category: PIICategory;
  label: string;
  shortLabel: string;
  pseudonymPrefix: string;
  riskLevel: RiskLevel;
  riskDescription: string;
  badgeClasses: string;
  highlightClasses: string;
  dotColor: string;
  isMandatory: boolean;
}

export const CATEGORY_METADATA: Record<PIICategory, CategoryMeta> = {
  AADHAAR: {
    category: 'AADHAAR',
    label: 'Aadhaar-Format ID',
    shortLabel: 'Aadhaar',
    pseudonymPrefix: 'AADHAAR',
    riskLevel: 'HIGH',
    riskDescription:
      '12-digit Aadhaar-format candidate. Format detection does not verify official UIDAI issuance.',
    badgeClasses: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
    highlightClasses: 'bg-rose-500/25 text-rose-100 border-b-2 border-rose-400',
    dotColor: '#fb7185',
    isMandatory: true,
  },
  CREDIT_CARD: {
    category: 'CREDIT_CARD',
    label: 'Payment Card (Luhn-Valid)',
    shortLabel: 'Card',
    pseudonymPrefix: 'CARD',
    riskLevel: 'HIGH',
    riskDescription:
      '13–19 digit candidate passing Luhn checksum. Does not prove the card is active or genuine.',
    badgeClasses: 'bg-red-500/20 text-red-200 border-red-400/50',
    highlightClasses: 'bg-red-500/25 text-red-100 border-b-2 border-red-400',
    dotColor: '#f87171',
    isMandatory: true,
  },
  PAN: {
    category: 'PAN',
    label: 'Indian PAN',
    shortLabel: 'PAN',
    pseudonymPrefix: 'PAN',
    riskLevel: 'HIGH',
    riskDescription:
      'Matches the 10-character PAN pattern (5 letters, 4 digits, 1 letter). Format match does not prove issuance.',
    badgeClasses: 'bg-orange-500/20 text-orange-200 border-orange-400/50',
    highlightClasses: 'bg-orange-500/25 text-orange-100 border-b-2 border-orange-400',
    dotColor: '#fb923c',
    isMandatory: true,
  },
  BANK_ACCOUNT: {
    category: 'BANK_ACCOUNT',
    label: 'Bank Account Candidate',
    shortLabel: 'Bank A/C',
    pseudonymPrefix: 'BANK_AC',
    riskLevel: 'HIGH',
    riskDescription: 'Contextual numeric sequence near banking keywords.',
    badgeClasses: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
    highlightClasses: 'bg-amber-500/25 text-amber-100 border-b-2 border-amber-400',
    dotColor: '#fbbf24',
    isMandatory: false,
  },
  PASSPORT: {
    category: 'PASSPORT',
    label: 'Passport Identifier',
    shortLabel: 'Passport',
    pseudonymPrefix: 'PASSPORT',
    riskLevel: 'HIGH',
    riskDescription: 'Contextual passport number format.',
    badgeClasses: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/50',
    highlightClasses: 'bg-fuchsia-500/25 text-fuchsia-100 border-b-2 border-fuchsia-400',
    dotColor: '#e879f9',
    isMandatory: false,
  },
  PHONE: {
    category: 'PHONE',
    label: 'Phone Number',
    shortLabel: 'Phone',
    pseudonymPrefix: 'PHONE',
    riskLevel: 'MEDIUM',
    riskDescription: 'Mobile or international telephone number pattern.',
    badgeClasses: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
    highlightClasses: 'bg-sky-500/25 text-sky-100 border-b-2 border-sky-400',
    dotColor: '#38bdf8',
    isMandatory: true,
  },
  EMAIL: {
    category: 'EMAIL',
    label: 'Email Address',
    shortLabel: 'Email',
    pseudonymPrefix: 'EMAIL',
    riskLevel: 'MEDIUM',
    riskDescription: 'Electronic mail address allowing direct personal contact.',
    badgeClasses: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/50',
    highlightClasses: 'bg-indigo-500/30 text-indigo-100 border-b-2 border-indigo-400',
    dotColor: '#818cf8',
    isMandatory: true,
  },
  ADDRESS: {
    category: 'ADDRESS',
    label: 'Residential Address',
    shortLabel: 'Address',
    pseudonymPrefix: 'ADDRESS',
    riskLevel: 'MEDIUM',
    riskDescription: 'Contextual street, apartment, or postal location indicator.',
    badgeClasses: 'bg-teal-500/20 text-teal-200 border-teal-400/50',
    highlightClasses: 'bg-teal-500/25 text-teal-100 border-b-2 border-teal-400',
    dotColor: '#2dd4bf',
    isMandatory: false,
  },
  IFSC: {
    category: 'IFSC',
    label: 'IFSC Code',
    shortLabel: 'IFSC',
    pseudonymPrefix: 'IFSC',
    riskLevel: 'MEDIUM',
    riskDescription: 'Indian Financial System Code identifying a bank branch.',
    badgeClasses: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50',
    highlightClasses: 'bg-cyan-500/25 text-cyan-100 border-b-2 border-cyan-400',
    dotColor: '#22d3ee',
    isMandatory: false,
  },
  IP_ADDRESS: {
    category: 'IP_ADDRESS',
    label: 'IP Address (v4/v6)',
    shortLabel: 'IP',
    pseudonymPrefix: 'IP',
    riskLevel: 'CONTEXT_DEPENDENT',
    riskDescription: 'Network IPv4 or IPv6 address; sensitivity depends on log/network context.',
    badgeClasses: 'bg-blue-500/20 text-blue-200 border-blue-400/50',
    highlightClasses: 'bg-blue-500/25 text-blue-100 border-b-2 border-blue-400',
    dotColor: '#60a5fa',
    isMandatory: true,
  },
  PERSON_NAME: {
    category: 'PERSON_NAME',
    label: 'Person Name',
    shortLabel: 'Name',
    pseudonymPrefix: 'NAME',
    riskLevel: 'CONTEXT_DEPENDENT',
    riskDescription: 'Contextually detected personal name; accuracy depends on phrasing.',
    badgeClasses: 'bg-purple-500/20 text-purple-200 border-purple-400/50',
    highlightClasses: 'bg-purple-500/25 text-purple-100 border-b-2 border-purple-400',
    dotColor: '#c084fc',
    isMandatory: false,
  },
  DATE_OF_BIRTH: {
    category: 'DATE_OF_BIRTH',
    label: 'Date of Birth',
    shortLabel: 'DOB',
    pseudonymPrefix: 'DOB',
    riskLevel: 'CONTEXT_DEPENDENT',
    riskDescription: 'Contextual birth date near DOB/Birth indicators.',
    badgeClasses: 'bg-violet-500/20 text-violet-200 border-violet-400/50',
    highlightClasses: 'bg-violet-500/25 text-violet-100 border-b-2 border-violet-400',
    dotColor: '#a78bfa',
    isMandatory: false,
  },
  EMPLOYEE_ID: {
    category: 'EMPLOYEE_ID',
    label: 'Employee Identifier',
    shortLabel: 'Emp ID',
    pseudonymPrefix: 'EMP_ID',
    riskLevel: 'CONTEXT_DEPENDENT',
    riskDescription: 'Internal staff or employee identifier.',
    badgeClasses: 'bg-slate-700/80 text-slate-200 border-slate-500/60',
    highlightClasses: 'bg-slate-600/50 text-slate-100 border-b-2 border-slate-400',
    dotColor: '#94a3b8',
    isMandatory: false,
  },
};

export const ALL_CATEGORIES: PIICategory[] = Object.keys(
  CATEGORY_METADATA
) as PIICategory[];

export const CATEGORY_PRIORITY: Record<PIICategory, number> = {
  CREDIT_CARD: 100,
  BANK_ACCOUNT: 96,
  AADHAAR: 95,
  PAN: 92,
  EMAIL: 90,
  IP_ADDRESS: 88,
  IFSC: 86,
  PASSPORT: 84,
  PHONE: 80,
  DATE_OF_BIRTH: 75,
  EMPLOYEE_ID: 72,
  ADDRESS: 68,
  PERSON_NAME: 60,
};

export function classifyRiskLevel(category: PIICategory): RiskLevel {
  return CATEGORY_METADATA[category].riskLevel;
}

export function normalizeForCategory(category: PIICategory, rawValue: string): string {
  const trimmed = rawValue.trim();
  switch (category) {
    case 'EMAIL':
      return trimmed.toLowerCase();
    case 'PAN':
    case 'IFSC':
    case 'PASSPORT':
    case 'EMPLOYEE_ID':
      return trimmed.toUpperCase();
    case 'AADHAAR':
    case 'CREDIT_CARD':
    case 'BANK_ACCOUNT':
      return trimmed.replace(/[\s-]/g, '');
    case 'PHONE': {
      const digits = trimmed.replace(/\D/g, '');
      if (digits.length === 14 && digits.startsWith('0091')) {
        return digits.slice(4);
      }
      if (digits.length === 12 && digits.startsWith('91')) {
        return digits.slice(2);
      }
      if (digits.length === 11 && digits.startsWith('0')) {
        return digits.slice(1);
      }
      return digits;
    }
    case 'IP_ADDRESS':
      return trimmed.toLowerCase();
    default:
      return trimmed.replace(/\s+/g, ' ').toLowerCase();
  }
}
