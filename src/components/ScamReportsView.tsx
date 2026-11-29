import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Flag,
  Plus,
  Search,
  ThumbsUp,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/apiClient';
import { formatShortDate } from '../lib/formatters';
import type { CreateReportInput, ScamReport } from '../types/jobshield';

interface ScamReportsViewProps {
  reports: ScamReport[];
  loading: boolean;
  prefillModal: Partial<CreateReportInput> | null;
  onClearPrefill: () => void;
  onReportCreated: (report: ScamReport) => void;
  onReportConfirmed: (report: ScamReport) => void;
}

export function ScamReportsView({
  reports,
  loading,
  prefillModal,
  onClearPrefill,
  onReportCreated,
  onReportConfirmed,
}: ScamReportsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'All' | 'Critical' | 'High' | 'Medium'>('All');
  const [regionFilter, setRegionFilter] = useState<'All' | 'India' | 'Global'>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [companyClaimed, setCompanyClaimed] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [scamType, setScamType] = useState('UPI Placement / Security Deposit Scam');
  const [severity, setSeverity] = useState<'Medium' | 'High' | 'Critical'>('High');
  const [channel, setChannel] = useState('WhatsApp / Telegram');
  const [region, setRegion] = useState<'India' | 'Global'>('India');
  const [location, setLocation] = useState('');
  const [domainOrContact, setDomainOrContact] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  useEffect(() => {
    if (prefillModal) {
      setCompanyClaimed(prefillModal.companyClaimed || '');
      setJobTitle(prefillModal.jobTitle || '');
      setScamType(prefillModal.scamType || 'UPI Placement / Security Deposit Scam');
      setSeverity(prefillModal.severity || 'High');
      setChannel(prefillModal.channel || 'WhatsApp / Email');
      setRegion(prefillModal.region || 'India');
      setLocation(prefillModal.location || '');
      setDomainOrContact(prefillModal.domainOrContact || '');
      setDescription(prefillModal.description || '');
      setFormError(null);
      setIsModalOpen(true);
      onClearPrefill();
    }
  }, [prefillModal, onClearPrefill]);

  const filteredReports = reports.filter((r) => {
    if (severityFilter !== 'All' && r.severity !== severityFilter) {
      return false;
    }
    if (regionFilter !== 'All' && (r.region || 'Global') !== regionFilter) {
      return false;
    }
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      r.companyClaimed.toLowerCase().includes(q) ||
      r.jobTitle.toLowerCase().includes(q) ||
      r.scamType.toLowerCase().includes(q) ||
      r.domainOrContact.toLowerCase().includes(q) ||
      (r.location || '').toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q)
    );
  });

  async function handleCreateReport(e: React.FormEvent) {
    e.preventDefault();
    if (
      companyClaimed.trim().length < 2 ||
      jobTitle.trim().length < 2 ||
      description.trim().length < 15
    ) {
      setFormError('Company name, job title, and description (15+ characters) are required.');
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      const data = await apiRequest<{ report: ScamReport }>('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyClaimed,
          jobTitle,
          scamType,
          severity,
          channel,
          region,
          location,
          domainOrContact,
          description,
        }),
      });
      onReportCreated(data.report);
      setIsModalOpen(false);
      setCompanyClaimed('');
      setJobTitle('');
      setLocation('');
      setDomainOrContact('');
      setDescription('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmSighting(id: string) {
    setConfirmingId(id);
    try {
      const data = await apiRequest<{ report: ScamReport }>(
        `/api/reports/${encodeURIComponent(id)}/confirm`,
        {
          method: 'POST',
        }
      );
      if (data.report) {
        onReportConfirmed(data.report);
      }
    } catch {
      // Ignore transient confirmation errors on optimistic counter button
    } finally {
      setConfirmingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Filter & Action Toolbar */}
      <div className="bg-[#111827] border border-slate-800 rounded-lg p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Infosys, Flipkart, city, UPI domain..."
              aria-label="Search scam reports"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400"
            />
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 bg-[#0B1120] border border-slate-800 rounded-md"
            role="group"
            aria-label="Filter reports by region"
          >
            {(['All', 'India', 'Global'] as const).map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  regionFilter === reg
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 bg-[#0B1120] border border-slate-800 rounded-md"
            role="group"
            aria-label="Filter reports by severity"
          >
            {(['All', 'Critical', 'High', 'Medium'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setSeverityFilter(level)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  severityFilter === level
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start xl:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Report a Scam</span>
        </button>
      </div>

      {/* Threat Ledger */}
      <section className="bg-[#111827] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h1 className="text-sm font-semibold text-white">Community Threat Reports</h1>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {filteredReports.length} records
          </span>
        </div>

        {loading ? (
          <div className="p-6 space-y-4" aria-busy="true">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-16 bg-slate-800/60 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="p-12 text-center">
            <Flag className="w-8 h-8 text-slate-500 mx-auto" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-white">No matching community reports</p>
            <p className="mt-1 text-xs text-slate-400">
              Clear your search filter or submit a new recruitment fraud alert.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSeverityFilter('All');
                setRegionFilter('All');
              }}
              className="mt-4 px-3.5 py-2 text-xs font-medium text-slate-200 border border-slate-700 rounded-md hover:border-slate-500"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {filteredReports.map((report) => (
              <article key={report.id} className="p-6 hover:bg-slate-800/30 transition-colors">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          report.severity === 'Critical' || report.severity === 'High'
                            ? 'text-rose-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {report.severity === 'Critical' ? (
                          <AlertOctagon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{report.severity}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-200">{report.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>{report.region || 'Global'}</span>
                      {report.location && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{report.location}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatShortDate(report.createdAt)}
                      </span>
                    </div>

                    <h2 className="text-base font-semibold text-white">
                      {report.jobTitle} — {report.companyClaimed}
                    </h2>

                    <p className="text-sm text-slate-300 leading-relaxed">{report.description}</p>

                    <div className="pt-1 text-xs text-slate-400 flex flex-wrap items-center gap-2">
                      <span>Vector: {report.scamType}</span>
                      <span aria-hidden="true">·</span>
                      <span>Channel: {report.channel}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Identifier:{' '}
                        <span className="font-mono text-sky-300">{report.domainOrContact}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      disabled={confirmingId === report.id}
                      onClick={() => handleConfirmSighting(report.id)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#0B1120] border border-slate-700 hover:border-slate-500 rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      <ThumbsUp className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                      <span>Confirm Sighting</span>
                      <span className="font-mono tabular-nums font-semibold text-white">
                        {report.confirmations}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Report Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
        >
          <div className="bg-[#111827] border border-slate-700 rounded-lg w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 id="report-modal-title" className="text-base font-semibold text-white">
                Submit Community Scam Alert
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateReport} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="rep-company"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Company Claimed
                  </label>
                  <input
                    id="rep-company"
                    type="text"
                    value={companyClaimed}
                    onChange={(e) => setCompanyClaimed(e.target.value)}
                    placeholder="e.g. Infosys (Spoofed)"
                    className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="rep-title" className="block text-xs font-medium text-slate-300 mb-1">
                    Job Title
                  </label>
                  <input
                    id="rep-title"
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Associate Systems Engineer"
                    className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rep-type" className="block text-xs font-medium text-slate-300 mb-1">
                    Scam Pattern
                  </label>
                  <select
                    id="rep-type"
                    value={scamType}
                    onChange={(e) => setScamType(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100"
                  >
                    <option value="UPI Placement / Security Deposit Scam">
                      UPI Placement / Security Deposit Scam
                    </option>
                    <option value="Prepaid Task / UPI Commission Scam">
                      Prepaid Task / UPI Commission Scam
                    </option>
                    <option value="Fake Check / Equipment Scam">Fake Check / Equipment Scam</option>
                    <option value="Brand Impersonation Phishing">Brand Impersonation Phishing</option>
                    <option value="Training Fee Scam">Training Fee Scam</option>
                    <option value="Identity / PII Harvesting">Identity / PII Harvesting</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="rep-severity"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Severity
                  </label>
                  <select
                    id="rep-severity"
                    value={severity}
                    onChange={(e) =>
                      setSeverity(e.target.value as 'Medium' | 'High' | 'Critical')
                    }
                    className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="rep-region"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Region
                  </label>
                  <select
                    id="rep-region"
                    value={region}
                    onChange={(e) => setRegion(e.target.value as 'India' | 'Global')}
                    className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100"
                  >
                    <option value="India">India</option>
                    <option value="Global">Global</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="rep-location"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    City / Area
                  </label>
                  <input
                    id="rep-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Bengaluru / Delhi NCR"
                    className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="rep-channel"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Outreach Channel
                  </label>
                  <input
                    id="rep-channel"
                    type="text"
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                    placeholder="e.g. WhatsApp / Telegram"
                    className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="rep-domain"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Suspicious Domain or UPI/Handle
                  </label>
                  <input
                    id="rep-domain"
                    type="text"
                    value={domainOrContact}
                    onChange={(e) => setDomainOrContact(e.target.value)}
                    placeholder="e.g. infosys-hr.xyz or desk@ybl"
                    className="w-full px-3 py-2 text-sm font-mono bg-[#0B1120] border border-slate-700 rounded-md text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rep-desc" className="block text-xs font-medium text-slate-300 mb-1">
                  Incident Details
                </label>
                <textarea
                  id="rep-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the payment request, UPI fee, task trap, or spoofed domain..."
                  className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100"
                />
              </div>

              {formError && (
                <div className="p-2.5 bg-rose-950/50 border border-rose-800 rounded text-xs text-rose-200">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-300 border border-slate-700 rounded-md hover:border-slate-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 disabled:opacity-60 rounded-md"
                >
                  {submitting ? 'Submitting...' : 'Publish Alert'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
