import { useState } from 'react'
import * as XLSX from 'xlsx'
import { ToolCard, CopyButton, btnPrimary, textareaCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

export function ExcelCsvTool() {
  const { t } = useI18n()
  const [csv, setCsv] = useState('')
  const [fileName, setFileName] = useState('')

  const handleFile = async (file?: File) => {
    if (!file) return
    setFileName(file.name.replace(/\.(xlsx|xls)$/i, '') + '.csv')
    const buf = await file.arrayBuffer()
    const wb = XLSX.read(buf, { type: 'array' })
    const firstSheet = wb.SheetNames[0]
    const ws = wb.Sheets[firstSheet]
    const out = XLSX.utils.sheet_to_csv(ws)
    setCsv(out)
  }

  const downloadCsv = () => {
    if (!csv) return
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName || 'export.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <ToolCard
      title={t('Excel 转 CSV', 'Excel to CSV', 'Excel zu CSV')}
      description={t(
        '纯前端解析 .xlsx / .xls 文件（默认第一个工作表）并导出 UTF-8 BOM 编码的 CSV',
        'Parse .xlsx / .xls files locally in browser (first sheet) and export UTF-8 BOM CSV',
        '.xlsx- / .xls-Dateien lokal im Browser parsen (erstes Blatt) und als UTF-8-BOM-CSV exportieren'
      )}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'Use Case', 'Anwendungsfall')}</strong>：{t('将 Excel 表格快速转换为通用 CSV 格式，方便导入数据库、脚本处理或避免直接用 Excel 打开时出现中文乱码。', 'Convert Excel spreadsheets to universal CSV for database import, script processing, or avoiding encoding issues.', 'Excel-Tabellen schnell in universelles CSV konvertieren für Datenbankimport oder Skriptverarbeitung.')}</p>
          <p>• <strong>{t('怎么用', 'How to Use', 'Verwendung')}</strong>：{t('拖拽或点击选择', 'Select a', 'Wählen Sie eine')} <code>.xlsx</code> / <code>.xls</code> {t('文件，浏览器本地解析后即可预览数据并一键导出为 UTF-8 BOM 编码的 CSV 文件。', 'file to parse it locally, preview the CSV output, and export with UTF-8 BOM.', 'Datei aus, um sie lokal zu parsen, eine Vorschau anzuzeigen und als UTF-8-BOM-CSV zu exportieren.')}</p>
        </div>
      }
      actions={
        <>
          <CopyButton text={csv} label={t('复制 CSV', 'Copy CSV', 'CSV kopieren')} />
          <button onClick={downloadCsv} disabled={!csv} className={btnPrimary}>{t('下载 CSV', 'Download CSV', 'CSV herunterladen')}</button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <input
          type="file"
          accept=".xlsx,.xls"
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100 dark:text-slate-300"
        />
        <textarea rows={8} value={csv} readOnly placeholder={t('选择 Excel 文件后将在此预览 CSV 内容...', 'Select an Excel file to preview CSV output here...', 'Excel-Datei auswählen, um CSV-Vorschau anzuzeigen...')} className={textareaCls} />
      </div>
    </ToolCard>
  )
}
