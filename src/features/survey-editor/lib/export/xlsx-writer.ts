import { Zip, ZipDeflate, strToU8 } from 'fflate';

/**
 * Minimal OpenXML (.xlsx) writer.
 *
 * Why not a spreadsheet library: the two common ones are either unmaintained with open security advisories
 * (SheetJS community edition) or ~1 MB of code that cannot write native charts (ExcelJS). The files we need are
 * simple (text/number cells, a few styles, native bar / pie charts), so we write the OpenXML parts directly and
 * stream them through `fflate` (MIT, 8 kB, no dependencies). Cells are written as inline strings, which Excel
 * never evaluates, so imported answers such as `=HYPERLINK(...)` cannot become formulas.
 */

export type XlsxStyle = 'header' | 'title' | 'bold' | 'muted' | 'percent' | 'datetime' | 'wrap';

export interface XlsxCellObject {
  value: string | number | boolean | null | undefined;
  style?: XlsxStyle;
}

export type XlsxCell = XlsxCellObject | string | number | boolean | null | undefined;

export interface XlsxChart {
  type: 'bar' | 'column' | 'pie';
  title: string;
  /** Worksheet the data lives on and the A1 ranges (without sheet name) of categories and values. */
  categoryRange: { column: number; firstRow: number; lastRow: number };
  valueRange: { column: number; firstRow: number; lastRow: number };
  /** Cached values so viewers that do not recalculate (previewers, some mobile apps) still draw the chart. */
  categories: string[];
  values: number[];
  seriesName: string;
  /** Top-left anchor (0-based) and size in columns / rows. */
  anchor: { column: number; row: number; columns: number; rows: number };
}

export interface XlsxSheet {
  name: string;
  rows: Iterable<XlsxCell[]>;
  columnWidths?: number[];
  /** Number of rows / columns that stay visible while scrolling. */
  freeze?: { rows?: number; columns?: number };
  autoFilter?: boolean;
  charts?: XlsxChart[];
}

export const XLSX_MAX_ROWS = 1_048_576;
export const XLSX_MAX_COLUMNS = 16_384;
export const XLSX_MAX_CELL_CHARS = 32_767;

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;
const SURROGATES = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g;

/** XML 1.0 cannot carry control characters or unpaired surrogates, so they are dropped. */
export const escapeXml = (value: string): string =>
  value
    .replace(CONTROL_CHARS, '')
    .replace(SURROGATES, (match) => (match.length === 2 ? match : ''))
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const columnName = (index: number): string => {
  let name = '';
  let n = index + 1;
  while (n > 0) {
    const rest = (n - 1) % 26;
    name = String.fromCharCode(65 + rest) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
};

/** Excel sheet names: max 31 chars, none of  \ / ? * [ ] :  and unique ignoring case. */
export const sanitizeSheetName = (name: string, used: Set<string>): string => {
  const base = (name.replace(/[\\/?*[\]:]/g, ' ').replace(/^'+|'+$/g, '').trim() || 'Sheet').slice(0, 31);
  let candidate = base;
  let suffix = 2;
  while (used.has(candidate.toLowerCase())) {
    const tail = ` (${suffix})`;
    candidate = `${base.slice(0, 31 - tail.length)}${tail}`;
    suffix += 1;
  }
  used.add(candidate.toLowerCase());
  return candidate;
};

const STYLE_INDEX: Record<XlsxStyle, number> = {
  header: 1,
  title: 2,
  bold: 3,
  muted: 4,
  percent: 5,
  datetime: 6,
  wrap: 7,
};

const STYLES_XML = `${XML_HEADER}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="0.0%"/><numFmt numFmtId="165" formatCode="yyyy\\-mm\\-dd\\ hh:mm:ss"/></numFmts>
<fonts count="5">
<font><sz val="11"/><name val="Calibri"/><family val="2"/></font>
<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>
<font><b/><sz val="16"/><name val="Calibri"/><family val="2"/></font>
<font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font>
<font><i/><sz val="10"/><color rgb="FF6B7280"/><name val="Calibri"/><family val="2"/></font>
</fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF111111"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="8">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

/** Excel stores dates as days since 1899-12-30. */
export const toExcelDate = (epochMs: number): number => epochMs / 86_400_000 + 25_569;

export interface XlsxWriteStats {
  truncatedCells: number;
}

const normalizeCell = (cell: XlsxCell): XlsxCellObject =>
  typeof cell === 'object' && cell !== null ? cell : { value: cell as string | number | boolean | null | undefined };

const cellXml = (cell: XlsxCell, ref: string, stats: XlsxWriteStats): string => {
  const { value, style } = normalizeCell(cell);
  if (value === null || value === undefined || value === '') {
    return style ? `<c r="${ref}" s="${STYLE_INDEX[style]}"/>` : '';
  }
  const s = style ? ` s="${STYLE_INDEX[style]}"` : '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? `<c r="${ref}"${s}><v>${value}</v></c>` : '';
  }
  if (typeof value === 'boolean') {
    return `<c r="${ref}"${s} t="b"><v>${value ? 1 : 0}</v></c>`;
  }
  let text = value;
  if (text.length > XLSX_MAX_CELL_CHARS) {
    text = `${text.slice(0, XLSX_MAX_CELL_CHARS - 1)}…`;
    stats.truncatedCells += 1;
  }
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`;
};

const colorFor = (index: number): string =>
  ['2563EB', '16A34A', '9333EA', 'EA580C', 'DC2626', 'CA8A04', '92400E', 'DB2777', '0891B2', '4B5563'][index % 10];

const chartXml = (chart: XlsxChart, sheetName: string): string => {
  const quoted = `'${sheetName.replace(/'/g, "''")}'`;
  const ref = (range: XlsxChart['categoryRange']) =>
    `${quoted}!$${columnName(range.column)}$${range.firstRow + 1}:$${columnName(range.column)}$${range.lastRow + 1}`;
  const count = chart.categories.length;

  const cat = `<c:cat><c:strRef><c:f>${escapeXml(ref(chart.categoryRange))}</c:f><c:strCache><c:ptCount val="${count}"/>${
    chart.categories.map((text, index) => `<c:pt idx="${index}"><c:v>${escapeXml(text)}</c:v></c:pt>`).join('')
  }</c:strCache></c:strRef></c:cat>`;
  const val = `<c:val><c:numRef><c:f>${escapeXml(ref(chart.valueRange))}</c:f><c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${count}"/>${
    chart.values.map((number, index) => `<c:pt idx="${index}"><c:v>${number}</c:v></c:pt>`).join('')
  }</c:numCache></c:numRef></c:val>`;
  const tx = `<c:tx><c:strRef><c:f>${escapeXml(`${quoted}!$${columnName(chart.valueRange.column)}$${chart.valueRange.firstRow}`)}</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>${escapeXml(chart.seriesName)}</c:v></c:pt></c:strCache></c:strRef></c:tx>`;

  let plot: string;
  if (chart.type === 'pie') {
    const points = chart.categories.map((_text, index) =>
      `<c:dPt><c:idx val="${index}"/><c:bubble3D val="0"/><c:spPr><a:solidFill><a:srgbClr val="${colorFor(index)}"/></a:solidFill></c:spPr></c:dPt>`).join('');
    plot = `<c:pieChart><c:varyColors val="1"/><c:ser><c:idx val="0"/><c:order val="0"/>${tx}${points}<c:dLbls><c:spPr><a:noFill/></c:spPr><c:showLegendKey val="0"/><c:showVal val="0"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="1"/><c:showBubbleSize val="0"/><c:showLeaderLines val="1"/></c:dLbls>${cat}${val}</c:ser><c:firstSliceAng val="0"/></c:pieChart>`;
  } else {
    const direction = chart.type === 'bar' ? 'bar' : 'col';
    plot = `<c:barChart><c:barDir val="${direction}"/><c:grouping val="clustered"/><c:varyColors val="0"/><c:ser><c:idx val="0"/><c:order val="0"/>${tx}<c:spPr><a:solidFill><a:srgbClr val="2563EB"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/><c:dLbls><c:spPr><a:noFill/></c:spPr><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>${cat}${val}</c:ser><c:gapWidth val="60"/><c:axId val="111111111"/><c:axId val="222222222"/></c:barChart>`
      + `<c:catAx><c:axId val="111111111"/><c:scaling><c:orientation val="${chart.type === 'bar' ? 'maxMin' : 'minMax'}"/></c:scaling><c:delete val="0"/><c:axPos val="${chart.type === 'bar' ? 'l' : 'b'}"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="222222222"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`
      + `<c:valAx><c:axId val="222222222"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="${chart.type === 'bar' ? 'b' : 'l'}"/><c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E5E7EB"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="111111111"/><c:crosses val="${chart.type === 'bar' ? 'max' : 'autoZero'}"/><c:crossBetween val="between"/></c:valAx>`;
  }

  const legend = chart.type === 'pie' ? '<c:legend><c:legendPos val="r"/><c:overlay val="0"/></c:legend>' : '';
  return `${XML_HEADER}<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:roundedCorners val="0"/><c:chart><c:title><c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="en-US" sz="1200" b="1"/><a:t>${escapeXml(chart.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${plot}</c:plotArea>${legend}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`;
};

const drawingXml = (charts: XlsxChart[]): string => {
  const anchors = charts.map((chart, index) => {
    const { column, row, columns, rows } = chart.anchor;
    return `<xdr:twoCellAnchor><xdr:from><xdr:col>${column}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>${column + columns}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row + rows}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${index + 2}" name="Chart ${index + 1}" descr="${escapeXml(chart.title)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId${index + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`;
  }).join('');
  return `${XML_HEADER}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${anchors}</xdr:wsDr>`;
};

const relationships = (items: Array<{ id: string; type: string; target: string }>): string =>
  `${XML_HEADER}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${
    items.map((item) => `<Relationship Id="${item.id}" Type="${item.type}" Target="${item.target}"/>`).join('')
  }</Relationships>`;

const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

export interface XlsxWorkbookOptions {
  title?: string;
  sheets: XlsxSheet[];
}

/**
 * Builds the workbook and returns the bytes. Sheet data is generated lazily and compressed while it streams, so
 * memory stays proportional to the compressed file, not the XML.
 */
export const buildXlsx = (workbook: XlsxWorkbookOptions): { bytes: Uint8Array; stats: XlsxWriteStats } => {
  const stats: XlsxWriteStats = { truncatedCells: 0 };
  const chunks: Uint8Array[] = [];
  let failure: Error | null = null;
  const zip = new Zip((error, chunk) => {
    if (error) {
      failure = error;
      return;
    }
    chunks.push(chunk);
  });

  const addFile = (path: string, parts: Iterable<string>) => {
    const file = new ZipDeflate(path, { level: 6 });
    zip.add(file);
    let buffer = '';
    for (const part of parts) {
      buffer += part;
      if (buffer.length > 262_144) {
        file.push(strToU8(buffer), false);
        buffer = '';
      }
    }
    file.push(strToU8(buffer), true);
  };

  const usedNames = new Set<string>();
  const sheets = workbook.sheets.map((sheet) => ({ ...sheet, name: sanitizeSheetName(sheet.name, usedNames) }));
  if (sheets.length === 0) {
    throw new Error('A workbook needs at least one sheet.');
  }

  const chartSheets = sheets.filter((sheet) => (sheet.charts?.length ?? 0) > 0);
  let chartCounter = 0;
  let drawingCounter = 0;

  addFile('[Content_Types].xml', [
    `${XML_HEADER}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`,
    sheets.map((_sheet, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join(''),
    chartSheets.map((_sheet, index) => `<Override PartName="/xl/drawings/drawing${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`).join(''),
    chartSheets.flatMap((sheet) => sheet.charts ?? []).map((_chart, index) => `<Override PartName="/xl/charts/chart${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`).join(''),
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>',
  ]);

  addFile('_rels/.rels', [relationships([
    { id: 'rId1', type: `${REL}/officeDocument`, target: 'xl/workbook.xml' },
    { id: 'rId2', type: 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', target: 'docProps/core.xml' },
    { id: 'rId3', type: `${REL}/extended-properties`, target: 'docProps/app.xml' },
  ])]);

  const created = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  addFile('docProps/core.xml', [`${XML_HEADER}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${escapeXml(workbook.title ?? 'Survey report')}</dc:title><dc:creator>Open Survey Builder</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${created}</dcterms:created></cp:coreProperties>`]);
  addFile('docProps/app.xml', [`${XML_HEADER}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Open Survey Builder</Application></Properties>`]);

  addFile('xl/workbook.xml', [`${XML_HEADER}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}"><bookViews><workbookView/></bookViews><sheets>${
    sheets.map((sheet, index) => `<sheet name="${escapeXml(sheet.name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')
  }</sheets></workbook>`]);

  addFile('xl/_rels/workbook.xml.rels', [relationships([
    ...sheets.map((_sheet, index) => ({ id: `rId${index + 1}`, type: `${REL}/worksheet`, target: `worksheets/sheet${index + 1}.xml` })),
    { id: `rId${sheets.length + 1}`, type: `${REL}/styles`, target: 'styles.xml' },
  ])]);

  addFile('xl/styles.xml', [STYLES_XML]);

  sheets.forEach((sheet, sheetIndex) => {
    const hasCharts = (sheet.charts?.length ?? 0) > 0;
    let drawingIndex = 0;
    if (hasCharts) {
      drawingCounter += 1;
      drawingIndex = drawingCounter;
    }

    let rowCount = 0;
    let maxColumns = 0;

    const generate = function* (): Generator<string> {
      yield `${XML_HEADER}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}">`;
      const freeze = sheet.freeze;
      if (freeze && (freeze.rows || freeze.columns)) {
        const x = freeze.columns ?? 0;
        const y = freeze.rows ?? 0;
        const pane = x && y ? 'bottomRight' : x ? 'topRight' : 'bottomLeft';
        yield `<sheetViews><sheetView workbookViewId="0"><pane${x ? ` xSplit="${x}"` : ''}${y ? ` ySplit="${y}"` : ''} topLeftCell="${columnName(x)}${y + 1}" activePane="${pane}" state="frozen"/></sheetView></sheetViews>`;
      }
      yield '<sheetFormatPr defaultRowHeight="15"/>';
      if (sheet.columnWidths && sheet.columnWidths.length > 0) {
        yield `<cols>${sheet.columnWidths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join('')}</cols>`;
      }
      yield '<sheetData>';
      for (const row of sheet.rows) {
        rowCount += 1;
        if (rowCount > XLSX_MAX_ROWS) {
          throw new Error(`Excel supports at most ${XLSX_MAX_ROWS.toLocaleString()} rows per sheet.`);
        }
        if (row.length > XLSX_MAX_COLUMNS) {
          throw new Error(`Excel supports at most ${XLSX_MAX_COLUMNS.toLocaleString()} columns per sheet.`);
        }
        maxColumns = Math.max(maxColumns, row.length);
        let cells = '';
        for (let column = 0; column < row.length; column += 1) {
          cells += cellXml(row[column], `${columnName(column)}${rowCount}`, stats);
        }
        yield `<row r="${rowCount}">${cells}</row>`;
      }
      yield '</sheetData>';
      if (sheet.autoFilter && rowCount > 0 && maxColumns > 0) {
        yield `<autoFilter ref="A1:${columnName(maxColumns - 1)}${rowCount}"/>`;
      }
      yield '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>';
      if (hasCharts) yield '<drawing r:id="rId1"/>';
      yield '</worksheet>';
    };

    addFile(`xl/worksheets/sheet${sheetIndex + 1}.xml`, generate());

    if (hasCharts) {
      const sheetCharts = sheet.charts ?? [];
      addFile(`xl/worksheets/_rels/sheet${sheetIndex + 1}.xml.rels`, [relationships([
        { id: 'rId1', type: `${REL}/drawing`, target: `../drawings/drawing${drawingIndex}.xml` },
      ])]);
      addFile(`xl/drawings/drawing${drawingIndex}.xml`, [drawingXml(sheetCharts)]);
      const firstChart = chartCounter + 1;
      addFile(`xl/drawings/_rels/drawing${drawingIndex}.xml.rels`, [relationships(
        sheetCharts.map((_chart, index) => ({ id: `rId${index + 1}`, type: `${REL}/chart`, target: `../charts/chart${firstChart + index}.xml` })),
      )]);
      sheetCharts.forEach((chart) => {
        chartCounter += 1;
        addFile(`xl/charts/chart${chartCounter}.xml`, [chartXml(chart, sheet.name)]);
      });
    }
  });

  zip.end();
  if (failure) throw failure;

  let total = 0;
  chunks.forEach((chunk) => { total += chunk.length; });
  const bytes = new Uint8Array(total);
  let offset = 0;
  chunks.forEach((chunk) => {
    bytes.set(chunk, offset);
    offset += chunk.length;
  });
  return { bytes, stats };
};
