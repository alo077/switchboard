import { deflateRawSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  inferArtifactTypeFromFile,
  parseDelimitedText,
  parseDocxBytes,
  parsePptxBytes,
  parseXlsxBytes,
  resolveArtifactDownloadInfo
} from '@shared/officePreview'
import type { ChatStreamEvent } from '@shared/types'
import { extractAndPersistArtifacts } from '../src/main/artifacts/artifactExtractor'
import { ArtificialAnalysisService } from '../src/main/artificial-analysis/aaService'
import { SwitchboardDatabase } from '../src/main/db/database'
import { SharedMemoryEngine } from '../src/main/memory/memoryEngine'
import { ConversationOrchestrator } from '../src/main/orchestrator/conversationOrchestrator'
import { seedDefaultProviderCatalog } from '../src/main/providers/catalog'
import { ProviderRegistry } from '../src/main/providers/registry'
import type { ProviderAdapter } from '../src/main/providers/types'
import { QuotaLedger } from '../src/main/quota/quotaLedger'
import { ModelRouter } from '../src/main/router/modelRouter'
import type { SecretStore } from '../src/main/secrets/secretStore'

describe('Artifacts Engine & Cross-Model Versioning (Phase 3)', () => {
  let db: SwitchboardDatabase

  beforeEach(() => {
    db = new SwitchboardDatabase(':memory:')
    db.runMigrations()
  })

  afterEach(() => {
    db.close()
  })

  it('extracts explicit <switchboard_artifact> tags and versions across models', () => {
    const thread = db.createThread({ title: 'Artifact Versioning Test' })

    const turn1 = extractAndPersistArtifacts(db, {
      threadId: thread.id,
      authoredByModel: 'cli-claude:claude-sonnet-4-5',
      text: [
        'Here is the interactive counter widget:',
        '<switchboard_artifact title="Counter Widget" type="html" language="html">',
        '<div id="count">0</div>',
        '</switchboard_artifact>'
      ].join('\n')
    })

    expect(turn1.cleanedText).toBe('Here is the interactive counter widget:')
    expect(turn1.artifactRefs).toHaveLength(1)
    expect(turn1.artifactRefs[0]?.version).toBe(1)

    // Second model updates the same artifact by title after failover
    const turn2 = extractAndPersistArtifacts(db, {
      threadId: thread.id,
      authoredByModel: 'free-google-aistudio:gemini-2.5-pro',
      text: [
        'Added reset button:',
        '<switchboard_artifact title="Counter Widget" type="html" language="html">',
        '<div id="count">0</div><button>Reset</button>',
        '</switchboard_artifact>'
      ].join('\n')
    })

    expect(turn2.artifactRefs).toHaveLength(1)
    expect(turn2.artifactRefs[0]?.artifactId).toBe(turn1.artifactRefs[0]?.artifactId)
    expect(turn2.artifactRefs[0]?.version).toBe(2)

    const list = db.listArtifactsByThread(thread.id)
    expect(list).toHaveLength(1)
    expect(list[0]?.versions).toHaveLength(2)
    expect(list[0]?.versions[0]?.authoredByModel).toBe('cli-claude:claude-sonnet-4-5')
    expect(list[0]?.versions[1]?.authoredByModel).toBe('free-google-aistudio:gemini-2.5-pro')
  })

  it('auto-extracts fenced mermaid, svg, and html blocks when no explicit tag is used', () => {
    const thread = db.createThread({ title: 'Auto Fenced Extraction' })

    const res = extractAndPersistArtifacts(db, {
      threadId: thread.id,
      authoredByModel: 'free-github-models:openai/gpt-4.1',
      text: [
        'Architecture flow:',
        '```mermaid',
        'flowchart LR',
        '  User --> Router',
        '```',
        '',
        'Badge icon:',
        '```svg',
        '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" /></svg>',
        '```'
      ].join('\n')
    })

    expect(res.artifactRefs).toHaveLength(2)
    expect(res.cleanedText).toContain('```mermaid')
    const arts = db.listArtifactsByThread(thread.id)
    expect(arts.map((a) => a.artifactType).sort()).toEqual(['mermaid', 'svg'])
  })

  it('extracts artifacts during orchestrator streaming and advertises them in SharedMemoryEngine', async () => {
    seedDefaultProviderCatalog(db)
    const secrets = {
      isEncryptionAvailable: () => true,
      getSecret: () => null
    } as unknown as SecretStore
    const aa = new ArtificialAnalysisService(db, secrets)
    aa.ensureSeeded()
    const ledger = new QuotaLedger(db)
    const router = new ModelRouter(db, ledger)
    const memoryEngine = new SharedMemoryEngine(db)

    const mockAdapter: ProviderAdapter = {
      providerId: 'free-google-aistudio',
      kind: 'free_endpoint',
      vendor: 'google',
      checkAvailability: async () => ({
        ready: true,
        hasToken: true,
        cliInstalled: false,
        cliPath: null,
        statusMessage: 'Ready'
      }),
      streamTurn: async (_req, onEvent) => {
        const reply =
          'Created architecture diagram.\n<switchboard_artifact title="Flow" type="mermaid" language="mermaid">flowchart TD\nA-->B</switchboard_artifact>'
        onEvent({ type: 'delta', text: reply })
        return { text: reply, inputTokens: 20, outputTokens: 25 }
      }
    }

    const registry = new ProviderRegistry(db, secrets, [mockAdapter])
    const orchestrator = new ConversationOrchestrator(db, registry, router, ledger, memoryEngine)

    const thread = db.createThread({ title: 'Orchestrator Artifact Thread' })
    const events: ChatStreamEvent[] = []
    const ack = await orchestrator.sendMessage(
      { threadId: thread.id, prompt: 'Draw a flow diagram', profile: 'smart_stretcher' },
      (e) => events.push(e)
    )
    await orchestrator.waitForRequest(ack.requestId)

    const done = events.find((e) => e.type === 'done')
    expect(done?.type).toBe('done')
    if (done?.type === 'done') {
      expect(done.message.blocks.some((b) => b.type === 'artifact_ref')).toBe(true)
    }

    // Verify next turn's compiled systemContext informs the next model about the active artifact
    const compiledNext = memoryEngine.compileContextForTarget({
      threadId: thread.id,
      currentPrompt: 'Add node C to Flow',
      targetModelKey: 'free-github-models:openai/gpt-4.1',
      targetContextWindow: 128000,
      switchingFromModelKey: 'free-google-aistudio:gemini-2.5-flash-lite'
    })
    expect(compiledNext.systemContext).toContain('Active Thread Artifacts')
    expect(compiledNext.systemContext).toContain('title="Flow"')
    expect(compiledNext.systemContext).toContain('currently v1')
  })

  it('extracts short Python code as a separate artifact while keeping 1-line bash run hint inline', () => {
    const thread = db.createThread({ title: 'Python Count' })
    const res = extractAndPersistArtifacts(db, {
      threadId: thread.id,
      authoredByModel: 'web-chatgpt:gpt-6-luna',
      text: [
        'Here is a simple Python program to count from 1 to 10,000:',
        '',
        '```python',
        'for i in range(1, 10001):',
        '    print(i)',
        '```',
        '',
        'To run it: Save the code as count.py and execute:',
        '',
        '```bash',
        'python count.py',
        '```'
      ].join('\n')
    })

    expect(res.artifactRefs).toHaveLength(1)
    expect(res.artifactRefs[0]?.title).toBe('count.py')
    expect(res.cleanedText).not.toContain('for i in range')
    expect(res.cleanedText).toContain('To run it: Save the code as count.py')
    expect(res.cleanedText).toContain('```bash\npython count.py\n```')

    const arts = db.listArtifactsByThread(thread.id)
    expect(arts).toHaveLength(1)
    expect(arts[0]?.artifactType).toBe('code')
    expect(arts[0]?.language).toBe('python')
    expect(arts[0]?.versions[0]?.content).toBe('for i in range(1, 10001):\n    print(i)')
  })

  it('extracts code blocks across all languages into separate artifacts', () => {
    const thread = db.createThread({ title: 'Polyglot Code Artifacts' })
    const res = extractAndPersistArtifacts(db, {
      threadId: thread.id,
      authoredByModel: 'web-chatgpt:gpt-6-luna',
      text: [
        '```cpp',
        '#include <iostream>',
        'int main() { std::cout << "hi"; }',
        '```',
        '',
        '```csharp',
        'Console.WriteLine("hi");',
        '```',
        '',
        '```rust',
        'fn main() { println!("hi"); }',
        '```',
        '',
        '```go',
        'package main',
        '```',
        '',
        '```sql',
        'SELECT * FROM users;',
        '```',
        '',
        '```java',
        'class Main { public static void main(String[] args) {} }',
        '```',
        '',
        '```swift',
        'print("hi")',
        '```',
        '',
        '```yaml',
        'name: switchboard',
        'version: 1',
        '```',
        '',
        '```bash',
        '#!/usr/bin/env bash',
        'echo "deploying"',
        '```',
        '',
        '```',
        'const sum = (a, b) => {',
        '  return a + b;',
        '};',
        '```'
      ].join('\n')
    })

    expect(res.artifactRefs).toHaveLength(10)
    const arts = db.listArtifactsByThread(thread.id)
    expect(arts).toHaveLength(10)
    expect(new Set(arts.map((a) => a.language))).toEqual(
      new Set(['cpp', 'csharp', 'rust', 'go', 'sql', 'java', 'swift', 'yaml', 'bash', null])
    )
    expect(res.cleanedText).toContain('Generated **C++ Code**')
  })

  function buildTestZip(entries: Array<{ name: string; content: string; deflate?: boolean }>): Uint8Array {
    const localParts: Buffer[] = []
    const centralParts: Buffer[] = []
    let offset = 0

    for (const item of entries) {
      const nameBuf = Buffer.from(item.name, 'utf-8')
      const rawBuf = Buffer.from(item.content, 'utf-8')
      const useDeflate = item.deflate !== false
      const method = useDeflate ? 8 : 0
      const payload = useDeflate ? deflateRawSync(rawBuf) : rawBuf

      const localHeader = Buffer.alloc(30)
      localHeader.writeUInt32LE(0x04034b50, 0)
      localHeader.writeUInt16LE(20, 4)
      localHeader.writeUInt16LE(0, 6)
      localHeader.writeUInt16LE(method, 8)
      localHeader.writeUInt32LE(payload.length, 18)
      localHeader.writeUInt32LE(rawBuf.length, 22)
      localHeader.writeUInt16LE(nameBuf.length, 26)
      localHeader.writeUInt16LE(0, 28)
      localParts.push(localHeader, nameBuf, payload)

      const centralHeader = Buffer.alloc(46)
      centralHeader.writeUInt32LE(0x02014b50, 0)
      centralHeader.writeUInt16LE(20, 4)
      centralHeader.writeUInt16LE(20, 6)
      centralHeader.writeUInt16LE(0, 8)
      centralHeader.writeUInt16LE(method, 10)
      centralHeader.writeUInt32LE(payload.length, 20)
      centralHeader.writeUInt32LE(rawBuf.length, 24)
      centralHeader.writeUInt16LE(nameBuf.length, 28)
      centralHeader.writeUInt32LE(offset, 42)
      centralParts.push(centralHeader, nameBuf)

      offset += localHeader.length + nameBuf.length + payload.length
    }

    const centralDir = Buffer.concat(centralParts)
    const eocd = Buffer.alloc(22)
    eocd.writeUInt32LE(0x06054b50, 0)
    eocd.writeUInt16LE(entries.length, 8)
    eocd.writeUInt16LE(entries.length, 10)
    eocd.writeUInt32LE(centralDir.length, 12)
    eocd.writeUInt32LE(offset, 16)

    return new Uint8Array(Buffer.concat([...localParts, centralDir, eocd]))
  }

  it('infers artifact types and resolves exact download filenames & MIME types for Office/PDF/images', () => {
    expect(inferArtifactTypeFromFile('Report.docx')).toEqual({
      artifactType: 'docx',
      language: 'docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    })
    expect(inferArtifactTypeFromFile('Legacy.doc')).toMatchObject({ artifactType: 'docx', language: 'doc' })
    expect(inferArtifactTypeFromFile('Budget.xlsx')).toMatchObject({ artifactType: 'xlsx', language: 'xlsx' })
    expect(inferArtifactTypeFromFile('Budget.xls')).toMatchObject({ artifactType: 'xlsx', language: 'xls' })
    expect(inferArtifactTypeFromFile('Deck.pptx')).toMatchObject({ artifactType: 'pptx', language: 'pptx' })
    expect(inferArtifactTypeFromFile('Deck.ppt')).toMatchObject({ artifactType: 'pptx', language: 'ppt' })
    expect(inferArtifactTypeFromFile('Paper.pdf')).toMatchObject({
      artifactType: 'pdf',
      language: 'pdf',
      mimeType: 'application/pdf'
    })
    expect(inferArtifactTypeFromFile('metrics.csv')).toMatchObject({ artifactType: 'csv', language: 'csv' })
    expect(inferArtifactTypeFromFile('photo.png')).toMatchObject({ artifactType: 'image', language: 'png' })
    expect(inferArtifactTypeFromFile('archive.zip')).toMatchObject({ artifactType: 'file', language: 'zip' })

    const dlDocx = resolveArtifactDownloadInfo(
      'docx',
      'docx',
      'Q4 Summary.docx',
      'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,UEs=',
      1
    )
    expect(dlDocx.filename).toBe('Q4 Summary.docx')
    expect(dlDocx.ext).toBe('docx')

    const dlPdf = resolveArtifactDownloadInfo('pdf', 'pdf', 'Quarterly Review', 'data:application/pdf;base64,JVBERg==', 2)
    expect(dlPdf.filename).toBe('quarterly-review-v2.pdf')
    expect(dlPdf.mimeType).toBe('application/pdf')
  })

  it('parses OOXML Word (.docx), Excel (.xlsx), PowerPoint (.pptx), and CSV previews cleanly', async () => {
    const docxZip = buildTestZip([
      {
        name: 'word/document.xml',
        content: [
          '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>',
          '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Project Brief</w:t></w:r></w:p>',
          '<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Status:</w:t></w:r><w:r><w:t> Green</w:t></w:r></w:p>',
          '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Owner</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Alice</w:t></w:r></w:p></w:tc></w:tr></w:tbl>',
          '</w:body></w:document>'
        ].join(''),
        deflate: true
      }
    ])
    const docxParsed = await parseDocxBytes(docxZip, 'docx')
    expect(docxParsed.isLegacyBinary).toBe(false)
    expect(docxParsed.blocks).toHaveLength(3)
    expect(docxParsed.plainText).toContain('Project Brief')
    expect(docxParsed.plainText).toContain('Status: Green')
    expect(docxParsed.html).toContain('<h1>Project Brief</h1>')
    expect(docxParsed.html).toContain('<strong>Status:</strong>')

    const xlsxZip = buildTestZip([
      {
        name: 'xl/sharedStrings.xml',
        content: '<sst><si><t>Product</t></si><si><t>Units</t></si><si><t>Widget</t></si></sst>',
        deflate: false
      },
      {
        name: 'xl/workbook.xml',
        content: '<workbook><sheets><sheet name="Sales" sheetId="1" r:id="rId1"/></sheets></workbook>'
      },
      {
        name: 'xl/_rels/workbook.xml.rels',
        content: '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>'
      },
      {
        name: 'xl/worksheets/sheet1.xml',
        content:
          '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><v>42</v></c></row></sheetData></worksheet>'
      }
    ])
    const xlsxParsed = await parseXlsxBytes(xlsxZip)
    expect(xlsxParsed.sheets).toHaveLength(1)
    expect(xlsxParsed.sheets[0]?.name).toBe('Sales')
    expect(xlsxParsed.sheets[0]?.rows).toEqual([
      ['Product', 'Units'],
      ['Widget', '42']
    ])

    const pptxZip = buildTestZip([
      {
        name: 'ppt/slides/slide1.xml',
        content:
          '<p:sld><p:cSld><p:spTree><p:sp><p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>Q4 Roadmap</a:t></a:r></a:p></p:txBody></p:sp><p:sp><p:txBody><a:p><a:r><a:t>Launch Office Artifacts</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>'
      },
      {
        name: 'ppt/notesSlides/notesSlide1.xml',
        content: '<p:notes><a:t>Emphasize offline parsing.</a:t></p:notes>'
      }
    ])
    const pptxParsed = await parsePptxBytes(pptxZip)
    expect(pptxParsed.slides).toHaveLength(1)
    expect(pptxParsed.slides[0]?.title).toBe('Q4 Roadmap')
    expect(pptxParsed.slides[0]?.bullets).toContain('Launch Office Artifacts')
    expect(pptxParsed.slides[0]?.notes).toContain('Emphasize offline parsing.')

    const csvParsed = parseDelimitedText('Name,Note\n"Doe, Jane","Line ""A"""\nBob,OK')
    expect(csvParsed.rows).toEqual([
      ['Name', 'Note'],
      ['Doe, Jane', 'Line "A"'],
      ['Bob', 'OK']
    ])
    expect(csvParsed.tsv).toContain('Doe, Jane\tLine "A"')
  })

  it('persists new Office/PDF/CSV/Image artifact types and auto-extracts fenced CSV blocks', () => {
    const thread = db.createThread({ title: 'Office & CSV Persistence' })
    const csvTurn = extractAndPersistArtifacts(db, {
      threadId: thread.id,
      authoredByModel: 'web-chatgpt:gpt-6-luna',
      text: [
        'Quarterly data:',
        '```csv',
        'Region,Revenue',
        'North,1200',
        'South,950',
        '```'
      ].join('\n')
    })

    const officeTurn = extractAndPersistArtifacts(db, {
      threadId: thread.id,
      authoredByModel: 'web-chatgpt:gpt-6-luna',
      text: [
        '<switchboard_artifact title="Summary.pdf" type="pdf">',
        'data:application/pdf;base64,JVBERg==',
        '</switchboard_artifact>',
        '<switchboard_artifact title="Deck.pptx" type="pptx">',
        'data:application/vnd.openxmlformats-officedocument.presentationml.presentation;base64,UEs=',
        '</switchboard_artifact>',
        '<switchboard_artifact title="Sheet.xlsx" type="xlsx">',
        'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,UEs=',
        '</switchboard_artifact>',
        '<switchboard_artifact title="Doc.docx" type="docx">',
        'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,UEs=',
        '</switchboard_artifact>',
        '<switchboard_artifact title="Chart.png" type="image">',
        'data:image/png;base64,iVBORw0KGgo=',
        '</switchboard_artifact>'
      ].join('\n')
    })

    expect(csvTurn.artifactRefs).toHaveLength(1)
    expect(officeTurn.artifactRefs).toHaveLength(5)
    const arts = db.listArtifactsByThread(thread.id)
    expect(new Set(arts.map((a) => a.artifactType))).toEqual(
      new Set(['csv', 'pdf', 'pptx', 'xlsx', 'docx', 'image'])
    )
  })
})
