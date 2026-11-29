import type { AttachmentInput } from '../types/jobshield';

export interface ImageSampleSpec {
  id: string;
  label: string;
  fileName: string;
  region: 'India' | 'Global';
  location: string;
  sourceChannel: string;
  theme: 'whatsapp' | 'poster' | 'corporate';
  headerTitle: string;
  headerSubtitle: string;
  lines: string[];
  footerNote: string;
}

export const IMAGE_SAMPLES: ImageSampleSpec[] = [
  {
    id: 'img-flipkart-whatsapp',
    label: 'WhatsApp Flipkart Task Scam (IN)',
    fileName: 'flipkart_whatsapp_task_scam.png',
    region: 'India',
    location: 'Mumbai / Pan-India',
    sourceChannel: 'Telegram / WhatsApp',
    theme: 'whatsapp',
    headerTitle: 'Flipkart Seller Desk HR (+91 98204-XXXXX)',
    headerSubtitle: 'Official Partner Recruitment · Online',
    lines: [
      'Namaste! Congratulations, your profile was shortlisted for',
      'Flipkart Part-Time Product Rating & Merchant Task Executive.',
      '',
      'Pay Scale: Earn Rs. 3,800 to Rs. 6,200 daily (Work From Home)',
      'Welcome Bonus: Rs. 180 credited instantly via UPI.',
      '',
      'To unlock VIP Merchant Order Tasks and withdraw your wallet',
      'balance, please complete a prepaid recharge of Rs. 5,000 via',
      'PhonePe / GPay to our task portal: https://flipkart-partner-tasks.top',
      '',
      'Contact Telegram Mentor: @flipkart_vip_mentor09',
    ],
    footerNote: 'Forwarded message · Reply within 30 mins to claim bonus',
  },
  {
    id: 'img-tcs-poster',
    label: 'Fake TCS Placement Poster (IN)',
    fileName: 'tcs_fake_campus_notice.png',
    region: 'India',
    location: 'Pune / Bengaluru',
    sourceChannel: 'WhatsApp / Email',
    theme: 'poster',
    headerTitle: 'TCS OFF-CAMPUS DIRECT JOINING DRIVE 2026',
    headerSubtitle: 'Role: Assistant System Engineer · Package: 7.2 LPA',
    lines: [
      'NO WRITTEN TEST · NO TECHNICAL INTERVIEW · DIRECT OFFER LETTER',
      '',
      'Eligibility: Any B.Tech / BCA / MCA / B.Sc Graduate (2023-2026)',
      'Portal Link: https://tcs-hiring-portal.work/direct-apply',
      'HR Contact: tcs.hr.onboarding@gmail.com',
      '',
      'Mandatory Step: Deposit refundable Rs. 2,499 toward background',
      'verification & laptop dispatch fee via UPI ID: tcsverify@ybl',
      'Send Aadhaar Card, PAN Copy & payment screenshot on WhatsApp.',
    ],
    footerNote: 'Urgent: Final 15 seats close today at 6:00 PM IST',
  },
  {
    id: 'img-zomato-legit',
    label: 'Legit Zomato Engineering Post (IN)',
    fileName: 'zomato_engineering_listing.png',
    region: 'India',
    location: 'Gurugram, Haryana',
    sourceChannel: 'Company Career Portal',
    theme: 'corporate',
    headerTitle: 'Zomato · Careers',
    headerSubtitle: 'Frontend Platform Engineer (React / TypeScript) · Gurugram',
    lines: [
      'Location: Gurugram, Haryana (On-site) · Full-Time',
      'Official Portal: https://www.zomato.com/careers',
      'Recruiting Contact: careers@zomato.com',
      '',
      'About the Role:',
      '- Build high-performance consumer ordering & checkout interfaces.',
      '- Optimize Core Web Vitals, accessibility, and TypeScript architecture.',
      '',
      'Hiring Process: Resume review -> 2 technical interviews -> HM round.',
      'Zomato never charges any registration, training, or device fee.',
    ],
    footerNote: 'Verified corporate careers listing · zomato.com',
  },
];

export interface PdfSampleSpec {
  id: string;
  label: string;
  fileName: string;
  region: 'India' | 'Global';
  location: string;
  sourceChannel: string;
  title: string;
  lines: string[];
}

export const PDF_SAMPLES: PdfSampleSpec[] = [
  {
    id: 'pdf-infosys-offer',
    label: 'Fake Infosys Offer Letter (PDF)',
    fileName: 'Infosys_Direct_Joining_Letter_2026.pdf',
    region: 'India',
    location: 'Bengaluru, Karnataka',
    sourceChannel: 'Email Outreach',
    title: 'INFOSYS TECHNOLOGIES - PROVISIONAL OFFER OF APPOINTMENT',
    lines: [
      'Ref: INF/OFF-CAMPUS/2026/88412',
      'Email: careers.infosys.placement@gmail.com',
      'Portal: https://infosys-campus-onboarding.xyz/register',
      '',
      'Dear Candidate,',
      'We are pleased to offer you the position of Associate Systems Engineer',
      'at Bengaluru / Remote with a CTC of INR 6,50,000 per annum.',
      'No further technical interview is required for this direct joining letter.',
      '',
      'MANDATORY ONBOARDING SECURITY DEPOSIT:',
      'To confirm your laptop dispatch and background clearance, please pay a',
      'refundable security deposit of INR 2,500 via UPI ID: infosysdesk@ybl',
      'within 3 hours of receiving this PDF offer letter.',
      '',
      'Attach your Aadhaar card, PAN card, and bank passbook front page',
      'and reply via WhatsApp or Telegram (@infosys_hr_desk) immediately.',
    ],
  },
  {
    id: 'pdf-wipro-training',
    label: 'Fake Wipro Training Fee Notice (PDF)',
    fileName: 'Wipro_Cloud_Support_Shortlist.pdf',
    region: 'India',
    location: 'Noida / Chennai',
    sourceChannel: 'Naukri / LinkedIn',
    title: 'WIPRO HR CONSULTANCY - INTERVIEW CALL LETTER',
    lines: [
      'Employer Claimed: Wipro Limited (Cloud Support Operations)',
      'Portal: https://wipro-interview-desk.site/slot-booking',
      'Contact Email: hr.wipro.consultancy@outlook.com',
      '',
      'Your resume on Naukri has been shortlisted for Junior Cloud Support Analyst.',
      'Salary Package: INR 5.4 LPA (Immediate Joining).',
      '',
      'Before your final HR round is scheduled, candidates must pay INR 1,850',
      'via Paytm or GPay toward mandatory Cloud Certification Registration Fee.',
      'Offer validity expires in 4 hours if the registration fee is unpaid.',
    ],
  },
  {
    id: 'pdf-razorpay-legit',
    label: 'Legit Razorpay Role Brief (PDF)',
    fileName: 'Razorpay_Backend_Engineer_JD.pdf',
    region: 'India',
    location: 'Bengaluru, Karnataka',
    sourceChannel: 'Company Career Portal',
    title: 'RAZORPAY SOFTWARE PRIVATE LIMITED - JOB DESCRIPTION',
    lines: [
      'Role: Senior Backend Engineer - Core Payments',
      'Location: Bengaluru, Karnataka (Hybrid)',
      'Official ATS Portal: https://boards.greenhouse.io/razorpay/jobs/519204',
      'Recruiter Email: talent@razorpay.com',
      '',
      'Overview:',
      'Design scalable Go and Java microservices powering UPI and card settlements.',
      'Partner with SRE and product teams on reliability and low-latency APIs.',
      '',
      'Interview Loop:',
      '1. 30-minute recruiter discovery call.',
      '2. Coding & distributed systems architecture rounds with engineers.',
      '3. Hiring manager conversation.',
      '',
      'Equal Opportunity & Anti-Fraud Notice:',
      'Razorpay never asks candidates for money, UPI deposits, or bank logins.',
    ],
  },
];

export async function createSampleImageAttachment(
  spec: ImageSampleSpec
): Promise<{ attachment: AttachmentInput; previewUrl: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize canvas for sample image.');
  }

  // Background
  const bg =
    spec.theme === 'whatsapp'
      ? '#0b141a'
      : spec.theme === 'poster'
        ? '#18181b'
        : '#f8fafc';
  const cardBg =
    spec.theme === 'whatsapp'
      ? '#1f2c34'
      : spec.theme === 'poster'
        ? '#27272a'
        : '#ffffff';
  const headerBg =
    spec.theme === 'whatsapp'
      ? '#005c4b'
      : spec.theme === 'poster'
        ? '#991b1b'
        : '#0f172a';
  const textColor = spec.theme === 'corporate' ? '#0f172a' : '#f1f5f9';
  const mutedColor = spec.theme === 'corporate' ? '#475569' : '#94a3b8';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer card
  ctx.fillStyle = cardBg;
  ctx.fillRect(40, 36, canvas.width - 80, canvas.height - 72);

  // Header strip
  ctx.fillStyle = headerBg;
  ctx.fillRect(40, 36, canvas.width - 80, 96);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(spec.headerTitle, 70, 80);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '16px sans-serif';
  ctx.fillText(spec.headerSubtitle, 70, 110);

  // Body lines
  ctx.fillStyle = textColor;
  ctx.font = '19px monospace';
  let y = 176;
  for (const line of spec.lines) {
    if (line.trim() !== '') {
      ctx.fillText(line, 70, y);
    }
    y += 30;
  }

  // Footer
  ctx.fillStyle = mutedColor;
  ctx.font = 'italic 15px sans-serif';
  ctx.fillText(spec.footerNote, 70, canvas.height - 62);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to render sample PNG image.'));
    }, 'image/png');
  });

  const dataUrl = canvas.toDataURL('image/png');
  const base64Data = dataUrl.split(',')[1] || '';
  const previewUrl = URL.createObjectURL(blob);

  return {
    attachment: {
      fileName: spec.fileName,
      mimeType: 'image/png',
      base64Data,
      sizeBytes: blob.size,
    },
    previewUrl,
  };
}

function escapePdfString(input: string): string {
  return input
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function stringToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function createSamplePdfAttachment(spec: PdfSampleSpec): AttachmentInput {
  const streamLines: string[] = [
    'BT',
    '/F1 14 Tf',
    '50 750 Td',
    `(${escapePdfString(spec.title)}) Tj`,
    '/F1 11 Tf',
    '0 -28 Td',
    '16 TL',
  ];

  for (const line of spec.lines) {
    if (!line.trim()) {
      streamLines.push('T*');
    } else {
      streamLines.push(`(${escapePdfString(line)}) Tj T*`);
    }
  }
  streamLines.push('ET');

  const contentStream = streamLines.join('\n');
  const encoder = new TextEncoder();
  const contentLength = encoder.encode(contentStream).length;

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${contentLength} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(encoder.encode(pdf).length);
    pdf += obj;
  }

  const xrefOffset = encoder.encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const bytes = encoder.encode(pdf);
  return {
    fileName: spec.fileName,
    mimeType: 'application/pdf',
    base64Data: stringToBase64(bytes),
    sizeBytes: bytes.length,
  };
}
