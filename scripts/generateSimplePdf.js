const fs = require('fs');
const path = require('path');

function escapePdfString(s) {
  return s.replace(/([\\()])/g, '\\$1');
}

const root = path.join(__dirname, '..');
const mdPath = path.join(root, 'REPORT.md');
const outPath = path.join(root, 'REPORT.pdf');

if (!fs.existsSync(mdPath)) {
  console.error('REPORT.md not found');
  process.exit(1);
}

const text = fs.readFileSync(mdPath, 'utf8');
const lines = text.split(/\r?\n/);

// Build content stream, simple text lines starting at 72, 750 moving down
let content = '';
content += 'BT\n/F1 12 Tf\n72 750 Td\n';
for (let i = 0; i < lines.length; i++) {
  const ln = escapePdfString(lines[i]);
  // show text and move down
  content += `(${ln}) Tj\n0 -14 Td\n`;
}
content += 'ET\n';

const objects = [];

// obj 1: Catalog
objects.push({
  num: 1,
  str: '<< /Type /Catalog /Pages 2 0 R >>'
});

// obj 2: Pages
objects.push({
  num: 2,
  str: '<< /Type /Pages /Kids [3 0 R] /Count 1 >>'
});

// obj 3: Page
objects.push({
  num: 3,
  str: '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>'
});

// obj 4: Font
objects.push({
  num: 4,
  str: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
});

// obj 5: Contents stream
objects.push({
  num: 5,
  str: `<< /Length ${content.length} >>\nstream\n${content}endstream`
});

// assemble PDF with xref
let pdf = '%PDF-1.1\n%âãÏÓ\n';
const offsets = [];
for (const obj of objects) {
  offsets.push(Buffer.byteLength(pdf, 'utf8'));
  pdf += `${obj.num} 0 obj\n${obj.str}\nendobj\n`;
}

const xrefStart = Buffer.byteLength(pdf, 'utf8');
pdf += 'xref\n0 ' + (objects.length + 1) + '\n';
pdf += '0000000000 65535 f \n';
for (const off of offsets) {
  pdf += ('' + off).padStart(10, '0') + ' 00000 n \n';
}

pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

fs.writeFileSync(outPath, pdf, 'binary');
console.log('Wrote', outPath);
