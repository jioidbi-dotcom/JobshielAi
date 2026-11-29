import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type {
  CompanyVerifyInput,
  CreateReportInput,
  ScanInput,
} from './src/types/jobshield.ts';
import {
  addReport,
  addScan,
  addVerification,
  confirmReport,
  getDashboardMetrics,
  listReports,
  listScans,
  listVerifications,
} from './server/db/store.ts';
import { verifyCompanyIdentity } from './server/services/companyVerification.ts';
import { formatGeminiError } from './server/services/geminiClient.ts';
import { runRiskEngine } from './server/services/riskEngine.ts';
import { analyzeUrlAndEmail } from './server/services/urlAnalyzer.ts';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use((req, res, next) => {
    if (req.path === '/api/scan') {
      express.json({ limit: '16mb' })(req, res, next);
      return;
    }
    express.json({ limit: '256kb' })(req, res, next);
  });

  // Dashboard telemetry endpoint
  app.get('/api/dashboard', (_req, res) => {
    try {
      res.json(getDashboardMetrics());
    } catch (error) {
      res.status(500).json({ error: 'Failed to load dashboard metrics.' });
    }
  });

  // Quick URL & email pre-check (deterministic, zero external network call)
  app.post('/api/url/analyze', (req, res) => {
    const { url, recruiterEmail, companyName } = req.body ?? {};
    if (url !== undefined && typeof url !== 'string') {
      res.status(400).json({ error: 'URL must be a string.' });
      return;
    }
    const result = analyzeUrlAndEmail(
      typeof url === 'string' ? url : undefined,
      typeof recruiterEmail === 'string' ? recruiterEmail : undefined,
      typeof companyName === 'string' ? companyName : undefined
    );
    res.json(result);
  });

  // List recent scans
  app.get('/api/scans', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const level = typeof req.query.level === 'string' ? req.query.level.trim() : '';
    let scans = listScans();
    if (level && level !== 'All') {
      scans = scans.filter((s) => s.riskLevel === level);
    }
    if (q) {
      scans = scans.filter(
        (s) =>
          s.jobTitle.toLowerCase().includes(q) ||
          s.companyName.toLowerCase().includes(q) ||
          s.scamTaxonomy.toLowerCase().includes(q) ||
          s.jobUrl.toLowerCase().includes(q)
      );
    }
    res.json({ scans });
  });

  const ALLOWED_ATTACHMENT_MIMES = new Set([
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/pdf',
  ]);
  const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024;

  // Run full AI + heuristic job posting scan (text, screenshot image, or PDF)
  app.post('/api/scan', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Partial<ScanInput>;
      const content = typeof body.content === 'string' ? body.content.trim() : '';
      const jobTitle = typeof body.jobTitle === 'string' ? body.jobTitle.trim() : '';
      const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : '';

      let validatedAttachment: ScanInput['attachment'] | undefined;
      if (body.attachment) {
        const rawMime = typeof body.attachment.mimeType === 'string' ? body.attachment.mimeType : '';
        const rawBase64 =
          typeof body.attachment.base64Data === 'string'
            ? body.attachment.base64Data.replace(/\s+/g, '')
            : '';
        const rawName =
          typeof body.attachment.fileName === 'string'
            ? body.attachment.fileName.replace(/[^\w.\- ]+/g, '_').slice(0, 120)
            : 'upload';

        if (!ALLOWED_ATTACHMENT_MIMES.has(rawMime)) {
          res.status(400).json({
            error: 'Unsupported file type. Upload a PNG, JPEG, WEBP screenshot or a PDF document.',
          });
          return;
        }
        if (!rawBase64 || !/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
          res.status(400).json({ error: 'Invalid file encoding.' });
          return;
        }

        const approxBytes = Math.floor((rawBase64.length * 3) / 4);
        if (approxBytes > MAX_ATTACHMENT_BYTES) {
          res.status(400).json({ error: 'Attachment exceeds the 8 MB file size limit.' });
          return;
        }

        validatedAttachment = {
          fileName: rawName || 'attachment',
          mimeType: rawMime as NonNullable<ScanInput['attachment']>['mimeType'],
          base64Data: rawBase64,
          sizeBytes: approxBytes,
        };
      }

      if (!validatedAttachment && content.length < 20) {
        res.status(400).json({
          error:
            'Paste at least 20 characters of text or upload a job screenshot / PDF document.',
        });
        return;
      }
      if (content.length > 20000) {
        res.status(400).json({ error: 'Content exceeds 20,000 character limit.' });
        return;
      }

      const region = body.region === 'Global' ? 'Global' : 'India';
      const location = typeof body.location === 'string' ? body.location.trim() : '';
      const inputMode =
        validatedAttachment?.mimeType === 'application/pdf'
          ? 'pdf'
          : validatedAttachment
            ? 'image'
            : 'text';

      const input: ScanInput = {
        jobTitle,
        companyName,
        recruiterEmail: typeof body.recruiterEmail === 'string' ? body.recruiterEmail.trim() : '',
        jobUrl: typeof body.jobUrl === 'string' ? body.jobUrl.trim() : '',
        sourceChannel:
          typeof body.sourceChannel === 'string' && body.sourceChannel.trim()
            ? body.sourceChannel.trim()
            : inputMode === 'pdf'
              ? 'PDF Offer Letter'
              : inputMode === 'image'
                ? 'Image Upload'
                : 'Job Board / Email',
        region,
        location,
        inputMode,
        content,
        attachment: validatedAttachment,
      };

      const analysis = await runRiskEngine(input);
      const saved = addScan({
        id: `scn_${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
        jobTitle: analysis.detectedJobTitle,
        companyName: analysis.detectedCompanyName,
        recruiterEmail: analysis.detectedRecruiterEmail,
        jobUrl: analysis.detectedJobUrl,
        sourceChannel: input.sourceChannel || 'Job Board / Email',
        region: input.region,
        location: input.location || undefined,
        inputMode,
        attachmentMeta: validatedAttachment
          ? {
              fileName: validatedAttachment.fileName,
              mimeType: validatedAttachment.mimeType,
              sizeBytes: validatedAttachment.sizeBytes,
            }
          : undefined,
        riskScore: analysis.riskScore,
        riskLevel: analysis.riskLevel,
        confidence: analysis.confidence,
        scamTaxonomy: analysis.scamTaxonomy,
        summary: analysis.summary,
        recommendedAction: analysis.recommendedAction,
        redFlags: analysis.redFlags,
        legitimacySignals: analysis.legitimacySignals,
        deterministicFeatures: analysis.deterministicFeatures,
        urlAnalysis: analysis.urlAnalysis,
        snippet: (content || analysis.extractedText).slice(0, 220).replace(/\s+/g, ' '),
      });

      res.status(201).json({ scan: saved });
    } catch (error) {
      const { statusCode, message } = formatGeminiError(error);
      res.status(statusCode).json({ error: message });
    }
  });

  // List company verification history
  app.get('/api/company/verifications', (_req, res) => {
    res.json({ verifications: listVerifications() });
  });

  // Live Google Search grounded company verification
  app.post('/api/company/verify', async (req, res) => {
    try {
      const body = (req.body ?? {}) as Partial<CompanyVerifyInput>;
      const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : '';
      if (companyName.length < 2 || companyName.length > 160) {
        res.status(400).json({ error: 'Enter a valid company name (2–160 characters).' });
        return;
      }

      const input: CompanyVerifyInput = {
        companyName,
        claimedDomain: typeof body.claimedDomain === 'string' ? body.claimedDomain.trim() : '',
        recruiterEmail: typeof body.recruiterEmail === 'string' ? body.recruiterEmail.trim() : '',
      };

      const result = await verifyCompanyIdentity(input);
      const saved = addVerification({
        id: `ver_${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
        companyName: input.companyName,
        claimedDomain: input.claimedDomain || '',
        recruiterEmail: input.recruiterEmail || '',
        ...result,
      });

      res.status(201).json({ verification: saved });
    } catch (error) {
      const { statusCode, message } = formatGeminiError(error);
      res.status(statusCode).json({ error: message });
    }
  });

  // Community scam reports
  app.get('/api/reports', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const severity = typeof req.query.severity === 'string' ? req.query.severity.trim() : '';
    let reports = listReports();
    if (severity && severity !== 'All') {
      reports = reports.filter((r) => r.severity === severity);
    }
    if (q) {
      reports = reports.filter(
        (r) =>
          r.companyClaimed.toLowerCase().includes(q) ||
          r.jobTitle.toLowerCase().includes(q) ||
          r.scamType.toLowerCase().includes(q) ||
          r.domainOrContact.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q)
      );
    }
    res.json({ reports });
  });

  app.post('/api/reports', (req, res) => {
    const body = (req.body ?? {}) as Partial<CreateReportInput>;
    const companyClaimed =
      typeof body.companyClaimed === 'string' ? body.companyClaimed.trim() : '';
    const jobTitle = typeof body.jobTitle === 'string' ? body.jobTitle.trim() : '';
    const scamType = typeof body.scamType === 'string' ? body.scamType.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const domainOrContact =
      typeof body.domainOrContact === 'string' ? body.domainOrContact.trim() : '';
    const channel = typeof body.channel === 'string' ? body.channel.trim() : 'Other';
    const severity =
      body.severity === 'Critical' || body.severity === 'High' || body.severity === 'Medium'
        ? body.severity
        : 'High';

    if (companyClaimed.length < 2 || jobTitle.length < 2 || description.length < 15) {
      res.status(400).json({
        error: 'Company name, job title, and a description (15+ characters) are required.',
      });
      return;
    }

    const region = body.region === 'Global' ? 'Global' : 'India';
    const location = typeof body.location === 'string' ? body.location.trim() : '';

    const report = addReport({
      companyClaimed,
      jobTitle,
      scamType: scamType || 'Suspicious Recruitment',
      severity,
      channel: channel || 'Email / Messaging',
      region,
      location: location || undefined,
      domainOrContact: domainOrContact || 'Not specified',
      description,
    });

    res.status(201).json({ report });
  });

  app.post('/api/reports/:id/confirm', (req, res) => {
    const reportId = req.params.id;
    const updated = confirmReport(reportId);
    if (!updated) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    res.json({ report: updated });
  });

  // Never let unmatched /api/* requests fall through to Vite SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Ensure body-parser / Express middleware errors on /api return JSON instead of HTML
  app.use(
    (
      err: Error & { status?: number; statusCode?: number; type?: string },
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (!req.path.startsWith('/api')) {
        next(err);
        return;
      }
      if (err.type === 'entity.too.large' || err.status === 413) {
        res.status(413).json({
          error: 'Uploaded payload is too large. Keep images and PDFs under 8 MB.',
        });
        return;
      }
      if (err instanceof SyntaxError || err.type === 'entity.parse.failed') {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }
      const status = err.statusCode || err.status || 500;
      res.status(status).json({ error: err.message || 'Internal server error.' });
    }
  );

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JobShield AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
