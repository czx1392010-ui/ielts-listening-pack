/**
 * IELTS listening learning sheet generator (data.json -> docx)
 * ASCII-only source; all Chinese content lives in data.json.
 */
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun,
  Header, Footer, AlignmentType, HeadingLevel,
  PageNumber, PageBreak, Table, TableRow, TableCell,
  WidthType, BorderStyle
} = require("docx");

const FONT = { ascii: "Times New Roman", hAnsi: "Times New Roman", eastAsia: "SimSun" };
const BODY = 24; // 12pt, minimum allowed

function run(s, opts = {}) {
  return new TextRun(Object.assign({ text: s, font: FONT, size: BODY }, opts));
}
function buildRuns(content) {
  const out = [];
  for (const item of content) {
    switch (item.k) {
      case "t": out.push(run(item.s)); break;
      case "b": out.push(run(item.s, { bold: true })); break;
      case "u": out.push(run(item.s, { underline: {} })); break;   // underlined word
      case "w": out.push(run(item.s, { color: "FFFFFF" })); break; // hidden when printed
      case "a": out.push(run(item.s, { bold: true })); break;      // black annotation
      case "wa": out.push(run(item.s, { color: "FFFFFF" })); break;
      default: out.push(run(item.s || ""));
    }
  }
  return out;
}
function p(children, opts = {}) {
  return new Paragraph(Object.assign({ children, spacing: { after: 60, line: 276 } }, opts));
}
const TABLE_BORDER = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const tableBorders = {
  top: TABLE_BORDER, bottom: TABLE_BORDER, left: TABLE_BORDER, right: TABLE_BORDER,
  insideHorizontal: TABLE_BORDER, insideVertical: TABLE_BORDER
};

function makeTable(b) {
  const total = 10204; // usable width in twips (A4, 1.5cm side margins)
  const widths = (b.widths && b.widths.length === (b.header ? b.header.length : b.rows[0].length))
    ? b.widths : null;
  const colW = widths
    ? widths.map(w => Math.round(total * w / 100))
    : Array((b.header ? b.header : b.rows[0]).length).fill(Math.round(total / (b.header || b.rows[0]).length));

  const rows = [];
  if (b.header) {
    rows.push(new TableRow({
      cantSplit: true,
      tableHeader: true,
      children: b.header.map((h, i) => new TableCell({
        width: { size: colW[i], type: WidthType.DXA },
        margins: { top: 20, bottom: 20, left: 60, right: 60 },
        shading: { fill: "F2F2F2" },
        children: [p([run(h, { bold: true })], { alignment: AlignmentType.CENTER, spacing: { after: 0, line: 240 } })]
      }))
    }));
  }
  for (const r of b.rows) {
    rows.push(new TableRow({
      cantSplit: true,
      children: r.map((cell, i) => new TableCell({
        width: { size: colW[i], type: WidthType.DXA },
        margins: { top: 20, bottom: 20, left: 60, right: 60 },
        children: [p([run(cell, (i === 0 && b.boldCol0) ? { bold: true } : {})], { spacing: { after: 0, line: 240 } })]
      }))
    }));
  }
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: colW,
    borders: tableBorders,
    rows
  });
}

function buildBlock(b) {
  switch (b.type) {
    case "title":
      return [p([run(b.text, { bold: true, size: 32 })], { alignment: AlignmentType.CENTER, spacing: { before: 40, after: 60 } })];
    case "subtitle":
      return [p([run(b.text, { bold: true, size: 26 })], { alignment: AlignmentType.CENTER, spacing: { after: 70 } })];
    case "meta":
      return b.lines.map(l => p([run(l, { size: BODY })], { alignment: AlignmentType.CENTER, spacing: { after: 30 } }));
    case "h1":
      return [p([run(b.text, { bold: true, size: 28 })], { spacing: { before: 130, after: 60 }, pageBreakBefore: b.pb === true })];
    case "h2":
      return [p([run(b.text, { bold: true, size: 24 })], { spacing: { before: 100, after: 50 }, pageBreakBefore: b.pb === true })];
    case "h2red":
      return [p([run(b.text, { bold: true, size: 24, color: "FF0000" })], { spacing: { before: 60, after: 50 }, pageBreakBefore: b.pb === true })];
    case "note":
      return [p([run(b.text, { italics: true })], { spacing: { after: 50 } })];
    case "num":
      return b.items.map((it, i) => p([run((i + 1) + ". " + it)], { indent: { left: 360, hanging: 360 }, spacing: { after: 30 } }));
    case "bullets":
      return b.items.map(it => p([run("\u2022 " + it)], { indent: { left: 360, hanging: 360 }, spacing: { after: 30 } }));
    case "table":
      return [makeTable(b), p([run("")], { spacing: { after: 40 } })];
    case "wordbank": {
      const inner = b.items.join("  /  ");
      return [p([run("[ Word Bank ]  ", { bold: true }), run(inner, { bold: true })],
        { alignment: AlignmentType.CENTER, spacing: { before: 40, after: 70 } })];
    }
    case "lines": {
      const out = [];
      for (let i = 0; i < b.count; i++) {
        out.push(p([run("_".repeat(76))], { spacing: { before: 100, after: 0 }, spacing2: undefined }));
      }
      out.push(p([run("")], { spacing: { after: 60 } }));
      return out;
    }
    case "speech":
      return [p([run(b.speaker + ": ", { bold: true }), ...buildRuns(b.content)], { spacing: { after: 30, line: 240 } })];
    case "mc": {
      const out = [];
      out.push(p(buildRuns(b.stem), { indent: { left: 360, hanging: 360 }, spacing: { after: 20 }, pageBreakBefore: b.pb === true }));
      for (const optLine of b.options) {
        out.push(p([run(optLine)], { indent: { left: 720 }, spacing: { after: 20 } }));
      }
      return out;
    }
    case "para":
      return [p(buildRuns(b.content))];
    case "image": {
      const img = fs.readFileSync(b.path);
      return [new Paragraph({
        children: [new ImageRun({ data: img, transformation: { width: b.width || 520, height: b.height || 380 } })],
        alignment: AlignmentType.CENTER, spacing: { before: 60, after: 60 }
      })];
    }
    case "divider":
      return [p([run("\u2500".repeat(40), { color: "999999" })], { alignment: AlignmentType.CENTER, spacing: { before: 80, after: 80 } })];
    case "pagebreak":
      return [new Paragraph({ children: [new PageBreak()] })];
    case "answer":
      return [p([run(b.text, { color: "FF0000" })], { spacing: { after: 60 } })];
    default:
      return [];
  }
}

async function main() {
  const cfgPath = process.argv[2];
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
  const outDir = path.dirname(cfgPath);
  const children = [];
  for (const b of cfg.blocks) children.push(...buildBlock(b));

  const doc = new Document({
    styles: { default: { document: { run: { font: FONT, size: BODY } } } },
    sections: [{
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 720, right: 851, bottom: 720, left: 851 }
        }
      },
      headers: {
        default: new Header({
          children: [p([run(cfg.headerText || "IELTS Listening · Learning Sheet", { italics: true, size: 18, color: "666666" })],
            { alignment: AlignmentType.RIGHT, spacing: { after: 0 } })]
        })
      },
      footers: {
        default: new Footer({
          children: [p([
            run("Page ", { size: 18, color: "666666" }),
            new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18, color: "666666" })
          ], { alignment: AlignmentType.CENTER, spacing: { after: 0 } })]
        })
      },
      children
    }]
  });

  const buffer = await Packer.toBuffer(doc);
  const outPath = path.join(outDir, cfg.outputName || "learning_plan.docx");
  fs.writeFileSync(outPath, buffer);
  console.log("Saved: " + outPath);
}
main().catch(e => { console.error(e); process.exit(1); });
