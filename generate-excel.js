const ExcelJS = require('exceljs');

const COLORS = {
  header: { fill: '1a1a2e', font: 'FFFFFF' },
  high: { fill: 'FF6B6B', font: 'FFFFFF' },
  medium: { fill: 'FFD93D', font: '1a1a2e' },
  low: { fill: '6BCB77', font: 'FFFFFF' },
  altRow: 'F8F9FA',
  border: 'D1D5DB',
};

function styleHeader(row) {
  row.height = 28;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: COLORS.header.font }, size: 11, name: 'Arial' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.header.fill } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      bottom: { style: 'thin', color: { argb: COLORS.border } },
    };
  });
}

function stylePriorityCell(cell, priority) {
  const p = (priority || '').toLowerCase();
  const colors = COLORS[p] || COLORS.medium;
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.fill } };
  cell.font = { bold: true, color: { argb: colors.font }, size: 10, name: 'Arial' };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
}

function addSheet(workbook, category, index) {
  const name = category.label.substring(0, 31); // Excel 31-char limit
  const ws = workbook.addWorksheet(name, { properties: { tabColor: { argb: ['FF6B6B', '4ECDC4', 'FFD93D', '45B7D1', '96CEB4', 'DDA0DD'][index % 6] } } });

  ws.columns = [
    { header: '#', key: 'num', width: 5 },
    { header: 'Page Title', key: 'title', width: 45 },
    { header: 'URL Slug', key: 'slug', width: 35 },
    { header: 'Target Keyword', key: 'keyword', width: 35 },
    { header: 'Search Intent', key: 'intent', width: 16 },
    { header: 'Priority', key: 'priority', width: 12 },
    { header: 'Notes / Angle', key: 'notes', width: 50 },
  ];

  styleHeader(ws.getRow(1));

  (category.pages || []).forEach((page, i) => {
    const row = ws.addRow({
      num: i + 1,
      title: page.title,
      slug: page.slug,
      keyword: page.target_keyword,
      intent: page.search_intent,
      priority: (page.priority || '').charAt(0).toUpperCase() + (page.priority || '').slice(1),
      notes: page.notes,
    });

    row.eachCell((cell, colNumber) => {
      cell.font = { size: 10, name: 'Arial' };
      cell.alignment = { vertical: 'middle', wrapText: colNumber === 7 };
      if (i % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.altRow } };
      }
    });

    stylePriorityCell(row.getCell(6), page.priority);
  });

  ws.autoFilter = { from: 'A1', to: 'G1' };
  return ws;
}

async function generateExcel(ideas, productName) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'pSEO Idea Generator';
  wb.created = new Date();

  // Overview sheet
  const overview = wb.addWorksheet('Overview', { properties: { tabColor: { argb: '1a1a2e' } } });
  overview.columns = [
    { header: 'Category', key: 'category', width: 30 },
    { header: 'Description', key: 'description', width: 55 },
    { header: 'Page Count', key: 'count', width: 14 },
    { header: 'High Priority', key: 'high', width: 14 },
  ];
  styleHeader(overview.getRow(1));

  (ideas.categories || []).forEach((cat, i) => {
    const pages = cat.pages || [];
    const row = overview.addRow({
      category: cat.label,
      description: cat.description,
      count: pages.length,
      high: pages.filter(p => (p.priority || '').toLowerCase() === 'high').length,
    });
    row.eachCell((cell) => {
      cell.font = { size: 10, name: 'Arial' };
      cell.alignment = { vertical: 'middle', wrapText: true };
      if (i % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.altRow } };
    });
  });

  // Add total row
  const totalPages = (ideas.categories || []).reduce((sum, c) => sum + (c.pages || []).length, 0);
  const totalHigh = (ideas.categories || []).reduce((sum, c) => sum + (c.pages || []).filter(p => (p.priority || '').toLowerCase() === 'high').length, 0);
  const totalRow = overview.addRow({ category: 'TOTAL', description: '', count: totalPages, high: totalHigh });
  totalRow.eachCell((cell) => {
    cell.font = { bold: true, size: 11, name: 'Arial' };
    cell.border = { top: { style: 'double', color: { argb: COLORS.border } } };
  });

  // Category sheets
  (ideas.categories || []).forEach((cat, i) => addSheet(wb, cat, i));

  // All Pages sheet (flat list)
  const allSheet = wb.addWorksheet('All Pages', { properties: { tabColor: { argb: '333333' } } });
  allSheet.columns = [
    { header: '#', key: 'num', width: 5 },
    { header: 'Category', key: 'category', width: 22 },
    { header: 'Page Title', key: 'title', width: 45 },
    { header: 'URL Slug', key: 'slug', width: 35 },
    { header: 'Target Keyword', key: 'keyword', width: 35 },
    { header: 'Search Intent', key: 'intent', width: 16 },
    { header: 'Priority', key: 'priority', width: 12 },
    { header: 'Notes / Angle', key: 'notes', width: 50 },
    { header: 'Status', key: 'status', width: 14 },
  ];
  styleHeader(allSheet.getRow(1));

  let globalIndex = 0;
  (ideas.categories || []).forEach((cat) => {
    (cat.pages || []).forEach((page) => {
      globalIndex++;
      const row = allSheet.addRow({
        num: globalIndex,
        category: cat.label,
        title: page.title,
        slug: page.slug,
        keyword: page.target_keyword,
        intent: page.search_intent,
        priority: (page.priority || '').charAt(0).toUpperCase() + (page.priority || '').slice(1),
        notes: page.notes,
        status: 'Not Started',
      });
      row.eachCell((cell, colNumber) => {
        cell.font = { size: 10, name: 'Arial' };
        cell.alignment = { vertical: 'middle', wrapText: colNumber === 8 };
        if (globalIndex % 2 === 0) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.altRow } };
      });
      stylePriorityCell(row.getCell(7), page.priority);
    });
  });

  allSheet.autoFilter = { from: 'A1', to: 'I1' };
  // Add data validation for Status column
  for (let i = 2; i <= globalIndex + 1; i++) {
    allSheet.getCell(`I${i}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"Not Started,In Progress,Published,Skipped"'],
    };
  }

  // CTA sheet
  const ctaSheet = wb.addWorksheet('Need Help', { properties: { tabColor: { argb: '8b5cf6' } } });
  ctaSheet.mergeCells('A2:E2');
  ctaSheet.getCell('A2').value = 'Need help implementing these pSEO pages?';
  ctaSheet.getCell('A2').font = { bold: true, size: 20, name: 'Arial' };
  ctaSheet.getCell('A2').alignment = { horizontal: 'center' };

  ctaSheet.mergeCells('A4:E4');
  ctaSheet.getCell('A4').value = "I help SaaS founders build pSEO systems that generate thousands of organic visitors/month.";
  ctaSheet.getCell('A4').font = { size: 13, name: 'Arial', color: { argb: '71717a' } };
  ctaSheet.getCell('A4').alignment = { horizontal: 'center' };

  ctaSheet.mergeCells('A6:E6');
  ctaSheet.getCell('A6').value = { text: 'Book a free 15-min strategy call →  https://topmate.io/iojeet', hyperlink: 'https://topmate.io/iojeet' };
  ctaSheet.getCell('A6').font = { bold: true, size: 14, name: 'Arial', color: { argb: '8b5cf6' }, underline: true };
  ctaSheet.getCell('A6').alignment = { horizontal: 'center' };

  ctaSheet.getColumn(1).width = 15;
  ctaSheet.getColumn(2).width = 15;
  ctaSheet.getColumn(3).width = 15;
  ctaSheet.getColumn(4).width = 15;
  ctaSheet.getColumn(5).width = 15;

  return await wb.xlsx.writeBuffer();
}

module.exports = { generateExcel };
