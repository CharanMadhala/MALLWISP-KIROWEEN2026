---
inclusion: auto
name: dataset-engineering
description: Rules and workflow for designing, generating, importing, changing and validating MallWisp datasets (catalogue, stores, landmarks, navigation graph, fixtures). Use for data modelling, seed data, mall data, graph work, test fixtures and data validation.
---

# Dataset Engineering

This file owns dataset engineering principles, modelling, generation, completeness, provenance and validation procedures. It contains rules and procedures, not the dataset. The Hollow Moon Mall blueprint lives in `mall-data.md`; the generated datasets live in `data/`. Dataset creation is a structured data-engineering activity that begins with understanding the product, not a matter of generating JSON records.

## 1. Purpose

Datasets must be:
- derived from the complete approved product requirements;
- comprehensive enough to support all approved features and journeys;
- realistic, meaningful and internally consistent;
- properly structured and interconnected;
- validated before the application uses them;
- easy to maintain, extend and migrate.

## 2. Understand product requirements first

Before designing or generating a dataset:
1. Study `product.md` and the relevant approved specs.
2. Understand the screens, journeys and expected behaviour.
3. Identify every feature that depends on data.
4. Identify the entities, attributes, relationships and information those features need.
5. Identify dependencies between datasets.
6. List missing requirements, ambiguities and assumptions.

Do not generate records from partial understanding. If data requirements are unclear, ask the owner.

## 3. Data discovery and modelling

Before creating a dataset, document: required entities and purpose; attributes and data types; primary identifiers and relationships; required and optional fields; validation constraints; dependencies; expected record counts and coverage; which feature each dataset supports.

Design the model before generating bulk data. Use stable, unique, meaningful IDs (schemes in `mall-data.md`) and consistent references. Prefer references to duplicated values. Keep mall-specific data separate from application logic so another mall can be added without major architecture change. Do not over-engineer the model.

**Generate, do not hand-write, derived data.** Author compact source data (floor layouts, store list, taxonomy, products) and generate derived data (graph nodes and edges, edge lengths, pillar landmarks, aliases where rule-based) with a script. Generated files are committed and never edited by hand. Units, coordinates and costs follow `mall-data.md` section 6A.

## 4. MallWisp data domains

**A. Mall structure:** mall information; floors and floor IDs; zones and sections; store locations; entrances and exits; lifts; escalators and stairs; washrooms and other facilities; accessibility-related information (limited to lift/escalator/stairs preference for now).

**B. Stores and catalogue:** store identity and description; categories and subcategories; floor and location references; product identity, names, descriptions and attributes; product categories; store-product relationships; demonstration prices; search keywords and alternative terms; product illustration or asset references. Products must belong to valid stores; categories and attributes must support search, filtering and ranking.

**C. Indoor navigation (critical):** navigation nodes; edges and connections; floor of each location; store and facility entrance nodes; landmarks and aliases; checkpoint and waypoint metadata; vertical connectors between floors; accessibility restrictions; distance, cost and routing weights. Edges must reference valid nodes. Represent connections accurately; never create an edge, shortcut, floor transition or reachable location without establishing it in the curated model.

**D. Scenarios:** single-store journeys; multi-store journeys; different starting locations; landmark-based start interpretation; multi-floor routes; facility detours; skipped or changed destinations; pause and resume; incorrect or ambiguous starts; unreachable destinations.

**E. Test and demonstration data:** discovery and catalogue matching; natural-language extraction; missing or unavailable products; ambiguous product names; duplicate or similar store names; landmark interpretation; route calculation and optimisation; cross-floor navigation; invalid or disconnected graphs; edge cases and failure handling. The data should demonstrate the approved features rather than merely contain many records.

## 5. Completeness and richness

A dataset is rich when it provides enough depth, variety and interconnection to demonstrate the application. Cover all essential entities and relationships; provide meaningful variation in stores, categories, products, locations and landmarks; include representative edge cases; ensure relationships are usable by real features; avoid arbitrary or repetitive records created to inflate size; avoid datasets so large that they raise development and validation cost; explain intentionally excluded data and unsupported scenarios. Determine size from feature coverage and testing needs, not an arbitrary count (current targets are in `mall-data.md`).

## 6. Realism, authenticity and provenance

MallWisp uses curated demonstration data for a fictional mall.
- Never present invented information as verified real-world fact.
- Distinguish verified information from illustrative demo data. The reference-mall knowledge base is a layout reference, not facts about Hollow Moon Mall.
- Label demonstration prices and fictional catalogue information. Do not claim prices are live or inventory is real-time.
- Do not invent real-world store locations, floor numbers, coordinates or connections and present them as real.
- Record the source or provenance of important data (for example `source: "layout-reference"` or `source: "created-demo"`) and mark assumptions explicitly; get approval for significant assumptions.
- If verified data is unavailable, create clearly identified demonstration data.

## 7. Integrity and validation

Every generated or modified dataset is validated. Minimum checks: schema compliance; required attributes; types and allowed values; unique IDs; duplicate records; broken references; invalid relationships; missing required information; contradictory attributes; invalid floor and location references; graph connectivity; valid cross-floor connections; store-product integrity; coverage of relevant feature requirements.

Navigation datasets also need graph checks: every node and edge reference is valid; supported journeys are reachable; floor connectors link matching nodes on adjacent floors; weights are positive; no isolated stores; store and landmark entrances resolve to nodes.

Create automated validation (`npm run validate:data`) and reuse existing infrastructure rather than building duplicates. Do not consider a dataset complete just because files were generated.

- **Always run `npm run validate:data` explicitly** as part of every dataset task and report the result. The `validate-dataset-on-change` hook is a safety net for manual saves; it may not fire for files Kiro writes itself.
- Intentionally broken fixtures live in `data/fixtures/invalid/` and are excluded from the default run; tests that expect failures load them directly.
- After any layout change, re-run the graph generator before validating (see `mall-data.md` section 6B).

## 8. AI and data integrity boundaries

Follow `ai-and-data-integrity.md`. AI must not invent stores, products, prices, floors, coordinates, landmarks or edges; AI outputs are validated against datasets; references must resolve; routes use validated data and deterministic logic; unknown or ambiguous information is clarified, not guessed; demo data is never presented as live mall inventory.

## 9. Generation workflow and approval gates

For a substantial dataset follow all stages:
1. **Requirements analysis:** study approved requirements, specs and journeys.
2. **Data inventory:** present entities, attributes, relationships, dependencies.
3. **Data model proposal:** schemas, IDs, references, constraints, structure.
4. **Coverage proposal:** how it supports features and journeys; missing information, assumptions, edge cases.
5. **Owner approval** before generating.
6. **Generation:** produce approved datasets in manageable, logically ordered parts with consistent IDs and references.
7. **Validation:** run integrity, completeness, consistency and feature-coverage checks.
8. **Validation report:** datasets and record counts created or modified; entities and relationships covered; features and journeys supported; checks performed; errors or unresolved issues; limitations and assumptions.

Never claim successful validation unless the checks ran. For small, well-understood changes use a proportionate workflow without repeating the whole approval process, but still preserve integrity and run relevant validation.

## 10. Organisation and maintenance

- Organise by domain and purpose; separate seed or demo data, schemas and test fixtures.
- Keep large datasets out of application source files.
- Document schemas and key relationships in `docs/data/` when it exists.
- Use consistent naming and ID conventions.
- Preserve existing valid records when updating; avoid silently deleting records or changing referenced IDs; provide an approved migration when IDs must change.
- Update affected datasets, validation scripts and documentation when requirements change.
- Document significant model changes in `docs/decisions/`.

## 11. Relationship with other steering

This file owns dataset rules. `product.md` defines needs, `ai-and-data-integrity.md` defines trust boundaries, `engineering-standards.md` and `engineering-practices.md` define quality and testing, `development-workflow.md` and `sprint-and-spec-guide.md` govern implementation, `project-planning.md` ensures dataset work and dependencies are on the roadmap, `documentation-governance.md` governs documentation. Do not duplicate their rules.

## 12. Important instructions

Understand the whole product before designing substantial datasets. Prioritise completeness, correctness and meaningful relationships over record count. Never sacrifice integrity to make the demo look impressive. Keep demo data distinguishable from verified data. Reuse schemas, IDs and validation. Ask before significant model changes or before generating large datasets on unresolved assumptions. Keep the process proportionate.

## Related files and references

| File | Why it is referenced |
|---|---|
| `product.md` | Information the app needs |
| `mall-data.md` | Hollow Moon Mall blueprint |
| `ai-and-data-integrity.md` | Trust boundaries |
| `engineering-standards.md`, `engineering-practices.md` | Testing and validation practice |
| `development-workflow.md`, `sprint-and-spec-guide.md` | Approval flow and specs |
| `project-planning.md` | Dataset tasks in the roadmap |
| `documentation-governance.md` | Data documentation |
| `raw_references/locked_decisions/07-mall-data-blueprint.md` | Locked blueprint source |
