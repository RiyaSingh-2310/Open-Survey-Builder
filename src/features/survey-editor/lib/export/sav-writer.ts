import type { ExportColumn, ExportDataset } from './response-dataset';

/**
 * Writer for SPSS system files (.sav), following the documented format (the same layout PSPP and the common
 * readers use): UTF-8, little endian, bytecode-compressed data, long variable names, very long strings and value
 * labels. It lets the survey data open directly in SPSS / PSPP / R (`haven`) / `pyreadstat` without a conversion step.
 */

const SYSMIS = -Number.MAX_VALUE;
/** Seconds between the SPSS epoch (1582-10-14) and the Unix epoch. */
const SPSS_EPOCH_OFFSET_SECONDS = 12_219_379_200;
const MAX_STRING_SEGMENT = 255;
const STRING_SEGMENT_DATA = 252;
export const SAV_MAX_STRING_BYTES = 32_767;
const MAX_VALUE_LABEL_BYTES = 120;
const MAX_VARIABLE_LABEL_BYTES = 255;

const encoder = new TextEncoder();

/** UTF-8 bytes of `text`, cut at `maxBytes` without splitting a character. */
export const utf8Truncate = (text: string, maxBytes: number): Uint8Array => {
  const bytes = encoder.encode(text);
  if (bytes.length <= maxBytes) return bytes;
  let end = maxBytes;
  while (end > 0 && (bytes[end] & 0xC0) === 0x80) end -= 1;
  return bytes.subarray(0, end);
};

class ByteSink {
  private buffer = new Uint8Array(1 << 16);
  private view = new DataView(this.buffer.buffer);
  length = 0;

  private ensure(extra: number) {
    if (this.length + extra <= this.buffer.length) return;
    let size = this.buffer.length;
    while (size < this.length + extra) size *= 2;
    const next = new Uint8Array(size);
    next.set(this.buffer.subarray(0, this.length));
    this.buffer = next;
    this.view = new DataView(next.buffer);
  }

  int32(value: number) {
    this.ensure(4);
    this.view.setInt32(this.length, value, true);
    this.length += 4;
  }

  float64(value: number) {
    this.ensure(8);
    this.view.setFloat64(this.length, value, true);
    this.length += 8;
  }

  byte(value: number) {
    this.ensure(1);
    this.buffer[this.length] = value;
    this.length += 1;
  }

  bytes(data: Uint8Array) {
    this.ensure(data.length);
    this.buffer.set(data, this.length);
    this.length += data.length;
  }

  /** Fixed-width text field padded with spaces. */
  padded(text: string | Uint8Array, width: number) {
    const raw = typeof text === 'string' ? encoder.encode(text) : text;
    this.ensure(width);
    this.buffer.fill(0x20, this.length, this.length + width);
    this.buffer.set(raw.subarray(0, width), this.length);
    this.length += width;
  }

  /** Pads with spaces until the length is a multiple of `multiple`. */
  alignTo(multiple: number) {
    const remainder = this.length % multiple;
    if (remainder !== 0) {
      const fill = multiple - remainder;
      this.ensure(fill);
      this.buffer.fill(0x20, this.length, this.length + fill);
      this.length += fill;
    }
  }

  result(): Uint8Array {
    return this.buffer.slice(0, this.length);
  }
}

interface SavVariable {
  column: ExportColumn;
  /** First slot index (1-based, counting continuation slots). */
  firstSlot: number;
  slots: number;
  /** Short names of the segments (one for numerics / strings up to 255 bytes). */
  shortNames: string[];
  /** Bytes per cell for string variables, 0 for numerics. */
  stringWidth: number;
  segmentWidths: number[];
  numericFormat: number;
}

const roundUp8 = (value: number) => Math.ceil(value / 8) * 8;

const numericFormatFor = (column: ExportColumn): number => {
  if (column.kind === 'datetime') {
    return (22 << 16) | (20 << 8);
  }
  const decimals = Math.min(column.decimals ?? 0, 16);
  let maxAbs = 0;
  let negative = false;
  column.values.forEach((value) => {
    if (typeof value === 'number') {
      maxAbs = Math.max(maxAbs, Math.abs(value));
      if (value < 0) negative = true;
    }
  });
  const intDigits = maxAbs < 1 ? 1 : Math.floor(Math.log10(maxAbs)) + 1;
  const width = Math.min(40, Math.max(8, intDigits + (decimals > 0 ? decimals + 1 : 0) + (negative ? 1 : 0)));
  return (5 << 16) | (width << 8) | decimals;
};

const stringFormat = (width: number) => (1 << 16) | (Math.min(width, MAX_STRING_SEGMENT) << 8);

export interface SavOptions {
  /** Shown as the file label (max 64 bytes). */
  title?: string;
  now?: Date;
}

export interface SavResult {
  bytes: Uint8Array;
  /** Cells whose text was longer than SPSS allows (32,767 bytes) and therefore cut. */
  truncatedCells: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const buildSav = (dataset: ExportDataset, options: SavOptions = {}): SavResult => {
  const now = options.now ?? new Date();
  const rowCount = dataset.rowCount;
  let truncatedCells = 0;

  // Encode string cells once: the widths depend on the longest value.
  const encodedStrings = new Map<ExportColumn, Array<Uint8Array | null>>();
  const variables: SavVariable[] = [];
  let slotCursor = 1;
  let shortCounter = 0;
  const newShortName = () => {
    shortCounter += 1;
    return `V${String(shortCounter).padStart(6, '0')}`;
  };

  dataset.columns.forEach((column) => {
    if (column.kind === 'string') {
      let maxBytes = 1;
      const encoded = column.values.map((value) => {
        if (value === null || value === undefined || value === '') return null;
        const bytes = encoder.encode(String(value));
        if (bytes.length > SAV_MAX_STRING_BYTES) truncatedCells += 1;
        const clipped = bytes.length > SAV_MAX_STRING_BYTES ? utf8Truncate(String(value), SAV_MAX_STRING_BYTES) : bytes;
        maxBytes = Math.max(maxBytes, clipped.length);
        return clipped;
      });
      encodedStrings.set(column, encoded);

      if (maxBytes <= MAX_STRING_SEGMENT) {
        const slots = roundUp8(maxBytes) / 8;
        variables.push({
          column, firstSlot: slotCursor, slots, shortNames: [newShortName()], stringWidth: maxBytes,
          segmentWidths: [maxBytes], numericFormat: 0,
        });
        slotCursor += slots;
      } else {
        const segmentCount = Math.ceil(maxBytes / STRING_SEGMENT_DATA);
        const lastWidth = maxBytes - STRING_SEGMENT_DATA * (segmentCount - 1);
        const segmentWidths = Array.from({ length: segmentCount }, (_unused, index) =>
          (index < segmentCount - 1 ? MAX_STRING_SEGMENT : lastWidth));
        const slots = segmentWidths.reduce((sum, width) => sum + roundUp8(width) / 8, 0);
        variables.push({
          column, firstSlot: slotCursor, slots, shortNames: segmentWidths.map(() => newShortName()),
          stringWidth: maxBytes, segmentWidths, numericFormat: 0,
        });
        slotCursor += slots;
      }
    } else {
      variables.push({
        column, firstSlot: slotCursor, slots: 1, shortNames: [newShortName()], stringWidth: 0,
        segmentWidths: [], numericFormat: numericFormatFor(column),
      });
      slotCursor += 1;
    }
  });

  const totalSlots = slotCursor - 1;
  const out = new ByteSink();

  // ── Header record ───────────────────────────────────────────────────────────────────────────
  out.padded('$FL2', 4);
  out.padded('@(#) SPSS DATA FILE - Open Survey Builder', 60);
  out.int32(2);
  out.int32(totalSlots);
  out.int32(1); // bytecode compression
  out.int32(0); // no weight variable
  out.int32(rowCount);
  out.float64(100);
  out.padded(`${String(now.getDate()).padStart(2, '0')} ${MONTHS[now.getMonth()]} ${String(now.getFullYear() % 100).padStart(2, '0')}`, 9);
  out.padded(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`, 8);
  out.padded(utf8Truncate(options.title ?? '', 64), 64);
  out.padded('', 3);

  // ── Variable records ────────────────────────────────────────────────────────────────────────
  const writeVariable = (
    type: number,
    format: number,
    shortName: string,
    label: Uint8Array | null,
  ) => {
    out.int32(2);
    out.int32(type);
    out.int32(label ? 1 : 0);
    out.int32(0);
    out.int32(format);
    out.int32(format);
    out.padded(shortName, 8);
    if (label) {
      out.int32(label.length);
      out.bytes(label);
      out.alignTo(4);
    }
  };

  variables.forEach((variable) => {
    const label = utf8Truncate(variable.column.label, MAX_VARIABLE_LABEL_BYTES);
    if (variable.column.kind !== 'string') {
      writeVariable(0, variable.numericFormat, variable.shortNames[0], label.length > 0 ? label : null);
      return;
    }
    variable.segmentWidths.forEach((width, segmentIndex) => {
      writeVariable(width, stringFormat(width), variable.shortNames[segmentIndex], segmentIndex === 0 && label.length > 0 ? label : null);
      for (let extra = 1; extra < roundUp8(width) / 8; extra += 1) {
        out.int32(2);
        out.int32(-1);
        out.int32(0);
        out.int32(0);
        out.int32(0);
        out.int32(0);
        out.padded('', 8);
      }
    });
  });

  // ── Value labels (variables with identical label sets share one record) ─────────────────────
  const labelGroups = new Map<string, { labels: Array<{ value: number; label: Uint8Array }>; slots: number[] }>();
  variables.forEach((variable) => {
    const labels = variable.column.valueLabels;
    if (variable.column.kind !== 'numeric' || !labels || labels.length === 0) return;
    const prepared = labels.map((entry) => ({ value: entry.value, label: utf8Truncate(entry.label, MAX_VALUE_LABEL_BYTES) }));
    const key = prepared.map((entry) => `${entry.value}=${Array.from(entry.label).join('.')}`).join('|');
    const group = labelGroups.get(key) ?? { labels: prepared, slots: [] };
    group.slots.push(variable.firstSlot);
    labelGroups.set(key, group);
  });
  labelGroups.forEach((group) => {
    out.int32(3);
    out.int32(group.labels.length);
    group.labels.forEach((entry) => {
      out.float64(entry.value);
      out.byte(entry.label.length);
      out.bytes(entry.label);
      // value (8) + length byte (1) + label must end on an 8-byte boundary
      const used = 1 + entry.label.length;
      for (let pad = 0; pad < roundUp8(used) - used; pad += 1) out.byte(0x20);
    });
    out.int32(4);
    out.int32(group.slots.length);
    group.slots.forEach((slot) => out.int32(slot));
  });

  // ── Info records ────────────────────────────────────────────────────────────────────────────
  const infoRecord = (subtype: number, size: number, data: Uint8Array | number[] , count?: number) => {
    out.int32(7);
    out.int32(subtype);
    out.int32(size);
    if (Array.isArray(data)) {
      out.int32(data.length);
      data.forEach((value) => (size === 8 ? out.float64(value) : out.int32(value)));
    } else {
      out.int32(count ?? data.length);
      out.bytes(data);
    }
  };

  infoRecord(3, 4, [20, 0, 0, -1, 1, 1, 2, 65_001]);
  infoRecord(4, 8, [SYSMIS, Number.MAX_VALUE, -Number.MAX_VALUE]);

  const longNames = variables.map((variable) => `${variable.shortNames[0]}=${variable.column.name}`).join('\t');
  infoRecord(13, 1, encoder.encode(longNames));

  const veryLong = variables
    .filter((variable) => variable.segmentWidths.length > 1)
    .map((variable) => `${variable.shortNames[0]}=${String(variable.stringWidth).padStart(5, '0')}\u0000\t`)
    .join('');
  if (veryLong) {
    infoRecord(14, 1, encoder.encode(veryLong));
  }

  infoRecord(20, 1, encoder.encode('UTF-8'));

  // ── Dictionary termination ──────────────────────────────────────────────────────────────────
  out.int32(999);
  out.int32(0);

  // ── Data (bytecode compression, bias 100) ───────────────────────────────────────────────────
  const opcodes = new Uint8Array(8);
  let opcodeCount = 0;
  let pending: Array<number | Uint8Array> = [];
  const flushBlock = (final: boolean) => {
    if (opcodeCount === 0) return;
    if (final) opcodes.fill(0, opcodeCount);
    out.bytes(opcodes);
    pending.forEach((item) => (typeof item === 'number' ? out.float64(item) : out.bytes(item)));
    pending = [];
    opcodeCount = 0;
  };
  const emit = (opcode: number, raw?: number | Uint8Array) => {
    opcodes[opcodeCount] = opcode;
    opcodeCount += 1;
    if (raw !== undefined) pending.push(raw);
    if (opcodeCount === 8) flushBlock(false);
  };
  const emitNumber = (value: number | null) => {
    if (value === null || !Number.isFinite(value)) {
      emit(255);
    } else if (Number.isInteger(value) && value >= -99 && value <= 151) {
      emit(value + 100);
    } else {
      emit(253, value);
    }
  };
  const emitSlots = (bytes: Uint8Array | null, slots: number, dataWidth: number) => {
    for (let slot = 0; slot < slots; slot += 1) {
      const start = slot * 8;
      let chunk: Uint8Array | null = null;
      if (bytes) {
        const available = Math.min(8, dataWidth - start, bytes.length - start);
        if (available > 0) {
          chunk = new Uint8Array(8).fill(0x20);
          chunk.set(bytes.subarray(start, start + available));
          if (chunk.every((byte) => byte === 0x20)) chunk = null;
        }
      }
      if (chunk) emit(253, chunk);
      else emit(254, undefined);
    }
  };

  for (let row = 0; row < rowCount; row += 1) {
    for (const variable of variables) {
      const value = variable.column.values[row];
      if (variable.column.kind === 'string') {
        const bytes = encodedStrings.get(variable.column)?.[row] ?? null;
        if (variable.segmentWidths.length === 1) {
          emitSlots(bytes, variable.slots, variable.stringWidth);
        } else {
          variable.segmentWidths.forEach((width, segmentIndex) => {
            const slice = bytes ? bytes.subarray(segmentIndex * STRING_SEGMENT_DATA, segmentIndex * STRING_SEGMENT_DATA + Math.min(width, STRING_SEGMENT_DATA)) : null;
            emitSlots(slice && slice.length > 0 ? slice : null, roundUp8(width) / 8, width);
          });
        }
      } else if (variable.column.kind === 'datetime') {
        emitNumber(typeof value === 'number' ? Math.floor(value / 1000) + SPSS_EPOCH_OFFSET_SECONDS : null);
      } else {
        emitNumber(typeof value === 'number' ? value : null);
      }
    }
  }
  flushBlock(true);

  return { bytes: out.result(), truncatedCells };
};
