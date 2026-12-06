import { describe, expect, it } from 'vitest';
import { parseCardCsv, parseCsv, parseTags, toCsv } from './csv';

describe('parseCsv', () => {
	it('parses simple rows with CRLF and LF endings', () => {
		expect(parseCsv('a,b\r\nc,d\ne,f')).toEqual([
			['a', 'b'],
			['c', 'd'],
			['e', 'f']
		]);
	});

	it('handles quotes, escaped quotes, commas and newlines inside fields', () => {
		expect(parseCsv('"hello, world","say ""hi""\nthere"')).toEqual([
			['hello, world', 'say "hi"\nthere']
		]);
	});

	it('strips a UTF-8 BOM', () => {
		expect(parseCsv('\uFEFFfront,back')).toEqual([['front', 'back']]);
	});

	it('round-trips through toCsv', () => {
		const rows = [
			['¿Dónde está?', 'Where is it?', 'spanish phrases'],
			['a "quoted" word', 'line1\nline2', '']
		];
		expect(parseCsv(toCsv(rows))).toEqual(rows);
	});
});

describe('parseCardCsv', () => {
	it('skips a header row and blank lines and parses tags', () => {
		const result = parseCardCsv(
			'front,back,tags\nhola,hello,spanish #greetings\n\nadiós,goodbye\n'
		);
		expect(result.errors).toEqual([]);
		expect(result.cards).toEqual([
			{ front: 'hola', back: 'hello', tags: ['spanish', 'greetings'] },
			{ front: 'adiós', back: 'goodbye', tags: [] }
		]);
	});

	it('reports rows that are missing a side with their line number', () => {
		const result = parseCardCsv('hola,hello\nonly-front\n,only-back');
		expect(result.cards).toHaveLength(1);
		expect(result.errors).toEqual([
			{ line: 2, message: 'Both front and back are required' },
			{ line: 3, message: 'Both front and back are required' }
		]);
	});

	it('rejects overly long fields', () => {
		const result = parseCardCsv(`${'x'.repeat(4001)},back`);
		expect(result.cards).toHaveLength(0);
		expect(result.errors[0].message).toMatch(/at most/);
	});
});

describe('parseTags', () => {
	it('normalises, de-duplicates and splits on spaces, commas and semicolons', () => {
		expect(parseTags(' Verbs; #verbs,irregular  A2 ')).toEqual(['verbs', 'irregular', 'a2']);
		expect(parseTags(undefined)).toEqual([]);
	});
});
