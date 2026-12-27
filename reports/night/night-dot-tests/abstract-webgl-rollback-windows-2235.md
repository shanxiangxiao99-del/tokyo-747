# Native Windows abstract WebGL2 rollback fixture

Date: Dec 26, 2026, evening Pacific. No application or game code was loaded. Standalone browser page, canvas 16×16 and two 2×2 colored offscreen textures, two initial read/draw bindings, five exits (normal and four injected exceptions), two variants. Source logic from fixed abstract fixture 68cafc08634c505501b4abb319393250937aadca; adapted to a standalone HTML page for installed Chrome rather than Playwright. First launch did not capture output and is not counted. Second launch used a separate temporary profile, headless, --dump-dom and redirected stdout, waited for browser to exit; native renderer reported ANGLE NVIDIA GeForce RTX 4080 Direct3D11 and HeadlessChrome/159.0.0.0. No game, asset, network, or existing browser profile accessed. Shared GPU load 27–37% before, 36% after, 7368 MiB reported before/after; this is not an isolated performance run or a measured memory saving. No performance conclusions.

## Actual results

- Guarded 10/10, reset-null baseline 0/10; 20 native WebGL2 cases.
- All 10 guarded cases preserved all seven observed state fields and original pixels, original resources live, both temporary object liveness checks false, one release call and original exception identity (or no error for normal case). GL error 0 in every guarded case.
- Six baseline cases have at least one observed live temporary object after failure, before test cleanup. Newly created and never-bound names may report false for isFramebuffer/isTexture; those observations do not prove freeing GPU memory.
- Test cleanup ran after each case. Verified zero isolated Chrome processes and removed only the temporary D: test directory; post-check directory absent. No other process closed. Existing local listener SHA256 84CBCE6B69FBBA8CC310162E12D20EDCB437FCA3D990A95C787BD5112AAABE97, unchanged from previous observation.

## Fixed evidence

- [Native unmodified JSON](https://github.com/shanxiangxiao99-del/tokyo-747/blob/b054094cb08845c3041fb4ba85694d517ad31e73/reports/night/night-dot-tests/abstract-webgl-rollback-windows-2235.json) blob 8ccc02802e572bd3e2fceab90f0d6cb542e98aa3.
- [Standalone HTML](https://github.com/shanxiangxiao99-del/tokyo-747/blob/4226318f9fc87bef77b72f037f11d357781e0ab6/reports/night/night-dot-tests/abstract-webgl-rollback-windows-2235.html) blob 1c859d76f3ab9d4bbd937913478aa46eed2a4728. Open this independent page in a browser or run Chrome in an isolated test profile, using `--headless --dump-dom` and capturing stdout. No dependency installation necessary.

The earlier JS model result is confirmed at an abstract native WebGL state/pixel level; this does not validate actual production integration, graphics quality, real GPU memory reclamation, FPS, or any game patch. None checked. No main changes or production deployment.
