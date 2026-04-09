const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const repoRoot = path.join(__dirname, '..');
const mdPath = path.join(repoRoot, 'REPORT.md');
const outPath = path.join(repoRoot, 'REPORT.pdf');

if (!fs.existsSync(mdPath)) {
  console.error('REPORT.md not found at', mdPath);
  process.exit(1);
}

const content = fs.readFileSync(mdPath, 'utf8');

const doc = new PDFDocument({ size: 'A4', margin: 50 });
const out = fs.createWriteStream(outPath);
doc.pipe(out);

doc.font('Helvetica-Bold').fontSize(18).text('NFTify — Technical Report', { align: 'left' });
doc.moveDown();

doc.font('Helvetica').fontSize(10);

const lines = content.split(/\r?\n/);
for (const line of lines) {
  // simple rendering: keep markdown as plain text
  doc.text(line, { lineGap: 2 });
}

doc.end();

out.on('finish', () => console.log('Exported REPORT.pdf to', outPath));
