# GC Accessibility Guidance for AI

Instructions for AI agents planning, implementing, or reviewing changes that could affect how people use a Government of Canada web service. Skip unrelated accessibility checks when a change has no user-facing impact.

## Confirm the requirements

Read the project's accessibility profile. Look for its scope, applicable GC instruments and editions, WCAG version and level, and testing guidance. Keep mandatory requirements, project targets, and recommendations distinct. For example, WCAG 2.1 AA is a specific web conformance target, not a substitute for checking which GC requirements and editions apply.

Use the [W3C WCAG standards overview](https://www.w3.org/WAI/standards-guidelines/wcag/) to find the criteria for the specified version and the [GC Digital Accessibility Toolkit](https://a11y.canada.ca/en/) to locate relevant GC resources. If the project profile is missing or unclear, flag what needs confirmation. You can still identify barriers and recommend improvements without calling them confirmed requirements.

## Check the user journey

Start with the task the user needs to complete, including changed states such as loading, errors, and recovery. Prefer native HTML and established project patterns; add ARIA only when needed to convey information native semantics do not provide. Keep visual and programmatic names consistent, and do not rely on colour, hover, or position alone to convey essential information.

Before proposing a fix, inspect the affected component, its existing tests, and a comparable interaction in the project when available. Preserve existing keyboard and focus behaviour that already supports the task.

| If the change affects… | Check that users can… |
| --- | --- |
| Forms and validation | Identify fields, instructions, and errors; correct a problem and continue without guessing. |
| Dialogs, navigation, and dynamic content | Operate controls by keyboard, track focus as the interface changes, and get relevant updates without unnecessary interruptions. |
| Layout and visual cues | Read and operate the interface with the applicable contrast, text resize, and reflow requirements, without losing information or functionality. |
| English and French content | Complete the same task in both languages when translated labels, instructions, announcements, or layout could affect the outcome. |

## Report what you can verify

- Follow the project's testing guidance and use the checks available to you. Distinguish what you inferred from code, what a test demonstrated, and what was observed in a running service. Report only checks that were actually run.
- For a finding, name the affected journey and state, the user impact, and the applicable success criterion if confirmed. Point to the relevant file or UI state and recommend the smallest change that addresses the barrier. If the cause is uncertain, say what to verify next instead of prescribing a speculative fix. Include the check and result, with language, browser, or assistive technology when relevant.
- Distinguish **not applicable** from **not verified**. If a check needs human verification, hand off the journey, state, and expected outcome, and point to the project's testing guidance for the procedure. Do not claim assistive technology behaviour from code alone or service-wide conformance from a scan.
