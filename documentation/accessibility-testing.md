# GC Forms accessibility testing plan

Use this guide when changing how people build or complete a form. The table shows what we check. It’s not an audit or proof that GC Forms meets WCAG.

## What each kind of test checks

- **Component tests:** Check individual controls for things like accessible names and whether help and error text are linked to the right field. Test keyboard and focus behaviour where the test setup allows it. For example, the [radio tests](../components/clientComponents/forms/Radio/Radio.test.tsx) check the group name and how help text is linked to the options.
- **End-to-end tests:** Check how the pieces work together, such as where focus moves after navigation or a failed submission. Run axe when the page shows something meaningfully different, like an error summary or a review page—not in every Playwright test. The [Playwright accessibility suite](../tests/e2e/accessibility.spec.ts) scans selected pages in the [PR workflow](../.github/workflows/playwright.yml). Other Playwright tests check specific behaviours without running axe.
- **Manual testing:** Check things automation can’t reliably tell us: Do announcements make sense? Can you see where focus is? Can you recover from an error without guessing? Write down what worked and what was hard to use.

## What we test on common form journeys

The table links to existing automated tests, not test results. The manual checks are suggestions, not completed reviews. The published-form axe test runs in English only.

| Journey and state | What we test automatically | Manual check |
| --- | --- | --- |
| Open a published form | [Axe scan of the initial fixture page](../tests/e2e/accessibility.spec.ts). | Find the form title and instructions. Check that the first question has a clear label. |
| Submit with required answers missing | [Required-field errors and successful submission](../tests/e2e/forms/required-attributes.spec.ts). [Focus after validation](../tests/e2e/navigation-focus.spec.ts). [Axe scan after the error summary and a field error appear](../tests/e2e/accessibility.spec.ts). | Find the error, correct the field, and continue without a mouse. Check that the screen reader gives you enough information to do this without guessing. |
| Navigate a branching form and review answers | [Conditional fields, back navigation, and an axe scan on the review page](../tests/e2e/forms/show-hide-groups.spec.ts). [Focus after navigation and review edits](../tests/e2e/navigation-focus.spec.ts). | Follow a branch and change an earlier answer. After each step, check where focus lands. On the review page, make sure hidden questions are still absent. |
| Edit a question with help text or feedback | [Browser assertions for accessible descriptions as feedback changes](../tests/browser/form-builder/InputFeedback.browser.test.tsx). These are targeted checks, not axe scans. | Find the feedback with a screen reader and tell what needs to change without losing track of the field being edited. |

### Keeping the map current

When a PR changes a mapped interaction or its test coverage, update that row and link any relevant resources, especially the related spec file. For spec files, if the flow is generic use the existing accessibility.spec.ts, otherwise create a new spec and mention it in the map. Routine refactors do not need an update. Add a row when a new state introduces a distinct accessibility risk or a regression exposes a gap, not for every route or test. Distinguish **not checked**, **not applicable**, and **not yet verified**. Record language coverage where translated text, announcements, or layout change the risk.

## Manual test guide

1. **Pick a task to try.** Use a test form with sample data. Try the task with just the keyboard, then repeat it with a screen reader. On desktop, start with NVDA and Firefox on Windows or VoiceOver and Safari on macOS. These are starting points, not a full list of supported setups. Test in both English and French when wording, announcements, or layout can change the outcome.
2. **Check the outcome, not an exact announcement.** Use Tab and Shift+Tab to check order and visible focus, and operate controls with their expected keys. Verify that focus does not get trapped, that labels and relevant help or errors are available, and that page transitions are understandable. For changed layouts, also check that content and controls remain usable in at least 200% browser zoom.
3. **Record findings in the PR or a linked issue.** Include the  journey and state, OS/browser, and assistive technology versions (if known), expected and actual outcome, and steps to reproduce any barrier. Record what you did not test. Link findings from the map when they change what future reviewers should verify.
