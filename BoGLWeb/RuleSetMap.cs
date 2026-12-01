using GraphSynth.Representation;
using System.Xml.Serialization;
using System.Xml.Linq;
using BoGLWeb.BaseClasses;
using OneOf.Types;
using System.Collections.Immutable;

namespace BoGLWeb {
    public sealed class RuleSetMap {
        //Singleton Setup
        private static RuleSetMap? instance;
        private static readonly object padlock = new();

        //Class variables
        private readonly Dictionary<string, ruleSet> ruleSetMap;
        private readonly Dictionary<string, string> prefetchedRuleTexts;
        private readonly ImmutableHashSet<string> modifiedRules;
        private HttpClient? appHttpClient;
        private int numLoaded;

        /// <summary>15 streamlined Rules_V2 rulesets supporting Phases 1–4 (optimal causality, velocity frames, levers/pulleys, hydraulics).</summary>
        public static readonly string[] NewRuleNames = {
            "Rules_V2/vel_check",
            "Rules_V2/PlaneMotionRuleset",
            "Rules_V2/PlaneMotionRuleset2",
            "Rules_V2/BondGraph_dir_ruleset",
            "Rules_V2/BondGraph2_dir_ruleset",
            "Rules_V2/dir_propagation_simple_ruleset",
            "Rules_V2/Simplification_dir_Ruleset",
            "Rules_V2/Causality_Assign_Fixed",
            "Rules_V2/Causality_Assign_NonFixed_Derivative",
            "Rules_V2/Causality_Assign_NonFixed_Integral",
            "Rules_V2/Causality_Propagation_Ruleset",
            "Rules_V2/Causality_Propagation1_Ruleset",
            "Rules_V2/Causality_CleanValidRuleset",
            "Rules_V2/Causality_FinalCheck",
            "Rules_V2/Clean_Extra_Labels_Ruleset"
        };

        private RuleSetMap() {
            this.ruleSetMap = new Dictionary<string, ruleSet>();
            this.prefetchedRuleTexts = new Dictionary<string, string>(StringComparer.Ordinal);

            // Disable GraphSynth automatic node-position/rotation transforms for all Rules_V2 rules
            this.modifiedRules = ImmutableHashSet.Create(NewRuleNames);

            this.numLoaded = 0;
        }

        public void SetHttpClient(HttpClient client) {
            this.appHttpClient = client;
        }

        /// <summary>
        /// Returns the singleton instance of the RuleSetMap
        /// </summary>
        /// <returns>An instance of RuleSetMap</returns>
        public static RuleSetMap getInstance() {
            lock (padlock) {
                return instance ??= new RuleSetMap();
            }
        }

        private static string? TryGetLocalRulePath(string filename) {
            string[] candidateDirs = new[] {
                Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "wwwroot", "Rules"),
                Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", "..", "..", "wwwroot", "Rules"),
                Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", "..", "..", "..", "wwwroot", "Rules"),
                Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", "..", "..", "BoGLWeb", "wwwroot", "Rules"),
                Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "Rules"),
                Path.Combine(Directory.GetCurrentDirectory(), "BoGLWeb", "wwwroot", "Rules")
            };
            foreach (string dir in candidateDirs) {
                try {
                    string full = Path.GetFullPath(Path.Combine(dir, filename));
                    if (File.Exists(full)) {
                        return full;
                    }
                } catch {
                    // Ignore path errors and try next
                }
            }
            return null;
        }

        /// <summary>
        /// Concurrently fetches uncached .rsxml and .grxml XML payloads into memory so subsequent
        /// sequential loadRuleSet calls deserialize without per-file HTTP waits.
        /// </summary>
        public async Task PrefetchRuleSetsAsync(IEnumerable<string> ruleSetNames, int maxConcurrency = 8) {
            if (this.appHttpClient == null) {
                return;
            }

            List<string> rsxmlPaths = new();
            List<string> subDirs = new();
            foreach (string name in ruleSetNames) {
                if (this.ruleSetMap.ContainsKey(name)) continue;
                string normalizedName = name.Replace('\\', '/').TrimStart('/');
                string rsxmlKey = normalizedName + ".rsxml";
                if (TryGetLocalRulePath(rsxmlKey) != null || this.prefetchedRuleTexts.ContainsKey(rsxmlKey)) continue;
                if (!rsxmlPaths.Contains(rsxmlKey, StringComparer.Ordinal)) {
                    rsxmlPaths.Add(rsxmlKey);
                    int lastSlash = normalizedName.LastIndexOf('/');
                    subDirs.Add(lastSlash >= 0 ? normalizedName[..(lastSlash + 1)] : string.Empty);
                }
            }
            if (rsxmlPaths.Count == 0) {
                return;
            }

            using SemaphoreSlim gate = new(maxConcurrency);
            async Task<(string Key, string? Text)> FetchWithGateAsync(string relativePath) {
                await gate.WaitAsync();
                try {
                    string text = await this.FetchRuleTextDirectAsync(relativePath);
                    return (relativePath, text);
                } catch {
                    return (relativePath, null);
                } finally {
                    gate.Release();
                }
            }

            var rsResults = await Task.WhenAll(rsxmlPaths.Select(FetchWithGateAsync));
            XmlSerializer ruleDeserializer = new(typeof(ruleSet));
            HashSet<string> grxmlToFetch = new(StringComparer.Ordinal);

            for (int i = 0; i < rsResults.Length; i++) {
                var (key, text) = rsResults[i];
                if (string.IsNullOrEmpty(text)) continue;
                this.prefetchedRuleTexts[key] = text;
                try {
                    using StringReader sr = new(text);
                    if (ruleDeserializer.Deserialize(sr) is ruleSet parsed && parsed.ruleFileNames != null) {
                        string prefix = subDirs[i];
                        foreach (string ruleFile in parsed.ruleFileNames) {
                            string relGrxml = (prefix + ruleFile).Replace('\\', '/').TrimStart('/');
                            if (TryGetLocalRulePath(relGrxml) == null && !this.prefetchedRuleTexts.ContainsKey(relGrxml)) {
                                grxmlToFetch.Add(relGrxml);
                            }
                        }
                    }
                } catch {
                    // Fall back to regular loadRuleSet error handling if malformed
                }
            }

            if (grxmlToFetch.Count > 0) {
                var grResults = await Task.WhenAll(grxmlToFetch.Select(FetchWithGateAsync));
                foreach (var (key, text) in grResults) {
                    if (!string.IsNullOrEmpty(text)) {
                        this.prefetchedRuleTexts[key] = text;
                    }
                }
            }
        }

        private async Task<string> FetchRuleTextAsync(string relativeRulePath) {
            string normalized = relativeRulePath.Replace('\\', '/').TrimStart('/');
            if (this.prefetchedRuleTexts.TryGetValue(normalized, out string? cached)) {
                return cached;
            }
            string text = await this.FetchRuleTextDirectAsync(normalized);
            this.prefetchedRuleTexts[normalized] = text;
            return text;
        }

        private async Task<string> FetchRuleTextDirectAsync(string normalized) {
            if (this.appHttpClient != null) {
                try {
                    HttpResponseMessage localResp = await this.appHttpClient.GetAsync("Rules/" + normalized);
                    if (localResp.IsSuccessStatusCode) {
                        return await localResp.Content.ReadAsStringAsync();
                    }
                } catch {
                    // Fall back to remote host if local asset fetch fails
                }
            }

            using HttpClient fallbackClient = new HttpClient();
            HttpResponseMessage remoteResp =
                await fallbackClient.GetAsync("https://boglweb.github.io/rules-and-examples/Rules/" + normalized);
            remoteResp.EnsureSuccessStatusCode();
            return await remoteResp.Content.ReadAsStringAsync();
        }

        /// <summary>
        /// Loads the ruleset with a given name
        /// </summary>
        /// <param name="name">The name of the ruleset</param>
        /// <returns>The completed Task</returns>
        public async Task loadRuleSet(string name) {
            //Ensure that we only load each rule once
            if (this.ruleSetMap.ContainsKey(name)) {
                Console.WriteLine("Rule " + name + " already loaded.");
                return;
            }

            string normalizedName = name.Replace('\\', '/');
            int lastSlash = normalizedName.LastIndexOf('/');
            string subDirPrefix = lastSlash >= 0 ? normalizedName[..(lastSlash + 1)] : string.Empty;

            XmlSerializer ruleDeserializer = new(typeof(ruleSet));
            string? localRsxml = TryGetLocalRulePath(normalizedName + ".rsxml");
            if (localRsxml != null) {
                using Stream stream = File.OpenRead(localRsxml);
                this.ruleSetMap.Add(name, (ruleSet) ruleDeserializer.Deserialize(stream)!);
            } else {
                string rsxmlText = await this.FetchRuleTextAsync(normalizedName + ".rsxml");
                using StringReader sr = new(rsxmlText);
                this.ruleSetMap.Add(name, (ruleSet) ruleDeserializer.Deserialize(sr)!);
            }

            //Load rules for the ruleset
            List<string> ruleFileNames = this.ruleSetMap[name].ruleFileNames;

            //Load all rules in a ruleset
            List<grammarRule> rules = new();
            this.numLoaded = 0;
            while (this.numLoaded < ruleFileNames.Count) {
                string ruleFileName = ruleFileNames[this.numLoaded];
                string relativeRuleFile = subDirPrefix + ruleFileName;
                string rulePath = "/Rules/" + relativeRuleFile;
                string? localRule = TryGetLocalRulePath(relativeRuleFile);
                string ruleText = localRule != null
                    ? File.ReadAllText(localRule)
                    : await this.FetchRuleTextAsync(relativeRuleFile);

                XElement xeRule = XElement.Parse(ruleText);
                XElement? temp = xeRule.Element("{ignorableUri}" + "grammarRule");
                grammarRule openRule = new();
                //Deserialize the rule XML using GraphSynth
                if (temp != null) {
                    openRule = this.DeSerializeRuleFromXML(this.RemoveXAMLns(RemoveIgnorablePrefix(temp.ToString())));
                }

                this.removeNullWhiteSpaceEmptyLabels(openRule.L);
                this.removeNullWhiteSpaceEmptyLabels(openRule.R);

                object ruleObj = new object[] { openRule, rulePath };
                switch (ruleObj) {
                    case grammarRule obj:
                        rules.Add(obj);
                        break;
                    case object[] obj: {
                        rules.AddRange(obj.OfType<grammarRule>());
                        break;
                    }
                }

                this.numLoaded++;
            }

            this.ruleSetMap[name].rules = rules;
        }

        /// <summary>
        /// Returns the number of loaded rules
        /// </summary>
        /// <returns>number of loaded rules as an int</returns>
        public int getNumRules() {
            return this.ruleSetMap.Count;
        }

        /// <summary>
        /// Returns a ruleset
        /// </summary>
        /// <param name="name">The name of the ruleset</param>
        /// <returns>A ruleset</returns>
        public ruleSet getRuleSet(string name) {
            if (!this.modifiedRules.Contains(name)) {
                return this.ruleSetMap[name];
            }

            foreach (grammarRule rule in this.ruleSetMap[name].rules) {
                rule.TransformNodePositions = false;
                rule.Rotate = false;
            }
            return this.ruleSetMap[name];
        }

        //Helper methods from BoGL Desktop
        private grammarRule DeSerializeRuleFromXML(string xmlString) {
            StringReader stringReader = new StringReader(xmlString);
            XmlSerializer ruleDeserializer = new XmlSerializer(typeof(grammarRule));
            grammarRule? newGrammarRule = (grammarRule) ruleDeserializer.Deserialize(stringReader);
            if (newGrammarRule.L == null) {
                newGrammarRule.L = new designGraph();
            } else {
                newGrammarRule.L.internallyConnectGraph();
            }

            if (newGrammarRule.R == null) {
                newGrammarRule.R = new designGraph();
            } else {
                newGrammarRule.R.internallyConnectGraph();
            }

            return newGrammarRule;
        }

        //Start functions for cleaning up rule/ruleset xml
        private string RemoveXAMLns(string str) {
            return str.Replace("xmlns=\"http://schemas.microsoft.com/winfx/2006/xaml/presentation\"", "");
        }

        private static string RemoveIgnorablePrefix(string str) {
            return str.Replace("GraphSynth:", "").Replace("xmlns=\"ignorableUri\"", "");
        }

        private void removeNullWhiteSpaceEmptyLabels(designGraph g) {
            g.globalLabels.RemoveAll(string.IsNullOrWhiteSpace);
            foreach (arc a in g.arcs) {
                a.localLabels.RemoveAll(string.IsNullOrWhiteSpace);
            }

            foreach (node a in g.nodes) {
                a.localLabels.RemoveAll(string.IsNullOrWhiteSpace);
            }

            foreach (hyperarc a in g.hyperarcs) {
                a.localLabels.RemoveAll(string.IsNullOrWhiteSpace);
            }
        }
        //End functions for cleaning up rule/ruleset xml
    }
}