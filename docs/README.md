# RecallDeck documentation

The docs are organised with the [Diátaxis](https://diataxis.fr/) framework: pick the section that
matches what you're trying to do.

|                 | **Learning**                                    | **Working**                                                |
| --------------- | ----------------------------------------------- | ---------------------------------------------------------- |
| **Practical**   | 🧭 [Tutorials](#tutorials) — learn by doing     | 🛠️ [How-to guides](#how-to-guides) — solve a specific task |
| **Theoretical** | 💡 [Explanation](#explanation) — understand why | 📚 [Reference](#reference) — look things up                |

## Tutorials

- [Your first study session](tutorials/first-study-session.md) — run the app, create a deck, add and
  import cards, study them and read your stats (≈15 minutes).

## How-to guides

- [Import cards from a spreadsheet or another app](how-to/import-cards-from-csv.md)
- [Deploy with Docker behind HTTPS](how-to/deploy-with-docker.md)
- [Call the API from a script](API.md#authentication)
- [Add a database migration](DATABASE.md#migrations)
- [Contribute a change](../CONTRIBUTING.md)

## Reference

- [REST API](API.md) and the generated [OpenAPI 3.1 document](openapi.yaml)
- [Database schema, constraints and indexes](DATABASE.md)
- [Configuration (environment variables)](../README.md#configuration)
- [npm scripts](../README.md#scripts)
- [Changelog](../CHANGELOG.md)

## Explanation

- [How RecallDeck schedules your cards](explanation/spaced-repetition.md)
- [Architecture](ARCHITECTURE.md) — C4 context, containers and components, key flows, data flow,
  cross-cutting concerns, deployment and known limitations
- [Architecture decision records](adr/README.md)

## Diagrams

Mermaid sources live in [`diagrams/`](diagrams/) next to rendered SVGs (re-render with
`scripts/render-diagrams.sh`). They are embedded in the documents above and render on GitHub.

| Diagram                     | Source                                              | SVG                                                 |
| --------------------------- | --------------------------------------------------- | --------------------------------------------------- |
| Entity-relationship         | [erd.mmd](diagrams/erd.mmd)                         | [erd.svg](diagrams/erd.svg)                         |
| Data flow — level 0         | [dfd-level0.mmd](diagrams/dfd-level0.mmd)           | [dfd-level0.svg](diagrams/dfd-level0.svg)           |
| Data flow — level 1         | [dfd-level1.mmd](diagrams/dfd-level1.mmd)           | [dfd-level1.svg](diagrams/dfd-level1.svg)           |
| C4 — system context         | [c4-context.mmd](diagrams/c4-context.mmd)           | [c4-context.svg](diagrams/c4-context.svg)           |
| C4 — containers             | [c4-container.mmd](diagrams/c4-container.mmd)       | [c4-container.svg](diagrams/c4-container.svg)       |
| C4 — components             | [c4-component.mmd](diagrams/c4-component.mmd)       | [c4-component.svg](diagrams/c4-component.svg)       |
| Sequence — sign-in          | [sequence-auth.mmd](diagrams/sequence-auth.mmd)     | [sequence-auth.svg](diagrams/sequence-auth.svg)     |
| Sequence — answering a card | [sequence-review.mmd](diagrams/sequence-review.mmd) | [sequence-review.svg](diagrams/sequence-review.svg) |
| State — card lifecycle      | [card-state.mmd](diagrams/card-state.mmd)           | [card-state.svg](diagrams/card-state.svg)           |
| Deployment                  | [deployment.mmd](diagrams/deployment.mmd)           | [deployment.svg](diagrams/deployment.svg)           |
