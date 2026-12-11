const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./mermaid.core--V0OdSOe.js","./index-CUS1FksG.js","./vendor-react-CCbeDaYX.js","./vendor-icons-CZe2WLBe.js","./vendor-katex-Dl3DGkI_.js","./vendor-markdown-DPwJG1hc.js","./index-DVC8l_Nu.css"])))=>i.map(i=>d[i]);
import { i as isDataUrl, d as dataUrlToBytes, p as parseDelimitedText, a as parseDocxBytes, b as parseXlsxBytes, c as parsePptxBytes, _ as __vitePreload, e as AnimatedPenIcon, A as AnimatedTrashIcon, M as MarkdownMessage, f as formatByteSize, g as inferArtifactTypeFromFile, h as sheetToHtmlTable, j as sheetToTsv, k as extractBestEffortPdfText, r as resolveArtifactDownloadInfo, l as isAllowedRemoteImageUrl, m as buildMediaProxyUrl, n as shouldProxyImageByDefault } from "./index-CUS1FksG.js";
import { r as reactExports, j as jsxRuntimeExports } from "./vendor-react-CCbeDaYX.js";
import { F as FolderOpen, k as PanelRightClose, E as Eye, l as CodeXml, S as Sun, b as Check, m as Copy, D as Download, n as FileText, o as FileArchive, p as Save, I as Image$1, Z as ZoomOut, q as ZoomIn, r as FileSpreadsheet, s as Presentation } from "./vendor-icons-CZe2WLBe.js";
import "./vendor-katex-Dl3DGkI_.js";
import "./vendor-markdown-DPwJG1hc.js";
const ARTIFACT_FILE_ACCEPT = "image/*,.pdf,.doc,.docx,.docm,.dotx,.rtf,.odt,.xls,.xlsx,.xlsm,.xltx,.ods,.ppt,.pptx,.pptm,.potx,.ppsx,.odp,.csv,.tsv,.txt,.md,.markdown,.json,.html,.htm,.svg,.mmd,.mermaid,.py,.ts,.tsx,.js,.jsx,.css,.xml,.yaml,.yml";
const MAX_IMPORT_BYTES = 14 * 1024 * 1024;
let mermaidRenderCounter = 0;
function isBinaryContent(type, content) {
  if (isDataUrl(content)) return true;
  if (type === "image") {
    const trimmed = content.trim();
    return trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("switchboard-media://");
  }
  return false;
}
function resolveDisplayImageUrl(rawSrc) {
  const trimmed = rawSrc.trim();
  if (trimmed.startsWith("data:image/") || trimmed.startsWith("switchboard-media://")) {
    return trimmed;
  }
  if (shouldProxyImageByDefault(trimmed)) {
    return buildMediaProxyUrl(trimmed);
  }
  return trimmed;
}
function buildHtmlSandboxDoc(rawHtml) {
  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:;">`;
  if (/<head[^>]*>/i.test(rawHtml)) {
    return rawHtml.replace(/<head[^>]*>/i, (m) => `${m}
${cspMeta}`);
  }
  if (/<!doctype html|<html/i.test(rawHtml)) {
    return `${cspMeta}
${rawHtml}`;
  }
  return `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    ${cspMeta}
    <style>
      body { font-family: system-ui, sans-serif; margin: 16px; background: #ffffff; color: #111827; }
    </style>
  </head>
  <body>${rawHtml}</body>
</html>`;
}
function buildSvgSandboxDoc(svg, lightBg) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:;" />
    <style>
      html, body { height: 100%; margin: 0; display: flex; align-items: center; justify-content: center; background: ${lightBg ? "#f8fafc" : "#141413"}; overflow: auto; }
      svg { max-width: 96%; max-height: 96%; height: auto; }
    </style>
  </head>
  <body>${svg}</body>
</html>`;
}
async function copyImageToClipboardAsPng(imageSrc, fallbackText) {
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
    await navigator.clipboard.writeText(fallbackText);
    return;
  }
  let blobUrlToRevoke = null;
  try {
    let loadUrl = resolveDisplayImageUrl(imageSrc);
    if (loadUrl.startsWith("http://") || loadUrl.startsWith("https://") || loadUrl.startsWith("switchboard-media://")) {
      const resp = await fetch(loadUrl);
      if (!resp.ok) throw new Error("Image fetch failed");
      const rawBlob = await resp.blob();
      blobUrlToRevoke = URL.createObjectURL(rawBlob);
      loadUrl = blobUrlToRevoke;
    }
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = "anonymous";
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image load failed"));
      el.src = loadUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width || 1;
    canvas.height = img.naturalHeight || img.height || 1;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(img, 0, 0);
    const pngBlob = await new Promise(
      (resolve) => canvas.toBlob((b) => resolve(b), "image/png")
    );
    if (!pngBlob) throw new Error("PNG conversion failed");
    await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
  } catch {
    await navigator.clipboard.writeText(fallbackText);
  } finally {
    if (blobUrlToRevoke) {
      URL.revokeObjectURL(blobUrlToRevoke);
    }
  }
}
async function copyRichAndPlainText(plain, html) {
  if (html && typeof ClipboardItem !== "undefined" && typeof navigator.clipboard?.write === "function") {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([plain], { type: "text/plain" }),
          "text/html": new Blob([html], { type: "text/html" })
        })
      ]);
      return;
    } catch {
    }
  }
  await navigator.clipboard.writeText(plain);
}
function DocxPreviewView({
  result,
  onDownload
}) {
  if (result.isLegacyBinary) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 flex-col gap-3 overflow-y-auto p-5", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl border border-subtle bg-app p-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-xs font-semibold text-primary", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-4 w-4 text-accent" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Legacy Binary Word Document (.doc)" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: onDownload,
            className: "sb-magnetic rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-on-accent",
            children: "Download Original"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-1.5 text-[11px] text-muted", children: [
        "Full layout rendering is supported for ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: ".docx" }),
        " and ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: ".rtf" }),
        "; below is extracted readable text from the legacy binary container."
      ] }),
      result.legacySnippetLines.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "mt-3 max-h-[380px] overflow-auto rounded-lg bg-sidebar p-3 font-sans text-xs leading-relaxed text-primary whitespace-pre-wrap", children: result.legacySnippetLines.join("\n") })
    ] }) });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto bg-app/60 p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-full rounded-xl border border-subtle bg-surface p-5 shadow-sm space-y-3 text-xs leading-relaxed text-primary", children: result.blocks.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-muted", children: "No readable text found in document body." }) : result.blocks.map((block, idx) => {
    if (block.kind === "heading") {
      const cls = block.level === 1 ? "text-base font-bold text-primary pt-1" : block.level === 2 ? "text-sm font-semibold text-primary pt-1" : "text-xs font-semibold text-primary";
      return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: cls, children: block.text }, idx);
    }
    if (block.kind === "list_item") {
      return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2 pl-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: block.text })
      ] }, idx);
    }
    if (block.kind === "table") {
      return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "my-2 overflow-x-auto rounded-lg border border-subtle", children: /* @__PURE__ */ jsxRuntimeExports.jsx("table", { className: "w-full border-collapse text-left text-[11px]", children: /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { children: block.rows.map((row, rIdx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "tr",
        {
          className: rIdx === 0 ? "bg-app font-semibold text-primary" : "border-t border-subtle/60",
          children: row.map((cell, cIdx) => /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "border-r border-subtle/40 px-2.5 py-1.5 last:border-r-0", children: cell }, cIdx))
        },
        rIdx
      )) }) }) }, idx);
    }
    return /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "whitespace-pre-wrap", children: block.runs.map((run, rIdx) => {
      let node = run.text;
      if (run.bold) node = /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: node }, rIdx);
      if (run.italic) node = /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: node }, rIdx);
      return /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: node }, rIdx);
    }) }, idx);
  }) }) });
}
function SpreadsheetPreviewView({
  sheets,
  activeSheetIndex,
  onSelectSheet,
  isLegacyBinary,
  legacySnippetLines,
  onDownload
}) {
  if (isLegacyBinary) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 flex-col gap-3 overflow-y-auto p-5", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl border border-subtle bg-app p-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-xs font-semibold text-primary", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(FileSpreadsheet, { className: "h-4 w-4 text-accent" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Legacy Binary Excel Workbook (.xls)" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: onDownload,
            className: "sb-magnetic rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-on-accent",
            children: "Download Original"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-1.5 text-[11px] text-muted", children: [
        "Full grid rendering is supported for ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: ".xlsx" }),
        ", ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: ".csv" }),
        ", and ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: ".tsv" }),
        "; below are extracted strings from the legacy ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: ".xls" }),
        " container."
      ] }),
      legacySnippetLines.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "mt-3 max-h-[380px] overflow-auto rounded-lg bg-sidebar p-3 font-mono text-[11px] text-primary whitespace-pre-wrap", children: legacySnippetLines.join("\n") })
    ] }) });
  }
  const sheet = sheets[activeSheetIndex] ?? sheets[0];
  if (!sheet) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 items-center justify-center p-6 text-xs text-muted", children: "No worksheet data found." });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 flex-col", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-b border-subtle bg-app px-3 py-1.5 text-[11px]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap items-center gap-1", children: sheets.map((s, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => onSelectSheet(idx),
          className: `rounded-md px-2 py-0.5 font-medium transition ${idx === activeSheetIndex ? "bg-accent/15 text-accent ring-1 ring-accent/40" : "bg-surface text-muted hover:text-primary"}`,
          children: s.name
        },
        s.name + idx
      )) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-muted", children: [
        sheet.totalRows,
        " rows × ",
        sheet.totalCols,
        " cols"
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-auto bg-app/40", children: sheet.rows.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "p-6 text-center text-xs text-muted", children: "Sheet is empty." }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "w-full border-collapse text-left text-[11px]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { className: "sticky top-0 z-10 bg-surface text-primary shadow-sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "w-9 border-b border-r border-subtle bg-app px-2 py-1.5 text-center font-mono text-[10px] text-muted", children: "#" }),
        sheet.rows[0]?.map((cell, cIdx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "th",
          {
            className: "max-w-[220px] truncate border-b border-r border-subtle px-2.5 py-1.5 font-semibold",
            title: cell,
            children: cell || `Col ${cIdx + 1}`
          },
          cIdx
        ))
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { children: sheet.rows.slice(1).map((row, rIdx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: "hover:bg-surface/80", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "border-b border-r border-subtle/60 bg-app px-2 py-1 text-center font-mono text-[10px] text-muted", children: rIdx + 2 }),
        row.map((cell, cIdx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "td",
          {
            className: "max-w-[240px] truncate border-b border-r border-subtle/60 px-2.5 py-1 text-primary",
            title: cell,
            children: cell
          },
          cIdx
        ))
      ] }, rIdx)) })
    ] }) })
  ] });
}
function PptxPreviewView({
  result,
  onDownload
}) {
  if (result.isLegacyBinary) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 flex-col gap-3 overflow-y-auto p-5", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl border border-subtle bg-app p-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-xs font-semibold text-primary", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Presentation, { className: "h-4 w-4 text-accent" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Legacy Binary PowerPoint Deck (.ppt)" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: onDownload,
            className: "sb-magnetic rounded-lg bg-accent px-2.5 py-1 text-[11px] font-semibold text-on-accent",
            children: "Download Original"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-1.5 text-[11px] text-muted", children: [
        "Full slide rendering is supported for ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: ".pptx" }),
        "; below are extracted text snippets from the legacy ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: ".ppt" }),
        " binary."
      ] }),
      result.legacySnippetLines.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "mt-3 max-h-[380px] overflow-auto rounded-lg bg-sidebar p-3 font-sans text-xs text-primary whitespace-pre-wrap", children: result.legacySnippetLines.join("\n") })
    ] }) });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto bg-app/50 p-4 space-y-4", children: result.slides.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "p-6 text-center text-xs text-muted", children: "No slides found in deck." }) : result.slides.map((slide) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "rounded-xl border border-subtle bg-surface p-4 shadow-sm space-y-2.5",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 border-b border-subtle/60 pb-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "rounded-md bg-accent/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent", children: [
            "Slide ",
            slide.index
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "truncate text-xs font-semibold text-primary", children: slide.title })
        ] }),
        slide.bullets.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-1 pl-4 text-xs text-primary list-disc", children: slide.bullets.map((line, bIdx) => /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: line }, bIdx)) }),
        slide.tables.map((tbl, tIdx) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-x-auto rounded-lg border border-subtle", children: /* @__PURE__ */ jsxRuntimeExports.jsx("table", { className: "w-full border-collapse text-left text-[11px]", children: /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { children: tbl.map((row, rIdx) => /* @__PURE__ */ jsxRuntimeExports.jsx("tr", { className: rIdx === 0 ? "bg-app font-semibold" : "border-t border-subtle/60", children: row.map((cell, cIdx) => /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "border-r border-subtle/40 px-2 py-1 last:border-r-0", children: cell }, cIdx)) }, rIdx)) }) }) }, tIdx)),
        slide.notes && /* @__PURE__ */ jsxRuntimeExports.jsxs("details", { className: "rounded-lg bg-app px-2.5 py-1.5 text-[11px] text-muted", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("summary", { className: "cursor-pointer font-medium", children: "Speaker notes" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 whitespace-pre-wrap text-primary/90", children: slide.notes })
        ] })
      ]
    },
    slide.index
  )) });
}
function ImagePreviewView({
  rawSrc,
  title,
  lightBackdrop
}) {
  const initialSrc = reactExports.useMemo(() => resolveDisplayImageUrl(rawSrc), [rawSrc]);
  const [activeSrc, setActiveSrc] = reactExports.useState(initialSrc);
  const [triedProxy, setTriedProxy] = reactExports.useState(() => initialSrc !== rawSrc.trim());
  const [failed, setFailed] = reactExports.useState(false);
  const [zoom, setZoom] = reactExports.useState(1);
  const [dimensions, setDimensions] = reactExports.useState(null);
  reactExports.useEffect(() => {
    const next = resolveDisplayImageUrl(rawSrc);
    setActiveSrc(next);
    setTriedProxy(next !== rawSrc.trim());
    setFailed(false);
    setZoom(1);
    setDimensions(null);
  }, [rawSrc]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 flex-col", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-subtle bg-app px-3 py-1.5 text-[11px] text-muted", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Image$1, { className: "h-3.5 w-3.5 text-accent" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: dimensions ? `${dimensions.w} × ${dimensions.h} px` : "Image Preview" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => setZoom((z) => Math.max(0.25, Number((z - 0.25).toFixed(2)))),
            className: "rounded p-1 hover:bg-surface hover:text-primary",
            title: "Zoom out",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(ZoomOut, { className: "h-3.5 w-3.5" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setZoom(1),
            className: "rounded px-1.5 py-0.5 font-mono hover:bg-surface hover:text-primary",
            title: "Reset zoom",
            children: [
              Math.round(zoom * 100),
              "%"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2)))),
            className: "rounded p-1 hover:bg-surface hover:text-primary",
            title: "Zoom in",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(ZoomIn, { className: "h-3.5 w-3.5" })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: `flex flex-1 items-center justify-center overflow-auto p-4 ${lightBackdrop ? "bg-slate-100" : "bg-[#141413]"}`,
        children: failed ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-center text-xs text-muted", children: "Could not render image preview cleanly. Use Download to save the file." }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
          "img",
          {
            src: activeSrc,
            alt: title,
            style: zoom !== 1 ? { transform: `scale(${zoom})`, transformOrigin: "center" } : void 0,
            onLoad: (e) => {
              setDimensions({
                w: e.currentTarget.naturalWidth,
                h: e.currentTarget.naturalHeight
              });
            },
            onError: () => {
              if (!triedProxy && isAllowedRemoteImageUrl(rawSrc)) {
                setTriedProxy(true);
                setActiveSrc(buildMediaProxyUrl(rawSrc));
              } else {
                setFailed(true);
              }
            },
            className: "max-h-full max-w-full rounded-lg object-contain transition-transform duration-150"
          }
        )
      }
    )
  ] });
}
function ArtifactsPane({
  artifacts,
  selectedArtifactId,
  selectedVersion,
  onSelectArtifact,
  onSelectVersion,
  onSaveNewVersion,
  onCreateArtifact,
  onDeleteArtifact,
  onClose
}) {
  const activeArtifact = artifacts.find((a) => a.id === selectedArtifactId) ?? artifacts[0] ?? null;
  const activeVersionObj = reactExports.useMemo(() => {
    if (!activeArtifact || activeArtifact.versions.length === 0) return null;
    if (selectedVersion !== null) {
      const exact = activeArtifact.versions.find((v) => v.version === selectedVersion);
      if (exact) return exact;
    }
    return activeArtifact.versions[activeArtifact.versions.length - 1] ?? null;
  }, [activeArtifact, selectedVersion]);
  const isBinaryArtifact = reactExports.useMemo(
    () => Boolean(
      activeArtifact && activeVersionObj && isBinaryContent(activeArtifact.artifactType, activeVersionObj.content)
    ),
    [activeArtifact, activeVersionObj]
  );
  const allowSourceAndEdit = reactExports.useMemo(() => {
    if (!activeArtifact || !activeVersionObj) return false;
    if (activeArtifact.artifactType === "pdf" || activeArtifact.artifactType === "image") return false;
    if (isBinaryArtifact && (activeArtifact.artifactType === "docx" || activeArtifact.artifactType === "xlsx" || activeArtifact.artifactType === "pptx" || activeArtifact.artifactType === "file")) {
      return false;
    }
    return true;
  }, [activeArtifact, activeVersionObj, isBinaryArtifact]);
  const isVisualPreviewable = activeArtifact?.artifactType === "html" || activeArtifact?.artifactType === "svg" || activeArtifact?.artifactType === "mermaid" || activeArtifact?.artifactType === "markdown" || activeArtifact?.artifactType === "image" || activeArtifact?.artifactType === "pdf" || activeArtifact?.artifactType === "docx" || activeArtifact?.artifactType === "xlsx" || activeArtifact?.artifactType === "pptx" || activeArtifact?.artifactType === "csv" || activeArtifact?.artifactType === "file";
  const [viewTab, setViewTab] = reactExports.useState("preview");
  const [editDraft, setEditDraft] = reactExports.useState("");
  const [copied, setCopied] = reactExports.useState(false);
  const [lightBackdrop, setLightBackdrop] = reactExports.useState(
    () => typeof document !== "undefined" && document.documentElement.dataset.theme === "light"
  );
  const [renderedMermaidSvg, setRenderedMermaidSvg] = reactExports.useState(null);
  const [mermaidError, setMermaidError] = reactExports.useState(null);
  const [docxPreview, setDocxPreview] = reactExports.useState(null);
  const [xlsxPreview, setXlsxPreview] = reactExports.useState(null);
  const [pptxPreview, setPptxPreview] = reactExports.useState(null);
  const [officeError, setOfficeError] = reactExports.useState(null);
  const [officeLoading, setOfficeLoading] = reactExports.useState(false);
  const [activeSheetIdx, setActiveSheetIdx] = reactExports.useState(0);
  const [saving, setSaving] = reactExports.useState(false);
  const [importNotice, setImportNotice] = reactExports.useState(null);
  const importInputRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    if (!activeArtifact) return;
    setViewTab(isVisualPreviewable ? "preview" : "source");
    setActiveSheetIdx(0);
  }, [activeArtifact?.id, isVisualPreviewable]);
  reactExports.useEffect(() => {
    setEditDraft(activeVersionObj?.content ?? "");
  }, [activeVersionObj?.id, activeVersionObj?.content]);
  const csvPreview = reactExports.useMemo(() => {
    if (!activeArtifact || activeArtifact.artifactType !== "csv" || !activeVersionObj?.content) {
      return null;
    }
    const content = activeVersionObj.content;
    let text = content;
    if (isDataUrl(content)) {
      const bytes = dataUrlToBytes(content);
      if (!bytes) return null;
      text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    }
    return parseDelimitedText(text, activeArtifact.language);
  }, [activeArtifact, activeVersionObj?.content]);
  reactExports.useEffect(() => {
    setDocxPreview(null);
    setXlsxPreview(null);
    setPptxPreview(null);
    setOfficeError(null);
    if (!activeArtifact || !activeVersionObj?.content) return;
    const type = activeArtifact.artifactType;
    if (type !== "docx" && type !== "xlsx" && type !== "pptx") return;
    if (!isDataUrl(activeVersionObj.content)) return;
    const bytes = dataUrlToBytes(activeVersionObj.content);
    if (!bytes) {
      setOfficeError("Unable to decode binary file payload.");
      return;
    }
    let cancelled = false;
    setOfficeLoading(true);
    void (async () => {
      try {
        if (type === "docx") {
          const parsed = await parseDocxBytes(bytes, activeArtifact.language);
          if (!cancelled) setDocxPreview(parsed);
        } else if (type === "xlsx") {
          const parsed = await parseXlsxBytes(bytes);
          if (!cancelled) {
            setXlsxPreview(parsed);
            setActiveSheetIdx(0);
          }
        } else if (type === "pptx") {
          const parsed = await parsePptxBytes(bytes);
          if (!cancelled) setPptxPreview(parsed);
        }
      } catch (err) {
        if (!cancelled) {
          setOfficeError(err instanceof Error ? err.message : "Failed to parse Office file.");
        }
      } finally {
        if (!cancelled) setOfficeLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeArtifact, activeVersionObj?.content]);
  reactExports.useEffect(() => {
    if (!activeArtifact || activeArtifact.artifactType !== "mermaid" || !activeVersionObj?.content) {
      setRenderedMermaidSvg(null);
      setMermaidError(null);
      return;
    }
    let cancelled = false;
    const code = activeVersionObj.content;
    void (async () => {
      try {
        const mermaidMod = await __vitePreload(() => import("./mermaid.core--V0OdSOe.js").then((n) => n.bl), true ? __vite__mapDeps([0,1,2,3,4,5,6]) : void 0, import.meta.url);
        const mermaid = mermaidMod.default;
        mermaid.initialize({
          startOnLoad: false,
          theme: lightBackdrop ? "default" : "dark",
          securityLevel: "strict"
        });
        mermaidRenderCounter += 1;
        const renderId = `swb_mermaid_${Date.now()}_${mermaidRenderCounter}`;
        const result = await mermaid.render(renderId, code);
        if (!cancelled) {
          setRenderedMermaidSvg(result.svg);
          setMermaidError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setRenderedMermaidSvg(null);
          setMermaidError(err instanceof Error ? err.message : "Invalid Mermaid syntax");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeArtifact, activeVersionObj?.content, lightBackdrop]);
  const iframeBlobUrl = reactExports.useMemo(() => {
    if (!activeArtifact || !activeVersionObj || viewTab !== "preview") return null;
    if (activeArtifact.artifactType === "html") {
      const doc = buildHtmlSandboxDoc(activeVersionObj.content);
      return URL.createObjectURL(new Blob([doc], { type: "text/html" }));
    }
    if (activeArtifact.artifactType === "svg") {
      const doc = buildSvgSandboxDoc(activeVersionObj.content, lightBackdrop);
      return URL.createObjectURL(new Blob([doc], { type: "text/html" }));
    }
    if (activeArtifact.artifactType === "mermaid" && renderedMermaidSvg) {
      const doc = buildSvgSandboxDoc(renderedMermaidSvg, lightBackdrop);
      return URL.createObjectURL(new Blob([doc], { type: "text/html" }));
    }
    if (activeArtifact.artifactType === "pdf" && isDataUrl(activeVersionObj.content)) {
      const bytes = dataUrlToBytes(activeVersionObj.content);
      if (!bytes) return null;
      return URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    }
    return null;
  }, [activeArtifact, activeVersionObj, viewTab, lightBackdrop, renderedMermaidSvg]);
  reactExports.useEffect(() => {
    return () => {
      if (iframeBlobUrl) {
        URL.revokeObjectURL(iframeBlobUrl);
      }
    };
  }, [iframeBlobUrl]);
  const parsedByteSize = reactExports.useMemo(() => {
    if (!activeVersionObj?.content) return 0;
    if (isDataUrl(activeVersionObj.content)) {
      return dataUrlToBytes(activeVersionObj.content)?.byteLength ?? 0;
    }
    return new Blob([activeVersionObj.content]).size;
  }, [activeVersionObj?.content]);
  const handleCopy = async () => {
    if (!activeArtifact || !activeVersionObj) return;
    const type = activeArtifact.artifactType;
    const content = activeVersionObj.content;
    if (type === "image") {
      await copyImageToClipboardAsPng(content, content);
    } else if (type === "docx" && docxPreview?.plainText) {
      await copyRichAndPlainText(docxPreview.plainText, docxPreview.html || void 0);
    } else if (type === "xlsx" && xlsxPreview) {
      const sheet = xlsxPreview.sheets[activeSheetIdx] ?? xlsxPreview.sheets[0];
      if (sheet) {
        await copyRichAndPlainText(sheetToTsv(sheet.rows), sheetToHtmlTable(sheet.rows));
      } else {
        await navigator.clipboard.writeText(xlsxPreview.plainText || activeArtifact.title);
      }
    } else if (type === "csv" && csvPreview) {
      await copyRichAndPlainText(csvPreview.tsv, csvPreview.htmlTable);
    } else if (type === "pptx" && pptxPreview?.plainText) {
      await navigator.clipboard.writeText(pptxPreview.plainText);
    } else if (type === "pdf" && isDataUrl(content)) {
      const bytes = dataUrlToBytes(content);
      const pdfText = bytes ? extractBestEffortPdfText(bytes) : "";
      await navigator.clipboard.writeText(pdfText || activeArtifact.title);
    } else {
      await navigator.clipboard.writeText(content);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const handleDownload = async () => {
    if (!activeArtifact || !activeVersionObj) return;
    const content = activeVersionObj.content;
    const info = resolveArtifactDownloadInfo(
      activeArtifact.artifactType,
      activeArtifact.language,
      activeArtifact.title,
      content,
      activeVersionObj.version
    );
    let blob;
    if (isDataUrl(content)) {
      const bytes = dataUrlToBytes(content);
      blob = bytes ? new Blob([bytes], { type: info.mimeType }) : new Blob([content], { type: "text/plain;charset=utf-8" });
    } else if (content.trim().startsWith("http://") || content.trim().startsWith("https://") || content.trim().startsWith("switchboard-media://")) {
      try {
        const primaryUrl = resolveDisplayImageUrl(content);
        const resp = await fetch(primaryUrl);
        if (!resp.ok) throw new Error("Fetch failed");
        blob = await resp.blob();
      } catch {
        blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      }
    } else {
      blob = new Blob([content], { type: info.mimeType });
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = info.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  };
  const handleImportFiles = async (files) => {
    const file = files?.[0];
    if (!file || !onCreateArtifact) return;
    setImportNotice(null);
    if (file.size > MAX_IMPORT_BYTES) {
      setImportNotice("Files larger than 14 MB cannot be imported into Artifacts.");
      return;
    }
    const inferred = inferArtifactTypeFromFile(file.name, file.type);
    const isTextArtifact = inferred.artifactType === "code" || inferred.artifactType === "html" || inferred.artifactType === "svg" || inferred.artifactType === "mermaid" || inferred.artifactType === "markdown" || inferred.artifactType === "csv";
    let content;
    if (isTextArtifact) {
      content = await file.text();
    } else {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
        reader.readAsDataURL(file);
      });
      if (dataUrl.startsWith("data:;") || dataUrl.startsWith("data:application/octet-stream;")) {
        const commaIdx = dataUrl.indexOf(",");
        content = `data:${inferred.mimeType};base64,${commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : ""}`;
      } else {
        content = dataUrl;
      }
    }
    await onCreateArtifact({
      title: file.name,
      artifactType: inferred.artifactType,
      language: inferred.language,
      content
    });
  };
  const handleSaveEdit = async () => {
    if (!activeArtifact || !editDraft.trim()) return;
    setSaving(true);
    try {
      await onSaveNewVersion({
        id: activeArtifact.id,
        title: activeArtifact.title,
        artifactType: activeArtifact.artifactType,
        language: activeArtifact.language,
        content: editDraft
      });
      setViewTab(isVisualPreviewable ? "preview" : "source");
    } finally {
      setSaving(false);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("aside", { className: "sb-pane-enter flex w-[490px] shrink-0 flex-col border-l border-subtle bg-sidebar", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "input",
      {
        ref: importInputRef,
        type: "file",
        accept: ARTIFACT_FILE_ACCEPT,
        className: "hidden",
        onChange: (e) => {
          void handleImportFiles(e.target.files);
          e.currentTarget.value = "";
        }
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 border-b border-subtle px-4 py-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-w-0 flex-1", children: artifacts.length > 1 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
        "select",
        {
          value: activeArtifact?.id ?? "",
          onChange: (e) => onSelectArtifact(e.target.value),
          className: "w-full truncate rounded-lg bg-surface px-2.5 py-1 text-xs font-semibold text-primary ring-1 ring-subtle outline-none",
          children: artifacts.map((a) => /* @__PURE__ */ jsxRuntimeExports.jsxs("option", { value: a.id, children: [
            a.title,
            " (",
            a.artifactType,
            " • v",
            a.currentVersion,
            ")"
          ] }, a.id))
        }
      ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "truncate text-xs font-semibold text-primary", children: activeArtifact ? activeArtifact.title : "Artifacts Split-Pane" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] text-muted", children: activeArtifact ? `${activeArtifact.artifactType.toUpperCase()} • v${activeVersionObj?.version ?? 1}` : "Office, PDF, Images, HTML, SVG, Mermaid & Code" })
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
        onCreateArtifact && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            "data-icon-anim": "pop",
            onClick: () => importInputRef.current?.click(),
            className: "sb-magnetic inline-flex items-center gap-1 rounded-lg bg-surface px-2 py-1 text-[11px] font-medium text-primary ring-1 ring-subtle hover:bg-elevated",
            title: "Open Office, PDF, image, or code file in Artifacts",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(FolderOpen, { className: "sb-icon h-3.5 w-3.5 text-accent" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Open File" })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            "data-icon-anim": "nudge-right",
            onClick: onClose,
            className: "sb-magnetic rounded-lg p-1 text-muted hover:bg-surface hover:text-primary",
            title: "Close Artifacts",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(PanelRightClose, { className: "sb-icon h-4 w-4" })
          }
        )
      ] })
    ] }),
    importNotice && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-b border-subtle bg-amber-500/10 px-4 py-1.5 text-[11px] text-amber-700 dark:text-amber-300", children: importNotice }),
    !activeArtifact || !activeVersionObj ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 flex-col items-center justify-center p-6 text-center", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl border border-dashed border-subtle bg-app p-6 space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-medium text-primary", children: "No Artifacts in Thread" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs leading-relaxed text-muted", children: "Ask any model for HTML, SVG, Mermaid, CSV, or code, click any attached PDF / Office file / image in chat, or open a local file directly." }),
      onCreateArtifact && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          "data-icon-anim": "pop",
          onClick: () => importInputRef.current?.click(),
          className: "sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent hover:bg-accent-hover",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(FolderOpen, { className: "sb-icon h-3.5 w-3.5" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Open Office, PDF, Image, or Code" })
          ]
        }
      )
    ] }) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border-b border-subtle bg-app px-3 py-2 text-[11px]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "select",
            {
              value: activeVersionObj.version,
              onChange: (e) => onSelectVersion(Number(e.target.value)),
              className: "rounded bg-surface px-2 py-1 text-primary ring-1 ring-subtle outline-none",
              children: activeArtifact.versions.map((v) => /* @__PURE__ */ jsxRuntimeExports.jsxs("option", { value: v.version, children: [
                "v",
                v.version,
                v.authoredByModel ? ` • ${v.authoredByModel.split(":").pop()}` : ""
              ] }, v.id))
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center rounded bg-surface p-0.5 ring-1 ring-subtle", children: [
            isVisualPreviewable && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                "data-icon-anim": "pop",
                onClick: () => setViewTab("preview"),
                className: `sb-magnetic inline-flex items-center gap-1 rounded px-2 py-0.5 ${viewTab === "preview" ? "bg-elevated text-primary" : "text-muted hover:text-primary"}`,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { className: "sb-icon h-3 w-3" }),
                  "Preview"
                ]
              }
            ),
            allowSourceAndEdit && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  "data-icon-anim": "pop",
                  onClick: () => setViewTab("source"),
                  className: `sb-magnetic inline-flex items-center gap-1 rounded px-2 py-0.5 ${viewTab === "source" ? "bg-elevated text-primary" : "text-muted hover:text-primary"}`,
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(CodeXml, { className: "sb-icon h-3 w-3" }),
                    "Source"
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => setViewTab("edit"),
                  className: `sb-pen-btn sb-magnetic inline-flex items-center gap-1 rounded px-2 py-0.5 ${viewTab === "edit" ? "bg-elevated text-primary" : "text-muted hover:text-primary"}`,
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatedPenIcon, { className: "h-3 w-3", active: viewTab === "edit" }),
                    "Edit"
                  ]
                }
              )
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
          (activeArtifact.artifactType === "svg" || activeArtifact.artifactType === "mermaid" || activeArtifact.artifactType === "image") && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "data-icon-anim": "pop",
              onClick: () => setLightBackdrop((v) => !v),
              className: "sb-magnetic rounded p-1 text-muted hover:bg-surface hover:text-primary",
              title: "Toggle light/dark backdrop",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Sun, { className: "sb-icon h-3.5 w-3.5" })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "data-icon-anim": "pop",
              onClick: () => void handleCopy(),
              className: "sb-magnetic inline-flex items-center gap-1 rounded px-1.5 py-1 text-muted hover:bg-surface hover:text-primary",
              title: activeArtifact.artifactType === "image" ? "Copy image to clipboard" : activeArtifact.artifactType === "xlsx" || activeArtifact.artifactType === "csv" ? "Copy sheet to clipboard" : "Copy to clipboard",
              children: copied ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "sb-icon h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-medium text-emerald-600 dark:text-emerald-400", children: "Copied" })
              ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "sb-icon h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px]", children: "Copy" })
              ] })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              "data-icon-anim": "pop",
              onClick: () => void handleDownload(),
              className: "sb-magnetic inline-flex items-center gap-1 rounded px-1.5 py-1 text-muted hover:bg-surface hover:text-primary",
              title: "Download file",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "sb-icon h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px]", children: "Download" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => void onDeleteArtifact(activeArtifact.id),
              className: "sb-trash-btn sb-magnetic rounded p-1 text-muted hover:bg-red-500/20 hover:text-red-600 dark:hover:text-red-300",
              title: "Delete artifact",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatedTrashIcon, { className: "h-3.5 w-3.5" })
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 flex-col overflow-hidden", children: [
        viewTab === "preview" && activeArtifact.artifactType === "markdown" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto p-5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(MarkdownMessage, { content: activeVersionObj.content }) }),
        viewTab === "preview" && activeArtifact.artifactType === "image" && /* @__PURE__ */ jsxRuntimeExports.jsx(
          ImagePreviewView,
          {
            rawSrc: activeVersionObj.content,
            title: activeArtifact.title,
            lightBackdrop
          }
        ),
        viewTab === "preview" && activeArtifact.artifactType === "pdf" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 flex-col overflow-hidden", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-subtle bg-app px-3 py-1.5 text-[11px] text-muted", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-3.5 w-3.5 text-accent" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "PDF Document" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: formatByteSize(parsedByteSize) })
          ] }),
          iframeBlobUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
            "iframe",
            {
              title: activeArtifact.title,
              src: iframeBlobUrl,
              className: "h-full w-full flex-1 border-0 bg-white"
            }
          ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-xs text-muted", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-8 w-8 text-accent" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: "PDF preview unavailable for non-binary content." }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => void handleDownload(),
                className: "sb-magnetic rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent",
                children: "Download PDF"
              }
            )
          ] })
        ] }),
        viewTab === "preview" && activeArtifact.artifactType === "docx" && (isBinaryContent("docx", activeVersionObj.content) ? officeLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 items-center justify-center text-xs text-muted", children: "Parsing Word document..." }) : officeError ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "m-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 space-y-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold", children: "Word Preview Error" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: officeError }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => void handleDownload(),
              className: "rounded-lg bg-accent px-3 py-1 font-semibold text-on-accent",
              children: "Download File"
            }
          )
        ] }) : docxPreview ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          DocxPreviewView,
          {
            result: docxPreview,
            onDownload: () => void handleDownload()
          }
        ) : null : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto p-5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(MarkdownMessage, { content: activeVersionObj.content }) })),
        viewTab === "preview" && activeArtifact.artifactType === "xlsx" && (officeLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 items-center justify-center text-xs text-muted", children: "Parsing Excel workbook..." }) : officeError ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "m-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 space-y-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold", children: "Spreadsheet Preview Error" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: officeError }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => void handleDownload(),
              className: "rounded-lg bg-accent px-3 py-1 font-semibold text-on-accent",
              children: "Download File"
            }
          )
        ] }) : xlsxPreview ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          SpreadsheetPreviewView,
          {
            sheets: xlsxPreview.sheets,
            activeSheetIndex: activeSheetIdx,
            onSelectSheet: setActiveSheetIdx,
            isLegacyBinary: xlsxPreview.isLegacyBinary,
            legacySnippetLines: xlsxPreview.legacySnippetLines,
            onDownload: () => void handleDownload()
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 items-center justify-center text-xs text-muted", children: "Use Download to open this workbook locally." })),
        viewTab === "preview" && activeArtifact.artifactType === "csv" && (csvPreview ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          SpreadsheetPreviewView,
          {
            sheets: [
              {
                name: activeArtifact.language?.toUpperCase() === "TSV" ? "TSV" : "CSV",
                rows: csvPreview.rows,
                totalRows: csvPreview.totalRows,
                totalCols: csvPreview.totalCols
              }
            ],
            activeSheetIndex: 0,
            onSelectSheet: () => {
            },
            isLegacyBinary: false,
            legacySnippetLines: [],
            onDownload: () => void handleDownload()
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-auto p-4 font-mono text-xs text-primary", children: activeVersionObj.content })),
        viewTab === "preview" && activeArtifact.artifactType === "pptx" && (isBinaryContent("pptx", activeVersionObj.content) ? officeLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 items-center justify-center text-xs text-muted", children: "Parsing PowerPoint deck..." }) : officeError ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "m-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 space-y-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold", children: "Presentation Preview Error" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: officeError }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => void handleDownload(),
              className: "rounded-lg bg-accent px-3 py-1 font-semibold text-on-accent",
              children: "Download File"
            }
          )
        ] }) : pptxPreview ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          PptxPreviewView,
          {
            result: pptxPreview,
            onDownload: () => void handleDownload()
          }
        ) : null : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto p-5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(MarkdownMessage, { content: activeVersionObj.content }) })),
        viewTab === "preview" && activeArtifact.artifactType === "file" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 flex-col items-center justify-center p-6 text-center", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-sm rounded-2xl border border-subtle bg-app p-5 space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent", children: /* @__PURE__ */ jsxRuntimeExports.jsx(FileArchive, { className: "h-6 w-6" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "truncate text-sm font-semibold text-primary", children: activeArtifact.title }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-0.5 text-[11px] text-muted", children: [
              (activeArtifact.language ?? "FILE").toUpperCase(),
              " • ",
              formatByteSize(parsedByteSize)
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-center gap-2 pt-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                "data-icon-anim": "pop",
                onClick: () => void handleDownload(),
                className: "sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent hover:bg-accent-hover",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "sb-icon h-3.5 w-3.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Download File" })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                "data-icon-anim": "pop",
                onClick: () => void handleCopy(),
                className: "sb-surface sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-xs font-medium text-primary ring-1 ring-subtle",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "sb-icon h-3.5 w-3.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copied ? "Copied" : "Copy" })
                ]
              }
            )
          ] })
        ] }) }),
        viewTab === "preview" && (activeArtifact.artifactType === "html" || activeArtifact.artifactType === "svg" || activeArtifact.artifactType === "mermaid") && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 flex-col overflow-hidden", children: activeArtifact.artifactType === "mermaid" && mermaidError ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "m-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold", children: "Mermaid Render Error" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "mt-1 whitespace-pre-wrap font-mono text-[11px]", children: mermaidError })
        ] }) : iframeBlobUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          "iframe",
          {
            title: activeArtifact.title,
            src: iframeBlobUrl,
            sandbox: activeArtifact.artifactType === "html" ? "allow-scripts" : "",
            className: "h-full w-full flex-1 border-0 bg-white"
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-1 items-center justify-center text-xs text-muted", children: "Rendering preview..." }) }),
        viewTab === "source" && allowSourceAndEdit && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-0 flex-1 flex-col", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-subtle bg-app px-4 py-1.5 text-[11px] text-muted", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono uppercase tracking-wide", children: activeArtifact.language || activeArtifact.artifactType }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
              activeVersionObj.content.split(/\r?\n/).length,
              " lines"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-auto p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "whitespace-pre-wrap font-mono text-xs leading-relaxed text-primary", children: activeVersionObj.content }) })
        ] }),
        viewTab === "edit" && allowSourceAndEdit && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 flex-col gap-3 p-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "textarea",
            {
              value: editDraft,
              onChange: (e) => setEditDraft(e.target.value),
              className: "flex-1 resize-none rounded-xl bg-app p-3 font-mono text-xs text-primary ring-1 ring-subtle outline-none focus:ring-accent"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between text-[11px] text-muted", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
              "Creates version v",
              activeArtifact.currentVersion + 1
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                "data-icon-anim": "pop",
                disabled: saving || !editDraft.trim(),
                onClick: () => void handleSaveEdit(),
                className: "sb-magnetic inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 font-semibold text-on-accent disabled:opacity-40",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Save, { className: "sb-icon h-3.5 w-3.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                    "Save as v",
                    activeArtifact.currentVersion + 1
                  ] })
                ]
              }
            )
          ] })
        ] })
      ] })
    ] })
  ] });
}
export {
  ArtifactsPane
};
