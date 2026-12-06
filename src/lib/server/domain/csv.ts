/**
 * Minimal RFC 4180 CSV reader/writer for importing and exporting cards.
 * Supports quoted fields, escaped quotes ("") and newlines inside quotes, and CRLF line endings.
 */

export function parseCsv(text: string, delimiter = ','): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let field = '';
	let inQuotes = false;
	const src = text.replace(/^\uFEFF/, '');

	for (let i = 0; i < src.length; i++) {
		const ch = src[i];
		if (inQuotes) {
			if (ch === '"') {
				if (src[i + 1] === '"') {
					field += '"';
					i++;
				} else {
					inQuotes = false;
				}
			} else {
				field += ch;
			}
		} else if (ch === '"' && field === '') {
			inQuotes = true;
		} else if (ch === delimiter) {
			row.push(field);
			field = '';
		} else if (ch === '\n' || ch === '\r') {
			if (ch === '\r' && src[i + 1] === '\n') i++;
			row.push(field);
			rows.push(row);
			row = [];
			field = '';
		} else {
			field += ch;
		}
	}
	if (field !== '' || row.length > 0) {
		row.push(field);
		rows.push(row);
	}
	return rows;
}

function escapeField(value: string): string {
	return /[",\r\n]/.test(value) || /^\s|\s$/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(rows: readonly (readonly string[])[]): string {
	return rows.map((r) => r.map(escapeField).join(',')).join('\r\n') + '\r\n';
}

export interface ImportedCard {
	front: string;
	back: string;
	tags: string[];
}

export interface CardImportResult {
	cards: ImportedCard[];
	errors: { line: number; message: string }[];
}

export const MAX_FIELD_LENGTH = 4000;
export const MAX_IMPORT_ROWS = 2000;

/** Split a tag cell on spaces/semicolons/commas, normalise to lowercase kebab-ish tokens. */
export function parseTags(cell: string | undefined): string[] {
	if (!cell) return [];
	const tags = cell
		.split(/[\s;,]+/)
		.map((t) => t.trim().toLowerCase().replace(/^#/, ''))
		.filter((t) => t.length > 0 && t.length <= 40);
	return [...new Set(tags)].slice(0, 20);
}

/**
 * Turn CSV text into cards. Columns: front, back, tags (optional).
 * A header row ("front,back[,tags]") is detected and skipped. Blank lines are ignored.
 */
export function parseCardCsv(text: string): CardImportResult {
	const rows = parseCsv(text);
	const cards: ImportedCard[] = [];
	const errors: CardImportResult['errors'] = [];

	rows.forEach((row, i) => {
		const line = i + 1;
		if (row.every((c) => c.trim() === '')) return;
		if (
			i === 0 &&
			row[0]?.trim().toLowerCase() === 'front' &&
			row[1]?.trim().toLowerCase() === 'back'
		) {
			return;
		}
		const front = row[0]?.trim() ?? '';
		const back = row[1]?.trim() ?? '';
		if (!front || !back) {
			errors.push({ line, message: 'Both front and back are required' });
			return;
		}
		if (front.length > MAX_FIELD_LENGTH || back.length > MAX_FIELD_LENGTH) {
			errors.push({ line, message: `Fields must be at most ${MAX_FIELD_LENGTH} characters` });
			return;
		}
		if (cards.length >= MAX_IMPORT_ROWS) {
			errors.push({ line, message: `Only ${MAX_IMPORT_ROWS} cards can be imported at once` });
			return;
		}
		cards.push({ front, back, tags: parseTags(row[2]) });
	});

	return { cards, errors };
}
