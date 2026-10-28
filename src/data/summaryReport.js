// "Download Summary Report" in a dashboard card's menu: an Excel file with a
// Summary sheet (the card's totals) and one sheet per table, built by
// reportExcel.js. Downloads are logged like the Reports page's exports.
import { Notify } from 'quasar'
import { downloadReportExcel } from './reportExcel'
import { logActivity } from '../services/activityLogService.js'
import { useAuthStore } from '../stores/authStore'

// Share of `total`, one decimal, for a "%" column
export const percentOf = (count, total) =>
  total ? Number(((count / total) * 100).toFixed(1)) : 0

const fileSafe = text =>
  String(text)
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

// `stats`: [{ label, value }] for the Summary sheet; `sections`: tables in
// reportExcel.js's section shape. Without `termLabel` (nothing uploaded yet)
// there is nothing to report, so nothing is downloaded.
export async function downloadSummaryReport({
  title,
  termLabel,
  total,
  stats = [],
  sections
}) {
  if (!termLabel) {
    Notify.create({
      type: 'warning',
      message: 'No student data has been uploaded yet, so there is no report.'
    })
    return
  }

  const authStore = useAuthStore()
  const report = {
    title,
    termLabel,
    generatedAt: new Date().toLocaleString('en-PH', {
      dateStyle: 'long',
      timeStyle: 'short'
    }),
    generatedBy: authStore.user?.displayName || 'User',
    total,
    stats: [{ label: 'Total students', value: total }, ...stats],
    filterItems: [],
    contents: ['Summary Totals', ...sections.map(section => section.title)],
    sections
  }
  const fileName = `${fileSafe(title)}-${fileSafe(termLabel)}-${new Date().toISOString().slice(0, 10)}.xlsx`
  const log = {
    action: 'report.export',
    targetType: 'report',
    targetId: `dashboard-${fileSafe(title).toLowerCase()}`,
    targetLabel: `${title} — ${termLabel}`
  }
  const details = {
    reportName: title,
    fileName,
    format: 'xlsx',
    term: termLabel
  }

  try {
    await downloadReportExcel(report, fileName)
    await logActivity({
      ...log,
      status: 'success',
      description: `Downloaded the ${title} (Excel) for ${termLabel}`,
      details: { ...details, totalStudents: total }
    })
  } catch (error) {
    console.error('Summary report download failed:', error)
    await logActivity({
      ...log,
      status: 'failed',
      description: `Failed to download the ${title} (Excel) for ${termLabel}`,
      details: { ...details, error: error.message || 'Unknown error' }
    })
    Notify.create({
      type: 'negative',
      message: "Couldn't create the Excel file. Please try again."
    })
  }
}
