# GC Accessibility Guidance for AI

Use these instructions when planning, implementing, or reviewing a change that could affect how people complete a task or access its output in a Government of Canada web service. That includes changes outside the UI, such as server-side validation that changes the errors people receive or code that generates a PDF. Skip unrelated accessibility checks when there is no user-facing impact.

## Confirm the requirements

Read the project's accessibility profile. Look for its scope, applicable GC instruments and editions, WCAG version and level, and testing guidance. Keep mandatory requirements, project targets, and recommendations distinct. For example, WCAG 2.1 AA is a specific web conformance target, not a substitute for checking which GC requirements and editions apply.

Use [W3C](https://www.w3.org/WAI/standards-guidelines/wcag/) for the WCAG criteria and the [GC Digital Accessibility Toolkit](https://a11y.canada.ca/en/) to locate relevant GC resources. If the profile identifies CAN/ASC–EN 301 549, use the edition it specifies and check which clauses apply to the change. The link to [CAN/ASC–EN 301 549:2024](https://accessible.canada.ca/standards-and-technical-guides/standards-and-technical-guides-database/can-asc-en-301-5492024-accessibility-requirements-ict-products-and-services-en-301-5492021-idt) is for that edition, not a default. Cite the technical criterion or clause separately from the policy or regulation that makes it applicable.

If the profile is missing or unclear about scope, edition, or timing, flag what needs confirmation. You can still identify barriers and recommend improvements without calling them confirmed requirements.

### Look beyond the web page when relevant

These are examples, not a checklist for every change. The clause numbers below refer to CAN/ASC–EN 301 549:2024.

- **Video:** If the change affects a player for video with synchronized audio, check whether users can turn on available closed captions ([clause 7.1.1](https://accessible.canada.ca/standards-and-technical-guides/standards-and-technical-guides-database/can-asc-en-301-5492024-accessibility-requirements-ict-products-and-services-en-301-5492021-idt/7-ict-video-capabilities)). Check separately whether the video itself has captions where required ([clause 9.1.2.2](https://accessible.canada.ca/standards-and-technical-guides/standards-and-technical-guides-database/can-asc-en-301-5492024-accessibility-requirements-ict-products-and-services-en-301-5492021-idt/9-web)).
- **Downloadable documents:** If the change adds or updates a PDF, check the exported document separately from its download page. For example, check whether its reading order preserves meaning ([clause 10.1.3.2](https://accessible.canada.ca/standards-and-technical-guides/standards-and-technical-guides-database/can-asc-en-301-5492024-accessibility-requirements-ict-products-and-services-en-301-5492021-idt/10-non-web-documents)). An accessible link does not establish that the PDF is accessible.
- **Accessibility statements:** If a layout change moves or removes a statement link, check whether the statement can still be reached from a prominent location on the pages it covers, where required. This is a regulatory obligation, not a WCAG criterion (see §19.6 of the [Accessible Canada Regulations amendments](https://gazette.gc.ca/rp-pr/p2/2025/2025-12-17/html/sor-dors255-eng.html)).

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

- **Put the evidence next to the claim.** Say whether it comes from code you read, a test you inspected or ran, or behaviour you observed. Describe what an unrun test checks without implying it passed.
- Follow the project's testing guidance and use the checks available to you.
- For a finding, name the affected journey and state and describe the user impact. Cite the applicable WCAG criterion, ICT clause, or regulatory provision only when confirmed. If applicability is uncertain, report the barrier and flag what needs confirmation. Point to the relevant file or UI state and recommend the smallest change that addresses the barrier. If the cause is uncertain, say what to verify next instead of prescribing a speculative fix. Include the check and result, with language, browser, or assistive technology when relevant.
- Distinguish **not applicable** from **not verified**. If a check needs human verification, hand off the journey, state, and expected outcome, and point to the project's testing guidance for the procedure. Do not claim assistive technology behaviour from code alone or service-wide conformance from a scan.
