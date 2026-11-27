// Regular expression patterns for PrivacyGuard PII detection.
// Each pattern is compiled fresh in detector calls or reset via lastIndex = 0.

export const PII_REGEX = {
  // Standard emails with subdomains, mixed case, common local-part symbols
  EMAIL:
    /(?<![A-Za-z0-9._%+-])[A-Za-z0-9](?:[A-Za-z0-9._%+-]{0,62}[A-Za-z0-9])?@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,24}(?![A-Za-z0-9-]|\.[A-Za-z0-9])/g,

  // Indian mobile numbers (+91, 91, 0, spaces, hyphens, parentheses)
  PHONE_INDIAN:
    /(?<![\dA-Za-z.]|[\dA-Za-z]-)(?:(?:\+|00)\s?91[\s.-]?|0)?(?:\([6-9]\d{2}\)|[6-9]\d{2})[\s.-]?\d{3}[\s.-]?\d{4}(?![\dA-Za-z]|-[\dA-Za-z])|(?<![\dA-Za-z.]|[\dA-Za-z]-)(?:(?:\+|00)\s?91[\s.-]?|0)?[6-9]\d{4}[\s.-]?\d{5}(?![\dA-Za-z]|-[\dA-Za-z])/g,

  // International phone numbers requiring explicit + country code and structured separators/length
  PHONE_INTERNATIONAL:
    /(?<![\dA-Za-z.]|[\dA-Za-z]-)\+[1-9]\d{0,2}[\s.-]?(?:\(\d{1,4}\)[\s.-]?|\d{1,4}[\s.-]?)\d{2,4}[\s.-]?\d{2,4}(?:[\s.-]?\d{1,4})?(?![\dA-Za-z]|-[\dA-Za-z])/g,

  // IPv4 candidate (octets validated strictly in validators.ts)
  IP_V4:
    /(?<![\dA-Za-z.])(?:\d{1,3}\.){3}\d{1,3}(?![\dA-Za-z.])/g,

  // IPv6 candidate (validated strictly in validators.ts)
  IP_V6:
    /(?<![A-Fa-f0-9:])(?:[A-Fa-f0-9]{0,4}:){2,7}[A-Fa-f0-9]{0,4}(?![A-Fa-f0-9:])/g,

  // Indian PAN: 5 letters + 4 digits + 1 letter
  PAN:
    /(?<![A-Za-z0-9])[A-Za-z]{5}[0-9]{4}[A-Za-z](?![A-Za-z0-9])/g,

  // 12-digit Aadhaar-format candidate (first digit 2-9, optional spaces or hyphens)
  AADHAAR:
    /(?<![\dA-Za-z]|[\dA-Za-z]-)[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}(?![\dA-Za-z]|-[\dA-Za-z])/g,

  // Payment card candidate: 13-19 digits with optional single space or hyphen separators
  CREDIT_CARD:
    /(?<![\dA-Za-z])\d(?:[\s-]?\d){12,18}(?![\dA-Za-z])/g,

  // Indian IFSC code: 4 letters + '0' + 6 alphanumeric
  IFSC:
    /(?<![A-Za-z0-9])[A-Z]{4}0[A-Z0-9]{6}(?![A-Za-z0-9])/g,

  // Contextual person names (with explicit label or honorific, including Unicode combining marks)
  PERSON_NAME_LABEL:
    /\b(?:Name|Full Name|Customer Name|Patient Name|Employee Name|Contact Person|Applicant|Recipient|Sender|Prepared By|Signed By)\s*[:\-]\s*([\p{L}\p{M}][\p{L}\p{M}'.-]*(?:\s+[\p{L}\p{M}][\p{L}\p{M}'.-]*){1,3})/gu,

  PERSON_NAME_HONORIFIC:
    /\b(?:Mr\.|Mrs\.|Ms\.|Dr\.|Prof\.|Shri|Smt\.)\s+([\p{Lu}][\p{L}\p{M}'.-]*(?:\s+[\p{Lu}][\p{L}\p{M}'.-]*){0,2})/gu,

  // Contextual Residential Address
  ADDRESS_LABEL:
    /\b(?:Address|Residential Address|Permanent Address|Current Address|Home Address|Street Address|Location)\s*[:\-]\s*([^\r\n;|]{10,120})/gi,

  // Contextual Date of Birth
  DATE_OF_BIRTH:
    /\b(?:DOB|D\.O\.B\.|Date of Birth|Birth\s*Date|Born(?:\s+on)?)\s*[:\-]?\s*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,]+\d{4})/gi,

  // Contextual Bank Account candidate (9-18 digits near bank/account cue)
  BANK_ACCOUNT:
    /\b(?:Bank\s*A\/C|Account\s*(?:No|Number|#)|A\/C\s*(?:No|Number)?|Acct\s*(?:No|Number)?|Savings\s*A\/C|Current\s*A\/C)\s*[:\-#]?\s*(\d[\d\s-]{7,20}\d)/gi,

  // Contextual Passport identifier
  PASSPORT:
    /\b(?:Passport(?:\s*(?:No|Number|#))?)\s*[:\-#]?\s*([A-Z]{1,2}\d{6,8})\b/gi,

  // Contextual Employee ID
  EMPLOYEE_ID:
    /\b(?:Employee\s*ID|Emp\s*ID|Staff\s*ID|Badge\s*ID|Personnel\s*ID)\s*[:\-#]?\s*([A-Z]{2,6}[-_]?\d{3,8}|\d{4,8})\b/gi,
};
