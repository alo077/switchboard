import type { DiffLine } from '@shared/types'

export function computeLineDiff(
  before: string,
  after: string
): {
  diffLines: DiffLine[]
  addedCount: number
  removedCount: number
} {
  const oldLines = before === '' ? [] : before.replace(/\r\n/g, '\n').split('\n')
  const newLines = after === '' ? [] : after.replace(/\r\n/g, '\n').split('\n')

  // Guard against quadratic DP on massive files
  if (oldLines.length > 600 || newLines.length > 600) {
    const diffLines: DiffLine[] = []
    oldLines.forEach((text, i) =>
      diffLines.push({ type: 'remove', text, oldLineNumber: i + 1 })
    )
    newLines.forEach((text, i) =>
      diffLines.push({ type: 'add', text, newLineNumber: i + 1 })
    )
    return {
      diffLines,
      addedCount: newLines.length,
      removedCount: oldLines.length
    }
  }

  const m = oldLines.length
  const n = newLines.length
  const dp: Int32Array[] = Array.from({ length: m + 1 }, () => new Int32Array(n + 1))

  for (let i = m - 1; i >= 0; i--) {
    const row = dp[i]!
    const nextRow = dp[i + 1]!
    for (let j = n - 1; j >= 0; j--) {
      if (oldLines[i] === newLines[j]) {
        row[j] = 1 + nextRow[j + 1]!
      } else {
        row[j] = Math.max(nextRow[j]!, row[j + 1]!)
      }
    }
  }

  const diffLines: DiffLine[] = []
  let i = 0
  let j = 0
  let addedCount = 0
  let removedCount = 0

  while (i < m && j < n) {
    if (oldLines[i] === newLines[j]) {
      diffLines.push({
        type: 'context',
        text: oldLines[i]!,
        oldLineNumber: i + 1,
        newLineNumber: j + 1
      })
      i++
      j++
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      diffLines.push({
        type: 'remove',
        text: oldLines[i]!,
        oldLineNumber: i + 1
      })
      removedCount++
      i++
    } else {
      diffLines.push({
        type: 'add',
        text: newLines[j]!,
        newLineNumber: j + 1
      })
      addedCount++
      j++
    }
  }

  while (i < m) {
    diffLines.push({
      type: 'remove',
      text: oldLines[i]!,
      oldLineNumber: i + 1
    })
    removedCount++
    i++
  }

  while (j < n) {
    diffLines.push({
      type: 'add',
      text: newLines[j]!,
      newLineNumber: j + 1
    })
    addedCount++
    j++
  }

  return { diffLines, addedCount, removedCount }
}
