import React, { useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, Shield, XCircle } from 'lucide-react';

interface Topic {
  id: string;
  title: string;
  accent: string;
  iconBg: string;
  summary: string;
  details: string[];
  syntheticExample: string;
}

const LEARNING_TOPICS: Topic[] = [
  {
    id: 'what-is-pii',
    title: 'What is PII & Why It Is Sensitive',
    accent: 'from-blue-500 to-cyan-400',
    iconBg: 'bg-cyan-500/20 text-cyan-300',
    summary:
      'Personally Identifiable Information (PII) is any data that can identify an individual directly or when combined with other fields.',
    details: [
      'Direct identifiers include full names combined with phone numbers, email addresses, government ID formats, or financial numbers.',
      'Indirect or contextual identifiers (such as IP addresses, dates of birth, or residential street details) can re-identify someone when correlated.',
      'Sharing unredacted support tickets, logs, or CSV exports risks identity theft, phishing, and regulatory breaches.',
    ],
    syntheticExample:
      'Synthetic Example: "Aarav Sharma (+91 98765 43210, aarav@example.com)" links identity + direct contact channels.',
  },
  {
    id: 'aadhaar-pan',
    title: 'Aadhaar & PAN Format Privacy',
    accent: 'from-rose-500 to-orange-400',
    iconBg: 'bg-rose-500/20 text-rose-300',
    summary:
      'Government ID formats should almost always be masked before external sharing or troubleshooting.',
    details: [
      'PAN follows a 10-character pattern (5 letters, 4 digits, 1 letter, e.g. ABCDE1234F). Format detection flags matching strings without proving issuance.',
      'Aadhaar-format candidates are 12-digit numbers (starting 2–9, often grouped in 4s). Always distinguish pattern matching from official UIDAI verification.',
      'Masking or pseudonymizing these IDs prevents unauthorized KYC misuse.',
    ],
    syntheticExample:
      'Synthetic Example: PAN ABCDE1234F → Full: [REDACTED] | Partial: AB******4F | Pseudonym: PAN_01',
  },
  {
    id: 'card-luhn',
    title: 'Credit Card Security & Luhn Validation',
    accent: 'from-amber-400 to-rose-500',
    iconBg: 'bg-amber-500/20 text-amber-300',
    summary:
      'Payment card numbers use the Luhn mod-10 checksum to catch transcription errors—and to filter out random numeric noise.',
    details: [
      'PrivacyGuard validates 13–19 digit candidates with the Luhn algorithm before classifying them as payment card candidates.',
      'Candidates failing Luhn are rejected to reduce false positives on order IDs or timestamps.',
      'Passing Luhn never proves a card is active, issued, or usable—it is strictly a mathematical check.',
    ],
    syntheticExample:
      'Synthetic Test Visa 4532-0151-1283-0366 passes Luhn → Partial Mask: XXXX-XXXX-XXXX-0366.',
  },
  {
    id: 'redaction-techniques',
    title: 'Masking vs. Pseudonymization vs. Anonymization',
    accent: 'from-indigo-500 to-fuchsia-500',
    iconBg: 'bg-fuchsia-500/20 text-fuchsia-300',
    summary:
      'Choose the right sanitization technique based on whether downstream readers need structural correlation.',
    details: [
      'Full Masking ([REDACTED]): Removes all original characters; strongest protection when no correlation is needed.',
      'Partial Masking (XXXXXX3210, r***@gmail.com): Retains minimal context (such as domain or last 4 digits) for support triage.',
      'Consistent Pseudonymization (EMAIL_01, PHONE_01): Replaces repeated values consistently within a session so logs/CSVs remain analyzable without exposing raw PII.',
      'True anonymization requires irreversible removal of both direct and indirect re-identification paths.',
    ],
    syntheticExample:
      'If rahul@example.com appears 3 times, pseudonymization replaces all 3 with EMAIL_01.',
  },
  {
    id: 'safe-sharing',
    title: 'Safe Document & CSV Sharing Best Practices',
    accent: 'from-emerald-500 to-teal-400',
    iconBg: 'bg-emerald-500/20 text-emerald-300',
    summary:
      'Verify outputs before sharing and neutralize spreadsheet formula injection risks.',
    details: [
      'Always re-scan sanitized documents before sharing to confirm no residual PII patterns slipped through.',
      'In CSV exports, neutralize cells starting with =, +, -, or @ so spreadsheet software cannot execute injected formulas.',
      'Clear your browser session immediately after downloading sanitized outputs on shared machines.',
    ],
    syntheticExample:
      'Formula cell "=HYPERLINK(...)" is neutralized on export as "\'=HYPERLINK(...)" with user notification.',
  },
];

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    question:
      'What does passing the Luhn checksum algorithm prove about a 16-digit number?',
    options: [
      'That the card is active and has funds',
      'Only that the digits satisfy the mathematical Luhn mod-10 checksum',
      'That the bank issued the card to a real person',
    ],
    correctIndex: 1,
    explanation:
      'Luhn validation is purely a mathematical checksum test; it reduces false positives but never proves a card is genuine or active.',
  },
  {
    id: 'q2',
    question:
      'When should you choose Consistent Pseudonymization (e.g. EMAIL_01) over Full Masking?',
    options: [
      'When you need to preserve whether two log lines or CSV rows refer to the same entity without revealing raw PII',
      'When you want to store user passwords permanently in localStorage',
      'When you want to transmit original PII to a cloud server',
    ],
    correctIndex: 0,
    explanation:
      'Pseudonymization keeps referential consistency across occurrences (EMAIL_01 everywhere for the same address) while hiding the actual value.',
  },
  {
    id: 'q3',
    question:
      'Why does PrivacyGuard check sanitized CSV cells for leading =, +, -, or @ characters?',
    options: [
      'To compress the file size',
      'To mitigate CSV formula injection when opened in spreadsheet applications',
      'To convert CSV files into PDF documents',
    ],
    correctIndex: 1,
    explanation:
      'Spreadsheet programs can interpret cells starting with =, +, -, or @ as executable formulas; prefixing them neutralizes execution risk.',
  },
];

export const LearningCenterPage: React.FC = () => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  return (
    <div className="space-y-6">
      <section className="rounded-2xl pg-gradient-animated bg-gradient-to-r from-[#07132b] via-[#1b2d69] to-[#0b4b5c] border border-cyan-400/30 text-white p-6 shadow-xl relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full bg-cyan-400/20 blur-2xl"
        />
        <div className="relative z-10 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-200">
          <BookOpen className="w-4 h-4" />
          Privacy Learning Center
        </div>
        <h2 className="relative z-10 text-2xl font-extrabold mt-1 pg-text-aurora">
          Practical Data Protection &amp; Sanitization Concepts
        </h2>
        <p className="relative z-10 text-sm text-sky-100 mt-1 max-w-2xl">
          Learn how PII detection, validation rules, masking strategies, and safe
          CSV sharing work using synthetic examples only.
        </p>
      </section>

      {/* Educational Modules */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {LEARNING_TOPICS.map((topic) => (
          <article
            key={topic.id}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#0e1d44]/85 to-[#151640]/90 border border-indigo-400/30 p-6 shadow-lg hover:border-cyan-400/50 hover:-translate-y-0.5 transition space-y-3"
          >
            <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${topic.accent}`} />
            <div className="flex items-center gap-2.5 pt-1">
              <div className={`p-2 rounded-xl ${topic.iconBg}`}>
                <Shield className="w-4 h-4 shrink-0" />
              </div>
              <h3 className="text-base font-bold text-white">{topic.title}</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-300">{topic.summary}</p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-sky-100/85">
              {topic.details.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
            <div className="rounded-xl bg-slate-950/65 border border-cyan-500/25 p-3 font-mono text-[11px] text-cyan-200">
              {topic.syntheticExample}
            </div>
          </article>
        ))}
      </section>

      {/* Interactive Quiz */}
      <section className="rounded-2xl bg-gradient-to-br from-[#081533]/90 via-[#111942]/85 to-[#0b233b]/90 border border-cyan-400/30 p-6 shadow-lg space-y-5 relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-fuchsia-500 to-emerald-400" />
        <div className="flex items-center gap-2 pt-1">
          <HelpCircle className="w-5 h-5 text-cyan-300" />
          <h3 className="text-base font-extrabold pg-text-aurora">
            Interactive Privacy Knowledge Check
          </h3>
        </div>

        <div className="space-y-5">
          {QUIZ_QUESTIONS.map((q, qIdx) => {
            const chosen = selectedAnswers[q.id];
            const answered = chosen !== undefined;
            const isCorrect = chosen === q.correctIndex;

            return (
              <div
                key={q.id}
                className="rounded-xl border border-indigo-400/25 p-4 space-y-3 bg-slate-950/55"
              >
                <div className="text-sm font-semibold text-white">
                  {qIdx + 1}. {q.question}
                </div>
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = chosen === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() =>
                          setSelectedAnswers((prev) => ({
                            ...prev,
                            [q.id]: optIdx,
                          }))
                        }
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition cursor-pointer ${
                          isPicked
                            ? optIdx === q.correctIndex
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100 shadow-sm'
                              : 'bg-rose-500/20 border-rose-400 text-rose-100 shadow-sm'
                            : 'bg-slate-900/80 border-slate-700 hover:border-cyan-400/60 hover:bg-indigo-500/15 text-slate-200'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div
                    className={`rounded-lg p-3 text-xs flex items-start gap-2 pg-page-enter ${
                      isCorrect
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                        : 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-300" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                    )}
                    <span>{q.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
