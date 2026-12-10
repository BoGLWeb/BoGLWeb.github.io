using Microsoft.Playwright;
using NUnit.Framework;

namespace BoGLWeb.PlaywrightTests {
    [TestFixture]
    [Explicit("Requires local BoGLWeb server running on http://localhost:5006")]
    public class VisualStepScreenshotTests {
        private static readonly string BaseUrl = Environment.GetEnvironmentVariable("BOGL_BASE_URL") ?? "http://localhost:5006";
        private static readonly string OutDir = Environment.GetEnvironmentVariable("BOGL_SCREENSHOT_DIR") ?? Path.Combine(
            @"C:\Users\p_a_d\.gemini\antigravity\brain\4bd9b643-5569-4d49-aed5-c0427c84748a",
            "verification_screenshots");

        private static string FindExamplesDir() {
            string[] candidates = {
                Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", "..", "..", "..", "wwwroot", "examples"),
                Path.Combine(Directory.GetCurrentDirectory(), "BoGLWeb", "wwwroot", "examples"),
                Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "examples")
            };
            foreach (string c in candidates) {
                string full = Path.GetFullPath(c);
                if (Directory.Exists(full)) return full;
            }
            throw new DirectoryNotFoundException("Could not find wwwroot/examples");
        }

        [Test]
        public async Task CaptureStepByStepEquationsWithBondGraphs() {
            Directory.CreateDirectory(OutDir);
            string examplesDir = FindExamplesDir();

            using var playwright = await Playwright.CreateAsync();
            await using var browser = await playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions {
                ExecutablePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                Headless = true
            });

            var context = await browser.NewContextAsync(new BrowserNewContextOptions {
                ViewportSize = new ViewportSize { Width = 1440, Height = 900 }
            });
            var page = await context.NewPageAsync();
            List<string> consoleMessages = new();
            page.Console += (_, msg) => {
                consoleMessages.Add($"[{msg.Type}] {msg.Text}");
            };
            page.PageError += (_, err) => {
                consoleMessages.Add($"[PageError] {err}");
            };

            await page.GotoAsync(BaseUrl, new PageGotoOptions { WaitUntil = WaitUntilState.NetworkIdle });

            // Wait for rules to load and #generateButton to become enabled
            var generateBtn = page.Locator("#generateButton");
            await generateBtn.WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 60000 });
            await page.WaitForFunctionAsync("() => !document.getElementById('generateButton')?.disabled", null,
                new PageWaitForFunctionOptions { Timeout = 90000 });

            // Widen the left panel via the .resizer drag handle so steps are comfortably readable
            var resizer = page.Locator(".resizer");
            var box = await resizer.BoundingBoxAsync();
            if (box != null) {
                await page.Mouse.MoveAsync(box.X + box.Width / 2, box.Y + box.Height / 2);
                await page.Mouse.DownAsync();
                await page.Mouse.MoveAsync(box.X + 180, box.Y + box.Height / 2, new MouseMoveOptions { Steps = 10 });
                await page.Mouse.UpAsync();
            }

            // 1. Rack and Pinion (Derivative Causality + TF + Se)
            await LoadGenerateAndOpenEquationsAsync(page, Path.Combine(examplesDir, "rack_pinion.bogl"));
            await SelectEquationAsync(page, "Equation for h10'");
            await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(OutDir, "rack_pinion_L10.png") });

            await SelectEquationAsync(page, "Equation for x0'");
            await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(OutDir, "rack_pinion_x5.png") });

            // 2. Spring & Damper with Force (Derivative Causality on C with source derivative F5')
            await LoadGenerateAndOpenEquationsAsync(page, Path.Combine(examplesDir, "spring_&_damper.bogl"));
            await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(OutDir, "spring_damper_x4.png") });

            // 3. LRC Circuit (No Derivative Causality baseline)
            await LoadGenerateAndOpenEquationsAsync(page, Path.Combine(examplesDir, "lrc_circuit.bogl"));
            await SelectEquationAsync(page, "Equation for ϕ2'");
            await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(OutDir, "lrc_circuit_phi2.png") });

            // 4. Motor, Shaft and Gear Pair (GY + TF + Derivative Causality + auto-selected valid causal option)
            await LoadGenerateAndOpenEquationsAsync(page, Path.Combine(examplesDir, "motor-gear-pair.bogl"));
            await SelectEquationAsync(page, "Equation for h6'");
            await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(OutDir, "motor_gear_L6.png") });

            TestContext.WriteLine("Screenshots saved to: " + OutDir);
            if (consoleMessages.Count > 0) {
                TestContext.WriteLine("Console logs:\n" + string.Join("\n", consoleMessages));
            }
            Assert.That(consoleMessages.Where(m => m.StartsWith("[error]") || m.StartsWith("[PageError]")), Is.Empty);
            Assert.That(File.Exists(Path.Combine(OutDir, "rack_pinion_L10.png")), Is.True);
        }

        private static async Task LoadGenerateAndOpenEquationsAsync(IPage page, string boglPath) {
            // Ensure we're on the System tab
            await page.Locator(".ant-tabs-tab:has-text('System')").First.ClickAsync();
            await page.WaitForTimeoutAsync(200);

            // Open File menu once to ensure #fileUpload listener is initialized, then set file
            await page.Locator(".topMenu:has-text('File')").ClickAsync();
            await page.WaitForTimeoutAsync(200);
            await page.SetInputFilesAsync("#fileUpload", boglPath);
            await page.WaitForTimeoutAsync(400);
            // Close menu if still open by clicking canvas area
            await page.Mouse.ClickAsync(900, 450);
            await page.WaitForTimeoutAsync(200);

            // Click Generate and wait for Causal BG tab to become enabled
            await page.Locator("#generateButton").ClickAsync();
            await page.WaitForFunctionAsync(
                "() => { const el = document.querySelector('.tabsDisabled'); return !el; }",
                null,
                new PageWaitForFunctionOptions { Timeout = 60000 });

            // Switch to Causal BG tab
            await page.Locator(".ant-tabs-tab:has-text('Causal BG')").ClickAsync();
            await page.WaitForTimeoutAsync(400);

            // Click Show State Equations if currently showing State Variables
            var showEqBtn = page.Locator("#stateVarMenu button:has-text('Show State Equations')");
            if (await showEqBtn.IsVisibleAsync()) {
                await showEqBtn.ClickAsync();
            }

            // Wait for KaTeX finalEquation to render
            await page.Locator("#finalEquation .katex-mathml").WaitForAsync(new LocatorWaitForOptions {
                State = WaitForSelectorState.Visible,
                Timeout = 10000
            });
            await page.WaitForTimeoutAsync(300);
        }

        private static async Task SelectEquationAsync(IPage page, string optionLabel) {
            await page.Locator("#equationSelect").ClickAsync();
            await page.WaitForTimeoutAsync(150);
            await page.Locator($".ant-select-item-option:has-text(\"{optionLabel}\")").First.ClickAsync();
            await page.WaitForTimeoutAsync(300);
            await page.Locator("#finalEquation .katex-mathml").WaitForAsync(new LocatorWaitForOptions {
                State = WaitForSelectorState.Visible,
                Timeout = 10000
            });
            await page.EvaluateAsync("() => { const m = document.getElementById('diffeqMenu'); if (m) m.scrollTop = m.scrollHeight; }");
            await page.WaitForTimeoutAsync(150);
        }

        [Test]
        public async Task VerifyPhase4HydraulicsInLiveEdge() {
            string outDir = @"C:\Users\p_a_d\.gemini\antigravity\brain\4bd9b643-5569-4d49-aed5-c0427c84748a\phase4_examples";
            Directory.CreateDirectory(outDir);
            string examplesDir = FindExamplesDir();

            using var playwright = await Playwright.CreateAsync();
            await using var browser = await playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions {
                ExecutablePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                Headless = true
            });

            var context = await browser.NewContextAsync(new BrowserNewContextOptions {
                ViewportSize = new ViewportSize { Width = 1440, Height = 900 }
            });
            var page = await context.NewPageAsync();
            List<string> errors = new();
            page.PageError += (_, err) => { errors.Add($"[PageError] {err}"); TestContext.WriteLine($"[PageError] {err}"); };
            page.Console += (_, msg) => {
                if (msg.Type == "error") { errors.Add($"[ConsoleError] {msg.Text}"); TestContext.WriteLine($"[ConsoleError] {msg.Text}"); }
            };

            await page.GotoAsync(BaseUrl, new PageGotoOptions { WaitUntil = WaitUntilState.NetworkIdle });
            await page.WaitForFunctionAsync("() => !document.getElementById('generateButton')?.disabled", null,
                new PageWaitForFunctionOptions { Timeout = 90000 });

            // Confirm the legacy Rule Engine dropdown has been removed (V2 is the sole engine)
            Assert.That(await page.Locator("#ruleEngineSelect").CountAsync(), Is.EqualTo(0));

            // Expand Hydraulics palette and verify all 12 SVGs render
            await page.Locator("#elementMenus .ant-collapse-header:has-text('Hydraulics')").ClickAsync();
            await page.WaitForTimeoutAsync(300);
            int hydCount = await page.Locator("#hydraulics .groupDiv").CountAsync();
            int loadedImgs = await page.EvaluateAsync<int>("() => Array.from(document.querySelectorAll('#hydraulics img.elemImage')).filter(i => i.complete && i.naturalWidth > 0).length");
            TestContext.WriteLine($"[Hydraulics Palette Count]: {hydCount}, LoadedSVGs={loadedImgs}");
            Assert.That(hydCount, Is.EqualTo(12));
            Assert.That(loadedImgs, Is.EqualTo(12));
            await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(outDir, "hyd_palette.png") });

            // Widen right sidebar slightly for clear Causal BG & equation screenshots
            var resizer = page.Locator(".resizer");
            var rbox = await resizer.BoundingBoxAsync();
            if (rbox != null) {
                await page.Mouse.MoveAsync(rbox.X + rbox.Width / 2, rbox.Y + rbox.Height / 2);
                await page.Mouse.DownAsync();
                await page.Mouse.MoveAsync(rbox.X + 140, rbox.Y + rbox.Height / 2, new MouseMoveOptions { Steps = 8 });
                await page.Mouse.UpAsync();
            }

            string[] hydFiles = {
                "hyd_pump_relief_motor",
                "hyd_pipe_tank_system",
                "hyd_piston_cylinder_mass",
                "hyd_motor_pos_disp_pump",
                "hyd_jack_lift"
            };

            foreach (string name in hydFiles) {
                await page.Locator(".ant-tabs-tab-btn:text-is('System')").ClickAsync();
                await page.WaitForTimeoutAsync(150);
                await page.Locator(".topMenu:has-text('File')").ClickAsync();
                await page.WaitForTimeoutAsync(150);
                await page.SetInputFilesAsync("#fileUpload", Path.Combine(examplesDir, name + ".bogl"));
                await page.WaitForTimeoutAsync(350);
                await page.Keyboard.PressAsync("Escape");
                await page.Mouse.ClickAsync(900, 450);
                await page.WaitForTimeoutAsync(200);
                await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(outDir, $"{name}_system.png") });

                await page.Locator("#generateButton").ClickAsync();
                await page.WaitForFunctionAsync("() => !document.querySelector('.tabsDisabled')", null,
                    new PageWaitForFunctionOptions { Timeout = 60000 });

                await page.Locator(".ant-tabs-tab-btn:text-is('Simplified BG')").ClickAsync();
                await page.WaitForTimeoutAsync(250);
                await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(outDir, $"{name}_simplified.png") });

                await page.Locator(".ant-tabs-tab-btn:text-is('Causal BG')").ClickAsync();
                await page.WaitForTimeoutAsync(250);
                var showEqBtn = page.Locator("#stateVarMenu button:has-text('Show State Equations')");
                if (await showEqBtn.IsVisibleAsync()) await showEqBtn.ClickAsync();
                await page.Locator("#finalEquation .katex-mathml").WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 10000 });
                int katexErrs = await page.Locator("#diffeqMenu .katex-error").CountAsync();
                Assert.That(katexErrs, Is.EqualTo(0), $"{name} produced KaTeX rendering errors");
                string latex = (await page.Locator("#finalEquation .katex-mathml annotation").TextContentAsync()) ?? "";
                TestContext.WriteLine($"[{name} UI Eq]: {latex}");
                await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(outDir, $"{name}_causal_equations.png") });
            }

            Assert.That(errors, Is.Empty, "Browser console/page errors: " + string.Join("; ", errors));
        }

        [Test]
        public async Task VerifyRulesV2LoadedInLiveEdge() {
            using var playwright = await Playwright.CreateAsync();
            await using var browser = await playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions {
                ExecutablePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                Headless = true
            });

            var context = await browser.NewContextAsync(new BrowserNewContextOptions {
                ViewportSize = new ViewportSize { Width = 1440, Height = 900 }
            });
            var page = await context.NewPageAsync();
            List<string> errors = new();
            page.PageError += (_, err) => { errors.Add($"[PageError] {err}"); TestContext.WriteLine($"[PageError] {err}"); };
            page.Console += (_, msg) => {
                if (msg.Type == "error") { errors.Add($"[ConsoleError] {msg.Text}"); TestContext.WriteLine($"[ConsoleError] {msg.Text}"); }
            };

            await page.GotoAsync($"{BaseUrl}/rulerulesettest", new PageGotoOptions { WaitUntil = WaitUntilState.NetworkIdle });
            var countBtn = page.Locator("button:has-text('Count Rules')");
            await countBtn.WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 60000 });
            // Wait for all 15 Rules_V2 rows to finish loading in OnInitializedAsync
            await page.WaitForFunctionAsync("() => document.body.innerText.includes('Rules_V2/Clean_Extra_Labels_Ruleset')", null,
                new PageWaitForFunctionOptions { Timeout = 60000 });
            await countBtn.ClickAsync();
            await page.WaitForTimeoutAsync(200);

            string bodyText = await page.Locator("body").InnerTextAsync();
            TestContext.WriteLine(bodyText);
            Assert.That(bodyText, Does.Contain("Num Rulesets : 15"));
            Assert.That(bodyText, Does.Contain("Total Rules : 160"));
            Assert.That(bodyText, Does.Contain("Rules_V2/vel_check : 8"));
            Assert.That(bodyText, Does.Contain("Rules_V2/BondGraph_dir_ruleset : 35"));
            Assert.That(bodyText, Does.Contain("Rules_V2/BondGraph2_dir_ruleset : 35"));
            Assert.That(bodyText, Does.Contain("Rules_V2/Simplification_dir_Ruleset : 18"));
            Assert.That(errors, Is.Empty, "Browser console/page errors: " + string.Join("; ", errors));
        }

        [Test]
        public async Task VerifyUrlGenerationAndExamplesInLiveEdge() {
            using var playwright = await Playwright.CreateAsync();
            await using var browser = await playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions {
                ExecutablePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                Headless = true
            });

            var context = await browser.NewContextAsync(new BrowserNewContextOptions {
                ViewportSize = new ViewportSize { Width = 1440, Height = 900 }
            });
            var page = await context.NewPageAsync();
            List<string> errors = new();
            page.PageError += (_, err) => { errors.Add($"[PageError] {err}"); TestContext.WriteLine($"[PageError] {err}"); };
            page.Console += (_, msg) => {
                if (msg.Type == "error") { errors.Add($"[ConsoleError] {msg.Text}"); TestContext.WriteLine($"[ConsoleError] {msg.Text}"); }
            };

            await page.GotoAsync(BaseUrl, new PageGotoOptions { WaitUntil = WaitUntilState.NetworkIdle });
            await page.WaitForFunctionAsync("() => !document.getElementById('generateButton')?.disabled", null,
                new PageWaitForFunctionOptions { Timeout = 90000 });

            // 1. Verify all 23 Help -> Example Files .bogl assets are served HTTP 200 locally
            string[] allExampleFiles = {
                "basic-two-mass-system", "basic-two-mass-system1", "basic-two-mass-system2",
                "masses_on_a_spring", "moving_masses", "spring_&_damper",
                "se_opposing_force_mass", "sf_opposing_velocity_spring", "gravity_upward_mass_se",
                "moving_masses_opposing", "quarter_car_opposing_road", "half_car_opposing_road",
                "rack_pinion", "motor-gear-pair",
                "lever_seesaw_opposite_arms", "lever_numeric_advantage", "lever_three_arms_inertia",
                "lrc_circuit",
                "hyd_pump_relief_motor", "hyd_pipe_tank_system", "hyd_piston_cylinder_mass",
                "hyd_motor_pos_disp_pump", "hyd_jack_lift"
            };
            foreach (string ex in allExampleFiles) {
                int status = await page.EvaluateAsync<int>(
                    $"async (u) => (await fetch(u)).status",
                    $"examples/{Uri.EscapeDataString(ex)}.bogl");
                Assert.That(status, Is.EqualTo(200), $"Example HTTP fetch failed for {ex}.bogl");
            }

            // 2. Test loading via Help -> Example Files -> Lever Systems & Hydraulics submenus and sharing via Generate URL
            string[] uiMenuExamples = {
                "Seesaw Lever (-d1 / +d2)",
                "Piston-Cylinder & Mass-Spring-Damper",
                "Opposing Force Source (Se:-F)"
            };
            string[] expectedLatexSnippets = {
                "d_{1}",
                "A_{2}",
                "-F_{"
            };

            for (int i = 0; i < uiMenuExamples.Length; i++) {
                string menuLabel = uiMenuExamples[i];
                // Wait for menuClickingDone so main.ts submenu handlers are bound
                await page.WaitForTimeoutAsync(250);
                // Open File -> Open example via DOM click on Help menu items (which may be in AntDesign submenus)
                await page.EvaluateAsync(@"(txt) => {
                    const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                    const match = items.find(el => el.textContent && el.textContent.trim().includes(txt));
                    if (!match) throw new Error('Menu item not found: ' + txt);
                    match.click();
                }", menuLabel);
                await page.WaitForTimeoutAsync(450);

                // For Opposing Force example, also flip +x axis to left to verify VelocityFrame round-trip in URL
                if (i == 2) {
                    await page.Locator("#vfToggleX").ClickAsync();
                    await page.WaitForTimeoutAsync(150);
                }

                // Generate URL via File -> Generate URL
                await page.EvaluateAsync(@"() => {
                    const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                    const genUrl = items.find(el => el.textContent && el.textContent.trim() === 'Generate URL');
                    if (!genUrl) throw new Error('Generate URL menu item not found');
                    genUrl.click();
                }");
                var urlInput = page.Locator("#shareUrlInput");
                await urlInput.WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 10000 });
                string sharedUrl = await urlInput.InputValueAsync();
                TestContext.WriteLine($"[{menuLabel}] Shared URL len={sharedUrl.Length}: {sharedUrl.Substring(0, Math.Min(65, sharedUrl.Length))}...");
                Assert.That(sharedUrl, Does.StartWith($"{BaseUrl}/?q=v2_"));
                await page.Locator(".ant-modal-wrap:visible button:has-text('Close')").ClickAsync();
                await page.WaitForTimeoutAsync(150);

                // Open shared ?q= URL in a fresh page and verify Generate produces the exact expected equations
                var page2 = await context.NewPageAsync();
                page2.PageError += (_, err) => errors.Add($"[Page2Error:{menuLabel}] {err}");
                page2.Console += (_, msg) => {
                    if (msg.Type == "error") errors.Add($"[Console2Error:{menuLabel}] {msg.Text}");
                };
                await page2.GotoAsync(sharedUrl, new PageGotoOptions { WaitUntil = WaitUntilState.NetworkIdle });
                await page2.WaitForFunctionAsync("() => !document.getElementById('generateButton')?.disabled", null,
                    new PageWaitForFunctionOptions { Timeout = 90000 });
                await page2.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length > 0", null,
                    new PageWaitForFunctionOptions { Timeout = 15000 });

                if (i == 2) {
                    string xBtnText = (await page2.Locator("#vfToggleX").InnerTextAsync()).Trim();
                    Assert.That(xBtnText, Does.Contain("←"), "Shared URL did not restore VelocityFrame +x axis direction");
                }

                await page2.Locator("#generateButton").ClickAsync();
                await page2.WaitForFunctionAsync("() => !document.querySelector('.tabsDisabled')", null,
                    new PageWaitForFunctionOptions { Timeout = 60000 });
                await page2.Locator(".ant-tabs-tab-btn:has-text('Causal BG')").ClickAsync();
                await page2.WaitForTimeoutAsync(200);
                var showEqBtn = page2.Locator("#stateVarMenu button:has-text('Show State Equations')");
                if (await showEqBtn.IsVisibleAsync()) await showEqBtn.ClickAsync();
                await page2.Locator("#finalEquation .katex-mathml").WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 10000 });
                string latex = (await page2.Locator("#finalEquation .katex-mathml annotation").TextContentAsync()) ?? "";
                TestContext.WriteLine($"[{menuLabel}] Loaded from ?q= Eq: {latex}");
                Assert.That(latex, Does.Contain(expectedLatexSnippets[i]), $"Shared URL for {menuLabel} lost expected domain term");
                Assert.That(await page2.Locator("#diffeqMenu .katex-error").CountAsync(), Is.EqualTo(0));
                await page2.CloseAsync();
            }

            Assert.That(errors, Is.Empty, "Browser console/page errors: " + string.Join("; ", errors));
        }

        [Test]
        public async Task VerifyExampleVelocityEditBeforeExecutionSaveAndUrlInLiveEdge() {
            using var playwright = await Playwright.CreateAsync();
            await using var browser = await playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions {
                ExecutablePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                Headless = true
            });

            var context = await browser.NewContextAsync(new BrowserNewContextOptions {
                ViewportSize = new ViewportSize { Width = 1440, Height = 900 }
            });
            var page = await context.NewPageAsync();
            List<string> errors = new();
            page.PageError += (_, err) => { errors.Add($"[PageError] {err}"); TestContext.WriteLine($"[PageError] {err}"); };
            page.Console += (_, msg) => {
                if (msg.Type == "error") { errors.Add($"[ConsoleError] {msg.Text}"); TestContext.WriteLine($"[ConsoleError] {msg.Text}"); }
            };

            await page.GotoAsync(BaseUrl, new PageGotoOptions { WaitUntil = WaitUntilState.NetworkIdle });
            await page.WaitForFunctionAsync("() => !document.getElementById('generateButton')?.disabled", null,
                new PageWaitForFunctionOptions { Timeout = 90000 });

            // Hook browser downloads so we can inspect saved .bogl content without OS picker dialogs
            await page.EvaluateAsync(@"() => {
                try { Object.defineProperty(window, 'showSaveFilePicker', { value: undefined, configurable: true }); } catch {}
                window.__capturedDownloads = [];
                const origCreateObjUrl = window.URL.createObjectURL.bind(window.URL);
                const origClick = HTMLAnchorElement.prototype.click;
                window.__lastCreatedBlob = null;
                window.URL.createObjectURL = function(blob) {
                    if (blob instanceof Blob) {
                        window.__lastCreatedBlob = blob;
                    }
                    return origCreateObjUrl(blob);
                };
                HTMLAnchorElement.prototype.click = function() {
                    if (this.download && window.__lastCreatedBlob) {
                        const b = window.__lastCreatedBlob;
                        const name = this.download;
                        window.__lastCreatedBlob = null;
                        b.text().then(text => window.__capturedDownloads.push({ name, text }));
                        return;
                    }
                    return origClick.apply(this, arguments);
                };
            }");

            // 1. Load Quarter Car Model (masses have horizontal velocity 2; road velocity input has velocity 0)
            await page.WaitForTimeoutAsync(250);
            await page.EvaluateAsync(@"() => {
                const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                const match = items.find(el => el.textContent && el.textContent.trim() === 'Quarter Car Model');
                if (!match) throw new Error('Quarter Car Model menu item not found');
                match.click();
            }");
            await page.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length === 6", null,
                new PageWaitForFunctionOptions { Timeout = 15000 });

            // Verify each element has at most 1 velocity arrow in DOM (no duplicate stacked arrows across canvas)
            int maxArrowsPerElem = await page.EvaluateAsync<int>(@"() => {
                return Math.max(...Array.from(document.querySelectorAll('#systemDiagram .boglElem')).map(g => g.querySelectorAll('.velocityArrow').length));
            }");
            Assert.That(maxArrowsPerElem, Is.EqualTo(1), "Each element should render at most 1 velocityArrow text node");

            // 2. Select Mass 0, Mass 1, and Velocity Input 5 on canvas and change velocity from horizontal (2) / unset (0) to vertical up (3) via UI button
            int[] idsToUpdate = { 0, 1, 5 };
            foreach (int id in idsToUpdate) {
                await page.EvaluateAsync(@"(targetId) => {
                    const sd = window.systemDiagram;
                    const el = sd.elements.find(e => e.id === targetId);
                    if (!el) throw new Error('Missing element id ' + targetId);
                    sd.setSelection([el], []);
                    sd.updateGraph();
                    sd.updateMenus();
                }", id);
                await page.Locator("#velocities button:has-text('⮥')").WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible });
                await page.WaitForFunctionAsync("() => { const b = Array.from(document.querySelectorAll('#velocities button')).find(x => x.textContent && x.textContent.includes('⮥')); return b && !b.disabled; }", null,
                    new PageWaitForFunctionOptions { Timeout = 5000 });
                await page.Locator("#velocities button:has-text('⮥')").ClickAsync();
                await page.WaitForFunctionAsync(@"(targetId) => {
                    const el = window.systemDiagram.elements.find(e => e.id === targetId);
                    return el && el.velocity === 3;
                }", id, new PageWaitForFunctionOptions { Timeout = 5000 });
            }

            // Confirm DOM velocity badges updated to velocity_3_element (and 0 stale velocity_2_element remain)
            int vel3Arrows = await page.Locator("#systemDiagram .velocity_3_element").CountAsync();
            int staleVel2Arrows = await page.Locator("#systemDiagram .velocity_2_element").CountAsync();
            Assert.That(vel3Arrows, Is.EqualTo(3), "All 3 edited elements should render vertical upward velocity_3_element");
            Assert.That(staleVel2Arrows, Is.EqualTo(0), "Old horizontal velocity_2_element should be replaced cleanly");
            string hint = (await page.Locator("#velocitySignHint").InnerTextAsync()).Trim();
            Assert.That(hint, Does.Contain("Up (+y)"));
            string btnCls = (await page.Locator("#velocities button:has-text('⮥')").GetAttributeAsync("class")) ?? "";
            Assert.That(btnCls, Does.Contain("selectedVelocity"));

            // 3. Generate before saving to verify updated velocities drive Bond Graph direction and equations
            await page.Locator("#generateButton").ClickAsync();
            await page.WaitForFunctionAsync("() => !document.querySelector('.tabsDisabled')", null,
                new PageWaitForFunctionOptions { Timeout = 60000 });
            string dirJson = await page.EvaluateAsync<string>(@"() => JSON.stringify(window.simpBG.bonds.map(b => ({
                s: b.source.label, t: b.target.label
            })))");
            // Source of flow v4 connects into 1-junction and 1 -> C/I/0 bonds follow upward positive convention
            Assert.That(dirJson, Does.Contain("\"s\":\"Sf:v\""));

            // 4. Verify Save (.bogl) persists changed vertical VELOCITY 3 and removes old VELOCITY 2
            await page.Locator(".ant-tabs-tab-btn:has-text('System')").ClickAsync();
            await page.EvaluateAsync(@"() => {
                const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                items.find(el => el.textContent && el.textContent.trim() === 'Save').click();
            }");
            await page.WaitForFunctionAsync("() => window.__capturedDownloads.some(d => d.name.endsWith('.bogl'))", null,
                new PageWaitForFunctionOptions { Timeout = 10000 });
            string savedBogl = await page.EvaluateAsync<string>("() => window.__capturedDownloads.find(d => d.name.endsWith('.bogl')).text");
            Assert.That(savedBogl, Does.Contain("VELOCITY 3"));
            Assert.That(savedBogl, Does.Not.Contain("VELOCITY 2"));

            // 5. Verify Generate URL preserves changed vertical velocities across reload
            await page.EvaluateAsync(@"() => {
                const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                items.find(el => el.textContent && el.textContent.trim() === 'Generate URL').click();
            }");
            var urlInput = page.Locator("#shareUrlInput");
            await urlInput.WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 10000 });
            string sharedUrl = await urlInput.InputValueAsync();
            await page.Locator(".ant-modal-wrap:visible button:has-text('Close')").ClickAsync();

            var page2 = await context.NewPageAsync();
            page2.PageError += (_, err) => errors.Add($"[Page2Error] {err}");
            await page2.GotoAsync(sharedUrl, new PageGotoOptions { WaitUntil = WaitUntilState.NetworkIdle });
            await page2.WaitForFunctionAsync("() => !document.getElementById('generateButton')?.disabled", null,
                new PageWaitForFunctionOptions { Timeout = 90000 });
            await page2.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length === 6", null,
                new PageWaitForFunctionOptions { Timeout = 15000 });
            int reloadedVel3 = await page2.Locator("#systemDiagram .velocity_3_element").CountAsync();
            Assert.That(reloadedVel3, Is.EqualTo(3), "Shared URL should restore all 3 edited vertical velocities");
            await page2.CloseAsync();

            // 6. Verify connections (bonds) do not allow velocity editing and do not render edge velocity arrows
            await page.EvaluateAsync(@"() => {
                window.__capturedDownloads = [];
                const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                const match = items.find(el => el.textContent && el.textContent.trim() === 'Basic Mass, Spring System with Directions');
                if (!match) throw new Error('moving_masses menu item not found');
                match.click();
            }");
            await ConfirmClearModalIfVisibleAsync(page);
            await page.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.bonds.length > 0", null,
                new PageWaitForFunctionOptions { Timeout = 15000 });
            await page.EvaluateAsync(@"() => {
                const sd = window.systemDiagram;
                sd.setSelection([], [sd.bonds[0]]);
                sd.updateGraph();
                sd.updateMenus();
            }");
            await page.WaitForFunctionAsync("() => { const b = Array.from(document.querySelectorAll('#velocities button')).find(x => x.textContent && x.textContent.includes('⮢')); return b && b.disabled; }", null,
                new PageWaitForFunctionOptions { Timeout = 5000 });
            int edgeVelArrowCount = await page.Locator("#systemDiagram g:not(.boglElem) > g > .velocityArrow").CountAsync();
            Assert.That(edgeVelArrowCount, Is.EqualTo(0), "Connections must not display velocity arrows");

            await page.EvaluateAsync(@"() => {
                const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                items.find(el => el.textContent && el.textContent.trim() === 'Save').click();
            }");
            await page.WaitForFunctionAsync("() => window.__capturedDownloads.some(d => d.name.endsWith('.bogl'))", null,
                new PageWaitForFunctionOptions { Timeout = 10000 });
            string savedEdgeBogl = await page.EvaluateAsync<string>("() => window.__capturedDownloads.find(d => d.name.endsWith('.bogl')).text");
            Assert.That(savedEdgeBogl, Does.Contain("velocity 1"));

            // 7. Verify Causal BG bond variable subscripts on Basic Two Mass System - 2 with horizontal velocities use single subscripts (no comma e.g. F_3,2)
            await page.EvaluateAsync(@"() => {
                const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                const match = items.find(el => el.textContent && el.textContent.trim() === 'Basic Two Mass System - 2');
                if (!match) throw new Error('Basic Two Mass System - 2 menu item not found');
                match.click();
            }");
            await ConfirmClearModalIfVisibleAsync(page);
            await page.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length === 7", null,
                new PageWaitForFunctionOptions { Timeout = 15000 });
            await page.EvaluateAsync(@"() => {
                for (const el of window.systemDiagram.elements) {
                    if (el.type === 0 || el.type === 4) el.velocity = 2;
                }
                window.systemDiagram.updateGraph();
            }");
            await page.Locator("#generateButton").ClickAsync();
            await page.WaitForFunctionAsync("() => !document.querySelector('.tabsDisabled')", null,
                new PageWaitForFunctionOptions { Timeout = 60000 });
            // Verify Simplified BG and Causal BG show matching directed bond pairs (including 1->0->1 rightward)
            string simpDirectedPairs = await page.EvaluateAsync<string>(@"() => JSON.stringify(window.simpBG.bonds.filter(b => b.hasDirection).map(b => b.srcID + '->' + b.tarID).sort())");
            string causalDirectedPairs = await page.EvaluateAsync<string>(@"() => JSON.stringify(window.causalBG.bonds.filter(b => b.hasDirection).map(b => b.srcID + '->' + b.tarID).sort())");
            Assert.That(simpDirectedPairs, Is.EqualTo(causalDirectedPairs), "Simplified BG and Causal BG must display identical half-arrow directions");
            bool spineFlowsRight = await page.EvaluateAsync<bool>(@"() => {
                const bonds = window.causalBG.bonds;
                const is1 = (lbl) => typeof lbl === 'string' && lbl.startsWith('1');
                const is0 = (lbl) => typeof lbl === 'string' && lbl.startsWith('0');
                const hasRight10 = bonds.some(b => is1(b.srclbl) && is0(b.tarlbl) && b.source.x < b.target.x);
                const hasRight01 = bonds.some(b => is0(b.srclbl) && is1(b.tarlbl) && b.source.x < b.target.x);
                const hasLeft = bonds.some(b => ((is1(b.srclbl) && is0(b.tarlbl)) || (is0(b.srclbl) && is1(b.tarlbl))) && b.source.x > b.target.x);
                return hasRight10 && hasRight01 && !hasLeft;
            }");
            Assert.That(spineFlowsRight, Is.True, "Causal BG 1->0->1 backbone bonds must flow rightward along velocity arrows");

            await page.Locator(".ant-tabs-tab-btn:has-text('Causal BG')").ClickAsync();
            await page.WaitForTimeoutAsync(200);
            string[] causalSubscripts = await page.EvaluateAsync<string[]>(@"() => Array.from(document.querySelectorAll('#causalBG .bondGraphVariableSubscript')).map(t => (t.textContent || '').trim())");
            Assert.That(causalSubscripts.Length, Is.GreaterThan(0));
            Assert.That(causalSubscripts.Where(s => s.Contains(',')), Is.Empty, "Causal BG subscripts should be single IDs, got: " + string.Join(", ", causalSubscripts));

            Assert.That(errors, Is.Empty, "Browser console/page errors: " + string.Join("; ", errors));
        }

        [Test]
        public async Task VerifyImageExportAndFileSaveOpenInLiveEdge() {
            string examplesDir = FindExamplesDir();
            using var playwright = await Playwright.CreateAsync();
            await using var browser = await playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions {
                ExecutablePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                Headless = true
            });

            var context = await browser.NewContextAsync(new BrowserNewContextOptions {
                ViewportSize = new ViewportSize { Width = 1440, Height = 900 }
            });
            var page = await context.NewPageAsync();
            List<string> errors = new();
            page.PageError += (_, err) => { errors.Add($"[PageError] {err}"); TestContext.WriteLine($"[PageError] {err}"); };
            page.Console += (_, msg) => {
                if (msg.Type == "error") { errors.Add($"[ConsoleError] {msg.Text}"); TestContext.WriteLine($"[ConsoleError] {msg.Text}"); }
            };

            await page.GotoAsync(BaseUrl, new PageGotoOptions { WaitUntil = WaitUntilState.NetworkIdle });
            await page.WaitForFunctionAsync("() => !document.getElementById('generateButton')?.disabled", null,
                new PageWaitForFunctionOptions { Timeout = 90000 });

            // Intercept saveFileNoPicker downloads cleanly in-page so headless Edge tests can inspect exact exported Blobs without OS pickers
            await page.EvaluateAsync(@"() => {
                try { Object.defineProperty(window, 'showSaveFilePicker', { value: undefined, configurable: true }); } catch {}
                window.__capturedDownloads = [];
                const origCreateObjUrl = window.URL.createObjectURL.bind(window.URL);
                const origClick = HTMLAnchorElement.prototype.click;
                window.__lastCreatedBlob = null;
                window.URL.createObjectURL = function(blob) {
                    if (blob instanceof Blob && blob.type !== 'image/svg+xml;charset=utf-8') {
                        window.__lastCreatedBlob = blob;
                    }
                    return origCreateObjUrl(blob);
                };
                HTMLAnchorElement.prototype.click = function() {
                    if (this.download && window.__lastCreatedBlob) {
                        const b = window.__lastCreatedBlob;
                        const name = this.download;
                        window.__lastCreatedBlob = null;
                        b.arrayBuffer().then(buf => {
                            window.__capturedDownloads.push({ name, size: b.size, bytes: Array.from(new Uint8Array(buf)) });
                        });
                        return;
                    }
                    return origClick.apply(this, arguments);
                };
            }");

            // 1. Verify custom/future metadata extension survives generateUrl -> uncompressUrl round-trip
            await page.Locator(".topMenu:has-text('File')").ClickAsync();
            await page.WaitForTimeoutAsync(150);
            await page.SetInputFilesAsync("#fileUpload", Path.Combine(examplesDir, "lever_seesaw_opposite_arms.bogl"));
            await page.Keyboard.PressAsync("Escape");
            await page.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length > 0", null,
                new PageWaitForFunctionOptions { Timeout = 15000 });
            TestContext.WriteLine("[Step 1] Loaded lever");
            await page.EvaluateAsync("() => { window.systemDiagram.elements[0].customTag = 'future_v3_prop'; window.systemDiagram.bonds[0].bondTag = 'future_edge_prop'; }");
            await page.EvaluateAsync(@"() => {
                const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                items.find(el => el.textContent && el.textContent.trim() === 'Generate URL').click();
            }");
            var urlInput = page.Locator("#shareUrlInput");
            await urlInput.WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 10000 });
            string sharedUrl = await urlInput.InputValueAsync();
            string paramQ = new Uri(sharedUrl).Query.Substring(3);
            string decodedJson = await page.EvaluateAsync<string>("async (q) => await DotNet.invokeMethodAsync('BoGLWeb', 'uncompressUrl', q)", paramQ);
            Assert.That(decodedJson, Does.Contain("future_v3_prop"));
            Assert.That(decodedJson, Does.Contain("future_edge_prop"));
            await page.Locator(".ant-modal-wrap:visible button:has-text('Close')").ClickAsync();
            await page.WaitForTimeoutAsync(150);

            // Verify Lever SVG export preserves pill badges & viewBox and leaves live canvas <image> icons intact
            int liveImagesBefore = await page.Locator("#systemDiagram image.hoverImg").CountAsync();
            string leverSvg = await page.EvaluateAsync<string>("async () => await window.backendManager.getBackendManager().buildExportSvgString('1')");
            int liveImagesAfter = await page.Locator("#systemDiagram image.hoverImg").CountAsync();
            Assert.That(liveImagesBefore, Is.GreaterThan(0));
            Assert.That(liveImagesAfter, Is.EqualTo(liveImagesBefore), "Export mutated live <image.hoverImg> DOM nodes!");
            Assert.That(leverSvg, Does.Contain("viewBox=\"0 0 "));
            Assert.That(leverSvg, Does.Not.Contain("NaN"));
            Assert.That(leverSvg, Does.Contain("leverDimGroup"));
            Assert.That(leverSvg, Does.Contain("leverDimLabel"));
            Assert.That(leverSvg, Does.Contain("leverInnerConnector"));
            Assert.That(leverSvg, Does.Not.Contain("leverArmPill"));
            Assert.That(leverSvg, Does.Contain("data-inline-icon=\"true\""));

            // 2. Load Hydraulic system, generate Bond Graph, verify System & Causal SVG exports + raster PNG blob + Save/Reopen .bogl
            await page.SetInputFilesAsync("#fileUpload", Path.Combine(examplesDir, "hyd_piston_cylinder_mass.bogl"));
            await ConfirmClearModalIfVisibleAsync(page);
            await page.WaitForTimeoutAsync(300);
            await page.Locator("#generateButton").ClickAsync();
            await page.WaitForFunctionAsync("() => !document.querySelector('.tabsDisabled')", null,
                new PageWaitForFunctionOptions { Timeout = 60000 });

            string hydSysSvg = await page.EvaluateAsync<string>("async () => await window.backendManager.getBackendManager().buildExportSvgString('1')");
            Assert.That(hydSysSvg, Does.Contain("P(t)"), "Hydraulic P(t) inline SVG text missing from export");
            Assert.That(hydSysSvg, Does.Contain("TF:1/A").Or.Contain("data-inline-icon=\"true\""));
            Assert.That(hydSysSvg, Does.Not.Contain("fill-opacity: 0"), "boglElem must not hide child text/polygons during export");

            string causalSvg = await page.EvaluateAsync<string>("async () => await window.backendManager.getBackendManager().buildExportSvgString('4')");
            Assert.That(causalSvg, Does.Contain("viewBox=\"0 0 "));
            Assert.That(causalSvg, Does.Contain("TF:1/A"));
            Assert.That(causalSvg, Does.Not.Contain("fill-opacity: 0"), "boglElem must not hide BondGraph labels during export");
            Assert.That(causalSvg, Does.Not.Contain("NaN"));

            // Trigger actual Export Current Tab as Image (PNG rasterization via ObjectURL + getBBox)
            await page.Locator(".ant-tabs-tab-btn:text-is('Causal BG')").ClickAsync();
            await page.WaitForTimeoutAsync(250);
            await page.EvaluateAsync("async () => await window.backendManager.getBackendManager().exportAsImage()");
            await page.WaitForFunctionAsync("() => window.__capturedDownloads.some(d => d.name.endsWith('.png'))", null,
                new PageWaitForFunctionOptions { Timeout = 15000 });
            int pngSize = await page.EvaluateAsync<int>("() => window.__capturedDownloads.find(d => d.name.endsWith('.png')).size");
            int[] pngMagic = await page.EvaluateAsync<int[]>("() => window.__capturedDownloads.find(d => d.name.endsWith('.png')).bytes.slice(0, 4)");
            Assert.That(pngSize, Is.GreaterThan(10000), "Exported Causal BG PNG is unexpectedly small");
            Assert.That(pngMagic, Is.EqualTo(new[] { 0x89, 0x50, 0x4E, 0x47 }), "Exported file is not a valid PNG binary");

            // Trigger actual File Save (.bogl), verify UTF-8 XML content, and re-open it via #fileUpload
            await page.Locator(".ant-tabs-tab-btn:text-is('System')").ClickAsync();
            await page.WaitForTimeoutAsync(150);
            await page.Locator("#iconButtons button").First.ClickAsync(); // Save toolbar icon
            await page.WaitForFunctionAsync("() => window.__capturedDownloads.some(d => d.name.endsWith('.bogl'))", null,
                new PageWaitForFunctionOptions { Timeout = 15000 });
            string savedText = await page.EvaluateAsync<string>(
                "() => new TextDecoder('utf-8').decode(new Uint8Array(window.__capturedDownloads.find(d => d.name.endsWith('.bogl')).bytes))");
            Assert.That(savedText, Does.Contain("System_H_Piston_Cylinder"));
            Assert.That(savedText, Does.Contain("System_H_Pressure_Source"));

            string tmpBogl = Path.Combine(Path.GetTempPath(), $"bogl_roundtrip_{Guid.NewGuid():N}.bogl");
            try {
                File.WriteAllText(tmpBogl, savedText);
                await page.SetInputFilesAsync("#fileUpload", tmpBogl);
                await ConfirmClearModalIfVisibleAsync(page);
                await page.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length > 0", null,
                    new PageWaitForFunctionOptions { Timeout = 15000 });
            } finally {
                if (File.Exists(tmpBogl)) File.Delete(tmpBogl);
            }

            TestContext.WriteLine($"[Step Final] Complete. PNG={pngSize} bytes, BOGL={savedText.Length} chars");
            Assert.That(errors, Is.Empty, "Browser console/page errors: " + string.Join("; ", errors));
        }

        [Test]
        public async Task CaptureExportAndUrlVerificationScreenshots() {
            string examplesDir = FindExamplesDir();
            string outDir = @"C:\Users\p_a_d\.gemini\antigravity\brain\4bd9b643-5569-4d49-aed5-c0427c84748a\verification_screenshots";
            Directory.CreateDirectory(outDir);

            using var playwright = await Playwright.CreateAsync();
            await using var browser = await playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions {
                ExecutablePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                Headless = true
            });

            var context = await browser.NewContextAsync(new BrowserNewContextOptions {
                ViewportSize = new ViewportSize { Width = 1440, Height = 900 }
            });
            var page = await context.NewPageAsync();
            List<string> errors = new();
            page.PageError += (_, err) => { errors.Add($"[PageError] {err}"); TestContext.WriteLine($"[PageError] {err}"); };
            page.Console += (_, msg) => {
                if (msg.Type == "error") { errors.Add($"[ConsoleError] {msg.Text}"); TestContext.WriteLine($"[ConsoleError] {msg.Text}"); }
            };

            async Task InstallDownloadCaptureAsync(IPage p) {
                await p.EvaluateAsync(@"() => {
                    try { Object.defineProperty(window, 'showSaveFilePicker', { value: undefined, configurable: true }); } catch {}
                    window.__capturedDownloads = [];
                    const origCreateObjUrl = window.URL.createObjectURL.bind(window.URL);
                    const origClick = HTMLAnchorElement.prototype.click;
                    window.__lastCreatedBlob = null;
                    window.URL.createObjectURL = function(blob) {
                        if (blob instanceof Blob && blob.type !== 'image/svg+xml;charset=utf-8') {
                            window.__lastCreatedBlob = blob;
                        }
                        return origCreateObjUrl(blob);
                    };
                    HTMLAnchorElement.prototype.click = function() {
                        if (this.download && window.__lastCreatedBlob) {
                            const b = window.__lastCreatedBlob;
                            const name = this.download;
                            window.__lastCreatedBlob = null;
                            b.arrayBuffer().then(buf => {
                                const u8 = new Uint8Array(buf);
                                let bin = '';
                                for (let i = 0; i < u8.length; i += 8192) {
                                    bin += String.fromCharCode.apply(null, Array.from(u8.subarray(i, i + 8192)));
                                }
                                window.__capturedDownloads.push({ name, size: b.size, b64: btoa(bin) });
                            });
                            return;
                        }
                        return origClick.apply(this, arguments);
                    };
                }");
            }

            await page.GotoAsync(BaseUrl, new PageGotoOptions { WaitUntil = WaitUntilState.NetworkIdle });
            await page.WaitForFunctionAsync("() => !document.getElementById('generateButton')?.disabled", null,
                new PageWaitForFunctionOptions { Timeout = 90000 });
            await InstallDownloadCaptureAsync(page);

            // Helper to load an example, export System PNG, open Generate URL modal (screenshot), and verify ?q= page (screenshot)
            async Task CaptureModelAsync(string boglFile, string tag, bool flipXAxis, string? exportSysPngPath, string? exportCausalPngPath, string modalShotPath, string restoredShotPath) {
                await page.Locator(".ant-tabs-tab-btn:text-is('System')").ClickAsync();
                await page.WaitForTimeoutAsync(150);
                await page.Locator(".topMenu:has-text('File')").ClickAsync();
                await page.WaitForTimeoutAsync(150);
                await page.SetInputFilesAsync("#fileUpload", Path.Combine(examplesDir, boglFile));
                await page.Keyboard.PressAsync("Escape");
                await page.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length > 0", null,
                    new PageWaitForFunctionOptions { Timeout = 15000 });
                await page.WaitForTimeoutAsync(300);

                if (flipXAxis) {
                    await page.Locator("#vfToggleX").ClickAsync();
                    await page.WaitForTimeoutAsync(150);
                }

                if (exportSysPngPath != null) {
                    await page.EvaluateAsync("() => { window.__capturedDownloads = []; }");
                    await page.EvaluateAsync("async () => await window.backendManager.getBackendManager().exportAsImage()");
                    await page.WaitForFunctionAsync("() => window.__capturedDownloads.length > 0", null, new PageWaitForFunctionOptions { Timeout = 15000 });
                    string b64Sys = await page.EvaluateAsync<string>("() => window.__capturedDownloads[0].b64");
                    File.WriteAllBytes(exportSysPngPath, Convert.FromBase64String(b64Sys));
                }

                // Generate URL & screenshot the modal
                await page.EvaluateAsync(@"() => {
                    const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                    items.find(el => el.textContent && el.textContent.trim() === 'Generate URL').click();
                }");
                var urlInput = page.Locator("#shareUrlInput");
                await urlInput.WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 10000 });
                string sharedUrl = await urlInput.InputValueAsync();
                await page.WaitForTimeoutAsync(200);
                await page.ScreenshotAsync(new PageScreenshotOptions { Path = modalShotPath });
                await page.Locator(".ant-modal-wrap:visible button:has-text('Close')").ClickAsync();
                await page.WaitForTimeoutAsync(150);

                // Reset +x if flipped so subsequent models stay default
                if (flipXAxis) {
                    await page.Locator("#vfToggleX").ClickAsync();
                    await page.WaitForTimeoutAsync(100);
                }

                // Open shared URL in a fresh tab, generate Causal BG + equations, export Causal PNG if requested, and screenshot
                var page2 = await context.NewPageAsync();
                page2.PageError += (_, err) => errors.Add($"[Page2Error:{tag}] {err}");
                page2.Console += (_, msg) => {
                    if (msg.Type == "error") errors.Add($"[Console2Error:{tag}] {msg.Text}");
                };
                await page2.GotoAsync(sharedUrl, new PageGotoOptions { WaitUntil = WaitUntilState.NetworkIdle });
                await page2.WaitForFunctionAsync("() => !document.getElementById('generateButton')?.disabled", null,
                    new PageWaitForFunctionOptions { Timeout = 90000 });
                await page2.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length > 0", null,
                    new PageWaitForFunctionOptions { Timeout = 15000 });
                await page2.Locator("#generateButton").ClickAsync();
                await page2.WaitForFunctionAsync("() => !document.querySelector('.tabsDisabled')", null,
                    new PageWaitForFunctionOptions { Timeout = 60000 });
                await page2.Locator(".ant-tabs-tab-btn:text-is('Causal BG')").ClickAsync();
                await page2.WaitForTimeoutAsync(250);
                var showEqBtn = page2.Locator("#stateVarMenu button:has-text('Show State Equations')");
                if (await showEqBtn.IsVisibleAsync()) await showEqBtn.ClickAsync();
                await page2.Locator("#finalEquation .katex-mathml").WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 10000 });

                if (exportCausalPngPath != null) {
                    await InstallDownloadCaptureAsync(page2);
                    await page2.EvaluateAsync("async () => await window.backendManager.getBackendManager().exportAsImage()");
                    await page2.WaitForFunctionAsync("() => window.__capturedDownloads.length > 0", null, new PageWaitForFunctionOptions { Timeout = 15000 });
                    string b64Causal = await page2.EvaluateAsync<string>("() => window.__capturedDownloads[0].b64");
                    File.WriteAllBytes(exportCausalPngPath, Convert.FromBase64String(b64Causal));
                }

                await page2.WaitForTimeoutAsync(200);
                await page2.ScreenshotAsync(new PageScreenshotOptions { Path = restoredShotPath });
                await page2.CloseAsync();
            }

            await CaptureModelAsync(
                "lever_seesaw_opposite_arms.bogl",
                "lever",
                flipXAxis: false,
                exportSysPngPath: Path.Combine(outDir, "08_exported_system_lever_seesaw.png"),
                exportCausalPngPath: null,
                modalShotPath: Path.Combine(outDir, "01_generate_url_modal_lever.png"),
                restoredShotPath: Path.Combine(outDir, "02_url_restored_lever_causal.png"));

            await CaptureModelAsync(
                "hyd_piston_cylinder_mass.bogl",
                "hydraulics",
                flipXAxis: false,
                exportSysPngPath: Path.Combine(outDir, "06_exported_system_hyd_piston.png"),
                exportCausalPngPath: Path.Combine(outDir, "07_exported_causal_hyd_piston.png"),
                modalShotPath: Path.Combine(outDir, "03_generate_url_modal_hydraulic.png"),
                restoredShotPath: Path.Combine(outDir, "04_url_restored_hydraulic_causal.png"));

            await CaptureModelAsync(
                "se_opposing_force_mass.bogl",
                "flipped_vf",
                flipXAxis: true,
                exportSysPngPath: null,
                exportCausalPngPath: null,
                modalShotPath: Path.Combine(outDir, "05a_generate_url_modal_flipped_vf.png"),
                restoredShotPath: Path.Combine(outDir, "05_url_restored_flipped_frame.png"));

            Assert.That(errors, Is.Empty, "Browser console/page errors: " + string.Join("; ", errors));
        }

        private static async Task ConfirmClearModalIfVisibleAsync(IPage page) {
            var okBtn = page.Locator(".ant-modal-wrap:visible .ant-btn-primary");
            try {
                await okBtn.WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 1000 });
                await okBtn.ClickAsync();
                await page.WaitForTimeoutAsync(200);
            } catch (TimeoutException) { }
        }

        [Test]
        public async Task VerifyModifierArrowsLayoutAndClearConfirmationInLiveEdge() {
            using var playwright = await Playwright.CreateAsync();
            await using var browser = await playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions {
                ExecutablePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                Headless = true
            });

            var context = await browser.NewContextAsync(new BrowserNewContextOptions {
                ViewportSize = new ViewportSize { Width = 1440, Height = 900 }
            });
            var page = await context.NewPageAsync();
            List<string> errors = new();
            page.PageError += (_, err) => { errors.Add($"[PageError] {err}"); TestContext.WriteLine($"[PageError] {err}"); };
            page.Console += (_, msg) => {
                if (msg.Type == "error") { errors.Add($"[ConsoleError] {msg.Text}"); TestContext.WriteLine($"[ConsoleError] {msg.Text}"); }
            };

            await page.GotoAsync(BaseUrl, new PageGotoOptions { WaitUntil = WaitUntilState.NetworkIdle });
            await page.WaitForFunctionAsync("() => !document.getElementById('generateButton')?.disabled", null,
                new PageWaitForFunctionOptions { Timeout = 90000 });

            // 1. Verify velocity arrows in #modifierMenu do not overlap Velocity Direction label or top/bottom <hr> separators
            string layoutCheck = await page.EvaluateAsync<string>(@"() => {
                const topHr = document.getElementById('velocitySectionTopHr').getBoundingClientRect();
                const bottomHr = document.getElementById('velocitySectionBottomHr').getBoundingClientRect();
                const label = document.getElementById('velocityDirectionLabel').getBoundingClientRect();
                const clearBox = document.getElementById('clearVelocityWrapper').getBoundingClientRect();
                const btns = Array.from(document.querySelectorAll('#velocities button:not(#clearVelocityWrapper button)'));
                if (btns.length !== 8) return 'Expected 8 arrow buttons, found ' + btns.length;
                for (let i = 0; i < btns.length; i++) {
                    const r = btns[i].getBoundingClientRect();
                    if (r.top < label.bottom - 1) return `Arrow ${i} top (${r.top}) overlaps label bottom (${label.bottom})`;
                    if (r.top < topHr.bottom) return `Arrow ${i} top (${r.top}) overlaps topHr bottom (${topHr.bottom})`;
                    if (r.bottom > bottomHr.top) return `Arrow ${i} bottom (${r.bottom}) overlaps bottomHr top (${bottomHr.top})`;
                    const overlapsClear = !(r.right <= clearBox.left + 1 || r.left >= clearBox.right - 1 || r.bottom <= clearBox.top + 1 || r.top >= clearBox.bottom - 1);
                    if (overlapsClear) return `Arrow ${i} overlaps Clear Velocity box`;
                }
                return 'OK';
            }");
            Assert.That(layoutCheck, Is.EqualTo("OK"));

            string outDir = @"C:\Users\p_a_d\.gemini\antigravity\brain\4bd9b643-5569-4d49-aed5-c0427c84748a\verification_screenshots";
            Directory.CreateDirectory(outDir);
            await page.Locator("#modifierMenu").ScreenshotAsync(new LocatorScreenshotOptions {
                Path = Path.Combine(outDir, "modifier_panel_fixed.png")
            });

            // 2. Load Basic Two Mass System - 2 on empty canvas -> NO confirmation modal; generate bond graphs
            await page.EvaluateAsync(@"() => {
                const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                items.find(el => el.textContent && el.textContent.trim() === 'Basic Two Mass System - 2').click();
            }");
            await page.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length === 7", null,
                new PageWaitForFunctionOptions { Timeout = 15000 });
            Assert.That(await page.Locator(".ant-modal-wrap:visible").CountAsync(), Is.EqualTo(0),
                "Loading an example onto an empty canvas must not show a clear confirmation modal");

            await page.Locator("#generateButton").ClickAsync();
            await page.WaitForFunctionAsync("() => !document.querySelector('.tabsDisabled') && (window.causalBG?.elements?.length ?? 0) > 0", null,
                new PageWaitForFunctionOptions { Timeout = 60000 });

            // 3. Click Clear toolbar button (broom) -> Cancel keeps canvas & bond graphs, Clear clears both + shows notification
            await page.Locator("#iconButtons button").Last.ClickAsync();
            await page.Locator(".ant-modal-wrap:visible .ant-btn:has-text('Cancel')").WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 5000 });
            await page.Locator(".ant-modal-wrap:visible .ant-btn:has-text('Cancel')").ClickAsync();
            await page.WaitForTimeoutAsync(200);
            Assert.That(await page.EvaluateAsync<int>("() => window.systemDiagram.elements.length"), Is.EqualTo(7));
            Assert.That(await page.Locator(".tabsDisabled").CountAsync(), Is.EqualTo(0));

            await page.Locator("#iconButtons button").Last.ClickAsync();
            await page.Locator(".ant-modal-wrap:visible .ant-btn-primary:has-text('Clear')").WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 5000 });
            await page.Locator(".ant-modal-wrap:visible .ant-btn-primary:has-text('Clear')").ClickAsync();

            await page.WaitForFunctionAsync(@"() =>
                window.systemDiagram && window.systemDiagram.elements.length === 0
                && document.querySelector('.tabsDisabled') !== null
                && !(window.unsimpBG?.elements?.length > 0) && !(window.simpBG?.elements?.length > 0) && !(window.causalBG?.elements?.length > 0)", null,
                new PageWaitForFunctionOptions { Timeout = 10000 });
            await page.WaitForFunctionAsync("() => Array.from(document.querySelectorAll('.ant-message-notice')).some(n => (n.textContent || '').includes('cleared'))", null,
                new PageWaitForFunctionOptions { Timeout = 5000 });

            // 4. Load Basic Two Mass System - 2 (empty -> no modal), generate, then load Basic Two Mass System - 3 -> prompts to clear!
            await page.EvaluateAsync(@"() => {
                const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                items.find(el => el.textContent && el.textContent.trim() === 'Basic Two Mass System - 2').click();
            }");
            await page.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length === 7", null,
                new PageWaitForFunctionOptions { Timeout = 15000 });
            await page.Locator("#generateButton").ClickAsync();
            await page.WaitForFunctionAsync("() => !document.querySelector('.tabsDisabled') && (window.causalBG?.elements?.length ?? 0) > 0", null,
                new PageWaitForFunctionOptions { Timeout = 60000 });

            await page.EvaluateAsync(@"() => {
                const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                items.find(el => el.textContent && el.textContent.trim() === 'Basic Two Mass System - 3').click();
            }");
            await page.Locator(".ant-modal-wrap:visible .ant-btn:has-text('Cancel')").WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 5000 });
            await page.Locator(".ant-modal-wrap:visible .ant-btn:has-text('Cancel')").ClickAsync();
            await page.WaitForTimeoutAsync(200);
            Assert.That(await page.EvaluateAsync<int>("() => window.systemDiagram.elements.length"), Is.EqualTo(7), "Canceling example load must preserve current canvas");

            await page.EvaluateAsync(@"() => {
                const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                items.find(el => el.textContent && el.textContent.trim() === 'Basic Two Mass System - 3').click();
            }");
            await page.Locator(".ant-modal-wrap:visible .ant-btn-primary").WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 5000 });
            await page.Locator(".ant-modal-wrap:visible .ant-btn-primary").ClickAsync();
            await page.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length === 8 && document.querySelector('.tabsDisabled') !== null", null,
                new PageWaitForFunctionOptions { Timeout = 15000 });

            // 5. File -> New prompts to clear when existing system is present, then clears canvas and bond graphs
            await page.EvaluateAsync(@"() => {
                const items = Array.from(document.querySelectorAll('.ant-menu-item'));
                items.find(el => el.textContent && el.textContent.trim() === 'New').click();
            }");
            await page.Locator(".ant-modal-wrap:visible .ant-btn-primary").WaitForAsync(new LocatorWaitForOptions { State = WaitForSelectorState.Visible, Timeout = 5000 });
            await page.Locator(".ant-modal-wrap:visible .ant-btn-primary").ClickAsync();
            await page.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length === 0 && document.querySelector('.tabsDisabled') !== null", null,
                new PageWaitForFunctionOptions { Timeout = 10000 });

            Assert.That(errors, Is.Empty, "Browser console/page errors: " + string.Join("; ", errors));
        }

        [Test]
        public async Task CaptureRequestedFixesScreenshots() {
            Directory.CreateDirectory(OutDir);

            using var playwright = await Playwright.CreateAsync();
            await using var browser = await playwright.Chromium.LaunchAsync(new BrowserTypeLaunchOptions {
                ExecutablePath = @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                Headless = true
            });

            var context = await browser.NewContextAsync(new BrowserNewContextOptions {
                ViewportSize = new ViewportSize { Width = 1440, Height = 900 }
            });
            var page = await context.NewPageAsync();
            var errors = new List<string>();
            page.Console += (_, msg) => { if (msg.Type == "error") errors.Add($"[{msg.Type}] {msg.Text}"); };
            page.PageError += (_, err) => errors.Add(err);

            await page.GotoAsync(BaseUrl, new PageGotoOptions { WaitUntil = WaitUntilState.NetworkIdle });
            await page.WaitForFunctionAsync("() => !document.getElementById('generateButton')?.disabled", null,
                new PageWaitForFunctionOptions { Timeout = 90000 });

            // 1. Verify "Rack Pinion" combined option is not in palette and Pulley has no "Pulley (0)" text
            bool hasRackPinion = await page.EvaluateAsync<bool>(@"() => {
                return Array.from(document.querySelectorAll('#elementSelection img, #elementSelection button, #elementSelection span, #elementSelection div'))
                    .some(el => (el.getAttribute('title') || el.getAttribute('alt') || el.textContent || '').trim() === 'Rack Pinion');
            }");
            Assert.That(hasRackPinion, Is.False, "Combined Rack Pinion element should be removed from palette");

            // 2. Load Pulley system via openSystemDiagramFromText and generate Bond Graphs
            string pulleyXml = @"[Header]
panX 0
panY 0
zoom 1

[Elements]
{
	name System_MR_Pulley_Grounded
	x 0
	y -200
	modifiers {
		VELOCITY 1
		INERTIA
		FRICTION
	}
}
{
	name System_MR_Belt
	x -150
	y -80
	modifiers {
		STIFFNESS
		DAMPING
	}
}
{
	name System_MT_Mass
	x -150
	y 60
	modifiers {
		VELOCITY 7
	}
}
{
	name System_MT_Force_Input
	x -150
	y 200
	modifiers {
		VELOCITY 7
	}
}
{
	name System_MR_Belt
	x 150
	y -80
	modifiers {
		STIFFNESS
		DAMPING
	}
}
{
	name System_MT_Mass
	x 150
	y 60
	modifiers {
		VELOCITY 3
	}
}
{
	name System_MT_Spring
	x 150
	y 200
	modifiers {
	}
}
{
	name System_MT_Ground
	x 150
	y 340
	modifiers {
	}
}

[Arcs]
{
	element1 0
	element2 1
	leverArm -r
}
{
	element1 1
	element2 2
}
{
	element1 2
	element2 3
}
{
	element1 0
	element2 4
	leverArm r
}
{
	element1 4
	element2 5
}
{
	element1 5
	element2 6
}
{
	element1 6
	element2 7
}
";
            string pulleyJson = SystemDiagram.generateSystemDiagramFromXML(pulleyXml).convertToJson();
            await page.EvaluateAsync("(json) => window.backendManager.getBackendManager().loadSystemDiagram(json)", pulleyJson);
            await page.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length === 8", null,
                new PageWaitForFunctionOptions { Timeout = 15000 });
            await page.Locator("#generateButton").ClickAsync();
            await page.WaitForFunctionAsync("() => !document.querySelector('.tabsDisabled') && (window.causalBG?.elements?.length ?? 0) > 0", null,
                new PageWaitForFunctionOptions { Timeout = 60000 });

            // Check no "Pulley (0)" or "Lever (0)" text on system diagram
            bool hasPulleyZeroText = await page.EvaluateAsync<bool>(@"() => {
                return Array.from(document.querySelectorAll('#systemDiagram text'))
                    .some(t => (t.textContent || '').includes('Pulley (0)') || (t.textContent || '').includes('Lever (0)'));
            }");
            Assert.That(hasPulleyZeroText, Is.False, "Pulley/Lever icons must not have (0) text");

            await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(OutDir, "pulley_system_diagram.png") });

            // Export SVG string and verify it matches screen styles (#333 link, 25px velocityArrow)
            string exportedSvg = await page.EvaluateAsync<string>("() => window.backendManager.getBackendManager().buildExportSvgString('1')");
            Assert.That(exportedSvg, Does.Contain("font-size: 25px"));
            Assert.That(exportedSvg, Does.Not.Contain("Pulley (0)"));

            // Simplified BG tab
            await page.Locator(".ant-tabs-tab:has-text('Simplified BG')").First.ClickAsync();
            await page.WaitForTimeoutAsync(400);
            await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(OutDir, "pulley_simplified_bg.png") });

            // Causal BG tab
            await page.Locator(".ant-tabs-tab:has-text('Causal BG')").First.ClickAsync();
            await page.WaitForTimeoutAsync(400);
            await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(OutDir, "pulley_causal_bg.png") });

            // 3. Load Rack & Pinion (compliant shaft) and capture Causal BG + options
            string rackPinionStiffXml = @"[Header]
panX 0
panY 0
zoom 1

[Elements]
{
	name System_MR_Gear
	x 0
	y -150
	modifiers {
		VELOCITY 1
		INERTIA
	}
}
{
	name System_MR_Shaft
	x 150
	y -150
	modifiers {
		STIFFNESS
	}
}
{
	name System_MR_Flywheel
	x 300
	y -150
	modifiers {
		VELOCITY 1
		INERTIA
	}
}
{
	name System_MR_Torque_Input
	x 450
	y -150
	modifiers {
		VELOCITY 1
	}
}
{
	name System_MR_Rack
	x -60
	y 50
	modifiers {
		VELOCITY 7
		MASS
	}
}
{
	name System_MT_Spring
	x -160
	y 220
	modifiers {
	}
}
{
	name System_MT_Damper
	x 40
	y 220
	modifiers {
	}
}
{
	name System_MT_Ground
	x -60
	y 360
	modifiers {
	}
}

[Arcs]
{
	element1 0
	element2 1
}
{
	element1 1
	element2 2
}
{
	element1 2
	element2 3
}
{
	element1 0
	element2 4
}
{
	element1 4
	element2 5
}
{
	element1 4
	element2 6
}
{
	element1 5
	element2 7
}
{
	element1 6
	element2 7
}
";
            await page.Locator(".ant-tabs-tab:has-text('System')").First.ClickAsync();
            await page.WaitForTimeoutAsync(200);
            string rackJson = SystemDiagram.generateSystemDiagramFromXML(rackPinionStiffXml).convertToJson();
            await page.EvaluateAsync(@"(json) => {
                window.backendManager.getBackendManager().clear();
                window.backendManager.getBackendManager().loadSystemDiagram(json);
            }", rackJson);
            await page.WaitForFunctionAsync("() => window.systemDiagram && window.systemDiagram.elements.length === 8", null,
                new PageWaitForFunctionOptions { Timeout = 15000 });
            await page.Locator("#generateButton").ClickAsync();
            await page.WaitForFunctionAsync("() => !document.querySelector('.tabsDisabled') && (window.causalBG?.elements?.length ?? 0) > 0", null,
                new PageWaitForFunctionOptions { Timeout = 60000 });
            await page.Locator(".ant-tabs-tab:has-text('Causal BG')").First.ClickAsync();
            await page.WaitForTimeoutAsync(400);
            await page.ScreenshotAsync(new PageScreenshotOptions { Path = Path.Combine(OutDir, "rack_pinion_stiff_causal_bg.png") });

            Assert.That(errors, Is.Empty, "Browser console/page errors: " + string.Join("; ", errors));
        }
    }
}
