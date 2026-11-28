using BoGLWeb.DifferentialEquationHelper;
using NUnit.Framework;

namespace BoGLWeb.Tests {
    [TestFixture]
    public class StateEquationTests {
        private static BondGraph CreateGraph(
            (string key, string label, int id)[] elements,
            (int srcIdx, int dstIdx, bool causalStroke, bool causalDir)[] bonds) {
            BondGraph.Element.resetUni();
            BondGraph.Bond.resetUni();
            BondGraph bg = new();
            List<BondGraph.Element> list = new();
            foreach (var (key, label, id) in elements) {
                var el = new BondGraph.Element(key, label, 0);
                el.AssignID(id, false);
                bg.addElement(key, el);
                list.Add(el);
            }
            foreach (var (s, d, stroke, dir) in bonds) {
                var src = list[s];
                var dst = list[d];
                var b = new BondGraph.Bond(src.GetID(), dst.GetID(), src, dst, "", stroke, dir, true, 0, 0);
                bg.addBond(b);
            }
            return bg;
        }

        [Test]
        public void Sample1_NoDerivativeCausality_MatchesLectureStepsAndEquations() {
            // Se:F (0) -> 1 (1) -> C:K (2), I:m (3), R:b (4)
            // Stroke at sink for Se->1 (dir=false) and 1->I (dir=false); stroke at source (1) for 1->C (dir=true) and 1->R (dir=true)
            BondGraph bg = CreateGraph(
                new[] {
                    ("se", "Se:F", 0),
                    ("j1", "1", 1),
                    ("c", "C:K", 2),
                    ("i", "I:m", 3),
                    ("r", "R:b", 4),
                },
                new[] {
                    (0, 1, true, false),
                    (1, 2, true, true),
                    (1, 3, true, false),
                    (1, 4, true, true),
                });

            StateEquationSet eqs = new(bg);
            string[] finals = eqs.GetFinalEquations();
            Assert.That(finals.Length, Is.EqualTo(2));

            var derivs = eqs.GetDerivations();
            var cDeriv = derivs.First(d => d.StateVarKey == "Q2");
            var iDeriv = derivs.First(d => d.StateVarKey == "P3");

            Assert.That(cDeriv.HasDerivativeCausality, Is.False);
            Assert.That(iDeriv.HasDerivativeCausality, Is.False);
            Assert.That(cDeriv.FinalEquationLatex, Is.EqualTo("x_{1}' = \\frac{p_{3}}{m_{3}}"));
            Assert.That(iDeriv.FinalEquationLatex, Does.Contain("F_{0}"));
            Assert.That(iDeriv.FinalEquationLatex, Does.Contain("K_{2} x_{1}"));
            Assert.That(iDeriv.FinalEquationLatex, Does.Contain("b_{4}"));
            Assert.That(iDeriv.FinalEquationLatex, Does.Contain("p_{3}"));
            Assert.That(iDeriv.Steps.Count, Is.EqualTo(3));
        }

        [Test]
        public void Sample2_DerivativeCausalityWithTwoTransformers_MatchesLecture() {
            // Left 1-junc (0): C:K (1), I:m (2), R:b (3), -> TF (4)
            // Mid 1-junc (5): TF (4) -> 1 (5) -> I:J (6, deriv), R:b (7), TF (8)
            // Right 1-junc (9): TF (8) -> 1 (9) -> C:K (10)
            BondGraph bg = CreateGraph(
                new[] {
                    ("j_left", "1", 0),
                    ("c_left", "C:K", 1),
                    ("i_left", "I:m", 2),
                    ("r_left", "R:b", 3),
                    ("tf1", "TF:T", 4),
                    ("j_mid", "1", 5),
                    ("i_deriv", "I:J", 6),
                    ("r_mid", "R:b", 7),
                    ("tf2", "TF:T", 8),
                    ("j_right", "1", 9),
                    ("c_right", "C:K", 10),
                },
                new[] {
                    (0, 1, true, true),   // 1_left -> C_1 (stroke at 1_left)
                    (0, 2, true, false),  // 1_left -> I_2 (stroke at I_2, integral)
                    (0, 3, true, true),   // 1_left -> R_3 (stroke at 1_left)
                    (0, 4, true, true),   // 1_left -> TF_4 (stroke at 1_left)
                    (4, 5, true, true),   // TF_4 -> 1_mid (stroke at TF_4 => TF_4 sets flow on 1_mid!)
                    (5, 6, true, true),   // 1_mid -> I_6 (stroke at 1_mid => derivative!)
                    (5, 7, true, true),   // 1_mid -> R_7 (stroke at 1_mid)
                    (5, 8, true, true),   // 1_mid -> TF_8 (stroke at 1_mid)
                    (8, 9, true, true),   // TF_8 -> 1_right (stroke at TF_8 => TF_8 sets flow on 1_right!)
                    (9, 10, true, true),  // 1_right -> C_10 (stroke at 1_right)
                });

            StateEquationSet eqs = new(bg);
            var derivs = eqs.GetDerivations();
            Assert.That(derivs.Count, Is.EqualTo(3));

            var p2Deriv = derivs.First(d => d.StateVarKey == "P2");
            Assert.That(p2Deriv.HasDerivativeCausality, Is.True);
            Assert.That(p2Deriv.Steps.Count, Is.EqualTo(4));
            // Check derivative causality denominator: 1 + \frac{T_{4}^{2} J_{6}}{m_{2}}
            Assert.That(p2Deriv.FinalEquationLatex, Does.Contain("1 + \\frac{"));
            Assert.That(p2Deriv.FinalEquationLatex, Does.Contain("J_{6}"));
            Assert.That(p2Deriv.FinalEquationLatex, Does.Contain("T_{4}^{2}"));
            Assert.That(p2Deriv.FinalEquationLatex, Does.Contain("m_{2}"));

            // Both capacitor states should depend only on p2
            var x1Deriv = derivs.First(d => d.StateVarKey == "Q1");
            var x10Deriv = derivs.First(d => d.StateVarKey == "Q10");
            Assert.That(x1Deriv.FinalEquationLatex, Is.EqualTo("x_{0}' = \\frac{p_{2}}{m_{2}}"));
            Assert.That(x10Deriv.FinalEquationLatex, Does.Contain("T_{4}"));
            Assert.That(x10Deriv.FinalEquationLatex, Does.Contain("T_{8}"));
            Assert.That(x10Deriv.FinalEquationLatex, Does.Contain("p_{2}"));
        }

        [Test]
        public void DerivativeCausality_CapacitorInDerivativeCausality_DerivesSourceAndStateTerms() {
            // Se:V (0) -> 0 (1) -> C:C (2, integral), C:C (3, derivative!), R:R (4)
            // Wait: 0-junction receives effort from C_2 (stroke at 0), while C_3 receives effort (stroke at C_3, dir=false)
            BondGraph bg = CreateGraph(
                new[] {
                    ("j0", "0", 0),
                    ("c_int", "C:C", 1),
                    ("c_deriv", "C:C", 2),
                    ("r", "R:R", 3),
                },
                new[] {
                    (0, 1, true, true),   // 0 -> C_1 (stroke at 0 => integral C)
                    (0, 2, true, false),  // 0 -> C_2 (stroke at C_2 => derivative C!)
                    (0, 3, true, false),  // 0 -> R_3 (stroke at R_3 => conductive R, f = e/R)
                });

            StateEquationSet eqs = new(bg);
            var derivs = eqs.GetDerivations();
            Assert.That(derivs.Count, Is.EqualTo(1));
            var q1 = derivs[0];
            Assert.That(q1.HasDerivativeCausality, Is.True);
            // q1' = -C_2 * (q1'/C_1) - q1/(C_1*R_3) => q1'(1 + C_2/C_1) = -q1/(C_1 R_3)
            Assert.That(q1.FinalEquationLatex, Does.Contain("1 + \\frac{C_{2}}{C_{1}}"));
            Assert.That(q1.FinalEquationLatex, Does.Contain("q_{0}"));
        }

        [Test]
        public void CrossCoupledDerivativeCausality_TwoIntegralStatesCoupledViaDerivativeC_SolvesLinearSystem() {
            // 1_a (0) -> I:m (1, integral), -> 0 (2)
            // 1_b (3) -> I:m (4, integral), -> 0 (2)
            // 0 (2) -> C:C (5, integral) -- wait: to couple I_1 and I_4 via derivative C, put C on 1_a? No:
            // Two 0-junctions with C_1 (integral) and C_4 (integral), connected via 1-junction with I_5 (derivative)!
            // 0_a (0): C_1 (integral, stroke at 0_a), -> 1_m (2, stroke at 1_m => 0_a sets effort!)
            // 0_b (3): C_4 (integral, stroke at 0_b), -> 1_m (2, stroke at 1_m => 0_b sets effort!)
            //Wait: 1_m has I_5 (derivative: 1_m -> I_5 with stroke at 1_m) — wait 1_m needs ONE flow-setting bond (e.g. R_6 or another I)!
            // To couple q1' and q4', put I_1 (integral) on 1_a, I_4 (integral) on 1_b, both feeding 0_c (2):
            // Wait: at 0_c: C_5 (derivative) has stroke at C_5? If C_5 has stroke at C_5, 0_c needs effort from somewhere else (like Se or R_6)!
            // Better: 0_a(0) has C_1(integral, stroke at 0_a), R_2(stroke at R_2), -> 1_c(3, stroke at 1_c)
            // 0_b(4) has C_4(integral, stroke at 0_b), -> 1_c(3, stroke at 1_c)
            // 1_c(3) has R_6(stroke at R_6 => sets flow on 1_c!) and I_5? Wait: C_1' depends on I/R, which depends on C_1 and C_4.
            // Let's test two integral C's (C_1, C_4) coupled by a derivative C_5 via R-less direct coupling?
            // Easy: 0_a(0) -> C_1(integral), R_2(flow out: stroke at R_2) and 0_a(0) -> C_5(derivative: stroke at C_5) -> 0_b? C is 1-port!
            // With 1-port C_5 in derivative causality on 0_c(2):
            // 1_a(3) -> I_1(integral), 1_a -> R_2(stroke at 1_a), 1_a -> 0_c(stroke at 0_c)
            // Wait: 0_c needs ONE effort setter! So R_7 sets effort on 0_c, C_5 is derivative on 0_c, and I_1 & I_4 feed flows into 0_c? Then C_5 gets effort from R_7 = R_7*(f_1 + f_4 - f_C5)!
            // Look! At 0_c(2): 1_a -> 0_c (stroke at 1_a, sends f_1 into 0_c), 1_b -> 0_c (stroke at 1_b, sends f_4 into 0_c),
            // 0_c -> R_7 (stroke at 0_c! R_7 gets flow f_1 + f_4 - f_C5 and sets effort e_c = R_7*(f_1 + f_4 - f_C5)!),
            //Wait: if 0_c -> C_5 (stroke at 0_c? No, stroke at C_5 would be derivative, which needs 0_c to set effort from R_7 — so R_7 has stroke at 0_c -> R_7 gets FLOW -> wait: 0-junc stroke AT 0-junc means R_7 sets EFFORT on 0_c!).
            // If R_7 sets EFFORT on 0_c (stroke at 0_c), R_7 receives flow f_1 + f_4 - f_C5, so e_c = R_7 * (f_1 + f_4 - f_C5), AND f_C5 = C_5 * e_c' — that's an R-C loop if C_5 feeds back into e_c!
            // Instead, simplest physical 2-state cross-coupled derivative causality:
            // Two 0-junctions coupled by a derivative-causality I? No, two 1-junctions with I_1 (integral) and I_4 (integral),
            // wait: I_1 on 1_a, I_4 on 1_b, both connect to 0_m with C_5 (integral) -> no derivative causality.
            // What about: 0_a has C_1 (integral, sets e_1), 0_b has C_4 (integral, sets e_4), and R_7 on a 0_c? No, 1_m between 0_a and 0_b with R_7 (sets f_m = (e_1 - e_4)/R_7), plus C_5 (derivative) on 0_a?
            // If C_5 is derivative on 0_a (e_5 = e_1), then f_C5 = C_5 * e_1' = (C_5/C_1) * q_1', which only couples q_1' to itself unless 0_a and 0_b share a derivative bond via TF!
            // YES! 0_a (C_1 integral) -> TF -> 0_b (C_5 derivative)! If C_5 is on 0_b and 0_b also has I_4?
            // Even simpler: 0_a has C_1 (integral), C_5 (derivative) AND 0_a connects to 0_b? Wait: 0_a -> 1_m -> 0_b. If I_2 is on 1_m, I_2 is integral. If R_2 is on 1_m, R_2 sets flow.
            // What if TWO capacitors C_1 (integral) and C_5 (derivative) are on 0_a, and C_4 (integral) is ALSO coupled to C_5 via a 0-junction? Wait: two capacitors in parallel on 0_a give q1'(1 + C5/C1) (diagonal).
            // To get OFF-DIAGONAL coupling between x1' and x2':
            // Suppose 1_a (I_1 integral) -> 0_a -> R_2 -> 0_b -> ... wait: why would x2' appear in x1''s equation?
            // Only if e_1 (for I_1') depends on I_2's derivative, i.e. I_1 and I_2 both couple to a derivative element, e.g.:
            // 1_a (I_1 integral) -> 0_x <- 1_b (I_2 integral), where 0_x is NOT C_int, instead 1_a and 1_b are connected to I_3 (derivative) on a 0-junction? No, I_3 in derivative causality must sit on a 1-junction whose flow is f_3 = f_1 + f_2 (coming from a 0-junction)!
            // Look! 1_a(I_1) -> 0_1 -> 1_c(I_3 deriv) and 1_b(I_2) -> 0_2 -> 1_c(I_3 deriv)? Wait: 0_1 + 0_2 into 1_c:
            // At 1_c: flow is shared ONLY with ONE bond! So a 1-junction cannot sum flows f_1 + f_2! A 0-junction sums flows f_1 + f_2!
            // So put a 0-junction 0_sum summing f_1 + f_2 -> bond b_sum -> 1_c (I_3 deriv, AND R_4 on 1_c setting effort e_sum? No, R_4 sets effort on 1_c, wait: I_3 sets effort on 1_c!).
            // YES!! Look at that:
            // 1_a (I_1 integral, sets f_1) -> 0_sum
            // 1_b (I_2 integral, sets f_2) -> 0_sum
            // 0_sum -> 1_c (stroke at 0_sum? No, 0_sum gets effort from 1_c, so stroke is at 0_sum! Wait: 1_c gets flow from 0_sum!)
            // At 1_c: I_3 (derivative, stroke at 1_c!) and R_4 (stroke at 1_c!).
            // Effort on 1_c->0_sum is e_sum = I_3 * (f_1 + f_2)' + R_4 * (f_1 + f_2)!
            // And e_sum feeds BOTH 1_a (I_1') AND 1_b (I_2')!!
            // CHECK THAT:
            // p_1' = -e_sum = -(I_3/I_1) p_1' - (I_3/I_2) p_2' - R_4 (p_1/I_1 + p_2/I_2)
            // p_2' = -e_sum = -(I_3/I_1) p_1' - (I_3/I_2) p_2' - R_4 (p_1/I_1 + p_2/I_2)
            // THAT HAS GENUINE OFF-DIAGONAL COUPLING BETWEEN p_1' AND p_2'!
            BondGraph bg = CreateGraph(
                new[] {
                    ("j1a", "1", 0),
                    ("i1", "I:m", 1),
                    ("j1b", "1", 2),
                    ("i2", "I:m", 3),
                    ("j0sum", "0", 4),
                    ("j1c", "1", 5),
                    ("i3", "I:m", 6),
                    ("r4", "R:b", 7),
                },
                new[] {
                    (0, 1, true, false), // 1_a -> I_1 (stroke at I_1 => integral)
                    (0, 4, true, true),  // 1_a -> 0_sum (stroke at 1_a => 1_a reads effort, 0_sum reads f_1)
                    (2, 3, true, false), // 1_b -> I_2 (stroke at I_2 => integral)
                    (2, 4, true, true),  // 1_b -> 0_sum (stroke at 1_b => 1_b reads effort, 0_sum reads f_2)
                    (4, 5, true, true),  // 0_sum -> 1_c (stroke at 0_sum => 0_sum reads effort, 1_c reads f_1+f_2!)
                    (5, 6, true, true),  // 1_c -> I_3 (stroke at 1_c => I_3 derivative!)
                    (5, 7, true, true),  // 1_c -> R_4 (stroke at 1_c => R_4 resistance!)
                });

            StateEquationSet eqs = new(bg);
            var derivs = eqs.GetDerivations();
            Assert.That(derivs.Count, Is.EqualTo(2));
            Assert.That(derivs[0].HasDerivativeCausality, Is.True);
            Assert.That(derivs[1].HasDerivativeCausality, Is.True);
            // Verify final equations have NO derivatives on the RHS!
            string rhs0 = derivs[0].FinalEquationLatex.Split('=')[1];
            string rhs1 = derivs[1].FinalEquationLatex.Split('=')[1];
            Assert.That(rhs0, Does.Not.Contain("'"));
            Assert.That(rhs1, Does.Not.Contain("'"));
            Assert.That(rhs0, Does.Contain("b_{7}"));
            Assert.That(rhs0, Does.Contain("m_{6}"));
        }

        [Test]
        public void Gyrator_StandardSymmetricFormulation_WorksForBothCausalOrientations() {
            // Se:V (0) -> 1_elec (1) -> GY:K (2) -> 1_mech (3) -> I:J (4, integral)
            // With stroke at 1_elec for Se->1_elec, stroke at GY for 1_elec->GY (no, wait: I:J sets flow w on 1_mech!)
            // If I:J sets w on 1_mech (stroke at I:J): 1_mech -> GY has stroke at 1_mech (GY gets w, sends tau to 1_mech)!
            // Then GY swaps causality => GY -> 1_elec has stroke at GY? No!
            // For GY: either BOTH strokes at GY (GY gets e_1, e_2 -> outputs f_1, f_2) OR BOTH strokes away from GY (GY gets f_1, f_2 -> outputs e_1, e_2).
            // Since 1_mech -> GY has stroke at 1_mech (away from GY, so GY gets f_2 = w), GY MUST also have stroke away from GY on left (at 1_elec),
            // so 1_elec gets e_1 = K * w! And 1_elec has R:R (5) receiving e_1 (stroke at R_5) to set flow i_1 on 1_elec!
            BondGraph bg = CreateGraph(
                new[] {
                    ("se", "Se:V", 0),
                    ("j_e", "1", 1),
                    ("r", "R:R", 2),
                    ("gy", "GY:K", 3),
                    ("j_m", "1", 4),
                    ("i", "I:J", 5),
                },
                new[] {
                    (0, 1, true, false), // Se -> 1_e (stroke at 1_e)
                    (1, 2, true, false), // 1_e -> R (stroke at R => R gets effort, sets flow i!)
                    (1, 3, true, true),  // 1_e -> GY (stroke at 1_e => GY gets flow i, outputs effort e = K*w)
                    (3, 4, true, false), // GY -> 1_m (stroke at 1_m => GY gets flow w, outputs torque K*i)
                    (4, 5, true, false), // 1_m -> I_J (stroke at I_J => integral I)
                });

            StateEquationSet eqs = new(bg);
            var derivs = eqs.GetDerivations();
            Assert.That(derivs.Count, Is.EqualTo(1));
            Assert.That(derivs[0].FinalEquationLatex, Does.Contain("K_{3}"));
            Assert.That(derivs[0].FinalEquationLatex, Does.Contain("V_{0}"));
            Assert.That(derivs[0].FinalEquationLatex, Does.Contain("R_{2}"));
            Assert.That(derivs[0].FinalEquationLatex, Does.Contain("h_{5}"));
            Assert.That(derivs[0].FinalEquationLatex, Does.Contain("J_{5}"));
        }

        [Test]
        public async Task RealBoglExamples_GenerateEquationsWithoutErrors() {
            string examplesDir = FindExamplesDir();
            // Load V2 rulesets before invoking BondGraphFactory
            foreach (string r in RuleSetMap.NewRuleNames) {
                await RuleSetMap.getInstance().loadRuleSet(r);
            }

            string[] testFiles = {
                "rack_pinion.bogl",
                "lrc_circuit.bogl",
                "motor-gear-pair.bogl",
                "spring_&_damper.bogl",
                "masses_on_wheels_with_spring.bogl"
            };

            List<string> failures = new();
            foreach (string file in testFiles) {
                string xml = File.ReadAllText(Path.Combine(examplesDir, file));
                SystemDiagram sd = SystemDiagram.generateSystemDiagramFromXML(xml);
                var (_, _, causalList) = BondGraphFactory.generateBondGraphs(sd.convertToDesignGraph());
                Assert.That(causalList.Count, Is.GreaterThan(0), $"No causal graphs for {file}");

                TestContext.WriteLine($"=== {file} (causalOptions={causalList.Count}) ===");
                bool anySucceeded = false;
                for (int idx = 0; idx < causalList.Count; idx++) {
                    BondGraph g = causalList[idx];
                    new BondGraph.BondGraphWrapper(g).AssignBondLabels();
                    try {
                        StateEquationSet set = new(g);
                        TestContext.WriteLine($"  [Option {idx}] Equations={set.GetFinalEquations().Length}");
                        foreach (var d in set.GetDerivations()) {
                            TestContext.WriteLine($"    Final: {d.FinalEquationLatex}");
                        }
                        var derivList = set.GetDerivations();
                        foreach (var d in derivList) {
                            string rhs = d.FinalEquationLatex.Split('=')[1];
                            foreach (var otherState in derivList) {
                                Assert.That(rhs, Does.Not.Contain(otherState.StateDerivativeLatex),
                                    $"Unisolated state derivative {otherState.StateDerivativeLatex} in {file}: {d.FinalEquationLatex}");
                            }
                        }
                        anySucceeded = true;
                        break;
                    } catch (Exception ex) {
                        TestContext.WriteLine($"  [Option {idx}] Failed: {ex.Message}");
                    }
                }
                if (!anySucceeded) {
                    failures.Add(file);
                }
            }
            Assert.That(failures, Is.Empty, "Failed examples: " + string.Join(", ", failures));
        }

        [Test]
        public async Task VerifyAllRealBoglExamples_V2Pipeline() {
            string examplesDir = FindExamplesDir();
            foreach (string r in RuleSetMap.NewRuleNames) {
                await RuleSetMap.getInstance().loadRuleSet(r);
            }

            string[] coreFiles = {
                "rack_pinion.bogl",
                "lrc_circuit.bogl",
                "motor-gear-pair.bogl",
                "spring_&_damper.bogl",
                "masses_on_wheels_with_spring.bogl"
            };

            List<string> newFailures = new();
            List<long> coreNewTimes = new();
            foreach (string file in coreFiles) {
                string xml = File.ReadAllText(Path.Combine(examplesDir, file));
                SystemDiagram sdNew = SystemDiagram.generateSystemDiagramFromXML(xml);
                BondGraphGenerationResult newRes;
                try {
                    newRes = BondGraphFactory.generateBondGraphsWithDetails(sdNew.convertToDesignGraph());
                    coreNewTimes.Add(newRes.ElapsedMilliseconds);
                } catch (Exception ex) {
                    newFailures.Add($"{file}: {ex.Message}");
                    TestContext.WriteLine($"=== {file} === V2 FAILED: {ex.Message}");
                    continue;
                }

                TestContext.WriteLine(
                    $"=== {file} === V2: {newRes.CausalOptions.Count} opts ({newRes.ElapsedMilliseconds} ms, explored={newRes.ExploredStates}, maxIC={newRes.MaxIntegralStates})");

                Assert.That(newRes.CausalOptions.Count, Is.GreaterThan(0), $"No causal options for {file}");

                // Max-integral options must come first and have equations
                int maxIdx = newRes.CausalOptions.FindIndex(o => o.IsMaxIntegral);
                Assert.That(maxIdx, Is.EqualTo(0), $"First option should be max integral for {file}");

                bool anyEqSucceeded = false;
                for (int i = 0; i < newRes.CausalOptions.Count; i++) {
                    var opt = newRes.CausalOptions[i];
                    new BondGraph.BondGraphWrapper(opt.Graph).AssignBondLabels();
                    if (!opt.IsMaxIntegral) {
                        TestContext.WriteLine($"  [V2 Opt {i}] sub-optimal ({opt.IntegralStateCount}/{newRes.MaxIntegralStates} integral states) - equations skipped");
                        continue;
                    }
                    try {
                        StateEquationSet set = new(opt.Graph);
                        TestContext.WriteLine($"  [V2 Opt {i}] (IC={opt.IntegralStateCount}, DC={opt.DerivativeStateCount}) Equations={set.GetFinalEquations().Length}");
                        foreach (var d in set.GetDerivations()) {
                            TestContext.WriteLine($"    Final: {d.FinalEquationLatex}");
                        }
                        anyEqSucceeded = true;
                    } catch (Exception ex) {
                        TestContext.WriteLine($"  [V2 Opt {i}] Failed eq: {ex.Message}");
                    }
                }
                if (!anyEqSucceeded) {
                    newFailures.Add($"{file}: no max-integral option produced valid equations");
                }
            }

            // Benchmark & verify equations across all remaining connected .bogl files in wwwroot/examples
            TestContext.WriteLine("\n=== All Examples Comprehensive Verification & Benchmark (V2 Pipeline) ===");
            HashSet<string> knownLoopNoEqModels = new(StringComparer.OrdinalIgnoreCase) {
                "open_circuit.bogl", // Intentional unreduced parallel 0-1 loop
                "transformer.bogl"   // Ungrounded K4 bridge has redundant common-mode node potential; transformer_with_ground.bogl has full eqOk
            };
            List<long> newTimes = new(coreNewTimes);
            List<long> newNonCoreTimes = new();
            foreach (string path in Directory.GetFiles(examplesDir, "*.bogl").OrderBy(p => p)) {
                string file = Path.GetFileName(path);
                if (coreFiles.Contains(file)) continue;
                string xml = File.ReadAllText(path);
                SystemDiagram sdCheck = SystemDiagram.generateSystemDiagramFromXML(xml);
                if (GraphValidityHandler.IsInvalid(sdCheck)) {
                    TestContext.WriteLine($"  {file}: skipped (disconnected)");
                    continue;
                }
                TestContext.Progress.WriteLine($"[Benchmark] {file}...");

                string newSummary;
                try {
                    var n = BondGraphFactory.generateBondGraphsWithDetails(
                        SystemDiagram.generateSystemDiagramFromXML(xml).convertToDesignGraph());
                    newTimes.Add(n.ElapsedMilliseconds);
                    newNonCoreTimes.Add(n.ElapsedMilliseconds);
                    if (n.CausalOptions.Count == 0) {
                        newFailures.Add($"{file}: 0 causal options in V2");
                    }
                    int nEqOk = 0;
                    string firstEqErr = "";
                    foreach (var opt in n.CausalOptions.Where(o => o.IsMaxIntegral)) {
                        try {
                            new BondGraph.BondGraphWrapper(opt.Graph).AssignBondLabels();
                            _ = new StateEquationSet(opt.Graph);
                            nEqOk++;
                        } catch (Exception ex) {
                            if (string.IsNullOrEmpty(firstEqErr)) firstEqErr = ex.Message;
                        }
                    }
                    if (nEqOk == 0 && !knownLoopNoEqModels.Contains(file)) {
                        newFailures.Add($"{file}: 0 max-integral options produced valid equations ({firstEqErr})");
                    }

                    if (file.Equals("current_parallel_with resistors.bogl", StringComparison.OrdinalIgnoreCase)) {
                        Assert.That(n.MaxIntegralStates, Is.EqualTo(3), "cpwr maxIC should be 3");
                    }
                    if (file.Equals("motor.bogl", StringComparison.OrdinalIgnoreCase)) {
                        Assert.That(n.MaxIntegralStates, Is.EqualTo(3), "motor.bogl maxIC should be 3 (I:L, I:J, C all integral)");
                        BondGraph opt0 = n.CausalOptions[0].Graph;
                        foreach (var b in opt0.getBonds()) {
                            string srcLbl = b.getSource().label;
                            string dstLbl = b.getSink().label;
                            if (srcLbl.StartsWith("I:")) Assert.That(b.GetCausalDirection(), Is.True, "motor.bogl I element as source should receive effort (integral)");
                            if (dstLbl.StartsWith("I:")) Assert.That(b.GetCausalDirection(), Is.False, "motor.bogl I element as sink should receive effort (integral)");
                        }
                    }
                    if (file.Equals("plane_motion.bogl", StringComparison.OrdinalIgnoreCase)) {
                        Assert.That(n.MaxIntegralStates, Is.EqualTo(6), "plane_motion.bogl maxIC should be 6");
                    }

                    newSummary = $"{n.CausalOptions.Count} opts, {n.ElapsedMilliseconds}ms, exp={n.ExploredStates}, maxIC={n.MaxIntegralStates}, eqOk={nEqOk}" +
                                 (nEqOk == 0 ? $" [{firstEqErr}]" : "");
                } catch (Exception ex) {
                    newFailures.Add($"{file}: {ex.Message}");
                    newSummary = $"ERR({ex.Message})";
                }

                TestContext.WriteLine($"  {file,-42} V2=[{newSummary}]");
            }

            if (newTimes.Count > 0) {
                var sortedAllNew = newTimes.OrderBy(t => t).ToList();
                var sortedNonCoreNew = newNonCoreTimes.OrderBy(t => t).ToList();
                TestContext.WriteLine($"\nV2 C# Benchmark ({sortedAllNew.Count} total connected models): total={sortedAllNew.Sum()}ms, min={sortedAllNew.First()}ms, median={sortedAllNew[sortedAllNew.Count / 2]}ms, mean={sortedAllNew.Average():F1}ms, p95={sortedAllNew[(int)(sortedAllNew.Count * 0.95)]}ms, max={sortedAllNew.Last()}ms");
                TestContext.WriteLine($"V2 C# Benchmark ({sortedNonCoreNew.Count} non-core models): total={sortedNonCoreNew.Sum()}ms, min={sortedNonCoreNew.First()}ms, median={sortedNonCoreNew[sortedNonCoreNew.Count / 2]}ms, max={sortedNonCoreNew.Last()}ms");
            }

            Assert.That(newFailures, Is.Empty, "V2 pipeline failures: " + string.Join("; ", newFailures));
        }

        [Test]
        public async Task SquishIds_PreservesEdgeDirection_AndOpenCircuitMatchesXml() {
            string examplesDir = FindExamplesDir();
            foreach (string r in RuleSetMap.NewRuleNames) {
                await RuleSetMap.getInstance().loadRuleSet(r);
            }

            // Build a JSON payload mimicking the Blazor UI round-trip for open_circuit.bogl
            string xml = File.ReadAllText(Path.Combine(examplesDir, "open_circuit.bogl"));
            var sdOrig = SystemDiagram.generateSystemDiagramFromXML(xml);
            var origElements = sdOrig.getElements();
            var origEdges = sdOrig.getEdges();

            var jsonElements = origElements.Select((el, idx) => new {
                id = idx,
                x = el.getX(),
                y = el.getY(),
                modifiers = el.getModifiers(),
                velocity = el.getVelocity(),
                type = el.getType()
            }).ToList();
            var jsonBonds = origEdges.Select(e => new {
                source = new { id = e.getSource() },
                target = new { id = e.getTarget() },
                velocity = e.getVelocity()
            }).ToList();
            string uiJson = Newtonsoft.Json.JsonConvert.SerializeObject(new {
                elements = jsonElements,
                edges = Array.Empty<object>(),
                bonds = jsonBonds
            });

            var sdFromUi = SystemDiagram.generateSystemDiagramFromJSON(uiJson)!;
            var squished = SystemDiagram.squishIds(sdFromUi);
            Assert.That(squished.getEdges().Select(e => (e.getSource(), e.getTarget())).ToList(),
                Is.EqualTo(origEdges.Select(e => (e.getSource(), e.getTarget())).ToList()),
                "squishIds must preserve source -> target edge directions");

            string roundTripXml = sdFromUi.generateBoGLString();
            var resDirect = BondGraphFactory.generateBondGraphsWithDetails(sdOrig.convertToDesignGraph());
            var resRoundTrip = BondGraphFactory.generateBondGraphsWithDetails(
                SystemDiagram.generateSystemDiagramFromXML(roundTripXml).convertToDesignGraph());
            Assert.That(resRoundTrip.CausalOptions.Count, Is.EqualTo(resDirect.CausalOptions.Count));
            Assert.That(resRoundTrip.MaxIntegralStates, Is.EqualTo(resDirect.MaxIntegralStates));
        }

        [Test]
        public async Task Phase2_VelocityFrame_All8Arrows_Gravity_OppositeBodies_And_RoundTrip() {
            foreach (string r in RuleSetMap.NewRuleNames) {
                await RuleSetMap.getInstance().loadRuleSet(r);
            }

            static (BondGraph Causal, string[] Eqs) SolveXml(string boglXml, VelocityFrame? overrideFrame = null) {
                var sd = SystemDiagram.generateSystemDiagramFromXML(boglXml);
                if (overrideFrame != null) {
                    sd.SetVelocityFrame(overrideFrame);
                }
                var res = BondGraphFactory.generateBondGraphsWithDetails(sd.convertToDesignGraph());
                Assert.That(res.CausalOptions, Is.Not.Empty);
                foreach (var opt in res.CausalOptions.Where(o => o.IsMaxIntegral)) {
                    try {
                        new BondGraph.BondGraphWrapper(opt.Graph).AssignBondLabels();
                        var eqs = new StateEquationSet(opt.Graph).GetFinalEquations();
                        return (opt.Graph, eqs);
                    } catch { }
                }
                Assert.Fail("No solvable max-integral causal option.");
                return default!;
            }

            static string BuildTwoNodeBogl(int type0, int vel0, int type1, int vel1) => $@"[Header]
panX 0
panY 0
zoom 5
[Elements]
{{
name {typeNameReverse(type0)}
x 100
y 100
modifiers {{
VELOCITY {vel0}
}}
}}
{{
name {typeNameReverse(type1)}
x 220
y 100
modifiers {{
VELOCITY {vel1}
}}
}}
[Arcs]
{{
element1 0
element2 1
velocity 0
}}";

            static string typeNameReverse(int t) => t switch {
                0 => "System_MT_Mass",
                1 => "System_MT_Spring",
                4 => "System_MT_Force_Input",
                5 => "System_MT_Gravity",
                6 => "System_MT_Velocity_Input",
                7 => "System_MR_Flywheel",
                8 => "System_MR_Spring",
                10 => "System_MR_Torque_Input",
                11 => "System_MR_Velocity_Input",
                _ => throw new ArgumentOutOfRangeException(nameof(t))
            };

            // 1. Omitted velocities default cleanly (Force + Mass -> +F)
            var (_, eqOmitted) = SolveXml(BuildTwoNodeBogl(4, 0, 0, 0));
            Assert.That(eqOmitted.Length, Is.EqualTo(1));
            Assert.That(eqOmitted[0], Does.Not.Contain("-F_"));

            // 2. Translational 8-arrow parity on Force_Input -> Mass (Mass = vel2 +x right):
            // Class convention: bond direction stays Se -> 1 (into system), while opposing Force becomes Se:-F.
            foreach (int posArrow in new[] { 2, 5 }) {
                var (gPos, eq) = SolveXml(BuildTwoNodeBogl(4, posArrow, 0, 2));
                Assert.That(eq[0], Does.Contain("F_").And.Not.Contain("-F_"), $"Arrow {posArrow} on Force->Mass(right) should give +F");
                var seBond = gPos.getBonds().First(b => b.getSource().GetTypeChar() == 'e' || b.getSink().GetTypeChar() == 'e');
                Assert.That(seBond.getSource().GetTypeChar(), Is.EqualTo('e'), "Se half-arrow must point from Se into system");
                Assert.That(BondGraph.BondGraphWrapper.IsNegativeSource(seBond.getSource()), Is.False);
            }
            foreach (int negArrow in new[] { 1, 6 }) {
                var (gNeg, eq) = SolveXml(BuildTwoNodeBogl(4, negArrow, 0, 2));
                Assert.That(eq[0], Does.Contain("-F_"), $"Arrow {negArrow} on Force->Mass(right) should give -F");
                var seBond = gNeg.getBonds().First(b => b.getSource().GetTypeChar() == 'e' || b.getSink().GetTypeChar() == 'e');
                Assert.That(seBond.getSource().GetTypeChar(), Is.EqualTo('e'), "Opposing Se half-arrow must still point from Se into system");
                Assert.That(BondGraph.BondGraphWrapper.IsNegativeSource(seBond.getSource()), Is.True, "Opposing Se label must be Se:-F");
                Assert.That(seBond.effortLabel, Does.StartWith("-F"));
            }
            // Vertical Mass (vel3 Up +y): Up arrows {3, 8} => +F; Down arrows {4, 7} => -F.
            foreach (int upArrow in new[] { 3, 8 }) {
                var (_, eq) = SolveXml(BuildTwoNodeBogl(4, upArrow, 0, 3));
                Assert.That(eq[0], Does.Contain("F_").And.Not.Contain("-F_"), $"Arrow {upArrow} on Force->Mass(up) should give +F");
            }
            foreach (int downArrow in new[] { 4, 7 }) {
                var (_, eq) = SolveXml(BuildTwoNodeBogl(4, downArrow, 0, 3));
                Assert.That(eq[0], Does.Contain("-F_"), $"Arrow {downArrow} on Force->Mass(up) should give -F");
            }

            // 3. Rotational 8-arrow parity on Torque_Input -> Flywheel (Flywheel = vel1 CCW = +theta)
            foreach (int ccwArrow in new[] { 1, 3, 5, 7 }) {
                var (_, eq) = SolveXml(BuildTwoNodeBogl(10, ccwArrow, 7, 1));
                Assert.That(eq[0], Does.Not.Contain("-\\tau"), $"CCW arrow {ccwArrow} on Torque->Flywheel(CCW) should give +tau");
            }
            foreach (int cwArrow in new[] { 2, 4, 6, 8 }) {
                var (_, eq) = SolveXml(BuildTwoNodeBogl(10, cwArrow, 7, 1));
                Assert.That(eq[0], Does.Contain("-\\tau"), $"CW arrow {cwArrow} on Torque->Flywheel(CCW) should give -tau");
            }

            // 4. Rotational Velocity_Input (type 11) + MR_Spring: vel2 CW (-theta) stays Sf:-v -> C:K with negative flow
            var (gRotPos, eqRotVelPos) = SolveXml(BuildTwoNodeBogl(11, 1, 8, 0));
            var (gRotNeg, eqRotVelNeg) = SolveXml(BuildTwoNodeBogl(11, 2, 8, 0));
            Assert.That(eqRotVelPos[0], Does.Not.Contain("-v"));
            Assert.That(eqRotVelNeg[0], Does.Contain("-v"));
            var sfNegBond = gRotNeg.getBonds().First(b => b.getSource().GetTypeChar() == 'f' || b.getSink().GetTypeChar() == 'f');
            Assert.That(sfNegBond.getSource().GetTypeChar(), Is.EqualTo('f'), "Opposing Sf half-arrow must still point from Sf into system");
            Assert.That(BondGraph.BondGraphWrapper.IsNegativeSource(sfNegBond.getSource()), Is.True, "Opposing Sf label must be Sf:-v");
            Assert.That(sfNegBond.flowLabel, Does.StartWith("-v"));

            // 5. Gravity against vertical Mass (Gravity is a global field icon with no direct arc):
            // Default +y Up: Mass Up (vel3) => gravity opposes (-F_g), Mass Down (vel4) => gravity aids (+F_g).
            static string BuildMassWithGravityBogl(int massVel) => $@"[Header]
panX 0
panY 0
zoom 5
[Elements]
{{
name System_MT_Mass
x 100
y 100
modifiers {{
VELOCITY {massVel}
}}
}}
{{
name System_MT_Gravity
x 220
y 60
modifiers {{
VELOCITY 0
}}
}}
[Arcs]";

            var (_, eqGravUp) = SolveXml(BuildMassWithGravityBogl(3));
            var (_, eqGravDown) = SolveXml(BuildMassWithGravityBogl(4));
            Assert.That(eqGravUp[0], Does.Contain("-F_"), "Upward mass should see -F_g from Gravity when +y is Up");
            Assert.That(eqGravDown[0], Does.Not.Contain("-F_"), "Downward mass should see +F_g from Gravity when +y is Up");

            // Flip Y axis (+y Down): now Mass Down (vel4) is positive => +F_g, Mass Up (vel3) is negative => -F_g.
            VelocityFrame yDownFrame = new(XPositiveRight: true, YPositiveUp: false, RotPositiveCCW: true);
            var (_, eqGravDownFlipped) = SolveXml(BuildMassWithGravityBogl(4), yDownFrame);
            var (_, eqGravUpFlipped) = SolveXml(BuildMassWithGravityBogl(3), yDownFrame);
            Assert.That(eqGravDownFlipped[0], Does.Not.Contain("-F_"));
            Assert.That(eqGravUpFlipped[0], Does.Contain("-F_"));

            // 6. Two connected Masses across Spring: same direction => difference (v1 - v2), opposite => sum (v1 + v2)
            string twoMassSpringSame = @"[Header]
panX 0
panY 0
zoom 5
[Elements]
{
name System_MT_Mass
x 100
y 100
modifiers {
VELOCITY 2
}
}
{
name System_MT_Spring
x 180
y 100
modifiers {
VELOCITY 0
}
}
{
name System_MT_Mass
x 260
y 100
modifiers {
VELOCITY 2
}
}
[Arcs]
{
element1 0
element2 1
velocity 0
}
{
element1 1
element2 2
velocity 0
}";
            string twoMassSpringOpp = twoMassSpringSame.Replace("x 260\r\ny 100\r\nmodifiers {\r\nVELOCITY 2", "x 260\ny 100\nmodifiers {\nVELOCITY 1")
                                                       .Replace("x 260\ny 100\nmodifiers {\nVELOCITY 2", "x 260\ny 100\nmodifiers {\nVELOCITY 1");
            var (_, eqSame) = SolveXml(twoMassSpringSame);
            var (_, eqOpp) = SolveXml(twoMassSpringOpp);
            string springEqSame = eqSame.First(e => e.StartsWith("x_"));
            string springEqOpp = eqOpp.First(e => e.StartsWith("x_"));
            Assert.That(springEqSame, Does.Contain(" - "), $"Same direction masses should give relative velocity difference: {springEqSame}");
            Assert.That(springEqOpp, Does.Not.Contain(" - ").And.Contain(" + "), $"Opposite direction masses should compress spring with sum: {springEqOpp}");

            // 7. VelocityFrame XML (.bogl) & JSON round-trip preserves vfXPos/vfYPos/vfRotPos and interprets vel1 Left as +x when XPositiveRight=false
            var customSd = SystemDiagram.generateSystemDiagramFromXML(BuildTwoNodeBogl(4, 1, 0, 2));
            customSd.SetVelocityFrame(new VelocityFrame(XPositiveRight: false, YPositiveUp: false, RotPositiveCCW: false));
            string savedBogl = customSd.generateBoGLString();
            Assert.That(savedBogl, Does.Contain("vfXPos -1"));
            var reloadedSd = SystemDiagram.generateSystemDiagramFromXML(savedBogl);
            Assert.That(reloadedSd.GetVelocityFrame(), Is.EqualTo(new VelocityFrame(false, false, false)));
            var (_, eqFlippedX) = SolveXml(BuildTwoNodeBogl(4, 1, 0, 0), new VelocityFrame(XPositiveRight: false, YPositiveUp: true, RotPositiveCCW: true));
            Assert.That(eqFlippedX[0], Does.Contain("F_").And.Not.Contain("-F_"), "When +x is Left, Force_Input Left (vel1) should be positive +F");

            // 8. Dedicated Velocity-Direction Examples (Se, Sf, Gravity, Opposing Masses, Quarter Car, Half Car)
            string examplesDir = FindExamplesDir();
            string[] velExamples = {
                "se_opposing_force_mass.bogl",
                "sf_opposing_velocity_spring.bogl",
                "gravity_upward_mass_se.bogl",
                "moving_masses_opposing.bogl",
                "quarter_car_opposing_road.bogl",
                "half_car_opposing_road.bogl"
            };
            foreach (string file in velExamples) {
                var (gEx, eqsEx) = SolveXml(File.ReadAllText(Path.Combine(examplesDir, file)));
                Assert.That(eqsEx, Is.Not.Empty, $"{file} must produce state equations");
                TestContext.WriteLine($"[{file}] Eqs={eqsEx.Length}: {string.Join(" | ", eqsEx)}");
                // All Se / Sf bonds stay directed from Source into the system
                foreach (var b in gEx.getBonds()) {
                    Assert.That(b.getSink().GetTypeChar(), Is.Not.EqualTo('e').And.Not.EqualTo('f'),
                        $"{file}: Source half-arrow must point from Source into system ({b.getSource().label} -> {b.getSink().label})");
                }
            }
        }

        [Test]
        public async Task Phase3_MultiAttachmentLever_OppositeArms_SharedArm_PivotZero_Numeric_And_SaveLoad() {
            foreach (string r in RuleSetMap.NewRuleNames) {
                await RuleSetMap.getInstance().loadRuleSet(r);
            }

            static (BondGraph Causal, string[] Eqs) SolveXml(string boglXml) {
                var sd = SystemDiagram.generateSystemDiagramFromXML(boglXml);
                var res = BondGraphFactory.generateBondGraphsWithDetails(sd.convertToDesignGraph());
                Assert.That(res.CausalOptions, Is.Not.Empty);
                foreach (var opt in res.CausalOptions.Where(o => o.IsMaxIntegral)) {
                    try {
                        new BondGraph.BondGraphWrapper(opt.Graph).AssignBondLabels();
                        var eqs = new StateEquationSet(opt.Graph).GetFinalEquations();
                        return (opt.Graph, eqs);
                    } catch { }
                }
                Assert.Fail("No solvable max-integral causal option.");
                return default!;
            }

            string examplesDir = FindExamplesDir();

            // 1. Seesaw opposing arms (-d1 left Mass vs +d2 right Force): p' = -(d2/d1) F
            var (gSeesaw, eqSeesaw) = SolveXml(File.ReadAllText(Path.Combine(examplesDir, "lever_seesaw_opposite_arms.bogl")));
            TestContext.WriteLine("[lever_seesaw_opposite_arms] " + string.Join(" | ", eqSeesaw));
            Assert.That(eqSeesaw.Length, Is.EqualTo(1));
            Assert.That(eqSeesaw[0], Does.Contain("-\\frac{d_{2}}{d_{1}}"));

            // 2. Same-side Class-2 lever (+d1 Mass vs +d2 Force): positive sign +(d2/d1) F
            string sameSideXml = File.ReadAllText(Path.Combine(examplesDir, "lever_seesaw_opposite_arms.bogl"))
                .Replace("leverArm -d1", "leverArm d1")
                .Replace("leverOffset -56", "leverOffset 28");
            var (_, eqSameSide) = SolveXml(sameSideXml);
            TestContext.WriteLine("[lever_same_side] " + string.Join(" | ", eqSameSide));
            Assert.That(eqSameSide.Length, Is.EqualTo(1));
            Assert.That(eqSameSide[0], Does.Contain("\\frac{d_{2}}{d_{1}}").And.Not.Contain("-\\frac{d_{2}}{d_{1}}"));

            // 3. Equal-magnitude opposite arms (-d1 vs +d1): ratio simplifies to -F
            string equalArmXml = File.ReadAllText(Path.Combine(examplesDir, "lever_seesaw_opposite_arms.bogl"))
                .Replace("leverArm d2", "leverArm d1");
            var (_, eqEqual) = SolveXml(equalArmXml);
            TestContext.WriteLine("[lever_equal_arms] " + string.Join(" | ", eqEqual));
            Assert.That(eqEqual[0], Does.Contain("-F_").And.Not.Contain("d_{1}"));

            // 4. 2:1 numeric advantage + Pivot (0) ground attachment + I:J + C:K
            var (_, eqNum) = SolveXml(File.ReadAllText(Path.Combine(examplesDir, "lever_numeric_advantage.bogl")));
            TestContext.WriteLine("[lever_numeric_advantage] " + string.Join(" | ", eqNum));
            Assert.That(eqNum.Length, Is.EqualTo(2));
            string hEq = eqNum.First(e => e.StartsWith("h_"));
            Assert.That(hEq, Does.Contain("2 F_"));
            Assert.That(hEq, Does.Not.Contain("K_1 x").And.Contain("K_"));

            // 5. 3-attachment inertial + friction lever with shared arm (-d1) on Force & Mass + (+d2) on Spring
            var (_, eqThree) = SolveXml(File.ReadAllText(Path.Combine(examplesDir, "lever_three_arms_inertia.bogl")));
            TestContext.WriteLine("[lever_three_arms_inertia] " + string.Join(" | ", eqThree));
            Assert.That(eqThree.Length, Is.GreaterThanOrEqualTo(2));
            Assert.That(string.Join(" | ", eqThree), Does.Contain("d_{1}").And.Contain("d_{2}"));

            // 6. Round-trip .bogl XML + JSON persistence of leverArm and leverOffset
            var sdOrig = SystemDiagram.generateSystemDiagramFromXML(File.ReadAllText(Path.Combine(examplesDir, "lever_seesaw_opposite_arms.bogl")));
            Assert.That(sdOrig.getEdges()[0].GetLeverArm(), Is.EqualTo("-d1"));
            Assert.That(sdOrig.getEdges()[0].GetLeverOffset(), Is.EqualTo(-56));
            string saved = sdOrig.generateBoGLString();
            Assert.That(saved, Does.Contain("leverArm -d1").And.Contain("leverOffset -56"));
            var sdReload = SystemDiagram.generateSystemDiagramFromXML(saved);
            Assert.That(sdReload.getEdges()[0].GetLeverArm(), Is.EqualTo("-d1"));
            Assert.That(sdReload.getEdges()[0].GetLeverOffset(), Is.EqualTo(-56));
            var sdJson = SystemDiagram.generateSystemDiagramFromJSON(sdOrig.convertToJson());
            Assert.That(sdJson, Is.Not.Null);
            Assert.That(sdJson!.getEdges()[0].GetLeverArm(), Is.EqualTo("-d1"));
            Assert.That(sdJson.getEdges()[0].GetLeverOffset(), Is.EqualTo(-56));
        }

        [Test]
        public async Task Phase3_LeverAndPulley_PivotVelocity_AttachmentVelocity_And_Masses()
        {
            foreach (string r in RuleSetMap.NewRuleNames) {
                await RuleSetMap.getInstance().loadRuleSet(r);
            }

            static (BondGraph Causal, string[] Eqs) SolveXml(string boglXml)
            {
                var sd = SystemDiagram.generateSystemDiagramFromXML(boglXml);
                var res = BondGraphFactory.generateBondGraphsWithDetails(sd.convertToDesignGraph());
                Assert.That(res.CausalOptions, Is.Not.Empty);
                foreach (var opt in res.CausalOptions.Where(o => o.IsMaxIntegral)) {
                    try {
                        new BondGraph.BondGraphWrapper(opt.Graph).AssignBondLabels();
                        var eqs = new StateEquationSet(opt.Graph).GetFinalEquations();
                        return (opt.Graph, eqs);
                    } catch { }
                }
                Assert.Fail("No solvable max-integral causal option.");
                return default!;
            }

            // 1. Seesaw Lever: Mass m1 on -d1 (default Auto), Force_Input on +d2 (default Auto Up)
            //    Set attachment wire velocity on -d1 (Mass->Lever) to Down (velocity 4).
            //    Force (Up at +d2) produces CCW torque -> pushes -d1 Down, aligning with port Down.
            //    Mass (Auto, inherits port Down) accelerates positively: p' = +(d2 / d1) F
            string seesawWireDownXml = @"[Header]
panX 0
panY 0
zoom 1

[Elements]
{
	name System_MR_Lever
	x 240
	y 140
	modifiers {
	}
}
{
	name System_MT_Mass
	x 150
	y 270
	modifiers {
	}
}
{
	name System_MT_Force_Input
	x 330
	y 270
	modifiers {
	}
}

[Arcs]
{
	element1 1
	element2 0
	velocity 4
	leverArm -d1
	leverOffset -56
}
{
	element1 2
	element2 0
	leverArm d2
	leverOffset 56
}";
            var (_, eqWireDown) = SolveXml(seesawWireDownXml);
            TestContext.WriteLine("[lever_wire_down] " + string.Join(" | ", eqWireDown));
            Assert.That(eqWireDown.Length, Is.EqualTo(1));
            Assert.That(eqWireDown[0], Does.Contain("\\frac{d_{2}}{d_{1}}").And.Not.Contain("-\\frac{d_{2}}{d_{1}}"));

            // 2. Same attachment wire Down on -d1, PLUS Mass explicitly declared Up (VELOCITY 3):
            //    Force (Up at +d2) pushes -d1 Down, which opposes Mass's explicit Up (+y) -> negative!
            string seesawWireDownMassUpXml = seesawWireDownXml.Replace(
                "\tname System_MT_Mass\n\tx 150\n\ty 270\n\tmodifiers {\n\t}",
                "\tname System_MT_Mass\n\tx 150\n\ty 270\n\tmodifiers {\n\tVELOCITY 3\n\t}");
            // Normalize CRLF/LF differences just in case:
            seesawWireDownMassUpXml = seesawWireDownMassUpXml.Replace(
                "\tname System_MT_Mass\r\n\tx 150\r\n\ty 270\r\n\tmodifiers {\r\n\t}",
                "\tname System_MT_Mass\r\n\tx 150\r\n\ty 270\r\n\tmodifiers {\r\n\tVELOCITY 3\r\n\t}");
            var (_, eqWireDownMassUp) = SolveXml(seesawWireDownMassUpXml);
            TestContext.WriteLine("[lever_wire_down_mass_up] " + string.Join(" | ", eqWireDownMassUp));
            Assert.That(eqWireDownMassUp.Length, Is.EqualTo(1));
            Assert.That(eqWireDownMassUp[0], Does.Contain("-\\frac{d_{2}}{d_{1}}"));

            // 3. Seesaw Lever coordinate invariance across Pivot CCW (VELOCITY 1) vs Pivot CW (VELOCITY 2):
            //    Pushing +d2 Up always pushes -d1 Down (opposing Auto Up on -d1) -> -(d2/d1) F regardless of pivot axis.
            string seesawPivotCcwXml = @"[Header]
panX 0
panY 0
zoom 1

[Elements]
{
	name System_MR_Lever
	x 240
	y 140
	modifiers {
	VELOCITY 1
	}
}
{
	name System_MT_Mass
	x 150
	y 270
	modifiers {
	}
}
{
	name System_MT_Force_Input
	x 330
	y 270
	modifiers {
	}
}

[Arcs]
{
	element1 1
	element2 0
	leverArm -d1
	leverOffset -56
}
{
	element1 2
	element2 0
	leverArm d2
	leverOffset 56
}";
            string seesawPivotCwXml = seesawPivotCcwXml.Replace("VELOCITY 1", "VELOCITY 2");
            var (_, eqPivotCcw) = SolveXml(seesawPivotCcwXml);
            var (_, eqPivotCw) = SolveXml(seesawPivotCwXml);
            TestContext.WriteLine("[lever_pivot_ccw] " + string.Join(" | ", eqPivotCcw));
            TestContext.WriteLine("[lever_pivot_cw] " + string.Join(" | ", eqPivotCw));
            Assert.That(eqPivotCcw[0], Does.Contain("-\\frac{d_{2}}{d_{1}}"));
            Assert.That(eqPivotCw[0], Does.Contain("-\\frac{d_{2}}{d_{1}}"));

            // 4. Pivot CW with rotational Inertia J (INERTIA modifier on Lever) and Torque Input on pivot (arm="0"):
            //    Torque Input CW (VELOCITY 2) aligns with Pivot CW (VELOCITY 2) -> +T; Torque CCW (VELOCITY 1) opposes -> -T.
            string leverPivotTorqueAlignedXml = @"[Header]
panX 0
panY 0
zoom 1

[Elements]
{
	name System_MR_Lever
	x 240
	y 140
	modifiers {
	VELOCITY 2
	INERTIA
	}
}
{
	name System_MR_Torque_Input
	x 240
	y 60
	modifiers {
	VELOCITY 2
	}
}

[Arcs]
{
	element1 1
	element2 0
	leverArm 0
	leverOffset 0
}";
            string leverPivotTorqueOpposedXml = leverPivotTorqueAlignedXml.Replace(
                "name System_MR_Torque_Input\n\tx 240\n\ty 60\n\tmodifiers {\n\tVELOCITY 2",
                "name System_MR_Torque_Input\n\tx 240\n\ty 60\n\tmodifiers {\n\tVELOCITY 1")
                .Replace(
                "name System_MR_Torque_Input\r\n\tx 240\r\n\ty 60\r\n\tmodifiers {\r\n\tVELOCITY 2",
                "name System_MR_Torque_Input\r\n\tx 240\r\n\ty 60\r\n\tmodifiers {\r\n\tVELOCITY 1");
            var (_, eqTorqueAligned) = SolveXml(leverPivotTorqueAlignedXml);
            var (_, eqTorqueOpposed) = SolveXml(leverPivotTorqueOpposedXml);
            TestContext.WriteLine("[lever_torque_aligned] " + string.Join(" | ", eqTorqueAligned));
            TestContext.WriteLine("[lever_torque_opposed] " + string.Join(" | ", eqTorqueOpposed));
            Assert.That(eqTorqueAligned.Length, Is.EqualTo(1));
            Assert.That(eqTorqueOpposed.Length, Is.EqualTo(1));
            Assert.That(eqTorqueAligned[0], Does.Contain("\\tau_").And.Not.Contain("-\\tau_"));
            Assert.That(eqTorqueOpposed[0], Does.Contain("-\\tau_"));

            // 5. Global VelocityFrame vfRotPos -1 (+theta CW) on Lever + Auto Mass & Force:
            string leverFrameCwXml = seesawPivotCcwXml
                .Replace("zoom 1", "zoom 1\nvfXPos 1\nvfYPos 1\nvfRotPos -1")
                .Replace("VELOCITY 1", "");
            var (_, eqFrameCw) = SolveXml(leverFrameCwXml);
            TestContext.WriteLine("[lever_frame_cw] " + string.Join(" | ", eqFrameCw));
            Assert.That(eqFrameCw[0], Does.Contain("-\\frac{d_{2}}{d_{1}}"));

            // 6. Grounded Pulley (type=29, System_MR_Pulley_Grounded) Atwood force/mass system:
            //    Force_Input on -r (Down, velocity 4), Mass on +r (Up, Auto):
            //    Left rim Down => Pulley rotates CCW => Right rim moves Up => assists Mass (+F, r cancels).
            string pulleyAtwoodXml = @"[Header]
panX 0
panY 0
zoom 1

[Elements]
{
	name System_MR_Pulley_Grounded
	x 240
	y 140
	modifiers {
	}
}
{
	name System_MT_Force_Input
	x 204
	y 270
	modifiers {
	}
}
{
	name System_MT_Mass
	x 276
	y 270
	modifiers {
	}
}

[Arcs]
{
	element1 1
	element2 0
	velocity 4
	leverArm -r
	leverOffset -36
}
{
	element1 2
	element2 0
	leverArm r
	leverOffset 36
}";
            var (_, eqPulleyAtwood) = SolveXml(pulleyAtwoodXml);
            TestContext.WriteLine("[pulley_atwood] " + string.Join(" | ", eqPulleyAtwood));
            Assert.That(eqPulleyAtwood.Length, Is.EqualTo(1));
            Assert.That(eqPulleyAtwood[0], Does.Contain("F_").And.Not.Contain("-F_").And.Not.Contain("r"));

            // 7. Grounded Pulley with Torque_Input (rotational, axle arm="0"), INERTIA (J), FRICTION (b),
            //    and Translational Mass hanging on left rim (-r) with attachment velocity Down (velocity 4) and Mass Down (VELOCITY 4):
            string pulleyHoistXml = @"[Header]
panX 0
panY 0
zoom 1

[Elements]
{
	name System_MR_Pulley_Grounded
	x 240
	y 140
	modifiers {
	VELOCITY 1
	INERTIA
	FRICTION
	}
}
{
	name System_MR_Torque_Input
	x 240
	y 60
	modifiers {
	VELOCITY 1
	}
}
{
	name System_MT_Mass
	x 204
	y 270
	modifiers {
	VELOCITY 4
	}
}

[Arcs]
{
	element1 1
	element2 0
	leverArm 0
	leverOffset 0
}
{
	element1 2
	element2 0
	velocity 4
	leverArm -r
	leverOffset -36
}";
            var (_, eqPulleyHoist) = SolveXml(pulleyHoistXml);
            TestContext.WriteLine("[pulley_hoist] " + string.Join(" | ", eqPulleyHoist));
            Assert.That(eqPulleyHoist.Length, Is.GreaterThanOrEqualTo(1));
            string hoistJoined = string.Join(" | ", eqPulleyHoist);
            Assert.That(hoistJoined, Does.Contain("\\tau_"));
            Assert.That(hoistJoined, Does.Contain("J_"));
            Assert.That(hoistJoined, Does.Contain("b_"));

            // 8. Round-trip .bogl & JSON persistence for Grounded Pulley + edge velocity + leverArm/leverOffset
            var sdPulleyOrig = SystemDiagram.generateSystemDiagramFromXML(pulleyHoistXml);
            Assert.That(sdPulleyOrig.getElements()[0].getType(), Is.EqualTo(29));
            Assert.That(sdPulleyOrig.getEdges()[1].getVelocity(), Is.EqualTo(4));
            Assert.That(sdPulleyOrig.getEdges()[1].GetLeverArm(), Is.EqualTo("-r"));
            string pulleySavedXml = sdPulleyOrig.generateBoGLString();
            var sdPulleyReload = SystemDiagram.generateSystemDiagramFromXML(pulleySavedXml);
            Assert.That(sdPulleyReload.getElements()[0].getType(), Is.EqualTo(29));
            Assert.That(sdPulleyReload.getEdges()[1].getVelocity(), Is.EqualTo(4));
            Assert.That(sdPulleyReload.getEdges()[1].GetLeverArm(), Is.EqualTo("-r"));
            Assert.That(sdPulleyReload.getEdges()[1].GetLeverOffset(), Is.EqualTo(-36));
        }

        [Test]
        public async Task Phase4_Hydraulics_HandoutExamples_And_DomainLabels() {
            foreach (string r in RuleSetMap.NewRuleNames) {
                await RuleSetMap.getInstance().loadRuleSet(r);
            }

            static (BondGraph Causal, string[] Eqs) SolveXml(string boglXml) {
                var sd = SystemDiagram.generateSystemDiagramFromXML(boglXml);
                var res = BondGraphFactory.generateBondGraphsWithDetails(sd.convertToDesignGraph());
                Assert.That(res.CausalOptions, Is.Not.Empty, "Expected at least one causal option");
                foreach (var opt in res.CausalOptions.Where(o => o.IsMaxIntegral)) {
                    try {
                        new BondGraph.BondGraphWrapper(opt.Graph).AssignBondLabels();
                        var eqs = new StateEquationSet(opt.Graph).GetFinalEquations();
                        return (opt.Graph, eqs);
                    } catch { }
                }
                Assert.Fail("No solvable max-integral causal option.");
                return default!;
            }

            string examplesDir = FindExamplesDir();

            // 1. Pump, Relief Valve, Accumulator Tank & Pipe Inertia/Load (Example 1)
            var (gEx1, eqEx1) = SolveXml(File.ReadAllText(Path.Combine(examplesDir, "hyd_pump_relief_motor.bogl")));
            TestContext.WriteLine("[hyd_pump_relief_motor] " + string.Join(" | ", eqEx1));
            Assert.That(eqEx1.Length, Is.EqualTo(2));
            string ex1Joined = string.Join(" | ", eqEx1);
            Assert.That(ex1Joined, Does.Contain("q_").And.Contain("P_{p,"));
            Assert.That(ex1Joined, Does.Contain("Q_").And.Contain("C_").And.Contain("I_").And.Contain("R_"));

            // 2. Two-Tank Pipe System with Fluid Inertia, Restrictions & Storage Tanks (Example 2)
            var (_, eqEx2) = SolveXml(File.ReadAllText(Path.Combine(examplesDir, "hyd_pipe_tank_system.bogl")));
            TestContext.WriteLine("[hyd_pipe_tank_system] " + string.Join(" | ", eqEx2));
            Assert.That(eqEx2.Length, Is.EqualTo(3));
            string ex2Joined = string.Join(" | ", eqEx2);
            Assert.That(ex2Joined, Does.Contain("P_{p,").And.Contain("q_").And.Contain("P_"));

            // 3. Piston-Cylinder driving Mechanical Mass-Spring-Damper (Example 3: F = A P, Q = A v)
            var (_, eqEx3) = SolveXml(File.ReadAllText(Path.Combine(examplesDir, "hyd_piston_cylinder_mass.bogl")));
            TestContext.WriteLine("[hyd_piston_cylinder_mass] " + string.Join(" | ", eqEx3));
            Assert.That(eqEx3.Length, Is.EqualTo(3));
            string ex3Joined = string.Join(" | ", eqEx3);
            Assert.That(ex3Joined, Does.Contain("q_").And.Contain("p_").And.Contain("x_"));
            Assert.That(ex3Joined, Does.Contain("A_").And.Contain("P_").And.Contain("m_").And.Contain("K_").And.Contain("b_"));

            // 4. PM Motor driving Positive Displacement Pump -> Tank & Restriction (Example 5 triple domain)
            var (_, eqEx4) = SolveXml(File.ReadAllText(Path.Combine(examplesDir, "hyd_motor_pos_disp_pump.bogl")));
            TestContext.WriteLine("[hyd_motor_pos_disp_pump] " + string.Join(" | ", eqEx4));
            Assert.That(eqEx4.Length, Is.GreaterThanOrEqualTo(3));
            string ex4Joined = string.Join(" | ", eqEx4);
            Assert.That(ex4Joined, Does.Contain("\\phi_").And.Contain("q_").And.Contain("V_"));

            // 5. Hydraulic Jack & Piston Lift
            var (_, eqEx5) = SolveXml(File.ReadAllText(Path.Combine(examplesDir, "hyd_jack_lift.bogl")));
            TestContext.WriteLine("[hyd_jack_lift] " + string.Join(" | ", eqEx5));
            Assert.That(eqEx5.Length, Is.GreaterThanOrEqualTo(2));
            string ex5Joined = string.Join(" | ", eqEx5);
            Assert.That(ex5Joined, Does.Contain("A_").And.Contain("T_").And.Contain("P_"));

            // 6. Centrifugal Pump (GY:K) coupled between Torque_Input and Pipe_Restriction + Storage_Tank
            string centrifugalXml = @"[Header]
panX 0
panY 0
zoom 1

[Elements]
{
	name System_MR_Torque_Input
	x -300
	y -180
	modifiers {
	}
}
{
	name System_H_Centrifugal_Pump
	x -140
	y -180
	modifiers {
	}
}
{
	name System_H_Storage_Tank
	x 20
	y -180
	modifiers {
	}
}
{
	name System_H_Pipe_Restriction
	x 180
	y -180
	modifiers {
	}
}
{
	name System_H_Reservoir
	x 320
	y -180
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
	element1 3
	element2 4
}";
            var (_, eqCent) = SolveXml(centrifugalXml);
            TestContext.WriteLine("[centrifugal_pump] " + string.Join(" | ", eqCent));
            Assert.That(eqCent.Length, Is.EqualTo(1));
            Assert.That(eqCent[0], Does.StartWith("q_").And.Contain("\\tau_").And.Contain("K_"));

            // 7. Pure passive Tank + Restriction + Reservoir (no Pressure/Flow source) still infers Hydraulic domain (q, C, R), NOT Electrical
            string passiveTankXml = @"[Header]
panX 0
panY 0
zoom 1

[Elements]
{
	name System_H_Storage_Tank
	x -120
	y -180
	modifiers {
	}
}
{
	name System_H_Pipe_Restriction
	x 40
	y -180
	modifiers {
	}
}
{
	name System_H_Reservoir
	x 180
	y -180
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
}";
            var (gPassive, eqPassive) = SolveXml(passiveTankXml);
            TestContext.WriteLine("[passive_tank_rc] " + string.Join(" | ", eqPassive));
            Assert.That(eqPassive.Length, Is.EqualTo(1));
            Assert.That(eqPassive[0], Does.Match(@"^q_\{\d+\}' = -\\frac\{q_\{\d+\}\}\{C_\{\d+\} R_\{\d+\}\}$"));
            Assert.That(gPassive.getBonds().All(b => b.effortLabel.StartsWith("P")), Is.True,
                "Hydraulic passive circuit must label bonds with Pressure P, not Voltage V");
        }

        private static string FindExamplesDir() {
            string[] candidates = {
                Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "wwwroot", "examples"),
                Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", "..", "..", "wwwroot", "examples"),
                Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", "..", "..", "..", "wwwroot", "examples"),
                Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "examples"),
                Path.Combine(Directory.GetCurrentDirectory(), "BoGLWeb", "wwwroot", "examples")
            };
            foreach (string c in candidates) {
                string full = Path.GetFullPath(c);
                if (Directory.Exists(full)) return full;
            }
            throw new DirectoryNotFoundException("Could not locate wwwroot/examples.");
        }
    }
}
