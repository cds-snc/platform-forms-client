# GC Forms accessibility testing plan

Use this guide when changing how people build or complete a form. The coverage map describes selected regression checks, not an audit or a WCAG conformance claim.

## What each test layer owns

- **Component tests:** Assert accessibility behaviour relevant to WCAG close to the source. Check the accessible name, the association of help and error text, and keyboard or focus behaviour where the test environment can verify it. For example, the [radio tests](../components/clientComponents/forms/Radio/Radio.test.tsx) check the group name and how help text is associated with the options.
- **End-to-end tests:** Verify what happens when components are assembled into a journey, such as where focus moves after navigation or a failed submission. Run axe at distinct, meaningful UI states rather than in every Playwright test. The [Playwright accessibility suite](../tests/e2e/accessibility.spec.ts) scans selected rendered pages in the [PR workflow](../.github/workflows/playwright.yml); other Playwright tests make targeted assertions without running axe.
- **Manual testing:** Verify outcomes that automation cannot reliably establish, including whether announcements make sense, whether focus remains visible, and whether someone can recover from an error without guessing. Record observable pass conditions as well as usability findings.

## Pilot journey coverage map

Automated evidence below describes existing tests, not execution results. Manual checks are proposed scenarios, not records of completed reviews. The published-form axe fixture is scanned in English; do not infer equivalent French coverage from that scan.

| Journey and state | Existing automated evidence | Manual check |
| --- | --- | --- |
| Open a published form | [Axe scan of the initial fixture page](../tests/e2e/accessibility.spec.ts). | The form title and instructions are easy to find, and the first question has an understandable label. |
| Submit with required answers missing | [Required-field errors and successful submission](../tests/e2e/forms/required-attributes.spec.ts); [focus after validation](../tests/e2e/navigation-focus.spec.ts). **Axe gap:** the test named “Check error state accessibility” does not trigger validation before scanning. | Locate the error, identify and correct the affected field, then continue without a mouse. The screen reader provides enough context to recover. |
| Navigate a branching form and review answers | [Conditional fields, back navigation, and hidden fields on review](../tests/e2e/forms/show-hide-groups.spec.ts). [Focus after navigation and review edits](../tests/e2e/navigation-focus.spec.ts). No dedicated axe checkpoint for these states in the accessibility suite. | Follow a branch, change an earlier answer, and review the result. Focus makes each transition clear and hidden questions are not encountered. |
| Edit a question with help text or feedback | [Browser assertions for accessible descriptions as feedback changes](../tests/browser/form-builder/InputFeedback.browser.test.tsx). These are targeted checks, not axe scans. | Find the feedback with a screen reader and tell what needs to change without losing track of the field being edited. |

### Keeping the map current

When a PR changes a mapped interaction or its test coverage, update that row and link any relevant resources. Routine refactors do not need an update. Add a row when a new state introduces a distinct accessibility risk or a regression exposes a gap, not for every route or test. Distinguish **not checked**, **not applicable**, and **not yet verified**. Record language coverage where translated text, announcements, or layout change the risk.

Follow-ups: make the existing validation scan reach the error state, then use the map to pick additional meaningful axe checkpoints. These are proposed test changes, not completed work.

## Manual test guide

1. **Set up a representative journey.** Use a test form with sample data. Start with keyboard-only testing, then repeat with a screen reader. Suggested desktop starting combinations are NVDA with Firefox on Windows or VoiceOver with Safari on macOS; these are not a support matrix. Test in both English and French when wording, announcements, or layout can change the outcome.
2. **Check the outcome, not an exact announcement.** Use Tab and Shift+Tab to check order and visible focus, and operate controls with their expected keys. Verify that focus does not get trapped, that labels and relevant help or errors are available, and that page transitions are understandable. For changed layouts, also check that content and controls remain usable in at least 200% browser zoom.
3. **Record findings in the PR or a linked issue.** Include the build or commit, journey and state, language, OS/browser/assistive technology versions, expected and actual outcome, and steps to reproduce any barrier. Record what you did not test. Link findings from the map when they change what future reviewers should verify.
