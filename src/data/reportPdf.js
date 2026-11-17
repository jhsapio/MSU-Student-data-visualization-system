// Builds a PDF copy of a report generated on the Reports page, laid out like
// the on-screen document. Headings and tables are real text (selectable and
// searchable); only the charts are images, taken from the page's canvases.
// jsPDF is loaded only when a report is downloaded, so it isn't part of the
// app's initial download.

const PAGE_WIDTH = 210 // A4, in mm
const PAGE_HEIGHT = 297
const MARGIN = 15
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2
const FOOTER_SPACE = 14

const MAROON = [128, 0, 0]
const TEXT = [33, 33, 33]
const MUTED = [117, 117, 117]

const formatNumber = value =>
  typeof value === 'number' ? value.toLocaleString('en-US') : value

const percent = (count, total) =>
  total ? `${((count / total) * 100).toFixed(1)}%` : '0.0%'

// `charts` has one entry per report section, in the same order:
// { dataUrl, width, height } for a drawn chart, or null.
// `logo` is an <img> element (or null) for the document header.
export async function downloadReportPdf(report, filename, { charts, logo }) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable')
  ])
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  let y = MARGIN

  const setText = (size, style = 'normal', color = TEXT) => {
    doc.setFont('helvetica', style)
    doc.setFontSize(size)
    doc.setTextColor(...color)
  }

  // Start a new page when the next block wouldn't fit on this one
  const ensureSpace = height => {
    if (y + height > PAGE_HEIGHT - FOOTER_SPACE) {
      doc.addPage()
      y = MARGIN
    }
  }

  // Wrapped paragraph; returns nothing, moves `y` below it
  const paragraph = (text, size, style, color) => {
    setText(size, style, color)
    const lines = doc.splitTextToSize(text, CONTENT_WIDTH)
    const height = lines.length * size * 0.42
    ensureSpace(height)
    doc.text(lines, MARGIN, y, { baseline: 'top' })
    y += height
  }

  const table = options => {
    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN, right: MARGIN, bottom: FOOTER_SPACE },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 9,
        textColor: TEXT,
        lineColor: [214, 214, 214],
        lineWidth: 0.2,
        cellPadding: 1.6
      },
      headStyles: { fillColor: [245, 240, 240], fontStyle: 'bold' },
      footStyles: { fillColor: [250, 246, 246], fontStyle: 'bold' },
      ...options
    })
    y = doc.lastAutoTable.finalY + 6
  }

  // Numbered section heading, like the maroon circles on the page.
  // `keepWith` is the height of what must stay on the same page.
  const heading = (number, title, keepWith = 0) => {
    ensureSpace(10 + keepWith)
    doc.setFillColor(...MAROON)
    doc.circle(MARGIN + 3, y + 3, 3, 'F')
    setText(8, 'bold', [255, 255, 255])
    doc.text(String(number), MARGIN + 3, y + 3, {
      align: 'center',
      baseline: 'middle'
    })
    setText(12, 'bold')
    doc.text(title, MARGIN + 9, y + 3, { baseline: 'middle' })
    y += 9
  }

  const note = text => {
    setText(9, 'normal', [97, 97, 97])
    const lines = doc.splitTextToSize(text, CONTENT_WIDTH - 8)
    const height = lines.length * 4 + 6
    ensureSpace(height)
    doc.setDrawColor(189, 189, 189)
    doc.setFillColor(250, 250, 250)
    doc.roundedRect(MARGIN, y, CONTENT_WIDTH, height, 2, 2, 'FD')
    doc.text(lines, MARGIN + 4, y + 3, { baseline: 'top' })
    y += height + 6
  }

  // ---- Document header ----
  const textX = logo ? MARGIN + 22 : MARGIN
  if (logo) {
    // Fit the logo in an 18 mm box without stretching it.
    const scale = 18 / Math.max(logo.naturalWidth, logo.naturalHeight)
    const w = logo.naturalWidth * scale
    const h = logo.naturalHeight * scale
    doc.addImage(logo, 'PNG', MARGIN + (18 - w) / 2, y + (18 - h) / 2, w, h)
  }
  setText(12, 'bold')
  doc.text('Mindanao State University – Main Campus', textX, y + 4)
  setText(10)
  doc.text('Office of the University Registrar', textX, y + 9.5)
  setText(9, 'normal', MUTED)
  doc.text('Student Data Visualization System', textX, y + 14.5)
  y += 21
  doc.setDrawColor(...MAROON)
  doc.setLineWidth(0.6)
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y)
  y += 8

  setText(16, 'bold', MAROON)
  doc.text('Student Population Report', PAGE_WIDTH / 2, y, { align: 'center' })
  y += 6
  setText(11, 'normal', MUTED)
  doc.text(report.termLabel, PAGE_WIDTH / 2, y, { align: 'center' })
  y += 8

  // ---- What the user chose: the filters and the checked contents ----
  const filterRows = [['Term', report.termLabel]]
  report.filterItems.forEach(item => filterRows.push([item.label, item.value]))
  if (!report.filterItems.length) {
    filterRows.push(['Other filters', 'None (all students in the term)'])
  }
  table({
    head: [['Filters Applied', '']],
    body: filterRows,
    columnStyles: { 0: { cellWidth: 50, textColor: MUTED } }
  })

  paragraph('Report Contents', 10, 'bold')
  y += 1.5
  if (report.contents.length) {
    report.contents.forEach((part, i) =>
      paragraph(`${i + 1}. ${part}`, 9.5, 'normal')
    )
  } else {
    paragraph('Nothing selected', 9.5, 'normal', MUTED)
  }
  y += 3

  paragraph(
    `Generated: ${report.generatedAt} by ${report.generatedBy} · ` +
      `Students in this report: ${formatNumber(report.total)}`,
    9,
    'normal',
    MUTED
  )
  y += 6

  // ---- Summary Totals ----
  if (report.stats) {
    heading(1, 'Summary Totals', 18)
    table({
      head: [report.stats.map(stat => stat.label)],
      body: [report.stats.map(stat => stat.value)],
      styles: { halign: 'center', fontSize: 10 },
      bodyStyles: { fontStyle: 'bold', fontSize: 12 }
    })
  }

  // ---- Sections ----
  report.sections.forEach((section, index) => {
    const number = index + (report.stats ? 2 : 1)

    if (section.pending) {
      heading(number, section.title, 14)
      note(`No data yet. ${section.pending}`)
      return
    }
    if (!section.rows.length) {
      heading(number, section.title, 14)
      note(section.emptyNote || 'No students match the filters.')
      return
    }

    // The chart, scaled to the page and kept with its heading
    const chart = charts[index]
    if (chart) {
      const maxWidth = section.chart === 'doughnut' ? 110 : CONTENT_WIDTH
      const maxHeight = 120
      let width = maxWidth
      let height = (chart.height / chart.width) * width
      if (height > maxHeight) {
        width *= maxHeight / height
        height = maxHeight
      }
      heading(number, section.title, height)
      const x = MARGIN + (CONTENT_WIDTH - width) / 2
      doc.addImage(chart.dataUrl, 'PNG', x, y, width, height)
      y += height + 4
    } else {
      heading(number, section.title, 20)
    }

    // The table: label + one value per column, or label + count (+ %)
    if (section.columns) {
      table({
        head: [[section.columnLabel, ...section.columns]],
        body: section.rows.map(row => [
          row.label,
          ...row.values.map(formatNumber)
        ]),
        foot: section.totalRow
          ? [['Total', ...section.totalRow.map(formatNumber)]]
          : undefined,
        showFoot: 'lastPage'
      })
      return
    }
    const showPercent = section.showPercent !== false
    const right = { halign: 'right', cellWidth: 28 }
    table({
      head: [
        [
          section.columnLabel,
          { content: 'Students', styles: { halign: 'right' } },
          ...(showPercent
            ? [{ content: '%', styles: { halign: 'right' } }]
            : [])
        ]
      ],
      body: section.rows.map(row => [
        row.label,
        formatNumber(row.total),
        ...(showPercent ? [percent(row.total, report.total)] : [])
      ]),
      foot: showPercent
        ? [
            [
              'Total',
              { content: formatNumber(report.total), styles: right },
              { content: '100%', styles: right }
            ]
          ]
        : undefined,
      showFoot: 'lastPage',
      columnStyles: { 1: right, 2: right }
    })
  })

  if (!report.stats && !report.sections.length) {
    paragraph('Nothing was selected under Include in Report.', 10, 'normal')
    y += 6
  }

  // ---- Signatories ----
  ensureSpace(30)
  y += 14
  const signatoryWidth = 70
  const signatories = [
    { name: report.generatedBy, role: 'Prepared by', x: MARGIN },
    {
      name: '',
      role: 'Noted by: University Registrar',
      x: PAGE_WIDTH - MARGIN - signatoryWidth
    }
  ]
  doc.setDrawColor(...TEXT)
  doc.setLineWidth(0.3)
  signatories.forEach(({ name, role, x }) => {
    const center = x + signatoryWidth / 2
    setText(10, 'bold')
    if (name) doc.text(name, center, y - 1.5, { align: 'center' })
    doc.line(x, y, x + signatoryWidth, y)
    setText(9, 'normal', MUTED)
    doc.text(role, center, y + 4.5, { align: 'center' })
  })

  // ---- Footer on every page ----
  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page)
    setText(8, 'normal', MUTED)
    const footerY = PAGE_HEIGHT - 8
    doc.text(`Student Population Report — ${report.termLabel}`, MARGIN, footerY)
    doc.text(`Page ${page} of ${pages}`, PAGE_WIDTH - MARGIN, footerY, {
      align: 'right'
    })
  }

  doc.save(filename)
}
