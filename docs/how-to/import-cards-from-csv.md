# How to import cards from a spreadsheet or another app

## Prepare the file

RecallDeck reads UTF-8 CSV with up to three columns:

| Column  | Required | Notes                                                                                      |
| ------- | -------- | ------------------------------------------------------------------------------------------ |
| `front` | yes      | Up to 4,000 characters; line breaks allowed inside quotes                                  |
| `back`  | yes      | Up to 4,000 characters                                                                     |
| `tags`  | no       | Separated by spaces (`;` and `,` inside a quoted cell also work); `#` prefixes are removed |

- A header row `front,back,tags` is optional.
- Quote fields that contain commas, quotes or line breaks: `"Italy, Republic of",Rome`.
- **Google Sheets / Excel:** _File → Download / Save as → CSV (UTF-8)_.
- **Anki:** _File → Export → Notes in Plain Text_, choose comma separation and include tags; then make
  sure the columns are front, back, tags.

## Import in the app

1. Open the deck and expand **Import from CSV**.
2. Choose the file (its text appears in the box so you can check it) or paste CSV directly.
3. Click **Import**.

The summary tells you how many cards were imported, how many were skipped as duplicates (same front
as an existing card in the deck, ignoring case) and which lines had problems.

Limits: 2,000 cards and 2 MB per import. Split bigger files.

## Import with the API

```bash
jq -Rs '{csv: .}' cards.csv | curl -s -X POST \
  http://localhost:3000/api/v1/decks/$DECK_ID/import \
  -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' -d @-
```

See [API authentication](../API.md#authentication) for getting a token.

## Export

**Export CSV** on the deck page (or `GET /api/v1/decks/{id}/export`) downloads the same format, so you
can round-trip a deck through a spreadsheet.
