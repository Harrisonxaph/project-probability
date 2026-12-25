# Local checks
Run npm ci, npx playwright install chromium webkit, then npm test. Set WEBKIT=1 for both engines. Linux uses /usr/bin/chromium when available. WEBKIT_PATH optionally selects a compatible launcher. Browser system libraries are required. Keep port 8051 free. The suite refreshes docs screenshots.

- Python replays 2048 seeded programs and verifies stdout, types, both boundaries and fixture equality. No frequency-equality test.
- Node checks invalid counts, undefined ratios, empty lists, evidence caps, format validation and trace length.
- Playwright checks overflow at 375, 390, 430, 768, 820, 1024, 1440 and landscape 844×390. Exercise keyboard flip, reduced motion, fixed replay, stepping, variable types, reset, die, custom draw, lessons, Python diagnostics, coding, cache, persistence and JSON restore.
- Inspect docs images for wrapping and hierarchy. On physical hardware additionally test screen readers, focus return, rotation, keyboard overlap, cold startup and storage eviction. These remain manual release checks.

Test locally. No mandatory hosted workflow. Never claim viewport emulation establishes physical-device compatibility.
