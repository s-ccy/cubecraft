# Keeping documentation current

[Documentation home](README.md) · [Developer guide](developer-guide.md)

Documentation is part of a behaviour change, not a separate later task. Update the affected
instructions, examples, diagrams and limitations in the **same** change as implementation.
There is currently no configured Markdown/Mermaid CI check; maintainers must review them.

## Change-to-documentation map

| When changing… | Update… | Verify against… |
| --- | --- | --- |
| Features, project identity, licence or publication status | Root README, getting started, user guide, reference | Routes, About, package metadata and actual repository/release availability. |
| Lesson IDs/modules/ordering or demos | User guide, content authoring, reference counts | Learn registry, every locale, course expectations and actual case assumptions. |
| Techniques/algorithms/variants | User guide, notation/algorithms, content authoring | Established reference, piece effects, parser and variant tests. |
| Solvers, targets or counting | User guide, cube engine, solver/rendering, architecture, reference | Validation, matching, optimal guarantees, metric and worker tests. |
| Playback, geometry or textures | User guide, solver/rendering, architecture | Lifecycle, state transitions, timing and renderer behaviour. |
| Camera capture/recognition/permissions | User guide, developer guide, architecture, reference, native guides if relevant | Sampling math, centre calibration, review/cleanup and hardware permission tests. |
| Settings, storage or appearance modes | User guide, developer guide, content authoring, architecture, reference | Defaults/schema, both painter/3D paths, migrations and storage limits. |
| Languages/direction | User guide, content authoring, architecture, reference | Locale registry, key/token tests, Arabic and physical LTR controls. |
| Commands, dependencies or compiler/lint config | Getting started, developer guide, reference, build guides | Manifest/lockfile, config and command side effects. |
| Workflows, native metadata or signing | Build/deployment and build configuration, architecture, reference | Frozen refs, environment/secret names, filenames, validators and real native outputs. |

Avoid duplicating volatile details unnecessarily. Exact algorithm sequences belong in the
algorithm reference; exact signing inputs and release filenames belong in build configuration.
Link to those references from overview pages.

## Review checklist

1. Describe actual implemented controls, defaults and failure paths.
2. Separate source configuration, automated unit checks and real-device verification.
3. Mark planned/future capabilities as such; remove obsolete limitations only with evidence.
4. Explain a command before its code block, including options, outputs and side effects.
5. Use relative links to documents/source files and verify targets/fragments after renames.
6. Keep Mermaid nodes/edges consistent with current call/data flows, not desired designs.
7. Prefer useful diagrams/examples to decorative or fabricated screenshots.
8. Check language lists, module/technique counts, version snapshots and current metadata.
9. Preserve licence/credit accuracy and keep secret values out of all documentation.
10. For a behaviour change, run focused existing tests plus appropriate build/UI checks.

Documentation-only changes do not require rerunning expensive solver suites unless they
modify executable examples/tooling. They do need link, fence and diagram checks.
The current docs use text and Mermaid diagrams; there is no maintained screenshot pipeline.
If adding screenshots later, capture the actual application and update them when controls change.

## Maintaining diagrams

GitHub renders fenced `mermaid` diagrams. Preview them with a compatible renderer; Mermaid
syntax and availability can differ in editors. Keep labels simple and quote labels containing
punctuation. Avoid representing separate workers as a shared cancellable singleton, changing
camera review into automatic validation, or drawing server storage that does not exist.

Use the sequence diagram for actual interactions, the state diagram for playback lifetime,
and flowcharts for components/builds. A rendered diagram is not proof its model is correct:
compare it to the responsible source and tests.
