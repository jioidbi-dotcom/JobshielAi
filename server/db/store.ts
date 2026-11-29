import fs from 'fs';
import path from 'path';
import type {
  CompanyVerificationRecord,
  CreateReportInput,
  DashboardMetrics,
  ScanRecord,
  ScamReport,
} from '../../src/types/jobshield.ts';

interface DatabaseState {
  scans: ScanRecord[];
  verifications: CompanyVerificationRecord[];
  reports: ScamReport[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'jobshield-db.json');

const SEED_DATA: DatabaseState = {
  scans: [
    {
      id: 'scn_in_9101',
      createdAt: '2026-11-26T03:45:00.000Z',
      jobTitle: 'Associate Systems Engineer (Off-Campus Drive)',
      companyName: 'Infosys (Impersonated)',
      recruiterEmail: 'careers.infosys.placement@gmail.com',
      jobUrl: 'https://infosys-campus-onboarding.xyz/register',
      sourceChannel: 'WhatsApp / Email',
      region: 'India',
      location: 'Bengaluru, Karnataka (Remote Claimed)',
      riskScore: 95,
      riskLevel: 'Critical',
      confidence: 97,
      scamTaxonomy: 'UPI Placement / Security Deposit Scam',
      summary:
        'Fraudulent off-campus hiring notice impersonating Infosys. Demands a ₹2,500 refundable laptop & interview registration deposit via UPI before issuing a joining letter.',
      recommendedAction:
        'Do not pay any UPI registration or laptop security fee. Infosys recruits strictly via infosys.com/careers and never charges candidates.',
      redFlags: [
        {
          category: 'UPI Security Deposit Demand',
          severity: 'Critical',
          evidenceQuote:
            'pay a refundable ₹2,500 laptop & document verification fee via UPI ID infosysdesk@ybl',
          explanation:
            'Genuine Indian IT services firms never collect refundable fees or equipment deposits via UPI, GPay, or Paytm.',
        },
        {
          category: 'Spoofed Recruitment Domain',
          severity: 'High',
          evidenceQuote: 'https://infosys-campus-onboarding.xyz/register',
          explanation:
            'Disposable .xyz lookalike domain imitating Infosys off-campus hiring portals.',
        },
      ],
      legitimacySignals: [],
      deterministicFeatures: [
        {
          id: 'upfront_fee',
          label: 'Upfront Training / Background / UPI Security Deposit',
          weight: 34,
          matchedText: 'upi id',
        },
        {
          id: 'urgency_pressure',
          label: 'Artificial Urgency / Immediate Offer Pressure',
          weight: 18,
          matchedText: 'direct joining letter',
        },
      ],
      urlAnalysis: {
        providedUrl: 'https://infosys-campus-onboarding.xyz/register',
        normalizedUrl: 'https://infosys-campus-onboarding.xyz/register',
        hostname: 'infosys-campus-onboarding.xyz',
        scheme: 'https',
        isHttps: true,
        isValidPublicUrl: true,
        domainRiskScore: 85,
        emailDomain: 'gmail.com',
        isFreeEmailProvider: true,
        emailMatchesUrlDomain: false,
        signals: [
          {
            label: 'Free Webmail Recruiter Address',
            severity: 'danger',
            detail: 'Recruiter contact uses free webmail (gmail.com) instead of @infosys.com.',
          },
          {
            label: 'Potential Brand Lookalike Domain',
            severity: 'danger',
            detail:
              'Hostname references "infosys" outside the primary infosys.com domain.',
          },
        ],
      },
      snippet:
        'Direct joining letter for Associate Systems Engineer (6.5 LPA). Pay refundable ₹2,500 verification deposit via UPI within 3 hours.',
    },
    {
      id: 'scn_in_9102',
      createdAt: '2026-11-26T01:20:00.000Z',
      jobTitle: 'Senior Backend Engineer — Core Payments',
      companyName: 'Razorpay',
      recruiterEmail: 'talent@razorpay.com',
      jobUrl: 'https://boards.greenhouse.io/razorpay/jobs/519204',
      sourceChannel: 'Company Career Portal',
      region: 'India',
      location: 'Bengaluru, Karnataka (Hybrid)',
      riskScore: 5,
      riskLevel: 'Low',
      confidence: 96,
      scamTaxonomy: 'Legitimate Posting',
      summary:
        'Authentic Razorpay engineering role hosted on Greenhouse ATS with verified @razorpay.com domain and standard technical interview stages.',
      recommendedAction:
        'Safe to apply directly via Greenhouse or razorpay.com/jobs. Ensure interview calendar invites arrive from @razorpay.com.',
      redFlags: [],
      legitimacySignals: [
        'Hosted on recognized ATS infrastructure (greenhouse.io).',
        'Recruiter domain matches official corporate domain (razorpay.com).',
        'Structured technical architecture and coding loop with zero candidate fees.',
      ],
      deterministicFeatures: [],
      urlAnalysis: {
        providedUrl: 'https://boards.greenhouse.io/razorpay/jobs/519204',
        normalizedUrl: 'https://boards.greenhouse.io/razorpay/jobs/519204',
        hostname: 'boards.greenhouse.io',
        scheme: 'https',
        isHttps: true,
        isValidPublicUrl: true,
        domainRiskScore: 0,
        emailDomain: 'razorpay.com',
        isFreeEmailProvider: false,
        emailMatchesUrlDomain: true,
        signals: [
          {
            label: 'Recognized ATS Platform',
            severity: 'info',
            detail: 'Hosted on established applicant tracking infrastructure (greenhouse.io).',
          },
        ],
      },
      snippet:
        'Senior Backend Engineer building high-availability UPI & card payment microservices in Bengaluru. Multi-round engineering interviews.',
    },
    {
      id: 'scn_in_9103',
      createdAt: '2026-11-25T21:10:00.000Z',
      jobTitle: 'E-Commerce Product Rating & Review Executive',
      companyName: 'Flipkart Seller Partner (Spoofed)',
      recruiterEmail: 'hr@flipkart-partner-tasks.top',
      jobUrl: 'https://flipkart-partner-tasks.top/vip-slab',
      sourceChannel: 'Telegram / WhatsApp',
      region: 'India',
      location: 'Pan-India (Work From Home)',
      riskScore: 92,
      riskLevel: 'Critical',
      confidence: 96,
      scamTaxonomy: 'Prepaid Task / UPI Commission Scam',
      summary:
        'Classic Indian WhatsApp/Telegram prepaid task scam promising ₹3,000–₹6,500 daily for rating products before trapping victims in escalating UPI recharge slabs.',
      recommendedAction:
        'Exit the Telegram group immediately and block the sender. Report the UPI handle on cybercrime.gov.in if any funds were transferred.',
      redFlags: [
        {
          category: 'Prepaid Task Slab Trap',
          severity: 'Critical',
          evidenceQuote:
            'earn ₹4,500 daily completing merchant order tasks; recharge ₹5,000 via PhonePe to unlock VIP withdrawal',
          explanation:
            'Prepaid task scams simulate small initial payouts (₹150–₹500) before locking larger deposits inside fake wallet balances.',
        },
        {
          category: 'Lookalike Domain & .top TLD',
          severity: 'High',
          evidenceQuote: 'https://flipkart-partner-tasks.top/vip-slab',
          explanation: 'Impersonates Flipkart Seller Hub using a high-risk .top domain.',
        },
      ],
      legitimacySignals: [],
      deterministicFeatures: [
        {
          id: 'task_scam',
          label: 'Task Optimization / App Rating / Merchant Order Trap',
          weight: 32,
          matchedText: 'merchant order tasks',
        },
        {
          id: 'unrealistic_pay',
          label: 'Unrealistic Pay for Entry-Level / Minimal Effort',
          weight: 22,
          matchedText: 'earn ₹4,500 daily',
        },
      ],
      urlAnalysis: {
        providedUrl: 'https://flipkart-partner-tasks.top/vip-slab',
        normalizedUrl: 'https://flipkart-partner-tasks.top/vip-slab',
        hostname: 'flipkart-partner-tasks.top',
        scheme: 'https',
        isHttps: true,
        isValidPublicUrl: true,
        domainRiskScore: 68,
        emailDomain: 'flipkart-partner-tasks.top',
        isFreeEmailProvider: false,
        emailMatchesUrlDomain: true,
        signals: [
          {
            label: 'Potential Brand Lookalike Domain',
            severity: 'danger',
            detail: 'Hostname references "flipkart" outside flipkart.com.',
          },
          {
            label: 'High-Risk TLD Pattern',
            severity: 'warning',
            detail: 'Domain uses .top, frequently abused in prepaid task scams.',
          },
        ],
      },
      snippet:
        'Work from home part-time job: earn ₹4,500 daily rating Flipkart merchant listings on Telegram. Recharge ₹5,000 to unlock VIP task slab.',
    },
    {
      id: 'scn_in_9104',
      createdAt: '2026-11-25T18:30:00.000Z',
      jobTitle: 'Frontend Platform Engineer (React / TypeScript)',
      companyName: 'Zomato',
      recruiterEmail: 'careers@zomato.com',
      jobUrl: 'https://www.zomato.com/careers',
      sourceChannel: 'Naukri / Company Portal',
      region: 'India',
      location: 'Gurugram, Haryana (On-site)',
      riskScore: 8,
      riskLevel: 'Low',
      confidence: 94,
      scamTaxonomy: 'Legitimate Posting',
      summary:
        'Verified corporate career listing for Zomato in Gurugram with matching @zomato.com recruiter address and realistic engineering compensation.',
      recommendedAction:
        'Legitimate listing. Apply through zomato.com/careers or official LinkedIn Jobs.',
      redFlags: [],
      legitimacySignals: [
        'Official corporate domain zomato.com matches recruiter email.',
        'Clear technical interview stages and Gurugram office location specified.',
      ],
      deterministicFeatures: [],
      urlAnalysis: {
        providedUrl: 'https://www.zomato.com/careers',
        normalizedUrl: 'https://www.zomato.com/careers',
        hostname: 'www.zomato.com',
        scheme: 'https',
        isHttps: true,
        isValidPublicUrl: true,
        domainRiskScore: 0,
        emailDomain: 'zomato.com',
        isFreeEmailProvider: false,
        emailMatchesUrlDomain: true,
        signals: [
          {
            label: 'Custom Corporate Email Domain',
            severity: 'info',
            detail: 'Recruiter domain matches zomato.com.',
          },
        ],
      },
      snippet:
        'Frontend Platform Engineer working on consumer web ordering performance in Gurugram. 3-round technical assessment.',
    },
    {
      id: 'scn_9042',
      createdAt: '2026-11-25T16:40:00.000Z',
      jobTitle: 'Remote Data Entry Specialist',
      companyName: 'Apex BioHealth (Impersonated)',
      recruiterEmail: 'hr.apexbiohealth.desk@gmail.com',
      jobUrl: 'https://apexbio-careers-onboarding.xyz/apply',
      sourceChannel: 'Email Outreach',
      region: 'Global',
      location: 'Austin, TX (Remote Claimed)',
      riskScore: 94,
      riskLevel: 'Critical',
      confidence: 96,
      scamTaxonomy: 'Fake Check / Equipment Scam',
      summary:
        'High-confidence equipment check scam impersonating a legitimate healthcare firm. Uses free webmail, a disposable .xyz lookalike portal, and promises a mailed check for home office hardware.',
      recommendedAction:
        'Do not deposit any check or communicate further. Block the sender and verify openings directly on the official corporate careers site.',
      redFlags: [
        {
          category: 'Equipment Check Trap',
          severity: 'Critical',
          evidenceQuote:
            'we will email an e-check to purchase your MacBook Pro from our accredited vendor',
          explanation:
            'Classic counterfeit check laundering: the check bounces days after you wire funds to the scammer-controlled vendor.',
        },
        {
          category: 'Off-Platform Text Interview',
          severity: 'High',
          evidenceQuote: 'mandatory 20-minute text screening on Telegram',
          explanation:
            'Legitimate employers conduct live voice or video interviews via verifiable corporate tools, never text-only Telegram chats.',
        },
      ],
      legitimacySignals: [],
      deterministicFeatures: [
        {
          id: 'equipment_check',
          label: 'Home-Office Equipment Check / Vendor Deposit',
          weight: 35,
          matchedText: 'accredited vendor',
        },
        {
          id: 'off_platform_chat',
          label: 'Off-Platform Encrypted Chat Interview',
          weight: 26,
          matchedText: 'Telegram',
        },
      ],
      urlAnalysis: {
        providedUrl: 'https://apexbio-careers-onboarding.xyz/apply',
        normalizedUrl: 'https://apexbio-careers-onboarding.xyz/apply',
        hostname: 'apexbio-careers-onboarding.xyz',
        scheme: 'https',
        isHttps: true,
        isValidPublicUrl: true,
        domainRiskScore: 70,
        emailDomain: 'gmail.com',
        isFreeEmailProvider: true,
        emailMatchesUrlDomain: false,
        signals: [
          {
            label: 'Free Webmail Recruiter Address',
            severity: 'danger',
            detail: 'Recruiter contact uses free webmail (gmail.com) instead of a corporate domain.',
          },
          {
            label: 'High-Risk TLD Pattern',
            severity: 'warning',
            detail: 'Domain uses .xyz, frequently abused in disposable recruitment phishing campaigns.',
          },
        ],
      },
      snippet:
        'Immediate hire at $48/hr remote data entry. Complete Telegram screening and receive e-check for accredited hardware vendor.',
    },
    {
      id: 'scn_9041',
      createdAt: '2026-11-25T11:15:00.000Z',
      jobTitle: 'Staff Backend Engineer, Payments Ledger',
      companyName: 'Stripe',
      recruiterEmail: 'talent-engineering@stripe.com',
      jobUrl: 'https://boards.greenhouse.io/stripe/jobs/718294',
      sourceChannel: 'Company Career Portal',
      region: 'Global',
      location: 'San Francisco, CA',
      riskScore: 6,
      riskLevel: 'Low',
      confidence: 95,
      scamTaxonomy: 'Legitimate Posting',
      summary:
        'Posting aligns with verified Stripe corporate hiring infrastructure on Greenhouse with a matching @stripe.com recruiter address and realistic multi-stage engineering interview process.',
      recommendedAction:
        'Safe to proceed via the official Greenhouse application portal. Confirm all subsequent interview invites originate from @stripe.com.',
      redFlags: [],
      legitimacySignals: [
        'Hosted on recognized ATS infrastructure (greenhouse.io).',
        'Recruiter domain matches official corporate domain (stripe.com).',
        'Standard technical screen and system design loop described with no upfront fees.',
      ],
      deterministicFeatures: [],
      urlAnalysis: {
        providedUrl: 'https://boards.greenhouse.io/stripe/jobs/718294',
        normalizedUrl: 'https://boards.greenhouse.io/stripe/jobs/718294',
        hostname: 'boards.greenhouse.io',
        scheme: 'https',
        isHttps: true,
        isValidPublicUrl: true,
        domainRiskScore: 0,
        emailDomain: 'stripe.com',
        isFreeEmailProvider: false,
        emailMatchesUrlDomain: true,
        signals: [
          {
            label: 'Recognized ATS Platform',
            severity: 'info',
            detail: 'Hosted on established applicant tracking infrastructure (greenhouse.io).',
          },
        ],
      },
      snippet:
        'Full-time Staff Backend Engineer building high-throughput ledger systems. Multi-stage technical interviews via Zoom.',
    },
  ],
  verifications: [
    {
      id: 'ver_in_4201',
      createdAt: '2026-11-26T02:30:00.000Z',
      companyName: 'Razorpay',
      claimedDomain: 'razorpay.com',
      recruiterEmail: 'talent@razorpay.com',
      region: 'India',
      verificationStatus: 'Verified',
      trustScore: 97,
      officialDomainDetected: 'razorpay.com',
      domainConsistency:
        'Claimed domain and recruiter email strictly match Razorpay corporate domain razorpay.com.',
      summary:
        'Razorpay Software Private Limited is an established Bengaluru fintech unicorn operating careers at razorpay.com/jobs and boards.greenhouse.io/razorpay.',
      findings: [
        'Official domain verified as razorpay.com.',
        'Greenhouse ATS board active for Bengaluru, Gurugram, and Remote India roles.',
        'Recruiter domain aligns with official corporate email servers.',
      ],
      warningSigns: [],
      sources: [{ title: 'Razorpay Careers', url: 'https://razorpay.com/jobs/' }],
    },
    {
      id: 'ver_in_4202',
      createdAt: '2026-11-25T19:50:00.000Z',
      companyName: 'Tata Consultancy Services (TCS)',
      claimedDomain: 'tcs-hiring-portal.work',
      recruiterEmail: 'tcs.hr.onboarding@gmail.com',
      region: 'India',
      verificationStatus: 'Impersonation Risk',
      trustScore: 11,
      officialDomainDetected: 'tcs.com',
      domainConsistency:
        'Severe mismatch: official TCS recruitment operates exclusively via tcs.com and ibegin.tcs.com, never .work domains or gmail.com.',
      summary:
        'High-risk brand impersonation targeting Indian engineering graduates. Official TCS NQT and lateral hiring uses @tcs.com and NextStep/iBegin portals.',
      findings: [
        'Official TCS corporate domain is tcs.com and ibegin.tcs.com.',
        'TCS has published public advisories warning against third-party fee-collecting agents.',
      ],
      warningSigns: [
        'Recruiter uses free Gmail address instead of @tcs.com.',
        'Claimed portal tcs-hiring-portal.work is an unverified lookalike domain.',
      ],
      sources: [{ title: 'TCS Careers & Fraud Advisory', url: 'https://www.tcs.com/careers' }],
    },
    {
      id: 'ver_4102',
      createdAt: '2026-11-25T14:20:00.000Z',
      companyName: 'Stripe',
      claimedDomain: 'stripe.com',
      recruiterEmail: 'talent-engineering@stripe.com',
      region: 'Global',
      verificationStatus: 'Verified',
      trustScore: 96,
      officialDomainDetected: 'stripe.com',
      domainConsistency:
        'Claimed domain and recruiter email both align strictly with Stripe official domain stripe.com.',
      summary:
        'Stripe is an established global payments infrastructure company operating careers at stripe.com/jobs and boards.greenhouse.io/stripe.',
      findings: [
        'Official corporate domain confirmed as stripe.com.',
        'Recruiter email domain matches corporate MX domain.',
        'Active engineering roles hosted on official Greenhouse ATS board.',
      ],
      warningSigns: [],
      sources: [{ title: 'Stripe Official Careers', url: 'https://stripe.com/jobs' }],
    },
  ],
  reports: [
    {
      id: 'rep_in_8001',
      createdAt: '2026-11-26T04:10:00.000Z',
      companyClaimed: 'Infosys (Spoofed Off-Campus)',
      jobTitle: 'Associate Systems Engineer',
      scamType: 'UPI Placement / Security Deposit Scam',
      severity: 'Critical',
      status: 'Verified Scam',
      channel: 'WhatsApp / Gmail',
      region: 'India',
      location: 'Bengaluru / Pune / Hyderabad',
      domainOrContact: 'infosys-campus-onboarding.xyz',
      description:
        'Sends forged PDF offer letters to B.Tech/MCA freshers and asks for a ₹2,500 refundable security & background verification deposit via UPI (PhonePe/GPay) prior to onboarding.',
      confirmations: 63,
    },
    {
      id: 'rep_in_8002',
      createdAt: '2026-11-26T00:15:00.000Z',
      companyClaimed: 'Flipkart / Meesho Merchant Partner',
      jobTitle: 'Part-Time Product Rating & Task Associate',
      scamType: 'Prepaid Task / UPI Commission Scam',
      severity: 'Critical',
      status: 'Verified Scam',
      channel: 'Telegram / WhatsApp',
      region: 'India',
      location: 'Mumbai / Delhi NCR / Pan-India',
      domainOrContact: 'flipkart-partner-tasks.top',
      description:
        'Targets Indian job seekers with ₹3,000–₹5,000/day WFH claims. Pays ₹150 initial reward via UPI to build trust, then locks funds behind ₹10,000+ prepaid "VIP merchant task" slabs.',
      confirmations: 88,
    },
    {
      id: 'rep_in_8003',
      createdAt: '2026-11-25T15:30:00.000Z',
      companyClaimed: 'Wipro / HCL Tech (Fake Consultancy)',
      jobTitle: 'Junior Cloud Support Analyst',
      scamType: 'Training Fee Scam',
      severity: 'High',
      status: 'Verified Scam',
      channel: 'Naukri Call / SMS',
      region: 'India',
      location: 'Noida / Chennai',
      domainOrContact: 'wipro-interview-desk.site',
      description:
        'Fake consultancy calling candidates listed on job portals, claiming an interview slot is confirmed only after paying ₹1,850 for mandatory cloud certification registration.',
      confirmations: 34,
    },
    {
      id: 'rep_in_8004',
      createdAt: '2026-11-24T17:45:00.000Z',
      companyClaimed: 'IndiGo / Vistara Ground Staff (Spoofed)',
      jobTitle: 'Airport Cabin & Customer Relations Executive',
      scamType: 'Advance-Fee / Uniform Deposit Scam',
      severity: 'High',
      status: 'Community Alert',
      channel: 'Cold Call / WhatsApp',
      region: 'India',
      location: 'Delhi IGI / Mumbai Airport',
      domainOrContact: 'aviation-careers-india.in.net',
      description:
        'Demands ₹4,200 toward airport pass clearance and uniform measurement fees after a 5-minute phone screening. Sends fake Aadhaar-verified gate pass receipts.',
      confirmations: 27,
    },
    {
      id: 'rep_7712',
      createdAt: '2026-11-25T17:10:00.000Z',
      companyClaimed: 'Apex BioHealth',
      jobTitle: 'Remote Data Entry Clerk',
      scamType: 'Fake Check / Equipment Scam',
      severity: 'Critical',
      status: 'Verified Scam',
      channel: 'Email / Telegram',
      region: 'Global',
      location: 'United States (Remote)',
      domainOrContact: 'apexbio-careers-onboarding.xyz',
      description:
        'Impersonators sending automated PDF offer letters within 15 minutes of a Telegram text chat, instructing victims to deposit a $2,850 mobile check and Zelle a fake hardware supplier.',
      confirmations: 29,
    },
    {
      id: 'rep_7704',
      createdAt: '2026-11-24T19:20:00.000Z',
      companyClaimed: 'Deloitte Advisory (Spoofed)',
      jobTitle: 'Remote Operations Coordinator',
      scamType: 'Brand Impersonation Phishing',
      severity: 'High',
      status: 'Community Alert',
      channel: 'LinkedIn / Gmail',
      region: 'Global',
      location: 'London / Remote',
      domainOrContact: 'deloitte-hr-global.work',
      description:
        'Lookalike domain mimicking Deloitte recruiting portal. Collects passport scans and SSN under the guise of pre-interview background clearance.',
      confirmations: 17,
    },
  ],
};

function mergeSeedEntries<T extends { id: string }>(existing: T[], seeds: T[]): T[] {
  const existingIds = new Set(existing.map((item) => item.id));
  const missing = seeds.filter((seed) => !existingIds.has(seed.id));
  return missing.length > 0 ? [...missing, ...existing] : existing;
}

function ensureLoaded(): DatabaseState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(SEED_DATA, null, 2), 'utf-8');
    return structuredClone(SEED_DATA);
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    const merged: DatabaseState = {
      scans: mergeSeedEntries(
        Array.isArray(parsed.scans) ? parsed.scans : [],
        SEED_DATA.scans
      ),
      verifications: mergeSeedEntries(
        Array.isArray(parsed.verifications) ? parsed.verifications : [],
        SEED_DATA.verifications
      ),
      reports: mergeSeedEntries(
        Array.isArray(parsed.reports) ? parsed.reports : [],
        SEED_DATA.reports
      ),
    };
    saveState(merged);
    return merged;
  } catch {
    return structuredClone(SEED_DATA);
  }
}

function saveState(state: DatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function listScans(): ScanRecord[] {
  const state = ensureLoaded();
  return [...state.scans].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addScan(scan: ScanRecord): ScanRecord {
  const state = ensureLoaded();
  state.scans.unshift(scan);
  state.scans = state.scans.slice(0, 100);
  saveState(state);
  return scan;
}

export function listVerifications(): CompanyVerificationRecord[] {
  const state = ensureLoaded();
  return [...state.verifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addVerification(
  record: CompanyVerificationRecord
): CompanyVerificationRecord {
  const state = ensureLoaded();
  state.verifications.unshift(record);
  state.verifications = state.verifications.slice(0, 50);
  saveState(state);
  return record;
}

export function listReports(): ScamReport[] {
  const state = ensureLoaded();
  return [...state.reports].sort((a, b) => b.confirmations - a.confirmations);
}

export function addReport(input: CreateReportInput): ScamReport {
  const state = ensureLoaded();
  const report: ScamReport = {
    id: `rep_${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    companyClaimed: input.companyClaimed.trim(),
    jobTitle: input.jobTitle.trim(),
    scamType: input.scamType.trim(),
    severity: input.severity,
    status: 'Community Alert',
    channel: input.channel.trim(),
    region: input.region || 'India',
    location: input.location?.trim() || 'Not specified',
    domainOrContact: input.domainOrContact.trim(),
    description: input.description.trim(),
    confirmations: 1,
  };
  state.reports.unshift(report);
  saveState(state);
  return report;
}

export function confirmReport(reportId: string): ScamReport | null {
  const state = ensureLoaded();
  const target = state.reports.find((r) => r.id === reportId);
  if (!target) return null;
  target.confirmations += 1;
  if (target.confirmations >= 10 && target.status !== 'Verified Scam') {
    target.status = 'Verified Scam';
  }
  saveState(state);
  return target;
}

export function getDashboardMetrics(): DashboardMetrics {
  const scans = listScans();
  const verifications = listVerifications();
  const reports = listReports();

  const riskDistribution = { Low: 0, Medium: 0, High: 0, Critical: 0 };
  const vectorMap = new Map<string, number>();

  let scoreSum = 0;
  for (const scan of scans) {
    riskDistribution[scan.riskLevel] = (riskDistribution[scan.riskLevel] || 0) + 1;
    scoreSum += scan.riskScore;
    if (scan.riskLevel !== 'Low') {
      vectorMap.set(scan.scamTaxonomy, (vectorMap.get(scan.scamTaxonomy) || 0) + 1);
    }
  }

  for (const report of reports) {
    vectorMap.set(report.scamType, (vectorMap.get(report.scamType) || 0) + 1);
  }

  const topVectors = Array.from(vectorMap.entries())
    .map(([taxonomy, count]) => ({ taxonomy, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const threatsFlagged = scans.filter(
    (s) => s.riskLevel === 'High' || s.riskLevel === 'Critical'
  ).length;

  const verifiedCompanies = verifications.filter(
    (v) => v.verificationStatus === 'Verified'
  ).length;

  return {
    totalScans: scans.length,
    threatsFlagged,
    verifiedCompanies,
    communityReports: reports.length,
    averageRiskScore: scans.length ? Math.round(scoreSum / scans.length) : 0,
    riskDistribution,
    topVectors,
    recentScans: scans.slice(0, 8),
    recentVerifications: verifications.slice(0, 5),
  };
}
