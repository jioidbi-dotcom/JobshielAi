import type { UrlAnalysisResult, UrlSignal } from '../../src/types/jobshield.ts';

const FREE_EMAIL_PROVIDERS = new Set([
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'icloud.com',
  'mail.com',
  'yandex.com',
  'zoho.com',
  'gmx.com',
]);

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'is.gd',
  'cutt.ly',
  'ow.ly',
  'shorturl.at',
  'rebrand.ly',
]);

const HIGH_RISK_TLDS = new Set([
  '.xyz',
  '.top',
  '.click',
  '.work',
  '.tk',
  '.ml',
  '.ga',
  '.cf',
  '.gq',
  '.zip',
  '.buzz',
  '.cam',
  '.info',
]);

const FREE_HOSTING_SUFFIXES = [
  'wixsite.com',
  'blogspot.com',
  'weebly.com',
  'wordpress.com',
  'sites.google.com',
  'carrd.co',
  'glitch.me',
  'herokuapp.com',
  'netlify.app',
  'vercel.app',
  'pages.dev',
  'docs.google.com',
  'forms.gle',
];

const TRUSTED_ATS_DOMAINS = [
  'greenhouse.io',
  'boards.greenhouse.io',
  'lever.co',
  'jobs.lever.co',
  'myworkdayjobs.com',
  'ashbyhq.com',
  'jobs.ashbyhq.com',
  'smartrecruiters.com',
  'icims.com',
  'bamboohr.com',
  'linkedin.com',
  'indeed.com',
  'naukri.com',
  'instahyre.com',
  'wellfound.com',
  'ibegin.tcs.com',
];

const IMPERSONATED_BRANDS = [
  'google',
  'microsoft',
  'amazon',
  'apple',
  'meta',
  'netflix',
  'stripe',
  'salesforce',
  'adobe',
  'oracle',
  'nvidia',
  'deloitte',
  'accenture',
  'jpmorgan',
  'goldmansachs',
  'paypal',
  'shopify',
  'airbnb',
  'uber',
  'openai',
  'anthropic',
  'infosys',
  'wipro',
  'tcs',
  'hcltech',
  'cognizant',
  'techmahindra',
  'flipkart',
  'razorpay',
  'zomato',
  'swiggy',
  'paytm',
  'meesho',
  'reliance',
  'hdfcbank',
  'icicibank',
];

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  // Check IPv4 private/link-local ranges
  const ipv4Match = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

function getRootDomain(hostname: string): string {
  const parts = hostname.toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return parts.join('.');
  return parts.slice(-2).join('.');
}

function extractEmailDomain(email?: string): string | null {
  if (!email) return null;
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf('@');
  if (atIndex === -1 || atIndex === trimmed.length - 1) return null;
  const domain = trimmed.slice(atIndex + 1);
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) return null;
  return domain;
}

export function analyzeUrlAndEmail(
  rawUrl?: string,
  recruiterEmail?: string,
  companyName?: string
): UrlAnalysisResult {
  const signals: UrlSignal[] = [];
  let domainRiskScore = 0;

  const emailDomain = extractEmailDomain(recruiterEmail);
  const isFreeEmailProvider = emailDomain ? FREE_EMAIL_PROVIDERS.has(emailDomain) : false;

  if (emailDomain && isFreeEmailProvider) {
    domainRiskScore += 28;
    signals.push({
      label: 'Free Webmail Recruiter Address',
      severity: 'danger',
      detail: `Recruiter contact uses free webmail (${emailDomain}) instead of a verifiable corporate domain.`,
    });
  } else if (emailDomain) {
    signals.push({
      label: 'Custom Corporate Email Domain',
      severity: 'info',
      detail: `Recruiter domain detected: ${emailDomain}. Verify MX/ownership alignment with official company website.`,
    });
  }

  const trimmedUrl = rawUrl?.trim() || '';
  if (!trimmedUrl) {
    return {
      providedUrl: null,
      normalizedUrl: null,
      hostname: null,
      scheme: null,
      isHttps: false,
      isValidPublicUrl: false,
      domainRiskScore: Math.min(100, domainRiskScore),
      emailDomain,
      isFreeEmailProvider,
      emailMatchesUrlDomain: null,
      signals,
    };
  }

  const candidateUrl = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;
  let parsed: URL | null = null;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    domainRiskScore += 30;
    signals.push({
      label: 'Malformed Job URL',
      severity: 'warning',
      detail: 'The supplied link could not be parsed as a standard web URL.',
    });
    return {
      providedUrl: trimmedUrl,
      normalizedUrl: null,
      hostname: null,
      scheme: null,
      isHttps: false,
      isValidPublicUrl: false,
      domainRiskScore: Math.min(100, domainRiskScore),
      emailDomain,
      isFreeEmailProvider,
      emailMatchesUrlDomain: null,
      signals,
    };
  }

  const scheme = parsed.protocol.replace(':', '').toLowerCase();
  const hostname = parsed.hostname.toLowerCase();

  if (scheme !== 'http' && scheme !== 'https') {
    domainRiskScore += 45;
    signals.push({
      label: 'Disallowed URL Scheme',
      severity: 'danger',
      detail: `Blocked unsafe scheme "${scheme}:". Only standard web http/https links are permitted.`,
    });
    return {
      providedUrl: trimmedUrl,
      normalizedUrl: null,
      hostname,
      scheme,
      isHttps: false,
      isValidPublicUrl: false,
      domainRiskScore: Math.min(100, domainRiskScore),
      emailDomain,
      isFreeEmailProvider,
      emailMatchesUrlDomain: null,
      signals,
    };
  }

  if (isPrivateOrLoopbackHost(hostname)) {
    domainRiskScore += 50;
    signals.push({
      label: 'Non-Public / Internal Hostname',
      severity: 'danger',
      detail: `Host "${hostname}" resolves to a private or loopback network address.`,
    });
    return {
      providedUrl: trimmedUrl,
      normalizedUrl: parsed.toString(),
      hostname,
      scheme,
      isHttps: scheme === 'https',
      isValidPublicUrl: false,
      domainRiskScore: Math.min(100, domainRiskScore),
      emailDomain,
      isFreeEmailProvider,
      emailMatchesUrlDomain: null,
      signals,
    };
  }

  const isHttps = scheme === 'https';
  if (!isHttps) {
    domainRiskScore += 18;
    signals.push({
      label: 'Unencrypted HTTP Link',
      severity: 'warning',
      detail: 'Application link does not enforce HTTPS encryption.',
    });
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
    domainRiskScore += 40;
    signals.push({
      label: 'Direct IP Address Host',
      severity: 'danger',
      detail: 'Job application points to a raw IP address rather than a registered domain.',
    });
  }

  const rootDomain = getRootDomain(hostname);

  if (URL_SHORTENERS.has(hostname) || URL_SHORTENERS.has(rootDomain)) {
    domainRiskScore += 25;
    signals.push({
      label: 'Obfuscated URL Shortener',
      severity: 'warning',
      detail: `Shortener domain (${hostname}) conceals the final application destination.`,
    });
  }

  const matchedFreeHost = FREE_HOSTING_SUFFIXES.find(
    (suffix) => hostname === suffix || hostname.endsWith(`.${suffix}`)
  );
  if (matchedFreeHost) {
    domainRiskScore += 26;
    signals.push({
      label: 'Free Site / Form Builder Host',
      severity: 'warning',
      detail: `Hosted on ${matchedFreeHost}. Legitimate corporate career portals rarely collect SSNs or banking details on free form/page builders.`,
    });
  }

  const tldMatch = hostname.match(/\.[a-z]{2,}$/);
  if (tldMatch && HIGH_RISK_TLDS.has(tldMatch[0])) {
    domainRiskScore += 22;
    signals.push({
      label: 'High-Risk TLD Pattern',
      severity: 'warning',
      detail: `Domain uses ${tldMatch[0]}, frequently abused in disposable recruitment phishing campaigns.`,
    });
  }

  const subdomainCount = hostname.split('.').length - 2;
  if (subdomainCount >= 3) {
    domainRiskScore += 14;
    signals.push({
      label: 'Excessive Subdomain Nesting',
      severity: 'warning',
      detail: `URL has ${subdomainCount} subdomain levels, a common phishing camouflage technique.`,
    });
  }

  if (hostname.includes('xn--')) {
    domainRiskScore += 35;
    signals.push({
      label: 'Punycode / Homoglyph Domain',
      severity: 'danger',
      detail: 'Hostname contains punycode (xn--) encoding, which can spoof legitimate brand characters.',
    });
  }

  // Brand lookalike heuristic (e.g., amazon-careers-hr.com, stripe-hiring.xyz)
  const isOfficialAts = TRUSTED_ATS_DOMAINS.some(
    (ats) => hostname === ats || hostname.endsWith(`.${ats}`)
  );
  if (!isOfficialAts) {
    for (const brand of IMPERSONATED_BRANDS) {
      if (hostname.includes(brand) && rootDomain !== `${brand}.com`) {
        domainRiskScore += 35;
        signals.push({
          label: 'Potential Brand Lookalike Domain',
          severity: 'danger',
          detail: `Hostname references "${brand}" outside the primary ${brand}.com domain (${hostname}).`,
        });
        break;
      }
    }
  } else {
    signals.push({
      label: 'Recognized ATS Platform',
      severity: 'info',
      detail: `Hosted on established applicant tracking infrastructure (${rootDomain}).`,
    });
  }

  // Hyphenated career/hiring lure patterns
  if (/(careers?|hiring|recruit|hr|onboarding|portal|apply)-(desk|team|jobs|global|us|portal)/i.test(hostname)) {
    domainRiskScore += 20;
    signals.push({
      label: 'Synthetic Recruitment Domain Pattern',
      severity: 'warning',
      detail: `Domain "${hostname}" uses multi-hyphen HR/onboarding keywords often seen in lookalike recruiting portals.`,
    });
  }

  // Check company name vs email domain alignment
  let emailMatchesUrlDomain: boolean | null = null;
  if (emailDomain && !isFreeEmailProvider) {
    const emailRoot = getRootDomain(emailDomain);
    if (!isOfficialAts) {
      emailMatchesUrlDomain = emailRoot === rootDomain;
      if (!emailMatchesUrlDomain) {
        domainRiskScore += 20;
        signals.push({
          label: 'Email & Portal Domain Mismatch',
          severity: 'warning',
          detail: `Recruiter email domain (${emailRoot}) does not match job portal domain (${rootDomain}).`,
        });
      }
    }
  }

  if (companyName && companyName.trim().length > 2 && emailDomain && !isFreeEmailProvider) {
    const cleanCompany = companyName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanEmailRoot = getRootDomain(emailDomain).split('.')[0].replace(/[^a-z0-9]/g, '');
    if (
      cleanCompany.length >= 4 &&
      cleanEmailRoot.length >= 3 &&
      !cleanEmailRoot.includes(cleanCompany.slice(0, 4)) &&
      !cleanCompany.includes(cleanEmailRoot.slice(0, 4))
    ) {
      signals.push({
        label: 'Brand-to-Email Variance',
        severity: 'info',
        detail: `Verify whether "${emailDomain}" is an authorized subsidiary or agency domain for ${companyName}.`,
      });
    }
  }

  return {
    providedUrl: trimmedUrl,
    normalizedUrl: parsed.toString(),
    hostname,
    scheme,
    isHttps,
    isValidPublicUrl: true,
    domainRiskScore: Math.min(100, domainRiskScore),
    emailDomain,
    isFreeEmailProvider,
    emailMatchesUrlDomain,
    signals,
  };
}
