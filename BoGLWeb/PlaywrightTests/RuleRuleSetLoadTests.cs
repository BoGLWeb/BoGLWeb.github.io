using System.Runtime.CompilerServices;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.Playwright;
using Microsoft.Playwright.NUnit;
using NuGet.Frameworks;
using NUnit.Framework;

namespace BoGLWeb.PlaywrightTests {

    [TestFixture]
    public class RuleRuleSetLoadTests : PageTest {

        private readonly int timeout = 20000;

        [SetUp]
        public void setup() {

        }

        [Test]
        public async Task testNumLoaded() {
            await Page.GotoAsync("http://localhost:5006/rulerulesettest");
            await Page.WaitForLoadStateAsync(LoadState.NetworkIdle);
            var countButton = Page.Locator("text=Count Rules");
            await Page.WaitForTimeoutAsync(timeout);
            await countButton.ClickAsync();
            await Expect(Page.Locator("text=Num Rulesets : 15")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Total Rules : 160")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/vel_check : 8")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/PlaneMotionRuleset : 5")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/PlaneMotionRuleset2 : 1")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/BondGraph_dir_ruleset : 35")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/BondGraph2_dir_ruleset : 35")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/dir_propagation_simple_ruleset : 1")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/Simplification_dir_Ruleset : 18")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/Causality_Assign_Fixed : 13")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/Causality_Assign_NonFixed_Derivative : 2")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/Causality_Assign_NonFixed_Integral : 8")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/Causality_Propagation_Ruleset : 8")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/Causality_Propagation1_Ruleset : 16")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/Causality_CleanValidRuleset : 1")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/Causality_FinalCheck : 4")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
            await Expect(Page.Locator("text=Rules_V2/Clean_Extra_Labels_Ruleset : 5")).ToBeVisibleAsync(new LocatorAssertionsToBeVisibleOptions {
                Timeout = timeout
            });
        }
    }
}
