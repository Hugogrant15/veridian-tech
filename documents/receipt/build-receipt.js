// Builds the Veridian Official Payment Receipt: a blank template and a filled sample, both in documents/templates/.
// Run: npm run build (inside documents/receipt)
//
// Word formula fields (no macros). Ctrl+A then F9 recalculates:
//   Total Billed = SUM(Items C:C)
//   Total Paid   = SUM(Items D:D)
//   Balance Due  = D1 - D2
const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');
const {
  AlignmentType, BorderStyle, Bookmark, Document, Footer, Header, HeightRule, HorizontalPositionRelativeFrom, ImageRun, LevelFormat, LineRuleType, Packer,
  PageNumber, Paragraph, ShadingType, Table, TableCell, TableLayoutType, TableRow, TabStopType, TextRun,
  TextWrappingType, VerticalAlign, VerticalPositionRelativeFrom, WidthType,
} = require('docx');

const ROOT = path.resolve(__dirname, '../..');

const COMPANY = {
  legalName: 'Veridian Tech Innovations Ltd',
  address: ['7, Pius Drive, Fagbinle Estate,', 'Isheri Ijegun, Lagos 100266'],
  phones: '0806 504 1081  ·  0904 325 2415',
  email: 'info@veridiantechinnovationsltd.com',
  website: 'veridiantechinnovationsltd.com',
  rc: '9367650',
  duns: '352292647',
  signName: 'Ugochukwu Omenogor',
  signRole: 'Managing Director',
};

const BANK_FILE = path.join(ROOT, 'documents/private/bank.json');
const BANK = fs.existsSync(BANK_FILE) ? JSON.parse(fs.readFileSync(BANK_FILE, 'utf8')) : null;

const LOGO = fs.readFileSync(path.join(ROOT, 'public/veridian-signature.png'));
const SIGNATURE_FILE = path.join(ROOT, 'documents/quotation/private/signature.png');
const SIGNATURE = fs.existsSync(SIGNATURE_FILE) ? fs.readFileSync(SIGNATURE_FILE) : null;

// Exact Veridian two-green palette.
const NIGHT = '062B1C';
const EMERALD = '075C33';
const BRIGHT = '11A159';
const INK = '0F1F17';
const MUTED = '5B6660';
const LINE = 'CBD5CE';
const TINT = 'EEF3EE';
const HOLDER = '8E9A93';
const FONT = 'Arial';

const PAGE = { width: 11906, height: 16838 };
const MARGIN = 1020;
const W = PAGE.width - 2 * MARGIN;

const MONEY = '\\# "#,##0.00"';

const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NO_BORDERS = { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE };
const GRID = (c = LINE) => {
  const b = { style: BorderStyle.SINGLE, size: 4, color: c };
  return { top: b, bottom: b, left: b, right: b, insideHorizontal: b, insideVertical: b };
};

const run = (text, o = {}) => new TextRun({ text, font: FONT, size: o.size ?? 20, bold: o.bold, italics: o.italics, color: o.color ?? INK, characterSpacing: o.spacing });
const val = (sample, holder, o = {}) => (sample != null ? run(sample, o) : run(holder, { ...o, color: HOLDER }));
const field = (instr, cached, o = {}) => run(`{{F|${instr}|${cached}}}`, o);
const p = (children, o = {}) => new Paragraph({
  children: Array.isArray(children) ? children : [run(children, o)],
  alignment: o.align, keepNext: o.keepNext, keepLines: true,
  spacing: { before: o.before ?? 0, after: o.after ?? 0, line: o.line ?? 260 },
  numbering: o.numbering, tabStops: o.tabStops, border: o.border, indent: o.indent,
});
const cell = (children, o = {}) => new TableCell({
  children: children.length ? children : [p('')],
  width: { size: o.w, type: WidthType.DXA }, columnSpan: o.span,
  shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined,
  verticalAlign: o.v ?? VerticalAlign.TOP, borders: o.borders,
  margins: { top: o.pt ?? 70, bottom: o.pb ?? 70, left: o.px ?? 110, right: o.px ?? 110 },
});
const table = (rows, widths, o = {}) => new Table({
  rows, columnWidths: widths, width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
  layout: TableLayoutType.FIXED, borders: o.borders ?? NO_BORDERS, alignment: o.align,
});
const headCell = (t, w, o = {}) => cell([p([...(o.marker ? [run(o.marker)] : []), run(t, { size: o.size ?? 18, bold: true, color: 'FFFFFF', spacing: o.size ? 0 : 10 })], { align: o.align, keepNext: o.keepNext })], { w, fill: NIGHT, v: VerticalAlign.CENTER, pt: 85, pb: 85, ...o });
const fmt = (n) => (n === '' ? '' : n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

function build(q) {
  const S = q.sample;

  const metaRow = (label, value, holder, o = {}) => new TableRow({ children: [
    cell([p([run(label, { color: MUTED, size: 18 })], { align: AlignmentType.RIGHT })], { w: 1700, pt: 22, pb: 22 }),
    cell([p([o.bookmark ? new Bookmark({ id: o.bookmark, children: [val(value, holder, { bold: true, size: 18 })] }) : val(value, holder, { bold: true, size: 18 })], { align: AlignmentType.RIGHT })], { w: 2500, pt: 22, pb: 22 }),
  ] });

  const small = { size: 17, color: MUTED };
  const top = table([new TableRow({ children: [
    cell([p([new ImageRun({ type: 'png', data: LOGO, transformation: { width: 84, height: 96 } })])], { w: 1500, px: 0 }),
    cell([
      p([
        run(COMPANY.legalName.split(' ')[0], { bold: true, size: 21, color: EMERALD }),
        run(` ${COMPANY.legalName.split(' ').slice(1).join(' ')}`, { bold: true, size: 21 }),
      ], { after: 40 }),
      ...COMPANY.address.map((l) => p([run(l, small)])),
      p([run('Tel: ', small), run(COMPANY.phones, { size: 17 })]),
      p([run('Email: ', small), run(COMPANY.email, { size: 17 })]),
      p([run(COMPANY.website, { size: 17, color: EMERALD, bold: true })]),
    ], { w: W - 4200 - 1500, px: 0, v: VerticalAlign.CENTER }),
    cell([
      p([run('OFFICIAL', { size: 34, bold: true, color: NIGHT, spacing: 50 })], { align: AlignmentType.RIGHT, after: 10 }),
      p([run('RECEIPT', { size: 36, bold: true, color: BRIGHT, spacing: 50 })], { align: AlignmentType.RIGHT, after: 70 }),
      table([
        metaRow('Receipt no.', S?.receiptNo, 'VTI/R/YYYY/NNNN', { bookmark: 'ReceiptNo' }),
        metaRow('Payment date', S?.date, '[Date]'),
        metaRow('Currency', S?.currency, '[NGN (₦) / USD ($)]'),
        metaRow('Status', S?.status, '[PAID IN FULL / PART]'),
      ], [1700, 2500], { align: AlignmentType.RIGHT }),
    ], { w: 4200, px: 0 }),
  ] })], [1500, W - 4200 - 1500, 4200]);

  const rule = p('', { after: 140, border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: BRIGHT, space: 1 } } });

  const bw = [5666, 4200];
  const lbl = (t) => p([run(t, { size: 15, bold: true, color: MUTED, spacing: 10 })], { after: 25 });
  const payerBlock = table([
    new TableRow({ tableHeader: true, children: [
      headCell('RECEIVED WITH THANKS FROM', bw[0], { size: 16, pt: 65, pb: 65 }),
      headCell('PAYMENT DETAILS', bw[1], { size: 16, pt: 65, pb: 65 }),
    ] }),
    new TableRow({ height: { value: 920, rule: HeightRule.ATLEAST }, children: [
      cell([
        p([val(S?.buyer, '[Client / Payer Name]', { bold: true, size: 21 })], { after: 50 }),
        ...(S ? S.attention : ['[Attn: Name / Department]', '[Street Address, City, State]', '[Email]  ·  [Phone]']).map((l) => p([val(S ? l : null, l, { size: 18 })])),
      ], { w: bw[0] }),
      cell([
        lbl('INVOICE / QUOTE REF'),
        p([val(S?.invoiceRef, '[e.g. VTI/PI/2026/0001]', { bold: true, size: 18 })], { after: 65 }),
        lbl('PAYMENT METHOD & TRANSFER REF'),
        p([val(S?.method, '[Bank Transfer / Cheque  ·  Ref #]', { size: 18 })]),
      ], { w: bw[1], fill: TINT }),
    ] }),
  ], bw, { borders: GRID() });

  const intro = p([run('Being payment received for the items / services listed below:', { bold: true, size: 19 })], { before: 140, after: 100 });

  // Columns: A S/N · B Description · C Invoice Amount · D Amount Paid
  const iw = [550, 5416, 1950, 1950];
  const items = S ? S.items : Array.from({ length: 6 }, () => null);
  const itemRow = (it, i, all) => {
    const last = i === all.length - 1;
    const right = AlignmentType.RIGHT;
    const pad = { pt: 55, pb: 55 };
    return new TableRow({ cantSplit: true, children: [
      cell([p([], { numbering: { reference: 'sn', level: 0 }, align: AlignmentType.CENTER })], { w: iw[0], px: 60, ...pad }),
      cell([p([it ? run(it.desc) : run('[Payment description / milestone]', { color: HOLDER })])], { w: iw[1], ...pad }),
      cell([p([it ? run(fmt(it.billed)) : run('')], { align: right })], { w: iw[2], ...pad }),
      cell([p([it ? run(fmt(it.paid), { bold: true }) : run(''), ...(last ? [run('{{BME|Items}}')] : [])], { align: right })], { w: iw[3], ...pad }),
    ] });
  };
  const itemsTable = table([
    new TableRow({ tableHeader: true, cantSplit: true, children: [
      headCell('S/N', iw[0], { px: 60, align: AlignmentType.CENTER, marker: '{{BMS|Items}}', size: 17 }),
      headCell('DESCRIPTION / BEING PAYMENT FOR', iw[1], { size: 17 }),
      headCell('INVOICE AMOUNT', iw[2], { align: AlignmentType.RIGHT, size: 17 }),
      headCell('AMOUNT PAID', iw[3], { align: AlignmentType.RIGHT, size: 17 }),
    ] }),
    ...items.map(itemRow),
  ], iw, { borders: { ...GRID(), left: NONE, right: NONE, insideVertical: NONE } });

  const totalBilled = S ? S.items.reduce((a, it) => a + it.billed, 0) : 0;
  const totalPaid = S ? S.items.reduce((a, it) => a + it.paid, 0) : 0;
  const balance = Math.max(0, totalBilled - totalPaid);
  const K = { keepNext: true };

  const lw = 5566, gap = 250, rw = W - lw - gap;
  const tl = 1800, tv = rw - tl;
  const line = { style: BorderStyle.SINGLE, size: 4, color: LINE };
  const box = { top: line, bottom: line, left: line, right: line };

  const words = table([new TableRow({ children: [cell([
    p([run('Amount received in words', { size: 16, color: MUTED })], { ...K, after: 30 }),
    p([val(S?.words, '[Type the amount received in words, e.g. … Naira Only]', { bold: true })], K),
  ], { w: lw, pt: 75, pb: 75 })] })], [lw], { borders: GRID() });

  const bk = 1750;
  const bankRows = [
    ['Account Name', BANK?.accountName ?? null, '[Account Name]'],
    ['Bank Name', BANK?.bankName ?? null, '[Bank Name]'],
    ['Naira Account (NGN)', BANK?.ngnAccountNumber ?? null, '[NGN Account Number]'],
    ['USD Account (Dom.)', BANK?.usdAccountNumber ?? null, '[USD Account Number]'],
  ];
  const bankTable = table([
    new TableRow({ cantSplit: true, children: [headCell('PAYMENT RECEIVED INTO', lw, { span: 2, pt: 60, pb: 60, keepNext: true })] }),
    ...bankRows.map(([k, v, h]) => new TableRow({ cantSplit: true, children: [
      cell([p([run(k, { color: MUTED, size: 18 })], K)], { w: bk, pt: 40, pb: 40, fill: TINT }),
      cell([p([val(v, h, { bold: true, size: 18 })], K)], { w: lw - bk, pt: 40, pb: 40 }),
    ] })),
  ], [bk, lw - bk], { borders: GRID() });

  const totRow = (labelText, valueRun, o = {}) => new TableRow({ cantSplit: true, children: [
    ...(o.first ? [
      new TableCell({ rowSpan: 4, width: { size: lw, type: WidthType.DXA }, margins: { top: 0, bottom: 0, left: 0, right: 0 }, children: [words, p('', { ...K, after: 100 }), bankTable] }),
      new TableCell({ rowSpan: 4, width: { size: gap, type: WidthType.DXA }, children: [p('', K)] }),
    ] : []),
    cell([p([run(labelText, { bold: o.grand, color: o.grand ? 'FFFFFF' : INK, size: o.grand ? 21 : 20 })], K)], { w: tl, fill: o.grand ? EMERALD : undefined, v: VerticalAlign.CENTER, pt: 70, pb: 70, borders: { ...box, right: NONE } }),
    cell([p([valueRun].flat(), { ...K, align: AlignmentType.RIGHT })], { w: tv, fill: o.grand ? EMERALD : undefined, v: VerticalAlign.CENTER, pt: 70, pb: 70, borders: { ...box, left: NONE } }),
  ] });

  const SIG_W_CM = 5.5;
  const SIG_H_CM = SIG_W_CM * 333 / 507;
  const EMU_CM = 360000;
  const signature = SIGNATURE && new ImageRun({
    type: 'png', data: SIGNATURE,
    transformation: { width: Math.round(SIG_W_CM * 37.8), height: Math.round(SIG_H_CM * 37.8) },
    floating: {
      horizontalPosition: { relative: HorizontalPositionRelativeFrom.COLUMN, offset: 0 },
      verticalPosition: { relative: VerticalPositionRelativeFrom.PARAGRAPH, offset: Math.round(0.45 * EMU_CM) },
      wrap: { type: TextWrappingType.NONE }, allowOverlap: true, layoutInCell: true,
    },
  });
  const paidBadge = table([new TableRow({ cantSplit: true, children: [cell([
    p([
      run('✓  PAID — PAYMENT RECEIVED', { bold: true, size: 19, color: EMERALD, spacing: 35 }),
    ], { ...K, align: AlignmentType.CENTER }),
  ], {
    w: rw,
    fill: TINT,
    pt: 60,
    pb: 60,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 12, color: BRIGHT },
      bottom: { style: BorderStyle.SINGLE, size: 12, color: BRIGHT },
      left: { style: BorderStyle.SINGLE, size: 12, color: BRIGHT },
      right: { style: BorderStyle.SINGLE, size: 12, color: BRIGHT },
    },
  })] })], [rw]);

  const signRow = new TableRow({ cantSplit: true, children: [cell([
    p('', { ...K, after: 60 }),
    paidBadge,
    p([run('Thank you for your business.', { size: 17, italics: true, color: EMERALD, bold: true })], { ...K, before: 90, after: 110, align: AlignmentType.RIGHT }),
    p([run('Received & Verified By,'), ...(signature ? [signature] : [])], K),
    p('', { ...K, after: Math.round(SIG_H_CM * 0.85 * 567) }),
    p('', { ...K, border: { top: { style: BorderStyle.SINGLE, size: 6, color: INK, space: 4 } }, indent: { right: rw - Math.round(SIG_W_CM * 567) } }),
    p([run(COMPANY.signName, { bold: true })], K),
    p([run(COMPANY.signRole)], K),
    p([run(`For: ${COMPANY.legalName}`, { size: 17 })], K),
  ], { w: rw, span: 2, px: 0, pt: 60, pb: 0 })] });

  const totals = table([
    totRow('Total Billed', [run('{{KEEP}}'), field(`=SUM(Items C:C) ${MONEY}`, fmt(totalBilled), { bold: true })], { first: true }),
    totRow('AMOUNT PAID', field(`=SUM(Items D:D) ${MONEY}`, fmt(totalPaid), { bold: true, color: 'FFFFFF', size: 22 }), { grand: true }),
    totRow('Balance Due', field(`=D1-D2 ${MONEY}`, fmt(balance), { bold: true })),
    signRow,
  ], [lw, gap, tl, tv]);

  const footer = new Footer({ children: [new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: W }],
    border: { top: { style: BorderStyle.SINGLE, size: 12, color: BRIGHT, space: 6 } },
    children: [
      new TextRun({ text: `${COMPANY.legalName}  ·  RC ${COMPANY.rc}  ·  D-U-N-S ${COMPANY.duns}  ·  ${COMPANY.website}`, font: FONT, size: 15, color: MUTED }),
      new TextRun({ children: ['\tPage ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES], font: FONT, size: 15, color: MUTED }),
    ],
  })] });

  const laterHeader = new Header({ children: [new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: W }],
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: LINE, space: 6 } },
    children: [
      new ImageRun({ type: 'png', data: LOGO, transformation: { width: 35, height: 40 } }),
      new TextRun({ text: '\tOfficial Receipt ', font: FONT, size: 16, color: MUTED }),
      field('REF ReceiptNo', S?.receiptNo ?? 'VTI/R/YYYY/NNNN', { size: 16, color: MUTED, bold: true }),
    ],
  })] });

  return new Document({
    creator: COMPANY.legalName,
    title: 'Veridian Official Receipt',
    styles: { default: { document: { run: { font: FONT, size: 20, color: INK } } } },
    numbering: { config: [{ reference: 'sn', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1', alignment: AlignmentType.CENTER, style: { paragraph: { indent: { left: 0, hanging: 0 } } } }] }] },
    sections: [{
      properties: { titlePage: true, page: { size: PAGE, margin: { top: 720, bottom: 800, left: MARGIN, right: MARGIN, header: 400, footer: 400 } } },
      headers: { first: new Header({ children: [new Paragraph('')] }), default: laterHeader },
      footers: { first: footer, default: footer },
      children: [
        top, rule, payerBlock, intro, itemsTable, p('', { after: 100, keepNext: true }), totals,
        new Paragraph({ spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT }, children: [new TextRun({ text: '', size: 2 })] }),
      ],
    }],
  });
}

async function postProcess(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  for (const name of Object.keys(zip.files).filter((n) => /^word\/(document|header\d*|footer\d*)\.xml$/.test(n))) {
    let xml = await zip.file(name).async('string');
    xml = xml.replace(/<w:r>(<w:rPr>(?:(?!<\/w:rPr>).)*<\/w:rPr>)?<w:t(?: [^>]*)?>\{\{F\|(.*?)\|(.*?)\}\}<\/w:t><\/w:r>/g, (_, rPr = '', instr, cached) =>
      `<w:r>${rPr}<w:fldChar w:fldCharType="begin"/></w:r><w:r>${rPr}<w:instrText xml:space="preserve"> ${instr} </w:instrText></w:r>`
      + `<w:r>${rPr}<w:fldChar w:fldCharType="separate"/></w:r><w:r>${rPr}<w:t xml:space="preserve">${cached}</w:t></w:r><w:r>${rPr}<w:fldChar w:fldCharType="end"/></w:r>`);
    xml = xml.replace(/<w:r>(?:<w:rPr>(?:(?!<\/w:rPr>).)*<\/w:rPr>)?<w:t(?: [^>]*)?>\{\{BMS\|(\w+)\}\}<\/w:t><\/w:r>/g, (_, n) => `<w:bookmarkStart w:id="900" w:name="${n}"/>`);
    xml = xml.replace(/<w:r>(?:<w:rPr>(?:(?!<\/w:rPr>).)*<\/w:rPr>)?<w:t(?: [^>]*)?>\{\{BME\|\w+\}\}<\/w:t><\/w:r>((?:(?!<\/w:tbl>).)*)<\/w:tbl>/g, (_, rest) => `${rest}<w:bookmarkEnd w:id="900"/></w:tbl>`);
    const keep = xml.indexOf('{{KEEP}}');
    if (keep !== -1) {
      const start = xml.lastIndexOf('<w:tbl>', keep);
      const end = xml.lastIndexOf('</w:tbl>') + '</w:tbl>'.length;
      const block = xml.slice(start, end)
        .replace(/<w:r>(?:<w:rPr>(?:(?!<\/w:rPr>).)*<\/w:rPr>)?<w:t(?: [^>]*)?>\{\{KEEP\}\}<\/w:t><\/w:r>/, '')
        .replace(/<w:pPr>((?:(?!<\/w:pPr>).)*)<\/w:pPr>/g, (m, inner) => (inner.includes('<w:keepNext/>') ? m : `<w:pPr><w:keepNext/>${inner}</w:pPr>`))
        .replace(/<w:p>(?!<w:pPr>)/g, '<w:p><w:pPr><w:keepNext/></w:pPr>')
        .replace(/<w:p\/>/g, '<w:p><w:pPr><w:keepNext/></w:pPr></w:p>')
        .replace(/<\/w:tbl><\/w:tc>/g, '</w:tbl><w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p></w:tc>');
      xml = xml.slice(0, start) + block + xml.slice(end);
    }
    if (/\{\{(F|BM|KEEP)/.test(xml)) throw new Error(`Unconverted marker left in ${name}`);
    zip.file(name, xml);
  }
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

const SAMPLE = {
  receiptNo: 'VTI/R/2026/0001',
  date: '13 December 2026',
  currency: 'NGN (₦)',
  status: 'PAID IN FULL',
  buyer: 'Sample Client Limited',
  attention: ['Attn: Finance & Procurement', 'Plot 00, Sample Road, Ikeja, Lagos', 'accounts@sampleclient.ng  ·  +234 800 000 0000'],
  invoiceRef: 'VTI/PI/2026/0001',
  method: 'Bank Transfer  ·  Ref: GTB-20261213-8841',
  items: [
    { desc: 'Operational web application architecture, UI/UX & engineering', billed: 3500000, paid: 3500000 },
    { desc: 'Cloud infrastructure, custom domain & automated CI/CD setup', billed: 650000, paid: 650000 },
    { desc: 'Staff onboarding, training & 30-day post-launch support', billed: 350000, paid: 350000 },
  ],
  words: 'Four Million, Five Hundred Thousand Naira Only',
};

async function write(file, q) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, await postProcess(await Packer.toBuffer(build(q))));
  console.log('Wrote', file);
}

(async () => {
  await write(path.join(ROOT, 'documents/templates/Veridian-Receipt-Template.docx'), { sample: null });
  await write(path.join(ROOT, 'documents/templates/Veridian-Receipt-Sample.docx'), { sample: SAMPLE });
})().catch((e) => { console.error(e); process.exit(1); });
