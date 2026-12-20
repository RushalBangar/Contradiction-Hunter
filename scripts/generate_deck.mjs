import PptxGenJS from 'pptxgenjs';

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE'; // 13.333" x 7.5"
pptx.author = 'Contradiction Hunter Team';
pptx.title = 'Contradiction Hunter — Cross-Statement Fact Checker (FOR07)';
pptx.subject = 'Cross-Statement Fact Checker';

// Archival-editorial palette matching the web app
const C = {
  bg: 'F7F8FA',
  white: 'FFFFFF',
  ink: '111827',
  body: '374151',
  muted: '64748B',
  border: 'E2E6EC',
  navy: '1E3A5F',
  navySoft: 'F0F4F8',
  red: 'B91C1C',
  redSoft: 'FEF2F2',
  amber: 'B45309',
  amberSoft: 'FFFBEB',
  green: '15803D',
  greenSoft: 'F0FDF4',
  slateSoft: 'ECEEF2',
};

const FONT_DISPLAY = 'Georgia';
const FONT_BODY = 'Arial';
const FONT_MONO = 'Courier New';

function addChrome(slide, slideNum, kicker) {
  slide.background = { color: C.bg };

  // Subtle top accent hairline
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.06,
    fill: { color: C.navy },
    line: { color: C.navy, width: 0 },
  });

  // Top header metadata
  slide.addText('Contradiction Hunter', {
    x: 0.65,
    y: 0.28,
    w: 4.5,
    h: 0.3,
    fontFace: FONT_DISPLAY,
    fontSize: 12,
    bold: true,
    color: C.navy,
  });

  slide.addText(kicker, {
    x: 5.5,
    y: 0.28,
    w: 7.18,
    h: 0.3,
    align: 'right',
    fontFace: FONT_MONO,
    fontSize: 9.5,
    color: C.muted,
  });

  // Divider line under header
  slide.addShape(pptx.ShapeType.rect, {
    x: 0.65,
    y: 0.64,
    w: 12.03,
    h: 0.015,
    fill: { color: C.border },
    line: { width: 0 },
  });

  // Footer
  slide.addShape(pptx.ShapeType.rect, {
    x: 0.65,
    y: 7.0,
    w: 12.03,
    h: 0.012,
    fill: { color: C.border },
    line: { width: 0 },
  });

  slide.addText('FOR07  ·  Synthetic Data Prototype  ·  Human-in-the-Loop Verification', {
    x: 0.65,
    y: 7.08,
    w: 9.0,
    h: 0.26,
    fontFace: FONT_BODY,
    fontSize: 8.5,
    color: C.muted,
  });

  slide.addText(`0${slideNum} / 07`, {
    x: 11.4,
    y: 7.08,
    w: 1.28,
    h: 0.26,
    align: 'right',
    fontFace: FONT_MONO,
    fontSize: 8.5,
    color: C.muted,
  });
}

function addCard(slide, x, y, w, h, fillColor = C.white, borderColor = C.border) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h,
    rectRadius: 0.06,
    fill: { color: fillColor },
    line: { color: borderColor, width: 0.8 },
  });
}

// ---------------------------------------------------------------------------
// SLIDE 1 — Problem Statement (with Hero Product Framing)
// ---------------------------------------------------------------------------
{
  const s = pptx.addSlide();
  addChrome(s, 1, 'PROBLEM STATEMENT  ·  FOR07');

  // Left hero column
  s.addText('Contradiction\nHunter', {
    x: 0.65,
    y: 1.15,
    w: 6.2,
    h: 1.55,
    fontFace: FONT_DISPLAY,
    fontSize: 44,
    bold: true,
    color: C.ink,
    lineSpacingMultiple: 0.96,
  });

  s.addText('Cross-Statement Fact Checker for High-Stakes Reviews', {
    x: 0.65,
    y: 2.82,
    w: 6.1,
    h: 0.4,
    fontFace: FONT_BODY,
    fontSize: 15,
    color: C.navy,
    bold: true,
  });

  s.addText(
    'Investigators, auditors, claim reviewers, and journalists routinely cross-check scattered transcripts, reports, and system logs where conflicting dates, times, locations, quantities, and sequences hide in plain text.',
    {
      x: 0.65,
      y: 3.35,
      w: 5.95,
      h: 1.1,
      fontFace: FONT_BODY,
      fontSize: 13.5,
      color: C.body,
      lineSpacingMultiple: 1.28,
    }
  );

  // Three concise pain points
  const pains = [
    ['01', 'Slow manual cross-checking', 'Comparing 4+ multi-page narratives against raw timestamps takes hours per dossier.'],
    ['02', 'High false-positive risk', 'Human rounding ("about a dozen") and perception gaps get mistaken for hard contradictions.'],
    ['03', 'Context gets lost', 'Spreadsheet summaries detach quotes from their surrounding paragraphs and innocent explanations.'],
  ];

  let py = 4.68;
  for (const [num, title, desc] of pains) {
    s.addText(num, {
      x: 0.65,
      y: py,
      w: 0.45,
      h: 0.35,
      fontFace: FONT_MONO,
      fontSize: 11,
      bold: true,
      color: C.navy,
    });
    s.addText(title, {
      x: 1.15,
      y: py - 0.02,
      w: 5.3,
      h: 0.28,
      fontFace: FONT_BODY,
      fontSize: 12.5,
      bold: true,
      color: C.ink,
    });
    s.addText(desc, {
      x: 1.15,
      y: py + 0.24,
      w: 5.35,
      h: 0.38,
      fontFace: FONT_BODY,
      fontSize: 10.5,
      color: C.muted,
      lineSpacingMultiple: 1.15,
    });
    py += 0.74;
  }

  // Right visual example card mimicking the live app side-by-side highlight
  addCard(s, 7.05, 1.15, 5.63, 5.45, C.white, C.border);

  s.addText('REAL CONFLICT EXAMPLE  ·  SYN-2026-014', {
    x: 7.4,
    y: 1.48,
    w: 4.9,
    h: 0.24,
    fontFace: FONT_MONO,
    fontSize: 9,
    color: C.muted,
  });

  s.addText('Wing B power failure differs by 16 minutes', {
    x: 7.4,
    y: 1.78,
    w: 4.95,
    h: 0.68,
    fontFace: FONT_DISPLAY,
    fontSize: 19,
    bold: true,
    color: C.ink,
  });

  // Statement A snippet box
  addCard(s, 7.4, 2.66, 4.93, 1.32, C.redSoft, 'FECACA');
  s.addText('Statement A  ·  R. Menon (Employee)', {
    x: 7.62,
    y: 2.82,
    w: 4.5,
    h: 0.24,
    fontFace: FONT_BODY,
    fontSize: 10,
    bold: true,
    color: C.red,
  });
  s.addText(
    '"At 21:40, the corridor lights flickered and the main power cut out entirely across Wing B, which left the badge readers dead."',
    {
      x: 7.62,
      y: 3.12,
      w: 4.48,
      h: 0.72,
      fontFace: FONT_BODY,
      fontSize: 11,
      color: '7F1D1D',
      italic: true,
      lineSpacingMultiple: 1.2,
    }
  );

  // Statement D snippet box
  addCard(s, 7.4, 4.18, 4.93, 1.18, C.navySoft, 'CBD5E1');
  s.addText('System Log D  ·  Automated Access Control', {
    x: 7.62,
    y: 4.34,
    w: 4.5,
    h: 0.24,
    fontFace: FONT_BODY,
    fontSize: 10,
    bold: true,
    color: C.navy,
  });
  s.addText('"MAIN-BREAKER-B: Utility power drop logged at 21:56:40. Keycard #409 granted entry at 21:53:12 with backup voltage nominal."', {
    x: 7.62,
    y: 4.64,
    w: 4.48,
    h: 0.58,
    fontFace: FONT_MONO,
    fontSize: 9.5,
    color: C.ink,
    lineSpacingMultiple: 1.2,
  });

  // Ethical safeguard footer note inside card
  s.addText(
    'Neutral framing: Automated flags indicate textual inconsistencies for human review — never proof of deception or wrongdoing.',
    {
      x: 7.4,
      y: 5.64,
      w: 4.93,
      h: 0.6,
      fontFace: FONT_BODY,
      fontSize: 10,
      color: C.muted,
      lineSpacingMultiple: 1.2,
    }
  );
}

// ---------------------------------------------------------------------------
// SLIDE 2 — Proposed Solution
// ---------------------------------------------------------------------------
{
  const s = pptx.addSlide();
  addChrome(s, 2, 'PROPOSED SOLUTION');

  s.addText('Evidence review that stays grounded, neutral, and fast', {
    x: 0.65,
    y: 0.96,
    w: 11.8,
    h: 0.62,
    fontFace: FONT_DISPLAY,
    fontSize: 30,
    bold: true,
    color: C.ink,
  });

  s.addText(
    'Contradiction Hunter turns raw statements and logs into a structured comparison workspace—always pairing every flag with verbatim source quotes, innocent alternative explanations, and human disposition controls.',
    {
      x: 0.65,
      y: 1.62,
      w: 10.6,
      h: 0.56,
      fontFace: FONT_BODY,
      fontSize: 13.5,
      color: C.body,
      lineSpacingMultiple: 1.25,
    }
  );

  // 4 feature pillars
  const pillars = [
    [
      'Compare View',
      'Side-by-side highlights',
      'Displays both full statements with conflicting quotes highlighted inline, alternative explanations, and a neutral follow-up question.',
      C.redSoft,
      C.red,
    ],
    [
      'Timeline View',
      'Swimlane alignment',
      'Plots extracted timestamps across independent sources on one shared axis so overlapping or impossible sequences jump out instantly.',
      C.navySoft,
      C.navy,
    ],
    [
      'Claims Matrix',
      'Structured extraction',
      'Normalizes times, locations, quantities, sequences, and conditions into a searchable ledger with exact-substring verification.',
      C.amberSoft,
      C.amber,
    ],
    [
      'Benchmark & Brief',
      'Rigor + export',
      'Tracks precision, recall, F1, and verbatim grounding across synthetic baselines, and exports printable Markdown briefs excluding dismissed flags.',
      C.greenSoft,
      C.green,
    ],
  ];

  const colW = 2.82;
  const gap = 0.25;
  pillars.forEach(([label, subtitle, desc, tint, accent], idx) => {
    const x = 0.65 + idx * (colW + gap);
    addCard(s, x, 2.48, colW, 2.75, C.white, C.border);

    addCard(s, x + 0.22, 2.72, colW - 0.44, 0.36, tint, tint);
    s.addText(label, {
      x: x + 0.34,
      y: 2.77,
      w: colW - 0.68,
      h: 0.26,
      fontFace: FONT_MONO,
      fontSize: 10,
      bold: true,
      color: accent,
    });

    s.addText(subtitle, {
      x: x + 0.22,
      y: 3.24,
      w: colW - 0.44,
      h: 0.34,
      fontFace: FONT_DISPLAY,
      fontSize: 15,
      bold: true,
      color: C.ink,
    });

    s.addText(desc, {
      x: x + 0.22,
      y: 3.66,
      w: colW - 0.44,
      h: 1.35,
      fontFace: FONT_BODY,
      fontSize: 10.8,
      color: C.body,
      lineSpacingMultiple: 1.28,
    });
  });

  // 4-verdict triage strip at bottom
  addCard(s, 0.65, 5.52, 12.03, 1.18, C.white, C.border);
  s.addText('4-tier neutral triage prevents over-flagging', {
    x: 0.92,
    y: 5.68,
    w: 5.5,
    h: 0.28,
    fontFace: FONT_BODY,
    fontSize: 11.5,
    bold: true,
    color: C.ink,
  });

  const verdicts = [
    ['Direct conflict', 'Mutually exclusive claims', C.red],
    ['Needs review', 'Context or scope check', C.amber],
    ['Explainable variance', 'Rounding / perception', C.muted],
    ['Corroborated', 'Independent agreement', C.green],
  ];
  verdicts.forEach(([title, note, color], i) => {
    const vx = 0.92 + i * 2.95;
    s.addShape(pptx.ShapeType.ellipse, {
      x: vx,
      y: 6.13,
      w: 0.13,
      h: 0.13,
      fill: { color },
      line: { width: 0 },
    });
    s.addText(title, {
      x: vx + 0.22,
      y: 6.06,
      w: 2.5,
      h: 0.24,
      fontFace: FONT_BODY,
      fontSize: 11,
      bold: true,
      color: C.ink,
    });
    s.addText(note, {
      x: vx + 0.22,
      y: 6.3,
      w: 2.5,
      h: 0.22,
      fontFace: FONT_BODY,
      fontSize: 9.5,
      color: C.muted,
    });
  });
}

// ---------------------------------------------------------------------------
// SLIDE 3 — Target Users
// ---------------------------------------------------------------------------
{
  const s = pptx.addSlide();
  addChrome(s, 3, 'TARGET USERS');

  s.addText('Built for teams who compare messy narratives every day', {
    x: 0.65,
    y: 0.96,
    w: 11.8,
    h: 0.62,
    fontFace: FONT_DISPLAY,
    fontSize: 30,
    bold: true,
    color: C.ink,
  });

  const users = [
    [
      '01. Internal Audit & Compliance',
      'Cross-checks employee interviews, procurement emails, and ERP or badge logs during policy and vendor inquiries.',
      'Key win: cuts review triage from hours to minutes with exportable audit notes.',
    ],
    [
      '02. Insurance Claim Reviewers',
      'Compares policyholder statements, repair estimates, police reports, and telematics timestamps side by side.',
      'Key win: separates harmless rounding from true timeline discrepancies.',
    ],
    [
      '03. Investigative Journalists',
      'Tracks factual alignment across public filings, press transcripts, whistleblower accounts, and official timelines.',
      'Key win: every highlighted span links verbatim to its original source paragraph.',
    ],
    [
      '04. Legal-Aid & Case Analysts',
      'Prepares neutral deposition prep sheets, identifies follow-up clarification questions, and documents human sign-off.',
      'Key win: non-accusatory framing prevents premature conclusions.',
    ],
  ];

  users.forEach(([title, body, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 0.65 + col * 6.18;
    const y = 1.92 + row * 2.15;

    addCard(s, x, y, 5.85, 1.88, C.white, C.border);
    s.addText(title, {
      x: x + 0.3,
      y: y + 0.25,
      w: 5.25,
      h: 0.34,
      fontFace: FONT_DISPLAY,
      fontSize: 16.5,
      bold: true,
      color: C.ink,
    });
    s.addText(body, {
      x: x + 0.3,
      y: y + 0.66,
      w: 5.25,
      h: 0.65,
      fontFace: FONT_BODY,
      fontSize: 11.5,
      color: C.body,
      lineSpacingMultiple: 1.25,
    });
    s.addText(value, {
      x: x + 0.3,
      y: y + 1.38,
      w: 5.25,
      h: 0.3,
      fontFace: FONT_BODY,
      fontSize: 10.5,
      bold: true,
      color: C.navy,
    });
  });

  // Bottom impact band
  addCard(s, 0.65, 6.16, 12.03, 0.62, C.navySoft, 'CBD5E1');
  s.addText(
    'Shared job-to-be-done:  Turn unstructured multi-source accounts into transparent, verifiable, human-reviewed facts before making a decision.',
    {
      x: 0.9,
      y: 6.32,
      w: 11.5,
      h: 0.3,
      fontFace: FONT_BODY,
      fontSize: 11.5,
      color: C.navy,
      bold: true,
    }
  );
}

// ---------------------------------------------------------------------------
// SLIDE 4 — Technical Approach
// ---------------------------------------------------------------------------
{
  const s = pptx.addSlide();
  addChrome(s, 4, 'TECHNICAL APPROACH');

  s.addText('Dual-runtime architecture with verbatim grounding checks', {
    x: 0.65,
    y: 0.96,
    w: 11.8,
    h: 0.62,
    fontFace: FONT_DISPLAY,
    fontSize: 30,
    bold: true,
    color: C.ink,
  });

  // Architecture pipeline row (4 steps)
  const steps = [
    ['1. Ingest & Validate', 'React + TypeScript SPA\n2–10 statements or .txt upload\nBounded <= 6k chars / 256 KB'],
    ['2. Serverless API', 'Shared server/analyzeCore.ts\nExpress (Node) & Netlify\nFunctions (/api/analyze)'],
    ['3. Structured Extraction', '@google/genai Interactions API\ngemini-helium · store: false\nStrict JSON schema + neutral prompt'],
    ['4. Ground & Triage', 'locateExcerpt() substring check\nNon-accusatory wording audit\nlocalStorage review + brief export'],
  ];

  const sw = 2.74;
  steps.forEach(([title, desc], i) => {
    const x = 0.65 + i * 3.1;
    addCard(s, x, 1.88, sw, 1.62, C.white, C.border);
    s.addText(title, {
      x: x + 0.2,
      y: 2.1,
      w: sw - 0.4,
      h: 0.3,
      fontFace: FONT_BODY,
      fontSize: 12,
      bold: true,
      color: C.navy,
    });
    s.addText(desc, {
      x: x + 0.2,
      y: 2.48,
      w: sw - 0.4,
      h: 0.88,
      fontFace: FONT_BODY,
      fontSize: 10.2,
      color: C.body,
      lineSpacingMultiple: 1.32,
    });
    if (i < 3) {
      s.addText('→', {
        x: x + sw + 0.03,
        y: 2.45,
        w: 0.3,
        h: 0.4,
        align: 'center',
        fontFace: FONT_BODY,
        fontSize: 20,
        color: C.navy,
      });
    }
  });

  // Left: Safeguards card
  addCard(s, 0.65, 3.85, 6.2, 2.8, C.white, C.border);
  s.addText('Key engineering & safety choices', {
    x: 0.95,
    y: 4.1,
    w: 5.6,
    h: 0.32,
    fontFace: FONT_DISPLAY,
    fontSize: 16,
    bold: true,
    color: C.ink,
  });

  const safeguards = [
    ['Anti-hallucination quote check', 'Server and browser verify every excerpt appears verbatim in the source text; mismatches are flagged instead of highlighted silently.'],
    ['Zero client secret exposure', 'GEMINI_API_KEY stays strictly in server / Netlify Function environment variables; stateless store: false prevents prompt retention.'],
    ['Safe JSX text slicing', 'Highlighted excerpts render via React string slicing—no raw HTML injection anywhere in the comparison view.'],
    ['Portable deployment', 'One shared TypeScript core powers both Express local/container hosting and Netlify Functions production hosting.'],
  ];

  let sy = 4.54;
  for (const [h, t] of safeguards) {
    s.addText(h + ' — ', {
      x: 0.95,
      y: sy,
      w: 5.65,
      h: 0.22,
      fontFace: FONT_BODY,
      fontSize: 10.5,
      bold: true,
      color: C.ink,
    });
    s.addText(t, {
      x: 0.95,
      y: sy + 0.2,
      w: 5.65,
      h: 0.32,
      fontFace: FONT_BODY,
      fontSize: 9.8,
      color: C.muted,
    });
    sy += 0.52;
  }

  // Right: Baseline Benchmark metrics card
  addCard(s, 7.12, 3.85, 5.56, 2.8, C.white, C.border);
  s.addText('Baseline evaluation (3 synthetic dossiers)', {
    x: 7.42,
    y: 4.1,
    w: 5.0,
    h: 0.32,
    fontFace: FONT_DISPLAY,
    fontSize: 16,
    bold: true,
    color: C.ink,
  });

  const metrics = [
    ['100%', 'Precision', '8 TP · 0 FP', C.navy],
    ['100%', 'Recall', '0 FN missed', C.navy],
    ['100%', 'Quote grounding', '26 / 26 verbatim', C.green],
    ['PASS', 'Neutral wording', '0 accusatory terms', C.green],
  ];

  metrics.forEach(([val, lbl, sub, color], idx) => {
    const mc = idx % 2;
    const mr = Math.floor(idx / 2);
    const mx = 7.42 + mc * 2.55;
    const my = 4.62 + mr * 0.96;

    s.addText(val, {
      x: mx,
      y: my,
      w: 2.3,
      h: 0.42,
      fontFace: FONT_MONO,
      fontSize: 24,
      bold: true,
      color,
    });
    s.addText(lbl, {
      x: mx,
      y: my + 0.42,
      w: 2.3,
      h: 0.22,
      fontFace: FONT_BODY,
      fontSize: 10.5,
      bold: true,
      color: C.ink,
    });
    s.addText(sub, {
      x: mx,
      y: my + 0.63,
      w: 2.3,
      h: 0.2,
      fontFace: FONT_MONO,
      fontSize: 8.8,
      color: C.muted,
    });
  });
}

// ---------------------------------------------------------------------------
// SLIDE 5 — Market & Business Potential
// ---------------------------------------------------------------------------
{
  const s = pptx.addSlide();
  addChrome(s, 5, 'MARKET & BUSINESS POTENTIAL');

  s.addText('A focused B2B SaaS workflow with clear ROI', {
    x: 0.65,
    y: 0.96,
    w: 11.8,
    h: 0.62,
    fontFace: FONT_DISPLAY,
    fontSize: 30,
    bold: true,
    color: C.ink,
  });

  s.addText(
    'Organizations across insurance, compliance, journalism, and legal operations spend billions annually reviewing inconsistent narrative evidence manually. Contradiction Hunter slots cleanly into existing review workflows as a neutral pre-screening assistant.',
    {
      x: 0.65,
      y: 1.64,
      w: 11.2,
      h: 0.56,
      fontFace: FONT_BODY,
      fontSize: 13.5,
      color: C.body,
      lineSpacingMultiple: 1.25,
    }
  );

  // 3-tier business model cards
  const tiers = [
    [
      'Community & Newsroom',
      'Free / Low-cost',
      'For independent journalists, legal-aid clinics, and student reviewers.',
      ['• Browser-local storage', '• Limited monthly analyses', '• Markdown brief export', '• Full ethical guardrails'],
      C.white,
      C.border,
      C.ink,
    ],
    [
      'Team Review',
      'Per-seat SaaS',
      'For audit, HR, compliance, and boutique claims review teams.',
      ['• Shared encrypted dossiers', '• Role-based sign-off logs', '• Batch PDF & log ingestion', '• Custom claim taxonomies'],
      C.navySoft,
      C.navy,
      C.navy,
    ],
    [
      'Enterprise & API',
      'Per-dossier / Annual',
      'For insurers, large law firms, and case-management platforms.',
      ['• Headless /api/analyze integration', '• Private VPC or on-prem deployment', '• SSO & retention compliance', '• SLA & audit trail exports'],
      C.white,
      C.border,
      C.ink,
    ],
  ];

  tiers.forEach(([name, price, audience, bullets, bg, border, titleColor], i) => {
    const x = 0.65 + i * 4.1;
    addCard(s, x, 2.52, 3.83, 3.25, bg, border);

    s.addText(name, {
      x: x + 0.28,
      y: 2.78,
      w: 3.25,
      h: 0.34,
      fontFace: FONT_DISPLAY,
      fontSize: 17,
      bold: true,
      color: titleColor,
    });
    s.addText(price, {
      x: x + 0.28,
      y: 3.16,
      w: 3.25,
      h: 0.28,
      fontFace: FONT_MONO,
      fontSize: 12,
      bold: true,
      color: C.navy,
    });
    s.addText(audience, {
      x: x + 0.28,
      y: 3.52,
      w: 3.25,
      h: 0.56,
      fontFace: FONT_BODY,
      fontSize: 10.5,
      color: C.body,
      lineSpacingMultiple: 1.2,
    });
    s.addText(bullets.join('\n'), {
      x: x + 0.28,
      y: 4.18,
      w: 3.25,
      h: 1.35,
      fontFace: FONT_BODY,
      fontSize: 10.5,
      color: C.ink,
      lineSpacingMultiple: 1.48,
    });
  });

  // Why buyers adopt bar
  addCard(s, 0.65, 6.02, 12.03, 0.72, C.white, C.border);
  const reasons = [
    ['Faster triage', 'Surfaces candidate conflicts immediately instead of manual line-by-line reading.'],
    ['Lower false-accusation risk', 'Explicit innocent explanations protect organizations from premature escalations.'],
    ['Defensible audit trail', 'Verbatim citations + analyst notes make every decision explainable.'],
  ];
  reasons.forEach(([title, desc], i) => {
    const rx = 0.9 + i * 3.92;
    s.addText(title, {
      x: rx,
      y: 6.14,
      w: 3.6,
      h: 0.22,
      fontFace: FONT_BODY,
      fontSize: 10.5,
      bold: true,
      color: C.navy,
    });
    s.addText(desc, {
      x: rx,
      y: 6.37,
      w: 3.6,
      h: 0.28,
      fontFace: FONT_BODY,
      fontSize: 9.2,
      color: C.muted,
    });
  });
}

// ---------------------------------------------------------------------------
// SLIDE 6 — Scalability & Future Scope
// ---------------------------------------------------------------------------
{
  const s = pptx.addSlide();
  addChrome(s, 6, 'SCALABILITY & FUTURE SCOPE');

  s.addText('From lightweight web demo to multi-modal case infrastructure', {
    x: 0.65,
    y: 0.96,
    w: 11.8,
    h: 0.62,
    fontFace: FONT_DISPLAY,
    fontSize: 30,
    bold: true,
    color: C.ink,
  });

  // Horizontal 3-phase roadmap
  const phases = [
    [
      'Phase 1  ·  Now (MVP)',
      'Single-dossier clarity',
      [
        '• Paste or upload .txt/.log/.csv files',
        '• Side-by-side verbatim highlight comparator',
        '• Swimlane timeline & structured claims table',
        '• Ground-truth benchmark & Markdown brief export',
        '• Deployed on Netlify + serverless /api/analyze',
      ],
      C.navySoft,
      C.navy,
    ],
    [
      'Phase 2  ·  3–6 Months',
      'Team & multi-format scale',
      [
        '• Batch PDF, DOCX, email thread & CSV ingestion',
        '• Audio interview transcription with timestamps',
        '• Multilingual cross-statement comparison',
        '• Database-backed dossiers with RBAC & SSO',
        '• Full edit history for every analyst disposition',
      ],
      C.white,
      C.border,
    ],
    [
      'Phase 3  ·  6–12 Months',
      'Enterprise intelligence',
      [
        '• Chunked retrieval across 100+ document cases',
        '• Timezone, unit & currency auto-normalization',
        '• Cryptographic hash references for evidence files',
        '• Plug-in connectors for DMS & ticketing tools',
        '• Private cloud / air-gapped enterprise deployments',
      ],
      C.white,
      C.border,
    ],
  ];

  phases.forEach(([phase, title, items, fill, border], i) => {
    const x = 0.65 + i * 4.1;
    addCard(s, x, 1.92, 3.83, 3.5, fill, border);

    s.addText(phase, {
      x: x + 0.28,
      y: 2.16,
      w: 3.25,
      h: 0.26,
      fontFace: FONT_MONO,
      fontSize: 10,
      bold: true,
      color: i === 0 ? C.navy : C.muted,
    });
    s.addText(title, {
      x: x + 0.28,
      y: 2.48,
      w: 3.25,
      h: 0.36,
      fontFace: FONT_DISPLAY,
      fontSize: 17.5,
      bold: true,
      color: C.ink,
    });
    s.addText(items.join('\n'), {
      x: x + 0.28,
      y: 3.02,
      w: 3.25,
      h: 2.15,
      fontFace: FONT_BODY,
      fontSize: 10.7,
      color: C.body,
      lineSpacingMultiple: 1.5,
    });
  });

  // Bottom scaling architecture note
  addCard(s, 0.65, 5.72, 12.03, 1.0, C.white, C.border);
  s.addText('How the architecture scales cleanly', {
    x: 0.92,
    y: 5.88,
    w: 4.5,
    h: 0.24,
    fontFace: FONT_BODY,
    fontSize: 11,
    bold: true,
    color: C.ink,
  });
  s.addText(
    'Stateless extraction workers scale horizontally on serverless runtimes. Moving from 10 to 1,000+ statements only requires adding document chunking, an embedding index for candidate-pair retrieval (avoiding O(n²) comparisons), and queued background analysis jobs.',
    {
      x: 0.92,
      y: 6.14,
      w: 11.45,
      h: 0.44,
      fontFace: FONT_BODY,
      fontSize: 10.5,
      color: C.body,
      lineSpacingMultiple: 1.25,
    }
  );
}

// ---------------------------------------------------------------------------
// SLIDE 7 — If We Had More Time
// ---------------------------------------------------------------------------
{
  const s = pptx.addSlide();
  addChrome(s, 7, 'IF WE HAD MORE TIME');

  s.addText('What we would build next with extra time & resources', {
    x: 0.65,
    y: 0.96,
    w: 11.8,
    h: 0.62,
    fontFace: FONT_DISPLAY,
    fontSize: 30,
    bold: true,
    color: C.ink,
  });

  const nextItems = [
    [
      '01',
      'Larger adversarial benchmark corpus',
      'Expand from 3 synthetic dossiers to 50+ labeled scenarios covering paraphrasing, timezone shifts, indirect alibis, metric/imperial conversions, and deliberate red herrings to stress-test precision and recall.',
    ],
    [
      '02',
      'Cross-document entity resolution',
      'Automatically link aliases, job titles, badge numbers, vehicle plates, and asset IDs across dozens of files so "Keycard #409", "R. Menon", and "the night supervisor" resolve cleanly onto one timeline.',
    ],
    [
      '03',
      'Court- & audit-ready PDF packets',
      'Export formatted dossiers with numbered exhibit tags, SHA-256 source file hashes, side-by-side inline highlights, reviewer timestamps, and explicit uncertainty notes.',
    ],
    [
      '04',
      'Multilingual & voice statement support',
      'Ingest regional-language interviews and recorded audio transcripts while keeping original-language verbatim quotes linked beside translated comparison summaries.',
    ],
  ];

  nextItems.forEach(([num, title, body], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 0.65 + col * 6.18;
    const y = 1.92 + row * 1.98;

    addCard(s, x, y, 5.85, 1.72, C.white, C.border);
    s.addText(num, {
      x: x + 0.28,
      y: y + 0.24,
      w: 0.5,
      h: 0.3,
      fontFace: FONT_MONO,
      fontSize: 13,
      bold: true,
      color: C.navy,
    });
    s.addText(title, {
      x: x + 0.8,
      y: y + 0.22,
      w: 4.78,
      h: 0.34,
      fontFace: FONT_DISPLAY,
      fontSize: 16,
      bold: true,
      color: C.ink,
    });
    s.addText(body, {
      x: x + 0.8,
      y: y + 0.62,
      w: 4.75,
      h: 0.9,
      fontFace: FONT_BODY,
      fontSize: 10.8,
      color: C.body,
      lineSpacingMultiple: 1.28,
    });
  });

  // Closing summary band
  addCard(s, 0.65, 5.95, 12.03, 0.78, C.navy, C.navy);
  s.addText('Contradiction Hunter  —  Grounded facts. Neutral review. Better decisions.', {
    x: 0.95,
    y: 6.12,
    w: 8.6,
    h: 0.42,
    fontFace: FONT_DISPLAY,
    fontSize: 18,
    bold: true,
    color: C.white,
  });
  s.addText('Thank you  ·  Questions?', {
    x: 9.7,
    y: 6.18,
    w: 2.7,
    h: 0.32,
    align: 'right',
    fontFace: FONT_BODY,
    fontSize: 12.5,
    color: 'CBD5E1',
  });
}

const outPath = 'Contradiction_Hunter_Pitch_Deck.pptx';
await pptx.writeFile({ fileName: outPath });
console.log(`Generated ${outPath} successfully.`);
