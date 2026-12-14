# CubeCraft documentation

CubeCraft combines cube lessons, technique demonstrations, accessible state entry and
solution comparisons. These guides describe the current implementation for people using,
extending, reviewing or distributing the application.

[Project README](../README.md)

## Choose a reading path

| You want to… | Start with… | Continue to… |
| --- | --- | --- |
| Install/run and learn the basics | [Getting started](getting-started.md) | [User guide](user-guide.md) |
| Enter a cube, scan faces or compare solutions | [User guide](user-guide.md#cube-solver) | [Notation and algorithms](notation-and-algorithms.md) |
| Understand or contribute code | [Developer guide](developer-guide.md) | [Architecture](architecture.md) |
| Add tutorials, techniques or translations | [Content authoring](content-authoring.md) | [Documentation maintenance](documentation-maintenance.md) |
| Investigate cube/search/rendering behaviour | [Cube engine](cube-engine.md) | [Solver and rendering](solver-and-rendering.md) |
| Build, package or publish | [Build and deployment](build-and-deployment.md) | [Build configuration](build-configuration.md) |
| Check terms, defaults, licences or constraints | [Reference](reference.md) | The linked source-specific guides |

## Guide index

- **[Getting started](getting-started.md):** purpose, features, requirements, installation,
  development/preview startup, first steps and basic troubleshooting.
- **[User guide](user-guide.md):** dashboard, all learning modules, technique cases, manual
  and camera input, target masks, comparisons/playback, settings, About and FAQs.
- **[Developer guide](developer-guide.md):** Git/GitHub, Node/npm, React/Vite/TypeScript/
  Three.js fundamentals, setup, structure, routing, state, tests and debugging.
- **[Content authoring](content-authoring.md):** source/translation contracts, worked lesson
  example, verified algorithms, generated variants, languages and appearance extension points.
- **[Architecture](architecture.md):** real components, data boundaries, camera/i18n/storage
  flows, deployment, privacy/security, performance and clearly labelled future seams.
- **[Cube engine](cube-engine.md):** facelet coordinates, permutations, physical legality,
  centre normalisation and complete/partial target completion.
- **[Solver and rendering](solver-and-rendering.md):** five methods, search guarantees,
  workers, cancellation, 3D rendering, playback and sequence/state diagrams.
- **[Notation and algorithms](notation-and-algorithms.md):** accepted notation and the nine
  stored technique sequences, distinguished from solver-generated moves.
- **[Build and deployment](build-and-deployment.md):** local web/native builds, seven
  workflows, Pages, all platform packages, releases, signing and troubleshooting.
- **[Build configuration](build-configuration.md):** commands/environment, native
  settings/permissions, workflow inputs, secret names, versions and output filenames.
- **[Reference](reference.md):** glossary, configuration/defaults/limits, language codes,
  dependency credits, licences, acknowledgements and known limitations.
- **[Documentation maintenance](documentation-maintenance.md):** which pages change with
  implementation, truthful diagrams/examples, review expectations and verification boundaries.

## How to interpret these documents

The structure is deliberately flat and linked: a topic can be useful to both an ordinary
user and a developer without being buried in separate artificial audience trees.
Text diagrams, worked examples and Mermaid diagrams describe real source behaviour.
No screenshots of an imagined interface are included.

The application supports ten interface languages; these Markdown guides are currently English.
The existing root README's still-valid setup, platform, release, icon, privacy and limitation
information has been incorporated into the relevant pages.

### Current status and verification

- The original repository is `https://github.com/s-ccy/cubecraft`.
- No project licence is specified; dependency licences do not license CubeCraft itself.
- Native projects/workflows are configured, not proof of verified installers/APKs,
  notarisation, permissions or hardware compatibility.
- No service-worker/offline PWA, updater, cloud sync or persisted lesson completion is implemented.
- Documentation must change alongside implementation; use the
  [maintenance checklist](documentation-maintenance.md) in the same review.

Source references and test descriptions are evidence paths, not claims that this
documentation task executed every test or native build.
