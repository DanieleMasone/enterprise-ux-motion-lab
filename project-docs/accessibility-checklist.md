# Accessibility Checklist

Use this checklist when changing interaction behavior, layout density, motion, or UI primitives in Enterprise UX Motion Lab.

## Keyboard Navigation

- `Ctrl+K` and `Cmd+K` open the command palette from the dashboard.
- Escape, the visible Close button, and a backdrop click dismiss the palette.
- Tab order reaches theme, density, data-state controls, filters, severity toggles, table detail actions, and command actions.
- The palette opens with focus in search. Tab and Shift+Tab loop inside it while the dashboard is inert.
- Dismissal restores the prior control. If a command removes that control, focus returns to the launcher.
- Commands that intentionally move focus keep it on their workflow target, such as the risk search field.
- Mouse and keyboard execution paths remain equivalent for command actions.
- The dashboard and authored guides offer a first-tab-stop skip link that focuses the main content.

## Semantics And Focus

- Native `button`, `input`, and `select` elements are preferred over custom controls.
- Related control clusters expose group semantics when a visible label is not enough.
- Project-resource navigation identifies the current dashboard or guide with `aria-current`.
- Segmented controls expose selected state with `aria-pressed`.
- Table disclosures identify the risk in their accessible names, reference expanded panels, and hide exiting content from assistive technology.
- Quantitative indicators such as confidence use semantic roles such as `meter`.
- Measure focus outlines, form boundaries, and selected states against adjacent surfaces in both themes. Check that the selected underline is visible in forced colors.
- Primary controls and guide skip links retain readable text contrast on the accent background in both themes.
- Medium-severity filters and status badges retain readable text contrast on their tinted backgrounds in both themes.
- Degraded banner text retains readable contrast on its warning background in both themes.

## State Communication

- Check that the persistent queue status announces changed result counts, loading, and degraded telemetry.
- Clear filters from both recovery controls and verify that focus lands in the risk search field.
- Dark mode and density changes preserve the same information architecture.

## Motion

- Components use `src/motion/motion.tokens.ts` and `src/motion/transitions.ts` for motion values.
- Reduced-motion preference collapses movement while preserving state changes.
- Motion explains disclosure, feedback, loading, or orientation changes.
- Decorative looping or long-running animations are not used.

## Responsive Enterprise Layout

- Dense tables keep horizontal scrolling inside the table shell instead of collapsing into unreadable cards.
- Open details from the rightmost column on mobile and check that narrative content stays in the visible table shell.
- Filters, KPI cards, detail panels, and dialogs do not create page-level horizontal overflow at mobile widths.
- Check 24px targets or the WCAG spacing exception at 320px and confirm keyboard access to the named table scroll regions.
- Check 400% browser zoom, 200% text resizing, and WCAG text-spacing overrides across the dashboard and both guides.
- Command palette stays within the viewport on desktop and mobile.
- Tab to the final command in a short landscape viewport and verify that it scrolls into view while the dashboard stays still.
- User and Engineering Guide navigation remains readable without page-level overflow.
- The Engineering Guide source tree is keyboard-scrollable at narrow widths.

## Verification

- Run `npm run test` after behavior changes.
- Run `npm run test:e2e` after command palette, responsive layout, theme, density, or filter changes.
- Run `npm run test:e2e -- e2e/accessibility.spec.ts` for the focused axe scans of dashboard and guide states.
- Review keyboard navigation, screen reader announcements, focus visibility, and reduced motion manually when those behaviors change.
- Inspect generated TypeDoc and coverage separately from the authored pages.
- Run `npm run test:coverage` before publishing changes that affect shared behavior.
