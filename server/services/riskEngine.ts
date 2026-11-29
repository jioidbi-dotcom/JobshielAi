import { Type } from '@google/genai';
import type {
  DeterministicFeature,
  RedFlagItem,
  RiskLevel,
  ScanInput,
  UrlAnalysisResult,
} from '../../src/types/jobshield.ts';
import { getGeminiClient, withGeminiRetry } from './geminiClient.ts';
import { analyzeUrlAndEmail } from './urlAnalyzer.ts';

interface FeatureRule {
  id: string;
  label: string;
  weight: number;
  pattern: RegExp;
}

const FEATURE_RULES: FeatureRule[] = [
  {
    id: 'equipment_check',
    label: 'Home-Office Equipment Check / Vendor Deposit',
    weight: 35,
    pattern:
      /\b(mobile\s*check|e-?check|send\s*(you\s*)?a\s*check|accredited\s*vendor|home\s*office\s*equipment|macbook\s*pro.*vendor|deposit\s*the\s*check|reimburse.*vendor)\b/i,
  },
  {
    id: 'upfront_fee',
    label: 'Upfront Training / Background / UPI Security Deposit',
    weight: 34,
    pattern:
      /\b(training\s*fee|registration\s*fee|processing\s*fee|refundable\s*deposit|security\s*deposit|pay\s*for\s*background\s*check|starter\s*kit\s*fee|laptop\s*deposit|upi\s*id|gpay|phonepe|paytm\s*transfer|crypto\s*wallet\s*deposit|usdt|bitcoin\s*payment)\b/i,
  },
  {
    id: 'off_platform_chat',
    label: 'Off-Platform Encrypted Chat Interview',
    weight: 26,
    pattern:
      /\b(telegram|whatsapp|signal\s*app|wire\s*messenger|google\s*hangouts|interview\s*via\s*text|text-only\s*interview)\b/i,
  },
  {
    id: 'pii_harvesting',
    label: 'Early Sensitive Identity / Aadhaar / PAN / Banking Request',
    weight: 30,
    pattern:
      /\b(social\s*security\s*number|ssn\b|aadhaar|pan\s*card\s*copy|routing\s*number|ifsc\s*code|bank\s*login|driver'?s?\s*license\s*photo|passport\s*copy\s*before\s*interview|credit\s*score\s*link)\b/i,
  },
  {
    id: 'urgency_pressure',
    label: 'Artificial Urgency / Immediate Offer Pressure',
    weight: 18,
    pattern:
      /\b(offer\s*expires\s*in\s*\d+\s*hours?|urgent\s*hiring|immediate\s*start\s*today|no\s*interview\s*required|hired\s*on\s*the\s*spot|reply\s*within\s*2\s*hours|direct\s*joining\s*letter)\b/i,
  },
  {
    id: 'unrealistic_pay',
    label: 'Unrealistic Pay for Entry-Level / Minimal Effort',
    weight: 22,
    pattern:
      /\b(\$[4-9]\d\s*[-–/]\s*\$?\d+\s*(per\s*hour|\/\s*hr)|earn\s*\$\d{3,4}\s*(daily|per\s*day)|earn\s*(₹|rs\.?)\s*[3-9],?\d{3}\s*(daily|per\s*day)|no\s*experience\s*needed.*\$[5-9]\d\/hr|data\s*entry.*\$[4-9]\d\/hr)\b/i,
  },
  {
    id: 'task_scam',
    label: 'Task Optimization / App Rating / Merchant Order Trap',
    weight: 32,
    pattern:
      /\b(app\s*optimization|product\s*boosting|merchant\s*order\s*tasks|vip\s*task\s*level|recharge\s*balance\s*to\s*withdraw|commission\s*per\s*click|prepaid\s*task\s*slab|hotel\s*review\s*task)\b/i,
  },
];

export function extractDeterministicFeatures(text: string): DeterministicFeature[] {
  const features: DeterministicFeature[] = [];
  for (const rule of FEATURE_RULES) {
    const match = text.match(rule.pattern);
    if (match) {
      features.push({
        id: rule.id,
        label: rule.label,
        weight: rule.weight,
        matchedText: match[0],
      });
    }
  }
  return features;
}

export interface RiskEngineOutput {
  detectedJobTitle: string;
  detectedCompanyName: string;
  detectedRecruiterEmail: string;
  detectedJobUrl: string;
  extractedText: string;
  riskScore: number;
  riskLevel: RiskLevel;
  confidence: number;
  scamTaxonomy: string;
  summary: string;
  recommendedAction: string;
  redFlags: RedFlagItem[];
  legitimacySignals: string[];
  deterministicFeatures: DeterministicFeature[];
  urlAnalysis: UrlAnalysisResult;
}

function normalizeRiskLevel(score: number): RiskLevel {
  if (score >= 78) return 'Critical';
  if (score >= 52) return 'High';
  if (score >= 25) return 'Medium';
  return 'Low';
}

export async function runRiskEngine(input: ScanInput): Promise<RiskEngineOutput> {
  const hasAttachment = Boolean(input.attachment?.base64Data);
  const initialText = [
    input.jobTitle ? `Job Title: ${input.jobTitle}` : '',
    input.companyName ? `Company: ${input.companyName}` : '',
    input.recruiterEmail ? `Recruiter Email: ${input.recruiterEmail}` : '',
    input.jobUrl ? `Posting URL: ${input.jobUrl}` : '',
    input.sourceChannel ? `Channel: ${input.sourceChannel}` : '',
    input.content ? `\nSubmitted Text:\n${input.content}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const preUrlAnalysis = analyzeUrlAndEmail(input.jobUrl, input.recruiterEmail, input.companyName);
  const preFeatures = extractDeterministicFeatures(initialText);

  const ai = getGeminiClient();

  const textPrompt = `Analyze the submitted job listing, offer letter, or recruiter message (including any attached screenshot image or PDF document) for employment fraud and phishing indicators.

User-Provided Metadata & Notes:
${initialText || 'No text notes provided — inspect the attached screenshot/PDF directly.'}

Automated Pre-Scan Heuristics (from user-entered fields):
- URL / Email domain risk score: ${preUrlAnalysis.domainRiskScore}/100
- URL & Domain signals: ${preUrlAnalysis.signals.map((s) => `[${s.severity.toUpperCase()}] ${s.label}: ${s.detail}`).join(' | ') || 'None'}
- Matched lexical rules: ${preFeatures.map((f) => `${f.label} ("${f.matchedText}")`).join(', ') || 'None'}

Instructions:
1. If an image screenshot or PDF document is attached, read ALL visible text, logos, headers, URLs, email addresses, UPI handles, phone numbers, salary claims, and terms inside it carefully.
2. Extract the job title, company name, any visible recruiter email, any visible URL, and a concise plain-text transcript (extractedText) of the attached job posting/letter if an attachment is present.
3. Evaluate semantic manipulation, brand impersonation, forged offer letter templates, UPI/bank/crypto fee traps, off-platform Telegram/WhatsApp interviews, compensation realism, and PII harvesting.
4. Provide an accurate riskScore (0-100, where 0-24 is Low, 25-51 is Medium, 52-77 is High, 78-100 is Critical).
5. Cite exact verbatim phrases from the text or attachment in evidenceQuote for redFlags.
6. If legitimate, score it Low and list clear legitimacySignals.`;

  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (hasAttachment && input.attachment) {
    parts.push({
      inlineData: {
        mimeType: input.attachment.mimeType,
        data: input.attachment.base64Data,
      },
    });
  }
  parts.push({ text: textPrompt });

  const response = await withGeminiRetry(() =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
    config: {
      systemInstruction:
        'You are JobShield AI, a senior employment fraud and document forensics analyst. Inspect text, screenshots, and PDF offer letters accurately and output structured JSON.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          extractedJobTitle: {
            type: Type.STRING,
            description: 'Job title detected in the text or attachment.',
          },
          extractedCompanyName: {
            type: Type.STRING,
            description: 'Company or employer name detected in the text or attachment.',
          },
          extractedEmail: {
            type: Type.STRING,
            description: 'Recruiter email address detected, or empty string if none.',
          },
          extractedUrl: {
            type: Type.STRING,
            description: 'Application or company URL detected, or empty string if none.',
          },
          extractedText: {
            type: Type.STRING,
            description: 'Concise verbatim excerpt/transcript of the posting or document (max 600 chars).',
          },
          riskScore: {
            type: Type.INTEGER,
            description: 'Overall fraud risk score from 0 (safe) to 100 (confirmed scam).',
          },
          riskLevel: {
            type: Type.STRING,
            description: 'One of: Low, Medium, High, Critical.',
          },
          confidence: {
            type: Type.INTEGER,
            description: 'Analyst confidence score from 50 to 99.',
          },
          scamTaxonomy: {
            type: Type.STRING,
            description:
              'Primary classification such as Legitimate Posting, UPI Placement / Security Deposit Scam, Prepaid Task / UPI Commission Scam, Fake Check / Equipment Scam, Brand Impersonation Phishing, or Identity / PII Harvesting.',
          },
          summary: {
            type: Type.STRING,
            description: 'Two-sentence plain-language executive verdict.',
          },
          recommendedAction: {
            type: Type.STRING,
            description: 'Concrete, actionable guidance for the job seeker.',
          },
          redFlags: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                severity: { type: Type.STRING, description: 'Medium, High, or Critical' },
                evidenceQuote: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['category', 'severity', 'evidenceQuote', 'explanation'],
            },
          },
          legitimacySignals: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'riskScore',
          'riskLevel',
          'confidence',
          'scamTaxonomy',
          'summary',
          'recommendedAction',
          'redFlags',
          'legitimacySignals',
        ],
      },
    },
    })
  );

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty analysis payload.');
  }
  if (rawText.startsWith('<')) {
    throw new Error('Upstream AI service returned an HTML error page. Please retry shortly.');
  }

  const fencedMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const rawJson = (fencedMatch ? fencedMatch[1] : rawText).trim();

  let parsed: {
    extractedJobTitle?: string;
    extractedCompanyName?: string;
    extractedEmail?: string;
    extractedUrl?: string;
    extractedText?: string;
    riskScore: number;
    riskLevel: string;
    confidence: number;
    scamTaxonomy: string;
    summary: string;
    recommendedAction: string;
    redFlags: Array<{
      category: string;
      severity: string;
      evidenceQuote: string;
      explanation: string;
    }>;
    legitimacySignals: string[];
  };

  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('AI analysis returned an unreadable response format. Please retry.');
  }

  const detectedJobTitle =
    input.jobTitle?.trim() || parsed.extractedJobTitle?.trim() || 'Untitled Role';
  const detectedCompanyName =
    input.companyName?.trim() || parsed.extractedCompanyName?.trim() || 'Unknown Employer';
  const detectedRecruiterEmail =
    input.recruiterEmail?.trim() || parsed.extractedEmail?.trim() || '';
  const detectedJobUrl = input.jobUrl?.trim() || parsed.extractedUrl?.trim() || '';
  const extractedText = (parsed.extractedText?.trim() || input.content || '').slice(0, 600);

  // Run deterministic domain & lexical checks on combined user + extracted content
  const urlAnalysis = analyzeUrlAndEmail(
    detectedJobUrl,
    detectedRecruiterEmail,
    detectedCompanyName
  );
  const deterministicFeatures = extractDeterministicFeatures(
    `${initialText}\n${extractedText}\n${detectedJobUrl}\n${detectedRecruiterEmail}`
  );
  const heuristicPoints = deterministicFeatures.reduce((sum, f) => sum + f.weight, 0);
  const heuristicScore = Math.min(
    100,
    Math.round(heuristicPoints * 0.85 + urlAnalysis.domainRiskScore * 0.45)
  );

  const boundedAiScore = Math.max(0, Math.min(100, Math.round(Number(parsed.riskScore) || 0)));
  const finalScore = Math.max(
    boundedAiScore,
    deterministicFeatures.length >= 2 || urlAnalysis.domainRiskScore >= 50
      ? Math.min(100, Math.round((boundedAiScore + heuristicScore) / 2))
      : boundedAiScore
  );

  const normalizedFlags: RedFlagItem[] = (parsed.redFlags || []).map((flag) => ({
    category: flag.category || 'Fraud Signal',
    severity:
      flag.severity === 'Critical' || flag.severity === 'High' || flag.severity === 'Medium'
        ? flag.severity
        : 'High',
    evidenceQuote: flag.evidenceQuote || '',
    explanation: flag.explanation || '',
  }));

  return {
    detectedJobTitle,
    detectedCompanyName,
    detectedRecruiterEmail,
    detectedJobUrl,
    extractedText,
    riskScore: finalScore,
    riskLevel: normalizeRiskLevel(finalScore),
    confidence: Math.max(50, Math.min(99, Math.round(Number(parsed.confidence) || 85))),
    scamTaxonomy: parsed.scamTaxonomy || 'Unclassified',
    summary: parsed.summary,
    recommendedAction: parsed.recommendedAction,
    redFlags: normalizedFlags,
    legitimacySignals: Array.isArray(parsed.legitimacySignals) ? parsed.legitimacySignals : [],
    deterministicFeatures,
    urlAnalysis,
  };
}
