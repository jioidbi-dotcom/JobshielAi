import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Search,
} from 'lucide-react';
import { formatDateTime, safeExternalUrl } from '../lib/formatters';
import type {
  CompanyVerificationRecord,
  CompanyVerifyInput,
} from '../types/jobshield';
import { VerificationStatusLabel } from './StatusLabel';

interface CompanyVerifyViewProps {
  prefill: CompanyVerifyInput | null;
  verifications: CompanyVerificationRecord[];
  onVerificationComplete: (record: CompanyVerificationRecord) => void;
}

export function CompanyVerifyView({
  prefill,
  verifications,
  onVerificationComplete,
}: CompanyVerifyViewProps) {
  const [companyName, setCompanyName] = useState(prefill?.companyName ?? '');
  const [claimedDomain, setClaimedDomain] = useState(prefill?.claimedDomain ?? '');
  const [recruiterEmail, setRecruiterEmail] = useState(prefill?.recruiterEmail ?? '');

  const [activeRecord, setActiveRecord] = useState<CompanyVerificationRecord | null>(
    verifications[0] ?? null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefill) {
      setCompanyName(prefill.companyName);
      setClaimedDomain(prefill.claimedDomain || '');
      setRecruiterEmail(prefill.recruiterEmail || '');
    }
  }, [prefill]);

  useEffect(() => {
    if (!activeRecord && verifications.length > 0) {
      setActiveRecord(verifications[0]);
    }
  }, [verifications, activeRecord]);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (companyName.trim().length < 2) {
      setError('Enter the employer name you want to verify.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/company/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName,
          claimedDomain,
          recruiterEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Company verification failed.');
      }
      const saved = data.verification as CompanyVerificationRecord;
      setActiveRecord(saved);
      onVerificationComplete(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify employer.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Horizontal Lookup Bar */}
      <section className="bg-[#111827] border border-slate-800 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-lg font-semibold text-white">
              Employer &amp; Domain Verification
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Cross-check Indian and global employers, career portals, and recruiter email domains
              with live Google Search grounding.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setCompanyName('Tata Consultancy Services');
                setClaimedDomain('tcs-hiring-portal.work');
                setRecruiterEmail('tcs.hr.onboarding@gmail.com');
                setError(null);
              }}
              className="text-xs font-medium text-sky-400 hover:underline whitespace-nowrap"
            >
              Test TCS Spoof
            </button>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => {
                setCompanyName('Zomato');
                setClaimedDomain('zomato.com');
                setRecruiterEmail('careers@zomato.com');
                setError(null);
              }}
              className="text-xs font-medium text-sky-400 hover:underline whitespace-nowrap"
            >
              Test Zomato Official
            </button>
          </div>
        </div>

        <form onSubmit={handleVerify} className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label htmlFor="verify-company" className="block text-xs font-medium text-slate-300 mb-1">
              Company Name
            </label>
            <input
              id="verify-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Razorpay, Infosys, Stripe"
              className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="verify-domain" className="block text-xs font-medium text-slate-300 mb-1">
              Claimed Website / Domain
            </label>
            <input
              id="verify-domain"
              type="text"
              value={claimedDomain}
              onChange={(e) => setClaimedDomain(e.target.value)}
              placeholder="e.g. razorpay.com"
              className="w-full px-3 py-2 text-sm font-mono bg-[#0B1120] border border-slate-700 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="verify-email" className="block text-xs font-medium text-slate-300 mb-1">
              Recruiter Email
            </label>
            <input
              id="verify-email"
              type="email"
              value={recruiterEmail}
              onChange={(e) => setRecruiterEmail(e.target.value)}
              placeholder="e.g. talent@razorpay.com"
              className="w-full px-3 py-2 text-sm font-mono bg-[#0B1120] border border-slate-700 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 disabled:opacity-60 rounded-md transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Checking</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span>Verify</span>
                </>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3 bg-rose-950/50 border border-rose-800 rounded-md text-xs text-rose-200"
          >
            {error}
          </div>
        )}
      </section>

      {/* Main Split: Active Verification Verdict (Left 7 cols) + Recent Lookups (Right 5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-[#111827] border border-slate-800 rounded-lg p-6">
          {loading ? (
            <div className="py-16 text-center space-y-3" aria-busy="true">
              <Loader2 className="w-8 h-8 text-sky-400 animate-spin mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-white">
                Querying live web records &amp; domain ownership
              </p>
              <p className="text-xs text-slate-400">
                Checking official corporate domains, ATS boards, and reported impersonation alerts.
              </p>
            </div>
          ) : !activeRecord ? (
            <div className="py-16 text-center space-y-3">
              <Building2 className="w-9 h-9 text-slate-500 mx-auto" aria-hidden="true" />
              <h2 className="text-base font-semibold text-white">No verification selected</h2>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Enter an employer name above or choose a verification record from the history list.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <VerificationStatusLabel status={activeRecord.verificationStatus} />
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      Trust Score {activeRecord.trustScore}/100
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-xl font-bold text-white">{activeRecord.companyName}</h2>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Official domain:{' '}
                    {activeRecord.officialDomainDetected || 'Not definitively resolved'}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {formatDateTime(activeRecord.createdAt)}
                </span>
              </div>

              <div className="space-y-3">
                <p className="text-sm text-slate-200 leading-relaxed">{activeRecord.summary}</p>
                <div className="p-3.5 bg-[#0B1120] border border-slate-800 rounded-md text-xs text-slate-300">
                  <span className="font-semibold text-white">Domain Alignment: </span>
                  {activeRecord.domainConsistency}
                </div>
              </div>

              {activeRecord.warningSigns.length > 0 && (
                <div className="border-t border-slate-800 pt-4">
                  <h3 className="text-xs font-semibold text-rose-400 mb-2">
                    Impersonation &amp; Consistency Warnings
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {activeRecord.warningSigns.map((warn, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <AlertTriangle
                          className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{warn}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeRecord.findings.length > 0 && (
                <div className="border-t border-slate-800 pt-4">
                  <h3 className="text-xs font-semibold text-white mb-2">Verified Findings</h3>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {activeRecord.findings.map((finding, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{finding}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeRecord.sources.length > 0 && (
                <div className="border-t border-slate-800 pt-4">
                  <h3 className="text-xs font-semibold text-white mb-2">Web Grounding Citations</h3>
                  <ul className="space-y-1.5">
                    {activeRecord.sources.map((src, idx) => {
                      const validHref = safeExternalUrl(src.url);
                      if (!validHref) return null;
                      return (
                        <li key={idx} className="text-xs">
                          <a
                            href={validHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sky-400 hover:underline inline-flex items-center gap-1.5"
                          >
                            <span>{src.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="xl:col-span-5 bg-[#111827] border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Verification History</h2>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              {verifications.length} checks
            </span>
          </div>
          {verifications.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No company verifications logged yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {verifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveRecord(item)}
                  className={`w-full text-left p-4 hover:bg-slate-800/40 transition-colors ${
                    activeRecord?.id === item.id ? 'bg-slate-800/50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white truncate">
                      {item.companyName}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-300 shrink-0">
                      {item.trustScore}/100
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                    <VerificationStatusLabel status={item.verificationStatus} />
                    <span className="font-mono text-slate-400 truncate">
                      {item.claimedDomain || item.recruiterEmail || '—'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
