import type {
  CompanyVerifyInput,
  GroundingSource,
} from '../../src/types/jobshield.ts';
import { getGeminiClient, withGeminiRetry } from './geminiClient.ts';
import { analyzeUrlAndEmail } from './urlAnalyzer.ts';

export interface CompanyVerificationOutput {
  verificationStatus: 'Verified' | 'Caution' | 'Unverified' | 'Impersonation Risk';
  trustScore: number;
  officialDomainDetected: string | null;
  domainConsistency: string;
  summary: string;
  findings: string[];
  warningSigns: string[];
  sources: GroundingSource[];
}

function isSafeHttpUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function extractJsonBlock(rawText: string): Record<string, unknown> | null {
  const fenced = rawText.match(/```json\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : rawText.trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function verifyCompanyIdentity(
  input: CompanyVerifyInput
): Promise<CompanyVerificationOutput> {
  const urlCheck = analyzeUrlAndEmail(
    input.claimedDomain,
    input.recruiterEmail,
    input.companyName
  );

  const ai = getGeminiClient();

  const prompt = `Verify the legitimacy of this employer and recruiter identity using live web search.

Company Name: ${input.companyName}
Claimed Website / Domain: ${input.claimedDomain || 'Not provided'}
Recruiter Email: ${input.recruiterEmail || 'Not provided'}

Automated Domain / Email Pre-Check Signals:
${urlCheck.signals.map((s) => `- [${s.severity.toUpperCase()}] ${s.label}: ${s.detail}`).join('\n') || '- No domain or email provided.'}

Search the web for:
1. The official corporate website and careers page for "${input.companyName}".
2. Whether the claimed domain or recruiter email domain legitimately belongs to "${input.companyName}".
3. Any known employment scam alerts, impersonation advisories, or lookalike domain warnings associated with this company or domain.

Return ONLY a valid JSON object inside a \`\`\`json code block with this exact schema:
{
  "verificationStatus": "Verified" | "Caution" | "Unverified" | "Impersonation Risk",
  "trustScore": <integer 0-100>,
  "officialDomainDetected": "<primary official domain like example.com or null>",
  "domainConsistency": "<1-sentence comparison between official domain, claimed domain, and recruiter email>",
  "summary": "<2-sentence verification summary>",
  "findings": ["<fact 1>", "<fact 2>", "<fact 3>"],
  "warningSigns": ["<warning 1 if any>"]
}`;

  const response = await withGeminiRetry(() =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        systemInstruction:
          'You are an employment intelligence analyst. Verify employer legitimacy objectively using Google Search results. Never fabricate URLs or domains.',
      },
    })
  );

  const text = response.text ?? '';
  const parsed = extractJsonBlock(text);

  const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seenUrls = new Set<string>();
  const sources: GroundingSource[] = [];
  for (const chunk of rawChunks) {
    const web = chunk.web;
    if (web?.uri && isSafeHttpUrl(web.uri) && !seenUrls.has(web.uri)) {
      seenUrls.add(web.uri);
      sources.push({
        title: web.title?.trim() || new URL(web.uri).hostname,
        url: web.uri,
      });
    }
  }

  if (!parsed) {
    return {
      verificationStatus: urlCheck.domainRiskScore >= 40 ? 'Impersonation Risk' : 'Caution',
      trustScore: Math.max(15, 70 - urlCheck.domainRiskScore),
      officialDomainDetected: null,
      domainConsistency:
        urlCheck.signals[0]?.detail ||
        'Could not confirm domain alignment automatically; review search citations below.',
      summary: text.slice(0, 320) || 'Completed web verification lookup.',
      findings: urlCheck.signals.map((s) => `${s.label}: ${s.detail}`),
      warningSigns: urlCheck.signals
        .filter((s) => s.severity !== 'info')
        .map((s) => s.detail),
      sources: sources.slice(0, 6),
    };
  }

  const allowedStatuses = new Set([
    'Verified',
    'Caution',
    'Unverified',
    'Impersonation Risk',
  ]);
  const rawStatus = String(parsed.verificationStatus || 'Caution');
  const verificationStatus = (
    allowedStatuses.has(rawStatus) ? rawStatus : 'Caution'
  ) as CompanyVerificationOutput['verificationStatus'];

  const trustScore = Math.max(
    0,
    Math.min(100, Math.round(Number(parsed.trustScore) || 50))
  );

  return {
    verificationStatus,
    trustScore,
    officialDomainDetected:
      typeof parsed.officialDomainDetected === 'string' && parsed.officialDomainDetected.trim()
        ? parsed.officialDomainDetected.trim()
        : null,
    domainConsistency:
      typeof parsed.domainConsistency === 'string'
        ? parsed.domainConsistency
        : 'Domain alignment checked against search results.',
    summary:
      typeof parsed.summary === 'string'
        ? parsed.summary
        : 'Employer verification completed.',
    findings: Array.isArray(parsed.findings)
      ? parsed.findings.map(String).filter(Boolean)
      : [],
    warningSigns: Array.isArray(parsed.warningSigns)
      ? parsed.warningSigns.map(String).filter(Boolean)
      : [],
    sources: sources.slice(0, 8),
  };
}
