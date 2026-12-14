// scripts/src/badge.ts
import fs from 'node:fs'
import path from 'node:path'

type MetricEntry = {
  total: number
  covered: number
  skipped: number
  pct: number | 'Unknown'
}

type TotalCoverage = {
  lines?: MetricEntry
  statements?: MetricEntry
  functions?: MetricEntry
  branches?: MetricEntry
}

type CoverageSummary = {
  total?: TotalCoverage
  [filePath: string]: TotalCoverage | undefined
}

const VITEST_ICON_BASE64 =
  'PHN2ZyBmaWxsPSIjMDBGRjc0IiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+Vml0ZXN0PC90aXRsZT48cGF0aCBkPSJNMTEuNTQ1IDIzLjNhLjYxMy42MTMgMCAwIDEtLjg5NS4xOTdMLjI1MiAxNS45MzZBLjYxLjYxIDAgMCAxIDAgMTUuNDM5VjYuMzI1YzAtLjUwMi41NjktLjc5Mi45NzUtLjQ5N2w2LjM1OCA0LjYyNGMuNTk0LjQzMyAxLjQzMi4yNSAxLjc5My0uMzlMMTQuMzkzLjdhLjYyLjYyIDAgMCAxIC41MzUtLjMxNGg4LjQ1NWEuNjEzLjYxMyAwIDAgMSAuNTM3LjkxNnoiLz48L3N2Zz4='

export function generateTotalCoverageBadge(): void {
  const summaryPath = path.resolve('coverage/coverage-summary.json')
  const outputPath = path.resolve('badges/coverage-total.svg')

  if (!fs.existsSync(summaryPath)) {
    console.error(
      `⚠️  ${summaryPath} not found. Run \`scripts test:build\` first.`,
    )
    process.exit(1)
  }

  const raw = fs.readFileSync(summaryPath, 'utf8')
  const summary = JSON.parse(raw) as CoverageSummary

  const total = summary.total ?? {}
  const metrics = (['lines', 'statements', 'functions', 'branches'] as const)
    .map((key) => total[key]?.pct)
    .filter((pct): pct is number => typeof pct === 'number' && Number.isFinite(pct))

  const rawPct =
    metrics.length > 0
      ? metrics.reduce((sum, n) => sum + n, 0) / metrics.length
      : 0

  const formattedPct = `${Number.isInteger(rawPct) ? rawPct : rawPct.toFixed(1)}%`

  const fillColor = getBadgeColor(rawPct)

  const labelText = 'Test coverage – Total'
  const labelWidth = 146
  const labelTextLength = 1190
  const labelTextX = 825

  const valueCharWidthPx = 7.6
  const valuePaddingPx = 20
  const valueWidth = Math.max(
    34,
    Math.round(formattedPct.length * valueCharWidthPx + valuePaddingPx),
  )
  const totalWidth = labelWidth + valueWidth
  const valueCenterX10 = (labelWidth + valueWidth / 2) * 10
  const valueTextLength10 = Math.round(formattedPct.length * 74)

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${labelText}: ${formattedPct}"><title>${labelText}: ${formattedPct}</title><filter id="blur"><feGaussianBlur stdDeviation="16"/></filter><linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient><clipPath id="r"><rect width="${totalWidth}" height="20" rx="3"/></clipPath><g clip-path="url(#r)"><rect width="${labelWidth}" height="20" fill="#555"/><rect x="${labelWidth}" width="${valueWidth}" height="20" fill="${fillColor}"/><rect width="${totalWidth}" height="20" fill="url(#s)"/></g><g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110"><image x="5" y="3" width="14" height="14" href="data:image/svg+xml;base64,${VITEST_ICON_BASE64}"/><g transform="scale(.1)"><g aria-hidden="true" fill="#010101"><text x="${labelTextX}" y="150" fill-opacity=".8" filter="url(#blur)" textLength="${labelTextLength}">${labelText}</text><text x="${labelTextX}" y="150" fill-opacity=".3" textLength="${labelTextLength}">${labelText}</text></g><text x="${labelTextX}" y="140" textLength="${labelTextLength}">${labelText}</text></g><g transform="scale(.1)"><g aria-hidden="true" fill="#010101"><text x="${valueCenterX10}" y="150" fill-opacity=".8" filter="url(#blur)" textLength="${valueTextLength10}">${formattedPct}</text><text x="${valueCenterX10}" y="150" fill-opacity=".3" textLength="${valueTextLength10}">${formattedPct}</text></g><text x="${valueCenterX10}" y="140" textLength="${valueTextLength10}">${formattedPct}</text></g></g></svg>`

  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, `${svg}\n`, 'utf8')
  console.log(`✅ Wrote ${outputPath} (${formattedPct})`)
}

function getBadgeColor(pct: number): string {
  if (pct >= 90) return '#4b0'
  if (pct >= 75) return '#97ca00'
  if (pct >= 50) return '#dfb317'
  return '#e05d44'
}
