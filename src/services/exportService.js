const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

const toCsv = (headers, rows) => {
  const escape = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.map((h) => escape(h.label)).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escape(row[h.key])).join(','));
  }
  return lines.join('\n');
};

const toExcelBuffer = async (sheetName, headers, rows) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);
  sheet.columns = headers.map((h) => ({ header: h.label, key: h.key, width: h.width || 22 }));
  sheet.getRow(1).font = { bold: true };
  rows.forEach((r) => sheet.addRow(r));
  return workbook.xlsx.writeBuffer();
};

const toPdfBuffer = (title, headers, rows) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(18).fillColor('#0f172a').text(title, { align: 'left' });
    doc.fontSize(10).fillColor('#64748b').text(`Generated on ${new Date().toLocaleString()}`);
    doc.moveDown(1);

    rows.forEach((row, idx) => {
      doc.fontSize(11).fillColor('#1e293b').text(`${idx + 1}. ${headers.map((h) => `${h.label}: ${row[h.key] ?? '-'}`).join(' | ')}`);
      doc.moveDown(0.4);
    });

    if (rows.length === 0) {
      doc.fontSize(11).fillColor('#64748b').text('No records available.');
    }

    doc.end();
  });
};

module.exports = {
  toCsv,
  toExcelBuffer,
  toPdfBuffer,
};
