import { useCallback, useEffect, useState } from 'react';
import { Menu, Shield, X } from 'lucide-react';
import { CompanyVerifyView } from './components/CompanyVerifyView';
import { JobScannerView } from './components/JobScannerView';
import { OverviewView } from './components/OverviewView';
import { ScamReportsView } from './components/ScamReportsView';
import type {
  CompanyVerificationRecord,
  CompanyVerifyInput,
  CreateReportInput,
  DashboardMetrics,
  ScanRecord,
  ScamReport,
} from './types/jobshield';

type WorkspaceTab = 'overview' | 'scanner' | 'verify' | 'reports';

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
}> = [
  { id: 'overview', label: 'Overview' },
  { id: 'scanner', label: 'Job Scanner' },
  { id: 'verify', label: 'Company Verify' },
  { id: 'reports', label: 'Scam Reports' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const [verifications, setVerifications] = useState<CompanyVerificationRecord[]>([]);
  const [reports, setReports] = useState<ScamReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);

  const [selectedScan, setSelectedScan] = useState<ScanRecord | null>(null);
  const [verifyPrefill, setVerifyPrefill] = useState<CompanyVerifyInput | null>(null);
  const [reportPrefill, setReportPrefill] = useState<Partial<CreateReportInput> | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    setDashboardLoading(true);
    setReportsLoading(true);
    setDashboardError(null);
    try {
      const [dashRes, verRes, repRes] = await Promise.all([
        fetch('/api/dashboard'),
        fetch('/api/company/verifications'),
        fetch('/api/reports'),
      ]);

      if (!dashRes.ok) {
        throw new Error('Failed to load workspace dashboard.');
      }

      const dashJson = (await dashRes.json()) as DashboardMetrics;
      setMetrics(dashJson);

      if (verRes.ok) {
        const verJson = (await verRes.json()) as {
          verifications: CompanyVerificationRecord[];
        };
        setVerifications(verJson.verifications);
      }

      if (repRes.ok) {
        const repJson = (await repRes.json()) as { reports: ScamReport[] };
        setReports(repJson.reports);
      }
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : 'Unable to connect to JobShield API.'
      );
    } finally {
      setDashboardLoading(false);
      setReportsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  function handleTabChange(tab: WorkspaceTab) {
    setActiveTab(tab);
    setMobileNavOpen(false);
  }

  function handleInspectScan(scan: ScanRecord) {
    setSelectedScan(scan);
    setActiveTab('scanner');
  }

  function handleScanComplete(scan: ScanRecord) {
    setSelectedScan(scan);
    loadWorkspaceData();
  }

  function handleVerificationComplete(record: CompanyVerificationRecord) {
    setVerifications((prev) => [record, ...prev.filter((item) => item.id !== record.id)]);
    loadWorkspaceData();
  }

  function handleReportCreated(report: ScamReport) {
    setReports((prev) => [report, ...prev]);
    loadWorkspaceData();
  }

  function handleReportConfirmed(updated: ScamReport) {
    setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  }

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="h-16 bg-[#0B1120]/95 backdrop-blur border-b border-slate-800 px-4 sm:px-8 sticky top-0 z-40">
        <div className="max-w-[1360px] h-full mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-1.5 -ml-1.5 text-slate-300 hover:text-white rounded"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                handleTabChange('overview');
              }}
              className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 font-display"
            >
              <Shield className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
              <span>JobShield AI</span>
            </a>
          </div>

          {/* Zone 2: 4 clean single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-sky-400 text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setSelectedScan(null);
                handleTabChange('scanner');
              }}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              New Job Scan
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Dropdown Navigation */}
      {mobileNavOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#111827] border-b border-slate-800 px-4 py-3 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                className={`w-full text-left px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-8 py-8">
        {activeTab === 'overview' && (
          <OverviewView
            metrics={metrics}
            loading={dashboardLoading}
            error={dashboardError}
            onRetry={loadWorkspaceData}
            onNavigateScanner={() => handleTabChange('scanner')}
            onNavigateVerify={() => handleTabChange('verify')}
            onNavigateReports={() => handleTabChange('reports')}
            onInspectScan={handleInspectScan}
          />
        )}

        {activeTab === 'scanner' && (
          <JobScannerView
            selectedScan={selectedScan}
            onScanComplete={handleScanComplete}
            onVerifyCompany={(prefill) => {
              setVerifyPrefill(prefill);
              handleTabChange('verify');
            }}
            onEscalateReport={(prefill) => {
              setReportPrefill(prefill);
              handleTabChange('reports');
            }}
          />
        )}

        {activeTab === 'verify' && (
          <CompanyVerifyView
            prefill={verifyPrefill}
            verifications={verifications}
            onVerificationComplete={handleVerificationComplete}
          />
        )}

        {activeTab === 'reports' && (
          <ScamReportsView
            reports={reports}
            loading={reportsLoading}
            prefillModal={reportPrefill}
            onClearPrefill={() => setReportPrefill(null)}
            onReportCreated={handleReportCreated}
            onReportConfirmed={handleReportConfirmed}
          />
        )}
      </main>
    </div>
  );
}
