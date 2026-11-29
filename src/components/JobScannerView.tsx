import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileText,
  Flag,
  Image as ImageIcon,
  Keyboard,
  Link2,
  Loader2,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatDateTime, getRiskTextColor, safeExternalUrl } from '../lib/formatters';
import {
  createSampleImageAttachment,
  createSamplePdfAttachment,
  IMAGE_SAMPLES,
  PDF_SAMPLES,
  type ImageSampleSpec,
  type PdfSampleSpec,
} from '../lib/sampleFiles';
import type {
  AllowedAttachmentMime,
  AttachmentInput,
  CompanyVerifyInput,
  CreateReportInput,
  ScanInputMode,
  ScanRecord,
  UrlAnalysisResult,
} from '../types/jobshield';
import { RiskStatusLabel } from './StatusLabel';

interface JobScannerViewProps {
  selectedScan: ScanRecord | null;
  onScanComplete: (scan: ScanRecord) => void;
  onVerifyCompany: (prefill: CompanyVerifyInput) => void;
  onEscalateReport: (prefill: Partial<CreateReportInput>) => void;
}

const MAX_FILE_BYTES = 8 * 1024 * 1024;

const IMAGE_MIMES = new Set<string>(['image/png', 'image/jpeg', 'image/webp']);

const TEXT_PRESETS = [
  {
    id: 'in-upi-scam',
    label: 'Infosys UPI Deposit Scam (IN)',
    data: {
      jobTitle: 'Associate Systems Engineer (Off-Campus Drive)',
      companyName: 'Infosys (Impersonated)',
      recruiterEmail: 'careers.infosys.placement@gmail.com',
      jobUrl: 'https://infosys-campus-onboarding.xyz/register',
      sourceChannel: 'WhatsApp / Email',
      region: 'India' as const,
      location: 'Bengaluru, Karnataka',
      content: `Dear Candidate, congratulations on being shortlisted for Infosys Off-Campus 2026 Drive (6.5 LPA package, WFH / Bengaluru).

Because urgent project onboarding closes today, you are selected for a direct joining letter with no technical interview required. To reserve your onboarding slot and MacBook kit, pay a refundable ₹2,500 security & document verification deposit via UPI ID infosysdesk@ybl within 3 hours and share your Aadhaar and PAN card copy on WhatsApp.`,
    },
  },
  {
    id: 'in-task-scam',
    label: 'Flipkart Task Scam (IN)',
    data: {
      jobTitle: 'Part-Time Merchant Order & Rating Associate',
      companyName: 'Flipkart Seller Hub (Spoofed)',
      recruiterEmail: 'hr@flipkart-partner-tasks.top',
      jobUrl: 'https://flipkart-partner-tasks.top/vip-slab',
      sourceChannel: 'Telegram / WhatsApp',
      region: 'India' as const,
      location: 'Mumbai / Pan-India',
      content: `Earn ₹4,500 daily working 1 hour from home! Rate Flipkart seller products on our merchant portal and collect instant UPI commissions.

New members receive ₹180 welcome bonus. To unlock VIP merchant order tasks and withdraw earnings, recharge ₹5,000 balance via PhonePe or GPay into your task wallet.`,
    },
  },
  {
    id: 'in-legit-razorpay',
    label: 'Razorpay Engineering Role (IN)',
    data: {
      jobTitle: 'Senior Backend Engineer — Core Payments',
      companyName: 'Razorpay',
      recruiterEmail: 'talent@razorpay.com',
      jobUrl: 'https://boards.greenhouse.io/razorpay/jobs/519204',
      sourceChannel: 'Company Career Portal',
      region: 'India' as const,
      location: 'Bengaluru, Karnataka',
      content: `Razorpay is hiring a Senior Backend Engineer for our Core UPI & Payments Switch team in Bengaluru (Hybrid).

Responsibilities:
- Design fault-tolerant Go and Java microservices handling high-throughput payment settlements.
- Collaborate with product and SRE teams on latency budgets and observability.

Interview Process:
1. Recruiter intro call (30 mins).
2. Problem-solving & system design round with engineering leads.
3. Hiring manager & cultural alignment discussion.

Razorpay never charges any security deposit, registration fee, or hardware fee at any stage of hiring.`,
    },
  },
  {
    id: 'global-scam',
    label: 'Equipment Check Scam (US)',
    data: {
      jobTitle: 'Remote Data Entry Specialist',
      companyName: 'Apex BioHealth (Impersonated)',
      recruiterEmail: 'hr.apexbiohealth.desk@gmail.com',
      jobUrl: 'https://apexbio-careers-onboarding.xyz/apply',
      sourceChannel: 'Email Outreach',
      region: 'Global' as const,
      location: 'Austin, TX (Remote)',
      content: `Congratulations! Based on your resume on Indeed, our hiring board has fast-tracked your application for Remote Data Entry Specialist ($48.50/hr, no prior experience required).

Please complete a mandatory 15-minute text screening on Telegram within 4 hours or this offer expires. Once verified, we will email an e-check so you can purchase your home office MacBook Pro from our accredited vendor.`,
    },
  },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Failed to encode file.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Unable to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function JobScannerView({
  selectedScan,
  onScanComplete,
  onVerifyCompany,
  onEscalateReport,
}: JobScannerViewProps) {
  const [inputMode, setInputMode] = useState<'text' | 'image' | 'pdf'>('text');

  const [jobTitle, setJobTitle] = useState(selectedScan?.jobTitle ?? '');
  const [companyName, setCompanyName] = useState(selectedScan?.companyName ?? '');
  const [recruiterEmail, setRecruiterEmail] = useState(selectedScan?.recruiterEmail ?? '');
  const [jobUrl, setJobUrl] = useState(selectedScan?.jobUrl ?? '');
  const [sourceChannel, setSourceChannel] = useState(
    selectedScan?.sourceChannel ?? 'Naukri / LinkedIn'
  );
  const [region, setRegion] = useState<'India' | 'Global'>(selectedScan?.region ?? 'India');
  const [location, setLocation] = useState(selectedScan?.location ?? '');
  const [content, setContent] = useState(selectedScan?.snippet ?? '');

  const [attachment, setAttachment] = useState<AttachmentInput | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeResult, setActiveResult] = useState<ScanRecord | null>(selectedScan);
  const [urlPreview, setUrlPreview] = useState<UrlAnalysisResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [checkingUrl, setCheckingUrl] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedScan) {
      setActiveResult(selectedScan);
      setJobTitle(selectedScan.jobTitle);
      setCompanyName(selectedScan.companyName);
      setRecruiterEmail(selectedScan.recruiterEmail);
      setJobUrl(selectedScan.jobUrl);
      setSourceChannel(selectedScan.sourceChannel);
      setRegion(selectedScan.region || 'India');
      setLocation(selectedScan.location || '');
    }
  }, [selectedScan]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function clearAttachment() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setAttachment(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function processFile(file: File, expectedMode?: ScanInputMode) {
    setError(null);
    const mime = file.type;
    const targetMode = expectedMode || inputMode;

    if (targetMode === 'pdf' && mime !== 'application/pdf') {
      setError('Please upload a valid PDF document (.pdf).');
      return;
    }
    if (targetMode === 'image' && !IMAGE_MIMES.has(mime)) {
      setError('Please upload a PNG, JPEG, or WEBP image.');
      return;
    }
    if (!IMAGE_MIMES.has(mime) && mime !== 'application/pdf') {
      setError('Unsupported file format. Choose PNG, JPEG, WEBP, or PDF.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('File exceeds the 8 MB limit.');
      return;
    }

    try {
      const base64Data = await readFileAsBase64(file);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      if (IMAGE_MIMES.has(mime)) {
        setPreviewUrl(URL.createObjectURL(file));
        setInputMode('image');
      } else {
        setPreviewUrl(null);
        setInputMode('pdf');
      }
      setAttachment({
        fileName: file.name || (mime === 'application/pdf' ? 'document.pdf' : 'job-image.png'),
        mimeType: mime as AllowedAttachmentMime,
        base64Data,
        sizeBytes: file.size,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process selected file.');
    }
  }

  function handleModeSwitch(mode: 'text' | 'image' | 'pdf') {
    setInputMode(mode);
    setError(null);
    if (mode === 'text') {
      clearAttachment();
    } else if (mode === 'image' && attachment?.mimeType === 'application/pdf') {
      clearAttachment();
    } else if (mode === 'pdf' && attachment && attachment.mimeType !== 'application/pdf') {
      clearAttachment();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (IMAGE_MIMES.has(item.type)) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          processFile(file, 'image');
          return;
        }
      }
    }
  }

  function applyTextPreset(preset: (typeof TEXT_PRESETS)[number]['data']) {
    clearAttachment();
    setInputMode('text');
    setJobTitle(preset.jobTitle);
    setCompanyName(preset.companyName);
    setRecruiterEmail(preset.recruiterEmail);
    setJobUrl(preset.jobUrl);
    setSourceChannel(preset.sourceChannel);
    setRegion(preset.region);
    setLocation(preset.location);
    setContent(preset.content);
    setError(null);
    setUrlPreview(null);
  }

  async function applyImageSample(spec: ImageSampleSpec) {
    setError(null);
    setUrlPreview(null);
    try {
      const sample = await createSampleImageAttachment(spec);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      setInputMode('image');
      setAttachment(sample.attachment);
      setPreviewUrl(sample.previewUrl);
      setJobTitle('');
      setCompanyName('');
      setRecruiterEmail('');
      setJobUrl('');
      setContent('');
      setSourceChannel(spec.sourceChannel);
      setRegion(spec.region);
      setLocation(spec.location);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load sample image.');
    }
  }

  function applyPdfSample(spec: PdfSampleSpec) {
    setError(null);
    setUrlPreview(null);
    clearAttachment();
    const pdfAttachment = createSamplePdfAttachment(spec);
    setInputMode('pdf');
    setAttachment(pdfAttachment);
    setJobTitle('');
    setCompanyName('');
    setRecruiterEmail('');
    setJobUrl('');
    setContent('');
    setSourceChannel(spec.sourceChannel);
    setRegion(spec.region);
    setLocation(spec.location);
  }

  function handleClear() {
    clearAttachment();
    setJobTitle('');
    setCompanyName('');
    setRecruiterEmail('');
    setJobUrl('');
    setSourceChannel('Naukri / LinkedIn');
    setRegion('India');
    setLocation('');
    setContent('');
    setError(null);
    setUrlPreview(null);
  }

  async function handleUrlPreCheck() {
    if (!jobUrl.trim() && !recruiterEmail.trim()) {
      setError('Enter a job URL or recruiter email to run domain forensics.');
      return;
    }
    setError(null);
    setCheckingUrl(true);
    try {
      const res = await fetch('/api/url/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: jobUrl,
          recruiterEmail,
          companyName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'URL check failed.');
      }
      setUrlPreview(data as UrlAnalysisResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze URL.');
    } finally {
      setCheckingUrl(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inputMode === 'text' && content.trim().length < 20) {
      setError('Paste at least 20 characters of the job posting, email, or offer letter.');
      return;
    }
    if ((inputMode === 'image' || inputMode === 'pdf') && !attachment) {
      setError(
        inputMode === 'pdf'
          ? 'Please attach a PDF job posting or offer letter.'
          : 'Please attach or paste a job listing image.'
      );
      return;
    }

    setError(null);
    setScanning(true);
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobTitle,
          companyName,
          recruiterEmail,
          jobUrl,
          sourceChannel,
          region,
          location,
          inputMode,
          content,
          attachment: attachment || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Scan failed.');
      }
      const saved = data.scan as ScanRecord;
      setActiveResult(saved);
      setUrlPreview(saved.urlAnalysis);
      onScanComplete(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete job scan.');
    } finally {
      setScanning(false);
    }
  }

  const riskScore = activeResult?.riskScore ?? 0;
  const safeUrl = safeExternalUrl(activeResult?.urlAnalysis.normalizedUrl);

  return (
    <div className="space-y-6" onPaste={handlePaste}>
      {/* Mode-Aware Sample Strip */}
      <div className="bg-[#111827] border border-slate-800 rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-400">
          <span className="font-semibold text-slate-200">
            {inputMode === 'text'
              ? 'Text Samples:'
              : inputMode === 'image'
                ? 'Image Samples:'
                : 'PDF Samples:'}
          </span>{' '}
          {inputMode === 'text'
            ? 'Load a sample posting or type/paste your own.'
            : inputMode === 'image'
              ? 'Load a sample job image or paste your own (Ctrl+V).'
              : 'Load a sample offer PDF or upload your own document.'}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {inputMode === 'text' &&
            TEXT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyTextPreset(preset.data)}
                className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#0B1120] border border-slate-700 hover:border-sky-400 hover:text-white rounded-md transition-colors whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}

          {inputMode === 'image' &&
            IMAGE_SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => applyImageSample(sample)}
                className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#0B1120] border border-slate-700 hover:border-sky-400 hover:text-white rounded-md transition-colors whitespace-nowrap"
              >
                {sample.label}
              </button>
            ))}

          {inputMode === 'pdf' &&
            PDF_SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => applyPdfSample(sample)}
                className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#0B1120] border border-slate-700 hover:border-sky-400 hover:text-white rounded-md transition-colors whitespace-nowrap"
              >
                {sample.label}
              </button>
            ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Multimodal Input Form */}
        <section className="xl:col-span-5 bg-[#111827] border border-slate-800 rounded-lg p-6">
          <div className="border-b border-slate-800 pb-4 space-y-3">
            <div>
              <h1 className="text-lg font-semibold text-white">Forensic Job &amp; Offer Scanner</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Analyze job listings via normal typing, image upload, or PDF offer letter.
              </p>
            </div>

            {/* Mode Switcher */}
            <div
              className="grid grid-cols-3 gap-1 p-1 bg-[#0B1120] border border-slate-800 rounded-md"
              role="tablist"
              aria-label="Choose scan input method"
            >
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === 'text'}
                onClick={() => handleModeSwitch('text')}
                className={`px-2.5 py-2 text-xs font-medium rounded transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  inputMode === 'text'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Keyboard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Normal Typing</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={inputMode === 'image'}
                onClick={() => handleModeSwitch('image')}
                className={`px-2.5 py-2 text-xs font-medium rounded transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  inputMode === 'image'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Image</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={inputMode === 'pdf'}
                onClick={() => handleModeSwitch('pdf')}
                className={`px-2.5 py-2 text-xs font-medium rounded transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  inputMode === 'pdf'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>PDF Document</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* Image or PDF Dropzone */}
            {(inputMode === 'image' || inputMode === 'pdf') && (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={
                    inputMode === 'pdf'
                      ? 'application/pdf,.pdf'
                      : 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp'
                  }
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) processFile(file, inputMode);
                  }}
                  className="hidden"
                  id="scanner-file-input"
                />

                {!attachment ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) processFile(file, inputMode);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    className={`border border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                      isDragging
                        ? 'border-sky-400 bg-sky-400/10'
                        : 'border-slate-700 bg-[#0B1120] hover:border-slate-500'
                    }`}
                  >
                    <Upload className="w-7 h-7 text-sky-400 mx-auto" aria-hidden="true" />
                    <p className="mt-2.5 text-sm font-medium text-white">
                      {inputMode === 'pdf'
                        ? 'Drop PDF offer letter or click to browse'
                        : 'Drop job image, click to browse, or press Ctrl+V'}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {inputMode === 'pdf'
                        ? 'PDF documents up to 8 MB · Or choose a sample PDF above'
                        : 'PNG, JPEG, or WEBP up to 8 MB · Or choose a sample image above'}
                    </p>
                  </div>
                ) : (
                  <div className="bg-[#0B1120] border border-slate-700 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {attachment.mimeType === 'application/pdf' ? (
                          <FileText className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white truncate">
                            {attachment.fileName}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-slate-400">
                            {attachment.mimeType} · {formatFileSize(attachment.sizeBytes)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearAttachment}
                        className="px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:text-rose-200 border border-slate-700 rounded inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>

                    {previewUrl && (
                      <div className="border border-slate-800 rounded overflow-hidden bg-slate-950 max-h-60 flex items-center justify-center">
                        <img
                          src={previewUrl}
                          alt={`Preview of ${attachment.fileName}`}
                          className="max-h-60 w-auto object-contain"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Metadata Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="scan-job-title"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Job Title{' '}
                  {inputMode !== 'text' && <span className="text-slate-500">(Auto if blank)</span>}
                </label>
                <input
                  id="scan-job-title"
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Associate Systems Engineer"
                  className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="scan-company"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Employer{' '}
                  {inputMode !== 'text' && <span className="text-slate-500">(Auto if blank)</span>}
                </label>
                <input
                  id="scan-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Infosys or Razorpay"
                  className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="scan-region"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Region
                </label>
                <select
                  id="scan-region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value as 'India' | 'Global')}
                  className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400"
                >
                  <option value="India">India</option>
                  <option value="Global">Global</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="scan-location"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  City / Location
                </label>
                <input
                  id="scan-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Bengaluru, Pune, Noida"
                  className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="scan-email"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Recruiter Email
                </label>
                <input
                  id="scan-email"
                  type="email"
                  value={recruiterEmail}
                  onChange={(e) => setRecruiterEmail(e.target.value)}
                  placeholder="recruiter@company.com"
                  className="w-full px-3 py-2 text-sm font-mono bg-[#0B1120] border border-slate-700 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="scan-channel"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Source Channel
                </label>
                <select
                  id="scan-channel"
                  value={sourceChannel}
                  onChange={(e) => setSourceChannel(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400"
                >
                  <option value="Naukri / LinkedIn">Naukri / LinkedIn</option>
                  <option value="WhatsApp / Email">WhatsApp / Email</option>
                  <option value="Telegram / WhatsApp">Telegram / WhatsApp</option>
                  <option value="Company Career Portal">Company Career Portal</option>
                  <option value="Email Outreach">Email Outreach</option>
                  <option value="SMS / Phone Call">SMS / Phone Call</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="scan-url" className="block text-xs font-medium text-slate-300">
                  Application or Offer URL
                </label>
                <button
                  type="button"
                  onClick={handleUrlPreCheck}
                  disabled={checkingUrl}
                  className="text-xs font-medium text-sky-400 hover:underline disabled:opacity-50 whitespace-nowrap"
                >
                  {checkingUrl ? 'Checking domain...' : 'Quick URL check'}
                </button>
              </div>
              <input
                id="scan-url"
                type="text"
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                placeholder="https://boards.greenhouse.io/razorpay/jobs/..."
                className="w-full px-3 py-2 text-sm font-mono bg-[#0B1120] border border-slate-700 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400"
              />
            </div>

            {urlPreview && urlPreview.signals.length > 0 && (
              <div className="p-3.5 bg-[#0B1120] border border-slate-800 rounded-md space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                  <span>Domain Pre-Check</span>
                  <span className="font-mono tabular-nums text-sky-400">
                    Risk {urlPreview.domainRiskScore}/100
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {urlPreview.signals.map((sig, idx) => (
                    <li key={idx} className="text-xs text-slate-300">
                      <span
                        className={`font-semibold ${
                          sig.severity === 'danger'
                            ? 'text-rose-400'
                            : sig.severity === 'warning'
                              ? 'text-amber-400'
                              : 'text-slate-200'
                        }`}
                      >
                        {sig.label}:
                      </span>{' '}
                      {sig.detail}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <label
                htmlFor="scan-content"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                {inputMode === 'text'
                  ? 'Job Description, Offer Letter, or Message Text'
                  : 'Additional Context or Recruiter Notes (Optional)'}
              </label>
              <textarea
                id="scan-content"
                rows={inputMode === 'text' ? 8 : 3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={
                  inputMode === 'text'
                    ? 'Paste the job description, WhatsApp/Telegram task message, or offer letter text...'
                    : 'Optional: Add extra context about how you received this image or PDF...'
                }
                className="w-full px-3 py-2.5 text-sm bg-[#0B1120] border border-slate-700 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400 leading-relaxed"
              />
              <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
                <span>
                  {inputMode === 'text'
                    ? 'Minimum 20 characters'
                    : 'Optional notes alongside attached file'}
                </span>
                <span className="font-mono tabular-nums">{content.length} chars</span>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 bg-rose-950/50 border border-rose-800 rounded-md text-xs text-rose-200"
              >
                {error}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handleClear}
                className="px-3.5 py-2 text-sm font-medium text-slate-300 hover:text-white border border-slate-700 rounded-md hover:border-slate-500 transition-colors whitespace-nowrap"
              >
                Clear
              </button>
              <button
                type="submit"
                disabled={scanning}
                className="px-5 py-2 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 disabled:opacity-60 rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                {scanning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>
                      {inputMode === 'pdf'
                        ? 'Scanning PDF...'
                        : inputMode === 'image'
                          ? 'Scanning Image...'
                          : 'Analyzing Posting...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" aria-hidden="true" />
                    <span>Run Forensic Scan</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Right: Forensic Verdict */}
        <section className="xl:col-span-7 bg-[#111827] border border-slate-800 rounded-lg p-6">
          {scanning ? (
            <div className="py-20 text-center space-y-3" aria-busy="true">
              <Loader2 className="w-8 h-8 text-sky-400 animate-spin mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-white">
                Running multimodal fraud &amp; domain forensics
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Extracting listing text, verifying logos/headers, checking UPI/fee triggers, and
                inspecting URLs.
              </p>
            </div>
          ) : !activeResult ? (
            <div className="py-20 text-center space-y-3">
              <ShieldAlert className="w-9 h-9 text-slate-500 mx-auto" aria-hidden="true" />
              <h2 className="text-base font-semibold text-white">Ready for forensic inspection</h2>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                Switch between Normal Typing, Image upload (or Ctrl+V paste), and PDF Document upload
                on the left—or choose one of the built-in samples for each mode above.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Header + Segmented Risk Bar */}
              <div className="border-b border-slate-800 pb-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <RiskStatusLabel level={activeResult.riskLevel} />
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-200 font-medium">{activeResult.scamTaxonomy}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {activeResult.confidence}% confidence
                      </span>
                      {activeResult.attachmentMeta && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-sky-300">
                            {activeResult.inputMode === 'pdf' ? 'PDF' : 'Image'}:{' '}
                            {activeResult.attachmentMeta.fileName}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-2 text-xl font-bold text-white">{activeResult.jobTitle}</h2>
                    <p className="text-xs text-slate-400 mt-1">
                      <span>{activeResult.companyName}</span>
                      {activeResult.location && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{activeResult.location}</span>
                        </>
                      )}
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono">{formatDateTime(activeResult.createdAt)}</span>
                    </p>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-xs text-slate-400">Risk Index</div>
                    <div
                      className={`text-3xl font-bold font-mono tabular-nums ${getRiskTextColor(
                        activeResult.riskLevel
                      )}`}
                    >
                      {riskScore}
                      <span className="text-sm text-slate-500 font-normal">/100</span>
                    </div>
                  </div>
                </div>

                {/* Linear Risk Bar */}
                <div className="h-2 w-full bg-slate-800 rounded-sm overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      riskScore >= 52
                        ? 'bg-rose-500'
                        : riskScore >= 25
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ width: `${riskScore}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onVerifyCompany({
                        companyName: activeResult.companyName.replace(
                          /\s*\((Impersonated|Spoofed).*\)/i,
                          ''
                        ),
                        claimedDomain: activeResult.urlAnalysis.hostname || '',
                        recruiterEmail: activeResult.recruiterEmail,
                      })
                    }
                    className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#0B1120] border border-slate-700 hover:border-slate-500 rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Verify Employer</span>
                  </button>
                  {activeResult.riskLevel !== 'Low' && (
                    <button
                      type="button"
                      onClick={() =>
                        onEscalateReport({
                          companyClaimed: activeResult.companyName,
                          jobTitle: activeResult.jobTitle,
                          scamType: activeResult.scamTaxonomy,
                          severity:
                            activeResult.riskLevel === 'Critical'
                              ? 'Critical'
                              : activeResult.riskLevel === 'High'
                                ? 'High'
                                : 'Medium',
                          channel: activeResult.sourceChannel,
                          region: activeResult.region || 'India',
                          location: activeResult.location || '',
                          domainOrContact:
                            activeResult.urlAnalysis.hostname ||
                            activeResult.recruiterEmail ||
                            'Unknown',
                          description: activeResult.summary,
                        })
                      }
                      className="px-3 py-1.5 text-xs font-medium text-rose-300 bg-rose-950/50 border border-rose-800 hover:bg-rose-900/50 rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Escalate to Scam Reports</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Assessment & Guidance */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-slate-800 pb-6">
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 mb-1.5">
                    Forensic Assessment
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed">{activeResult.summary}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 mb-1.5">
                    Recommended Candidate Action
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeResult.recommendedAction}
                  </p>
                </div>
              </div>

              {/* Extracted Excerpt when scanned from Image/PDF */}
              {activeResult.snippet && activeResult.attachmentMeta && (
                <div className="border-b border-slate-800 pb-5">
                  <h3 className="text-xs font-semibold text-slate-400 mb-1.5">
                    Extracted Content Excerpt
                  </h3>
                  <p className="text-xs font-mono text-slate-300 bg-[#0B1120] border border-slate-800 rounded p-3 leading-relaxed">
                    {activeResult.snippet}
                  </p>
                </div>
              )}

              {/* Red Flags */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-white">Detected Fraud Indicators</h3>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {activeResult.redFlags.length} findings
                  </span>
                </div>

                {activeResult.redFlags.length === 0 ? (
                  <div className="p-4 bg-[#0B1120] border border-slate-800 rounded-md text-xs text-slate-300 flex items-center gap-2">
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span>No high-risk linguistic or financial trap indicators detected.</span>
                  </div>
                ) : (
                  <div className="border border-slate-800 rounded-md divide-y divide-slate-800 bg-[#0B1120]">
                    {activeResult.redFlags.map((flag, idx) => (
                      <div key={idx} className="p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white inline-flex items-center gap-1.5">
                            <AlertTriangle
                              className={`w-3.5 h-3.5 shrink-0 ${
                                flag.severity === 'Critical' || flag.severity === 'High'
                                  ? 'text-rose-400'
                                  : 'text-amber-400'
                              }`}
                              aria-hidden="true"
                            />
                            {flag.category}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              flag.severity === 'Critical' || flag.severity === 'High'
                                ? 'text-rose-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {flag.severity} Severity
                          </span>
                        </div>
                        {flag.evidenceQuote && (
                          <blockquote className="text-xs font-mono text-slate-200 bg-[#111827] border border-slate-800 rounded px-3 py-2">
                            "{flag.evidenceQuote}"
                          </blockquote>
                        )}
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {flag.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* URL Telemetry */}
              <div className="border-t border-slate-800 pt-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-white">
                    URL &amp; Recruiter Domain Telemetry
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    Domain Risk: {activeResult.urlAnalysis.domainRiskScore}/100
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-[#0B1120] border border-slate-800 rounded-md text-xs">
                  <div>
                    <span className="text-slate-400 block">Hostname</span>
                    <span className="font-mono text-slate-100 break-all mt-0.5 block">
                      {activeResult.urlAnalysis.hostname || 'None provided'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Recruiter Email Domain</span>
                    <span className="font-mono text-slate-100 break-all mt-0.5 block">
                      {activeResult.urlAnalysis.emailDomain || 'None provided'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Transport &amp; Link</span>
                    <span className="font-mono text-slate-100 mt-0.5 block">
                      {activeResult.urlAnalysis.isHttps ? 'HTTPS Verified' : 'No HTTPS'}
                      {safeUrl && (
                        <>
                          {' · '}
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sky-400 hover:underline inline-flex items-center gap-1"
                          >
                            <span>Inspect URL</span>
                            <Link2 className="w-3 h-3" aria-hidden="true" />
                          </a>
                        </>
                      )}
                    </span>
                  </div>
                </div>

                {activeResult.urlAnalysis.signals.length > 0 && (
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                    {activeResult.urlAnalysis.signals.map((sig, idx) => (
                      <li key={idx}>
                        <span
                          className={`font-semibold ${
                            sig.severity === 'danger'
                              ? 'text-rose-400'
                              : sig.severity === 'warning'
                                ? 'text-amber-400'
                                : 'text-slate-200'
                          }`}
                        >
                          {sig.label}
                        </span>
                        <span aria-hidden="true"> — </span>
                        <span>{sig.detail}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Legitimacy Signals */}
              {activeResult.legitimacySignals.length > 0 && (
                <div className="border-t border-slate-800 pt-5">
                  <h3 className="text-sm font-semibold text-white mb-2">
                    Verified Legitimacy Signals
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {activeResult.legitimacySignals.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
