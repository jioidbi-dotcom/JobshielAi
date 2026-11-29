import { useState } from 'react';
import { ArrowUpRight, Search, ShieldCheck } from 'lucide-react';
import { formatDateTime, getRiskTextColor } from '../lib/formatters';
import type { DashboardMetrics, ScanRecord } from '../types/jobshield';
import { RiskStatusLabel } from './StatusLabel';

interface OverviewViewProps {
  metrics: DashboardMetrics | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onNavigateScanner: () => void;
  onNavigateVerify: () => void;
  onNavigateReports: () => void;
  onInspectScan: (scan: ScanRecord) => void;
}

export function OverviewView({
  metrics,
  loading,
  error,
  onRetry,
  onNavigateScanner,
  onNavigateVerify,
  onNavigateReports,
  onInspectScan,
}: OverviewViewProps) {
  const [regionFilter, setRegionFilter] = useState<'All' | 'India' | 'Global'>('All');

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-[#111827] border border-slate-800 rounded-lg p-5 h-28 animate-pulse"
            >
              <div className="h-3 w-24 bg-slate-800 rounded mb-4" />
              <div className="h-7 w-16 bg-slate-800 rounded" />
            </div>
          ))}
        </div>
        <div className="bg-[#111827] border border-slate-800 rounded-lg p-6 h-80 animate-pulse" />
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="bg-[#111827] border border-rose-900/60 rounded-lg p-6">
        <h2 className="text-base font-semibold text-slate-100">Unable to load threat overview</h2>
        <p className="text-sm text-slate-400 mt-1">
          {error || 'Dashboard telemetry could not be retrieved.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 px-4 py-2 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-md transition-colors whitespace-nowrap"
        >
          Retry
        </button>
      </div>
    );
  }

  const totalDist =
    metrics.riskDistribution.Low +
      metrics.riskDistribution.Medium +
      metrics.riskDistribution.High +
      metrics.riskDistribution.Critical || 1;

  const maxVectorCount = Math.max(1, ...metrics.topVectors.map((v) => v.count));

  const visibleScans = metrics.recentScans.filter((scan) => {
    if (regionFilter === 'All') return true;
    return (scan.region || 'Global') === regionFilter;
  });

  return (
    <div className="space-y-8">
      {/* Editorial Hero Command Strip */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-800 pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-sky-400 tracking-wide">
            India &amp; Global Recruitment Threat Intelligence
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
            Verify offers, domains, and recruiters before you apply.
          </h1>
          <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
            Screen Naukri, LinkedIn, WhatsApp, and Telegram outreach against UPI deposit traps,
            prepaid task slabs, lookalike ATS portals, and live search-grounded employer records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onNavigateVerify}
            className="px-4 py-2 text-sm font-medium text-slate-200 bg-[#111827] border border-slate-700 hover:border-slate-500 hover:text-white rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            Verify Employer
          </button>
          <button
            type="button"
            onClick={onNavigateScanner}
            className="px-4 py-2 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Analyze Job Listing</span>
          </button>
        </div>
      </section>

      {/* 4-Column Metric Strip */}
      <section
        aria-label="Key telemetry metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-[#111827] border border-slate-800 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-800"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-400">Postings Analyzed</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white font-mono tabular-nums">
            {metrics.totalScans}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            Mean risk score {metrics.averageRiskScore}/100
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-400">High &amp; Critical Threats</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-rose-400 font-mono tabular-nums">
            {metrics.threatsFlagged}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {Math.round((metrics.threatsFlagged / Math.max(1, metrics.totalScans)) * 100)}% flagged
            fraudulent
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-400">Verified Employers</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-400 font-mono tabular-nums">
            {metrics.verifiedCompanies}
          </p>
          <p className="mt-1 text-xs text-slate-400">Official domain &amp; ATS confirmed</p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-400">Community Scam Alerts</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white font-mono tabular-nums">
            {metrics.communityReports}
          </p>
          <button
            type="button"
            onClick={onNavigateReports}
            className="mt-1 text-xs font-medium text-sky-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Open threat ledger</span>
            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Main Split: Recent Listings Table (Left 8 cols) + Stacked Breakdown (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-[#111827] border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Recent Forensic Listings</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Click any listing to inspect extracted red flags, domain checks, and verdict.
              </p>
            </div>

            <div
              className="inline-flex items-center gap-1 p-1 bg-[#0B1120] border border-slate-800 rounded-md self-start"
              role="group"
              aria-label="Filter recent scans by region"
            >
              {(['All', 'India', 'Global'] as const).map((region) => (
                <button
                  key={region}
                  type="button"
                  onClick={() => setRegionFilter(region)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    regionFilter === region
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {region}
                </button>
              ))}
            </div>
          </div>

          {visibleScans.length === 0 ? (
            <div className="p-10 text-center">
              <ShieldCheck className="w-8 h-8 text-slate-500 mx-auto" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-200">
                No listings for {regionFilter} filter
              </p>
              <button
                type="button"
                onClick={onNavigateScanner}
                className="mt-4 px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-md"
              >
                Scan New Listing
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0D1424] text-xs font-medium text-slate-400">
                    <th className="py-2.5 px-6">Role &amp; Employer</th>
                    <th className="py-2.5 px-4">Vector</th>
                    <th className="py-2.5 px-4">Verdict</th>
                    <th className="py-2.5 px-4 text-right">Risk</th>
                    <th className="py-2.5 px-6 text-right">Scanned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {visibleScans.map((scan) => (
                    <tr
                      key={scan.id}
                      onClick={() => onInspectScan(scan)}
                      className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-6">
                        <div className="font-medium text-slate-100">{scan.jobTitle}</div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          <span>{scan.companyName}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{scan.location || scan.region || 'Global'}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-300">{scan.scamTaxonomy}</td>
                      <td className="py-3.5 px-4">
                        <RiskStatusLabel level={scan.riskLevel} />
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                        <span className={getRiskTextColor(scan.riskLevel)}>{scan.riskScore}</span>
                        <span className="text-slate-500 font-normal">/100</span>
                      </td>
                      <td className="py-3.5 px-6 text-right text-xs font-mono tabular-nums text-slate-400 whitespace-nowrap">
                        {formatDateTime(scan.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right 4 cols: Severity Distribution + Dominant Vectors */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-[#111827] border border-slate-800 rounded-lg p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-semibold text-white">Risk Distribution</h2>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {metrics.totalScans} total
              </span>
            </div>
            <div className="mt-5 space-y-4">
              {(
                [
                  {
                    key: 'Critical',
                    label: 'Critical (78–100)',
                    bar: 'bg-rose-500',
                    text: 'text-rose-400',
                  },
                  { key: 'High', label: 'High (52–77)', bar: 'bg-rose-400', text: 'text-rose-400' },
                  {
                    key: 'Medium',
                    label: 'Medium (25–51)',
                    bar: 'bg-amber-400',
                    text: 'text-amber-400',
                  },
                  {
                    key: 'Low',
                    label: 'Low / Safe (0–24)',
                    bar: 'bg-emerald-400',
                    text: 'text-emerald-400',
                  },
                ] as const
              ).map((row) => {
                const count = metrics.riskDistribution[row.key] || 0;
                const pct = Math.round((count / totalDist) * 100);
                return (
                  <div key={row.key}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className={`font-medium ${row.text}`}>{row.label}</span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {count} · {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800 rounded-sm overflow-hidden">
                      <div
                        className={`h-full ${row.bar} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-[#111827] border border-slate-800 rounded-lg p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-semibold text-white">Top Threat Vectors</h2>
              <span className="text-xs text-slate-400">Active patterns</span>
            </div>
            {metrics.topVectors.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No threat vectors recorded yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3.5">
                {metrics.topVectors.map((vector) => {
                  const widthPct = Math.round((vector.count / maxVectorCount) * 100);
                  return (
                    <div key={vector.taxonomy} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-200 font-medium truncate pr-2">
                          {vector.taxonomy}
                        </span>
                        <span className="font-mono tabular-nums text-slate-400 shrink-0">
                          {vector.count}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-sky-400"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
