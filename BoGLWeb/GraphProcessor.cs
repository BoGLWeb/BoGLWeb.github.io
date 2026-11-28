using System.Diagnostics;
using System.Globalization;
using BoGLWeb.BaseClasses;
using BoGLWeb.Prop;
using GraphSynth.Representation;

namespace BoGLWeb {
    /// <summary>
    /// Represents one complete causal bond graph candidate along with its integral/derivative state counts.
    /// </summary>
    public sealed record CausalBondGraphOption(
        BondGraph Graph,
        int IntegralStateCount,
        int DerivativeStateCount,
        bool IsMaxIntegral);

    /// <summary>
    /// Bundles all intermediate/causal bond graphs plus V2 causality search telemetry for UI display and benchmarks.
    /// </summary>
    public sealed record BondGraphGenerationResult(
        BondGraph UnsimplifiedBG,
        BondGraph SimplifiedBG,
        List<CausalBondGraphOption> CausalOptions,
        int MaxIntegralStates,
        int ExploredStates,
        long ElapsedMilliseconds);

    /// <summary>
    /// Executes the streamlined 15-ruleset V2 GraphSynth synthesis pipeline (Phases 1–4):
    /// velocity-frame normalization, multi-domain lever/pulley/hydraulic coupler expansion,
    /// directed bond-graph generation, simplification, optimal causality search, and constraint repair.
    /// </summary>
    public class BondGraphFactory {

        /// <summary>
        /// Creates a set of bond graphs from a designGraph using the V2 synthesis pipeline.
        /// </summary>
        /// <param name="systemGraph">The design graph to process.</param>
        /// <returns>Tuple of (unsimplifiedBG, simplifiedBG, ranked list of causalBGs).</returns>
        /// <exception cref="Exception">Thrown if any generated BondGraph is null.</exception>
        public static (BondGraph, BondGraph, List<BondGraph>) generateBondGraphs(designGraph systemGraph) {
            BondGraphGenerationResult detailed = generateBondGraphsWithDetails(systemGraph);
            return (detailed.UnsimplifiedBG, detailed.SimplifiedBG, detailed.CausalOptions.Select(o => o.Graph).ToList());
        }

        /// <summary>
        /// Creates bond graphs with causality metadata (integral/derivative state counts, search budget stats, timing).
        /// </summary>
        public static BondGraphGenerationResult generateBondGraphsWithDetails(designGraph systemGraph) {
            Stopwatch sw = Stopwatch.StartNew();
            BondGraphFactory factory = new(systemGraph);
            sw.Stop();

            switch (factory.simplifiedBG) {
                case null when factory.unsimplifiedBG is null:
                    throw new Exception("simplifiedBG and unsimplifiedBG are null");
                case null:
                    throw new Exception("simplifiedBG is null");
            }

            if (factory.unsimplifiedBG is null) {
                throw new Exception("unsimplifiedBG is null");
            }

            BondGraph unsimplified = BondGraph.generateBondGraphFromGraphSynth(factory.unsimplifiedBG);
            BondGraph simplified = BondGraph.generateBondGraphFromGraphSynth(factory.simplifiedBG);

            List<BondGraph> rawCausalBGs = factory.finalresult.Select(BondGraph.generateBondGraphFromGraphSynth).ToList();
            List<(BondGraph Graph, int Integral, int Derivative)> counted = rawCausalBGs
                .Select(bg => {
                    var (ic, dc) = CountStorageCausalities(bg);
                    return (bg, ic, dc);
                })
                .ToList();

            int maxIntegral = counted.Count > 0 ? counted.Max(c => c.Integral) : 0;
            List<CausalBondGraphOption> causalOptions = counted
                .OrderByDescending(c => c.Integral)
                .Select(c => new CausalBondGraphOption(c.Graph, c.Integral, c.Derivative, c.Integral == maxIntegral))
                .ToList();

            return new BondGraphGenerationResult(
                unsimplified,
                simplified,
                causalOptions,
                maxIntegral,
                factory.exploredStates,
                sw.ElapsedMilliseconds);
        }

        private readonly designGraph systemGraph;
        private readonly List<designGraph> finalresult;
        private designGraph? unsimplifiedBG;
        private designGraph? simplifiedBG;
        private readonly List<designGraph> causalBGs;
        private int exploredStates;

        private BondGraphFactory(designGraph systemGraph) {
            this.systemGraph = systemGraph;
            this.finalresult = new List<designGraph>();
            this.unsimplifiedBG = null;
            this.simplifiedBG = null;
            this.causalBGs = new List<designGraph>();
            this.exploredStates = 0;

            this.generateBondGraphV2();
        }

        private static bool checkINVD(designGraph designGraph) {
            foreach (string x in designGraph.nodes.SelectMany(n => n.localLabels)) {
                if (x.Contains("INVD", StringComparison.OrdinalIgnoreCase))
                    return true;
                if (x.Contains("Flipped", StringComparison.OrdinalIgnoreCase))
                    return true;
            }

            return false;
        }

        private static (int IntegralCount, int DerivativeCount) CountStorageCausalities(BondGraph bg) {
            int integral = 0;
            int derivative = 0;
            List<BondGraph.Bond> bonds = bg.getBonds();
            foreach (BondGraph.Element el in bg.getElements().Values) {
                char type = char.ToUpper(el.GetTypeChar());
                if (type != 'I' && type != 'C') {
                    continue;
                }
                BondGraph.Bond? bond = bonds.FirstOrDefault(b => b.isSource(el) || b.isSink(el));
                if (bond == null) {
                    continue;
                }
                bool receivesEffort = bond.isSource(el) ? bond.GetCausalDirection() : !bond.GetCausalDirection();
                bool isIntegral = (type == 'I') ? receivesEffort : !receivesEffort;
                if (isIntegral) {
                    integral++;
                } else {
                    derivative++;
                }
            }
            return (integral, derivative);
        }

        private static void ApplyRuleSetExhaustively(designGraph graph, string ruleSetName, bool inParallel = false, int maxSteps = 500) {
            ruleSet rs = RuleSetMap.getInstance().getRuleSet(ruleSetName);
            _ = inParallel;
            int steps = 0;
            while (steps < maxSteps) {
                option? matched = null;
                foreach (grammarRule rule in rs.rules) {
                    List<option> opts = rule.recognize(graph, false, null);
                    if (opts.Count > 0) {
                        matched = opts[0];
                        break;
                    }
                }
                if (matched == null) {
                    break;
                }
                matched.apply(graph, null);
                steps++;
            }
        }

        private static void ApplyRulesListExhaustively(designGraph graph, IReadOnlyList<grammarRule> rules, int maxSteps = 500, bool stopOnRepeatState = true) {
            HashSet<string>? seen = stopOnRepeatState ? new(StringComparer.Ordinal) : null;
            seen?.Add(GetSearchStateSignature(graph));
            int steps = 0;
            while (steps < maxSteps) {
                option? matched = null;
                foreach (grammarRule rule in rules) {
                    List<option> opts = rule.recognize(graph, false, null);
                    if (opts.Count > 0) {
                        matched = opts[0];
                        break;
                    }
                }
                if (matched == null) {
                    break;
                }
                matched.apply(graph, null);
                steps++;
                if (seen != null) {
                    string sig = GetSearchStateSignature(graph);
                    if (!seen.Add(sig)) {
                        break;
                    }
                }
            }
        }

        /// <summary>
        /// Phase 1–4 V2 pipeline entry point: normalizes velocity metadata, expands multi-domain couplers,
        /// generates and simplifies directed bond graphs, and searches for loop-free max-integral causality.
        /// </summary>
        private void generateBondGraphV2() {
            PrecomputeVelocityMetadataV2(this.systemGraph);
            ApplyRuleSetExhaustively(this.systemGraph, "Rules_V2/vel_check");
            this.bondgraphBeforeSimplificationV2();
            this.bondgraphSimplifiedV2();
            this.obtainCausalityV2();
        }

        /// <summary>
        /// Pre-normalizes levers, pulleys, electrical 2-ports, and hydraulic couplers before running the
        /// V2 conversion, plane-motion, and power-direction rulesets to form the unsimplified bond graph.
        /// </summary>
        private void bondgraphBeforeSimplificationV2() {
            ExpandMultiAttachmentLeversV2(this.systemGraph);
            NormalizeElectricalTransformersAndMotorsV2(this.systemGraph);
            NormalizeHydraulicCouplersV2(this.systemGraph);
            ApplyRuleSetExhaustively(this.systemGraph, "Rules_V2/PlaneMotionRuleset");
            ApplyRuleSetExhaustively(this.systemGraph, "Rules_V2/PlaneMotionRuleset2");
            ApplyRuleSetExhaustively(this.systemGraph, "Rules_V2/BondGraph_dir_ruleset", inParallel: true);
            // Exclude Parallel0/1_dir_assignment from running before source propagation: they orient parallel
            // diamonds purely by GraphSynth node-iteration order, which can invert backbone power directions.
            ruleSet bg2RuleSet = RuleSetMap.getInstance().getRuleSet("Rules_V2/BondGraph2_dir_ruleset");
            List<grammarRule> bg2WithoutParallelAssignment = bg2RuleSet.rules
                .Where(r => !string.Equals(r.name, "Parallel0_dir_assignment", StringComparison.OrdinalIgnoreCase)
                         && !string.Equals(r.name, "Parallel1_dir_assignment", StringComparison.OrdinalIgnoreCase))
                .ToList();
            ApplyRulesListExhaustively(this.systemGraph, bg2WithoutParallelAssignment, stopOnRepeatState: false);
            PropagateDirectionsBreadthFirstV2(this.systemGraph);
            ApplyRuleSetExhaustively(this.systemGraph, "Rules_V2/dir_propagation_simple_ruleset");
            EnsureAllBondsHaveDirection(this.systemGraph);
            ResolveVelocitySignsBeforeSimplificationV2(this.systemGraph);

            int ll = 0;
            foreach (node opt in this.systemGraph.nodes) {
                opt.name = "name" + ll++;
            }

            this.unsimplifiedBG = this.systemGraph.copy(true);
            ApplyVelocityDirectionFlipsV2(this.unsimplifiedBG);
        }

        private static int ExtractPrefixedInt(IEnumerable<string> labels, string prefix) {
            foreach (string l in labels) {
                if (l.StartsWith(prefix, StringComparison.Ordinal)
                    && int.TryParse(l[prefix.Length..], out int val)) {
                    return val;
                }
            }
            return 0;
        }

        private static string FlipLeverArmSign(string arm) {
            if (string.IsNullOrWhiteSpace(arm) || arm == "0") {
                return arm;
            }
            return arm.StartsWith("-", StringComparison.Ordinal) ? arm[1..] : "-" + arm;
        }

        private static (int Sign, string Axis) ResolveArrowScreenSignAndAxis(int velId, string fallbackAxis, int fallbackSign) => velId switch {
            3 or 8 => (1, "y"),
            4 or 7 => (-1, "y"),
            2 or 5 => (1, "x"),
            1 or 6 => (-1, "x"),
            _ => (fallbackSign, fallbackAxis)
        };

        private static bool IsRotationalAttachmentNode(node n) =>
            n.localLabels.Contains("vf_rot_domain") || n.localLabels.Contains("rot_hub") || n.localLabels.Contains("rot_domain") || n.localLabels.Any(l => l is
                "Torque_Input" or "Flywheel" or "Shaft" or "Gear" or "Belt" or "Pulley_Grounded" or
                "Rot_Spring" or "Rot_Damper" or "Rot_Velocity_Input" or "PM_Motor");

        private static bool IsMtDomainAttachmentNode(node n) =>
            !IsRotationalAttachmentNode(n) && n.localLabels.Any(l => l is
                "Mass" or "Spring" or "Damper" or "Ground" or "Force_Input" or "Gravity" or
                "Velocity_Input" or "Rack" or "Pulley_Grounded" or "Lever" or "Belt");

        private static void AddDirectedBondArcs(designGraph g, node from, node to, string tagLabel) {
            arc u = new($"{from.name}_{to.name}_{tagLabel}") { directed = false };
            u.localLabels.Add(tagLabel);
            u.localLabels.Add("none");
            g.addArc(u, from, to);

            arc d = new($"{from.name}_{to.name}_{tagLabel}_dir") { directed = true };
            d.localLabels.Add("dir");
            g.addArc(d, from, to);
        }

        /// <summary>
        /// Phase 4: Normalizes 2-port/3-port hydraulic couplers (Positive Displacement Pump, Centrifugal Pump,
        /// Piston-Cylinder, Hydraulic Jack, and rotary-driven Hydraulic Pump) into 1-junction/TF/GY bond
        /// structures before general V2 GraphSynth rules execute.
        /// </summary>
        private static void NormalizeHydraulicCouplersV2(designGraph g) {
            List<node> couplers = g.nodes.Where(n => n.localLabels.Any(l => l is
                "Hydraulic_Pump" or "Positive_Disp_Pump" or "Centrifugal_Pump" or
                "Piston_Cylinder" or "Hydraulic_Jack")).ToList();

            foreach (node p in couplers) {
                bool isLegacyPump = p.localLabels.Contains("Hydraulic_Pump");
                bool isPosDisp = p.localLabels.Contains("Positive_Disp_Pump");
                bool isCentrifugal = p.localLabels.Contains("Centrifugal_Pump");
                bool isPiston = p.localLabels.Contains("Piston_Cylinder");
                bool isJack = p.localLabels.Contains("Hydraulic_Jack");

                List<(arc Arc, node Other)> incident = g.arcs
                    .Where(a => a.From == p || a.To == p)
                    .Select(a => (Arc: a, Other: a.From == p ? a.To : a.From))
                    .Where(x => x.Other != null)
                    .ToList();

                var rotArcs = incident.Where(x => IsRotationalAttachmentNode(x.Other)).ToList();
                // Standalone Hydraulic_Pump with no rotary drive stays for HydraulicPumpRule_dir (Sf:Q)
                if (isLegacyPump && rotArcs.Count == 0) {
                    continue;
                }

                var reservoirArcs = incident.Where(x => x.Other.localLabels.Contains("Reservoir")).ToList();
                var mtArcs = incident.Where(x => !x.Other.localLabels.Contains("Reservoir") && !IsRotationalAttachmentNode(x.Other) && IsMtDomainAttachmentNode(x.Other)).ToList();
                var hydArcs = incident.Where(x => !x.Other.localLabels.Contains("Reservoir") && !rotArcs.Contains(x) && !mtArcs.Contains(x)).ToList();

                node inJunc = new($"{p.name}_in1");
                inJunc.localLabels.Add("1");
                node outJunc = new($"{p.name}_out1");
                outJunc.localLabels.Add("1");
                g.addNode(inJunc);
                g.addNode(outJunc);

                foreach (var item in incident) {
                    g.removeArc(item.Arc);
                }

                if (isPosDisp || isLegacyPump || isCentrifugal) {
                    string bondTag = isCentrifugal ? "GY" : "TF";
                    p.localLabels.RemoveAll(l => l is "Hydraulic_Pump" or "Positive_Disp_Pump" or "Centrifugal_Pump");
                    p.localLabels.Add(bondTag);
                    p.localLabels.Add(isCentrifugal ? "_Centrifugal_Pump" : "_Positive_Disp_Pump");

                    outJunc.localLabels.Add("hyd_domain");
                    if (rotArcs.Count > 0) {
                        inJunc.localLabels.Add("rot_domain");
                        foreach (var r in rotArcs) {
                            g.addArc(new arc($"{r.Other.name}_{inJunc.name}") { directed = false }, r.Other, inJunc);
                        }
                        AddDirectedBondArcs(g, inJunc, p, bondTag + "1");
                        AddDirectedBondArcs(g, p, outJunc, bondTag + "2");
                        foreach (var h in hydArcs) {
                            g.addArc(new arc($"{outJunc.name}_{h.Other.name}") { directed = false }, outJunc, h.Other);
                        }
                    } else {
                        inJunc.localLabels.Add("hyd_domain");
                        for (int i = 0; i < hydArcs.Count; i++) {
                            if (i == 0) {
                                g.addArc(new arc($"{hydArcs[i].Other.name}_{inJunc.name}") { directed = false }, hydArcs[i].Other, inJunc);
                            } else {
                                g.addArc(new arc($"{outJunc.name}_{hydArcs[i].Other.name}") { directed = false }, outJunc, hydArcs[i].Other);
                            }
                        }
                        AddDirectedBondArcs(g, inJunc, p, bondTag + "1");
                        AddDirectedBondArcs(g, p, outJunc, bondTag + "2");
                    }
                    foreach (var res in reservoirArcs) {
                        g.addArc(new arc($"{outJunc.name}_{res.Other.name}") { directed = false }, outJunc, res.Other);
                    }
                } else if (isPiston) {
                    bool mtDrivesHyd = mtArcs.Any(x => x.Other.localLabels.Any(l => l is "Force_Input" or "Velocity_Input"))
                        && !hydArcs.Any(x => x.Other.localLabels.Any(l => l is "Pressure_Source" or "Flow_Source" or "Hydraulic_Pump" or "Positive_Disp_Pump" or "Centrifugal_Pump"));

                    p.localLabels.RemoveAll(l => l == "Piston_Cylinder");
                    p.localLabels.Add("TF");
                    p.localLabels.Add("_Piston_Cylinder");

                    if (!mtDrivesHyd) {
                        inJunc.localLabels.Add("hyd_domain");
                        foreach (var h in hydArcs) {
                            g.addArc(new arc($"{h.Other.name}_{inJunc.name}") { directed = false }, h.Other, inJunc);
                        }
                        foreach (var res in reservoirArcs) {
                            g.addArc(new arc($"{inJunc.name}_{res.Other.name}") { directed = false }, inJunc, res.Other);
                        }
                        AddDirectedBondArcs(g, inJunc, p, "TF1");
                        AddDirectedBondArcs(g, p, outJunc, "TF2");
                        foreach (var m in mtArcs) {
                            g.addArc(new arc($"{outJunc.name}_{m.Other.name}") { directed = false }, outJunc, m.Other);
                        }
                    } else {
                        outJunc.localLabels.Add("hyd_domain");
                        foreach (var m in mtArcs) {
                            g.addArc(new arc($"{m.Other.name}_{inJunc.name}") { directed = false }, m.Other, inJunc);
                        }
                        AddDirectedBondArcs(g, inJunc, p, "TF1");
                        AddDirectedBondArcs(g, p, outJunc, "TF2");
                        foreach (var h in hydArcs) {
                            g.addArc(new arc($"{outJunc.name}_{h.Other.name}") { directed = false }, outJunc, h.Other);
                        }
                        foreach (var res in reservoirArcs) {
                            g.addArc(new arc($"{outJunc.name}_{res.Other.name}") { directed = false }, outJunc, res.Other);
                        }
                    }
                } else if (isJack) {
                    p.localLabels.RemoveAll(l => l == "Hydraulic_Jack");
                    p.localLabels.Add("TF");
                    p.localLabels.Add("_Hydraulic_Jack");
                    inJunc.localLabels.Add("hyd_domain");
                    outJunc.localLabels.Add("hyd_domain");

                    for (int i = 0; i < hydArcs.Count; i++) {
                        if (i == 0) {
                            g.addArc(new arc($"{hydArcs[i].Other.name}_{inJunc.name}") { directed = false }, hydArcs[i].Other, inJunc);
                        } else {
                            g.addArc(new arc($"{outJunc.name}_{hydArcs[i].Other.name}") { directed = false }, outJunc, hydArcs[i].Other);
                        }
                    }
                    AddDirectedBondArcs(g, inJunc, p, "TF1");
                    AddDirectedBondArcs(g, p, outJunc, "TF2");
                    foreach (var res in reservoirArcs) {
                        g.addArc(new arc($"{outJunc.name}_{res.Other.name}") { directed = false }, outJunc, res.Other);
                    }
                }
            }
            g.internallyConnectGraph();
        }

        private static bool IsSourceElementNode(node n) =>
            n.localLabels.Any(l => l is "Force_Input" or "Torque_Input" or "Velocity_Input" or "Current_Input" or "Voltage_Input");

        private static bool IsRigidBodyElementNode(node n) =>
            n.localLabels.Any(l => l is "Mass" or "Include_Mass" or "Flywheel");

        /// <summary>
        /// Phase 3: Expands multi-attachment Levers and Grounded Pulleys into a rotational 1-junction hub
        /// with per-port TF arm transformers and optional pivot/wire velocity signs.
        /// </summary>
        private static void ExpandMultiAttachmentLeversV2(designGraph g) {
            bool xPosRight = !g.globalLabels.Contains("vf_x_neg");
            bool yPosUp = !g.globalLabels.Contains("vf_y_neg");
            bool rotPosCCW = !g.globalLabels.Contains("vf_rot_neg");
            int frameRightSign = xPosRight ? 1 : -1;
            int frameUpSign = yPosUp ? 1 : -1;
            int frameRotSign = rotPosCCW ? 1 : -1;

            List<node> rotaries = g.nodes.Where(n => n.localLabels.Contains("Lever") || n.localLabels.Contains("Pulley_Grounded")).ToList();
            foreach (node lever in rotaries) {
                bool isPulley = lever.localLabels.Contains("Pulley_Grounded");
                List<arc> incident = g.arcs.Where(a => a.From == lever || a.To == lever).ToList();
                bool hasCustomArms = incident.Any(a => a.localLabels.Any(l => l.StartsWith("lever_arm:", StringComparison.Ordinal)));
                bool hasEdgeVelocities = incident.Any(a => a.localLabels.Any(l => l.StartsWith("edge_vel:", StringComparison.Ordinal)));
                if (!isPulley && !hasCustomArms && !hasEdgeVelocities) {
                    continue;
                }

                int rotVelId = ExtractPrefixedInt(lever.localLabels, "vf_screen_vel:");
                int pivotScreenCCW = rotVelId != 0 ? ((rotVelId % 2) == 1 ? 1 : -1) : frameRotSign;

                // Convert Lever/Pulley hub into rotational 1-junction (retaining Include_Inertia / Include_Friction / vf_* labels)
                lever.localLabels.RemoveAll(l => l is "Lever" or "Pulley_Grounded");
                if (!lever.localLabels.Contains("1")) {
                    lever.localLabels.Add("1");
                }
                if (!lever.localLabels.Contains("rot_hub")) {
                    lever.localLabels.Add("rot_hub");
                }
                if (isPulley && !lever.localVariables.Contains("vf_pulley_hub")) {
                    lever.localVariables.Add("vf_pulley_hub");
                }

                int armIdx = 0;
                foreach (arc inc in incident) {
                    node? other = inc.From == lever ? inc.To : inc.From;
                    if (other == null) {
                        continue;
                    }
                    armIdx++;

                    string? armLbl = inc.localLabels.FirstOrDefault(l => l.StartsWith("lever_arm:", StringComparison.Ordinal));
                    string rawArm = armLbl != null ? armLbl["lever_arm:".Length..].Trim() : "";
                    int edgeVelId = ExtractPrefixedInt(inc.localLabels, "edge_vel:");

                    g.removeArc(inc);

                    // Rotational element coupled directly at pivot/axle (e.g. Torque_Input, Flywheel, Shaft)
                    if (IsRotationalAttachmentNode(other) && (string.IsNullOrEmpty(rawArm) || rawArm == "0")) {
                        g.addArc(other, lever);
                        if (IsSourceElementNode(other)) {
                            int srcRotVelId = ExtractPrefixedInt(other.localLabels, "vf_screen_vel:");
                            int srcCCW = srcRotVelId != 0 ? ((srcRotVelId % 2) == 1 ? 1 : -1) : frameRotSign;
                            if (srcCCW != pivotScreenCCW && !other.localLabels.Contains("vf_neg_source")) {
                                other.localLabels.Add("vf_neg_source");
                            }
                            if (!other.localLabels.Contains("vf_port_resolved")) {
                                other.localLabels.Add("vf_port_resolved");
                            }
                        }
                        continue;
                    }

                    if (string.IsNullOrEmpty(rawArm)) {
                        rawArm = isPulley ? (armIdx == 1 ? "-r" : "r") : $"d{armIdx}";
                    }

                    if (rawArm == "0") {
                        // Attached directly at stationary pivot (v = 0, tau = 0): ground the other node if needed
                        if (!other.localLabels.Contains("Ground")) {
                            node gnd = new($"pivot_gnd_{lever.name}_{armIdx}");
                            gnd.localLabels.Add("Ground");
                            g.addNode(gnd);
                            g.addArc(other, gnd);
                        }
                        continue;
                    }

                    // Determine attachment port positive coordinate direction (wire arrow overrides active +y frame)
                    var (portSign, portAxis) = edgeVelId != 0
                        ? ResolveArrowScreenSignAndAxis(edgeVelId, "y", frameUpSign)
                        : (frameUpSign, "y");

                    // Kinematic relation: v_port = (+arm) * omega_CCW (Right/Left arms rotate Up/Down under CCW)
                    int pivotToPortSign = pivotScreenCCW * portSign;
                    string effectiveArm = pivotToPortSign < 0 ? FlipLeverArmSign(rawArm) : rawArm;

                    // Reconcile attached element's declared velocity arrow against attachment port direction
                    int otherVelId = ExtractPrefixedInt(other.localLabels, "vf_screen_vel:");
                    if (IsSourceElementNode(other)) {
                        int srcSign = otherVelId != 0
                            ? ResolveArrowScreenSignAndAxis(otherVelId, portAxis, portSign).Sign
                            : portSign;
                        if (srcSign != portSign && !other.localLabels.Contains("vf_neg_source")) {
                            other.localLabels.Add("vf_neg_source");
                        }
                        if (!other.localLabels.Contains("vf_port_resolved")) {
                            other.localLabels.Add("vf_port_resolved");
                        }
                    } else if (otherVelId != 0 && IsRigidBodyElementNode(other)) {
                        int bodySign = ResolveArrowScreenSignAndAxis(otherVelId, portAxis, portSign).Sign;
                        if (bodySign != portSign) {
                            effectiveArm = FlipLeverArmSign(effectiveArm);
                        }
                    } else if (otherVelId == 0 && edgeVelId != 0 && IsRigidBodyElementNode(other)) {
                        // Propagate declared wire coordinate direction onto attached passive body when its arrow is Auto (0)
                        int frameAxisSign = portAxis == "x" ? frameRightSign : frameUpSign;
                        other.localLabels.RemoveAll(l => l is "vf_body_pos" or "vf_body_neg" or "vf_axis_x" or "vf_axis_y");
                        other.localLabels.Add("vf_axis_" + portAxis);
                        other.localLabels.Add(portSign != frameAxisSign ? "vf_body_neg" : "vf_body_pos");
                    }

                    node port = new($"lever_port_{lever.name}_{armIdx}");
                    port.localLabels.Add("1");
                    if (isPulley) {
                        int armSign = rawArm.StartsWith("-", StringComparison.Ordinal) ? -1 : 1;
                        int expectedPortUpSign = pivotScreenCCW * armSign;
                        port.localVariables.Add(expectedPortUpSign < 0 ? "vf_coord_neg" : "vf_coord_pos");
                    }
                    g.addNode(port);

                    node tf = new($"lever_tf_{lever.name}_{armIdx}");
                    tf.localLabels.Add("TF");
                    tf.localLabels.Add("_Lever");
                    tf.localLabels.Add("lever_mod:" + effectiveArm);
                    g.addNode(tf);

                    g.addArc(other, port);
                    g.addArc(port, tf);
                    g.addArc(tf, lever);
                }

                // If every attachment was pinned at pivot (0), attach a Ground so standalone hub isn't dangling
                if (!g.arcs.Any(a => a.From == lever || a.To == lever)) {
                    node gnd = new($"lever_hub_gnd_{lever.name}");
                    gnd.localLabels.Add("Ground");
                    g.addNode(gnd);
                    g.addArc(lever, gnd);
                }
            }
            g.internallyConnectGraph();
        }

        private static void NormalizeElectricalTransformersAndMotorsV2(designGraph g) {
            List<node> txNodes = g.nodes.Where(n => n.localLabels.Contains("Transformer")).ToList();
            foreach (node tx in txNodes) {
                List<arc> incident = g.arcs.Where(a => a.From == tx || a.To == tx).ToList();
                List<node> neighbors = incident.Select(a => a.From == tx ? a.To : a.From).Where(n => n != null).Distinct().ToList();
                if (neighbors.Count <= 2) {
                    continue;
                }

                // Partition tx neighbors into connected components in (g \ {tx})
                var remaining = new HashSet<node>(neighbors);
                var components = new List<List<node>>();
                while (remaining.Count > 0) {
                    node seed = remaining.First();
                    var comp = new List<node>();
                    var queue = new Queue<node>();
                    var visited = new HashSet<node> { seed };
                    queue.Enqueue(seed);
                    while (queue.Count > 0) {
                        node cur = queue.Dequeue();
                        if (remaining.Remove(cur)) {
                            comp.Add(cur);
                        }
                        foreach (arc a in g.arcs) {
                            node next = a.From == cur ? a.To : a.To == cur ? a.From : null;
                            if (next != null && next != tx && visited.Add(next)) {
                                queue.Enqueue(next);
                            }
                        }
                    }
                    components.Add(comp);
                }

                if (components.Count != 2) {
                    continue;
                }

                foreach (List<node> comp in components) {
                    if (comp.Count != 2) {
                        continue;
                    }
                    node u = comp[0];
                    node v = comp[1];

                    // If one lead connects to Ground while the other stays in the closed loop, drop the redundant Ground return arc on tx
                    if (u.localLabels.Contains("Ground") || v.localLabels.Contains("Ground")) {
                        node gnd = u.localLabels.Contains("Ground") ? u : v;
                        arc toRemove = incident.FirstOrDefault(a => (a.From == tx && a.To == gnd) || (a.To == tx && a.From == gnd));
                        if (toRemove != null) {
                            g.removeArc(toRemove);
                        }
                        continue;
                    }

                    // If u and v are adjacent (single secondary loop tx-u-v-tx), break the return arc on tx so u and v collapse in series
                    bool directlyLinked = g.arcs.Any(a => (a.From == u && a.To == v) || (a.To == u && a.From == v));
                    bool neitherIsJunction = !u.localLabels.Contains("Junction") && !v.localLabels.Contains("Junction");
                    if (directlyLinked && neitherIsJunction) {
                        node drop = v.localLabels.Contains("PM_Motor") || !u.localLabels.Contains("PM_Motor") ? v : u;
                        arc toRemove = incident.FirstOrDefault(a => (a.From == tx && a.To == drop) || (a.To == tx && a.From == drop));
                        if (toRemove != null) {
                            g.removeArc(toRemove);
                        }
                        continue;
                    }

                    // Two-lead winding across a multi-node network
                    if (u.localLabels.Contains("Junction") && v.localLabels.Contains("Junction")) {
                        // Collect all nodes in this side's component to see if it's an ungrounded 2-bus parallel stage (like motor.bogl)
                        var compNodes = new HashSet<node>();
                        var q = new Queue<node>();
                        q.Enqueue(u);
                        compNodes.Add(u);
                        while (q.Count > 0) {
                            node cur = q.Dequeue();
                            foreach (arc a in g.arcs) {
                                node next = a.From == cur ? a.To : a.To == cur ? a.From : null;
                                if (next != null && next != tx && compNodes.Add(next)) {
                                    q.Enqueue(next);
                                }
                            }
                        }
                        bool hasGround = compNodes.Any(n => n.localLabels.Contains("Ground"));
                        int junctionCount = compNodes.Count(n => n.localLabels.Contains("Junction"));
                        if (!hasGround && junctionCount == 2) {
                            node gndNode = new node("tx_gnd_" + tx.name);
                            gndNode.localLabels.Add("Ground");
                            g.addNode(gndNode);
                            arc dropArc = incident.FirstOrDefault(a => (a.From == tx && a.To == u) || (a.To == tx && a.From == u));
                            if (dropArc != null) g.removeArc(dropArc);
                            g.addArc(u, gndNode);
                            continue;
                        }
                    }

                    // Otherwise combine both terminals at a series 1-junction port attached to tx
                    node port = new node("tx_port_" + tx.name + "_" + components.IndexOf(comp));
                    port.localLabels.Add("1");
                    g.addNode(port);
                    arc arcU = incident.FirstOrDefault(a => (a.From == tx && a.To == u) || (a.To == tx && a.From == u));
                    arc arcV = incident.FirstOrDefault(a => (a.From == tx && a.To == v) || (a.To == tx && a.From == v));
                    if (arcU != null) g.removeArc(arcU);
                    if (arcV != null) g.removeArc(arcV);
                    g.addArc(u, port);
                    g.addArc(port, v);
                    g.addArc(port, tx);
                }
            }
            List<node> motorNodes = g.nodes.Where(n => n.localLabels.Contains("PM_Motor")).ToList();
            foreach (node motor in motorNodes) {
                bool hasMechNeighbor = g.arcs
                    .Where(a => a.From == motor || a.To == motor)
                    .Select(a => a.From == motor ? a.To : a.From)
                    .Any(nb => nb != null && nb.localLabels.Any(l => l is
                        "Mass" or "Spring" or "Damper" or "Force_Input" or "Velocity_Input" or
                        "Flywheel" or "Torque_Input" or "Shaft" or "Bearing" or "Gear" or
                        "Rack" or "Lever" or "Belt" or "Pulley" or
                        "Include_Mass" or "Include_Inertia" or "Include_Stiffness" or "Include_Friction" or
                        "Rotational_Junction" or "Translational_Junction"));
                if (!hasMechNeighbor && !motor.localLabels.Contains("_OpenMech")) {
                    motor.localLabels.Add("_OpenMech");
                }
            }
            g.internallyConnectGraph();
        }

        /// <summary>
        /// Assigns power-flow <c>dir</c> arcs breadth-first outward from active Sources (<c>Se</c>/<c>Sf</c>)
        /// so parallel diamonds and chains follow source-to-system power flow independently of UI element/arc order.
        /// Falls back to <c>_Gravity</c> sources and then passive source-free components.
        /// </summary>
        private static void PropagateDirectionsBreadthFirstV2(designGraph g) {
            static bool IsLeafOrGround(node n) =>
                n.localLabels.Any(l => l is "I:" or "C:" or "R:" or "1GND");
            static bool IsSourceNode(node n) =>
                n.localLabels.Any(l => l is "Se" or "Sf");

            var dirLookup = new HashSet<(node From, node To)>(
                g.arcs.Where(a => a.localLabels.Contains("dir") && !a.localLabels.Contains("GND_arc") && a.From != null && a.To != null)
                      .Select(a => (a.From, a.To)));

            bool HasAnyDirBetween(node a, node b) =>
                dirLookup.Contains((a, b)) || dirLookup.Contains((b, a));

            void AddDirArc(node from, node to, arc? carrier) {
                if (HasAnyDirBetween(from, to)) {
                    return;
                }
                if (carrier != null && !carrier.localLabels.Contains("none")) {
                    carrier.localLabels.Add("none");
                }
                arc dirArc = new("dir") { directed = true };
                dirArc.localLabels.Add("dir");
                g.addArc(dirArc, from, to);
                dirLookup.Add((from, to));
            }

            var dist = new Dictionary<node, int>();
            var visitOrder = new Dictionary<node, int>();
            int nextOrder = 0;

            void RunWave(IEnumerable<node> seeds, int initialDist = 0, Dictionary<node, int>? customInitialDist = null) {
                var queue = new Queue<node>();
                foreach (node seed in seeds) {
                    if (dist.ContainsKey(seed)) {
                        continue;
                    }
                    dist[seed] = customInitialDist != null && customInitialDist.TryGetValue(seed, out int d0) ? d0 : initialDist;
                    visitOrder[seed] = nextOrder++;
                    queue.Enqueue(seed);
                }

                while (queue.Count > 0) {
                    node u = queue.Dequeue();
                    int du = dist[u];

                    foreach (arc a in g.arcs.ToList()) {
                        if (a.localLabels.Contains("dir") || a.localLabels.Contains("GND_arc") || a.From == null || a.To == null) {
                            continue;
                        }
                        node? v = a.From == u ? a.To : (a.To == u ? a.From : null);
                        if (v == null || ReferenceEquals(v, u)) {
                            continue;
                        }

                        if (dirLookup.Contains((v, u))) {
                            // Existing dir points into u; never walk backwards against it
                            continue;
                        }

                        if (dirLookup.Contains((u, v))) {
                            // Follow existing forward dir (e.g., Se->1 or TF/GY) into unvisited junctions
                            if (!dist.ContainsKey(v) && !IsLeafOrGround(v) && !IsSourceNode(v)) {
                                dist[v] = du + 1;
                                visitOrder[v] = nextOrder++;
                                queue.Enqueue(v);
                            }
                            continue;
                        }

                        if (IsSourceNode(v)) {
                            // Never direct passive power back into a Source
                            continue;
                        }

                        if (!dist.TryGetValue(v, out int dv)) {
                            dist[v] = du + 1;
                            visitOrder[v] = nextOrder++;
                            AddDirArc(u, v, a);
                            if (!IsLeafOrGround(v)) {
                                queue.Enqueue(v);
                            }
                        } else if (du < dv || (du == dv && visitOrder[u] < visitOrder[v])) {
                            AddDirArc(u, v, a);
                        } else {
                            AddDirArc(v, u, a);
                        }
                    }
                }
            }

            // Wave 1: Active driving sources (exclude _Gravity body forces so Gravity cannot override road/actuator inputs)
            var activeSources = g.nodes
                .Where(n => IsSourceNode(n) && !n.localLabels.Contains("_Gravity"))
                .ToList();
            RunWave(activeSources);

            // Wave 2: Gravity-only components (no active driving source attached)
            var gravitySources = g.nodes
                .Where(n => IsSourceNode(n) && n.localLabels.Contains("_Gravity") && !dist.ContainsKey(n))
                .ToList();
            RunWave(gravitySources);

            g.internallyConnectGraph();
        }

        private static void EnsureAllBondsHaveDirection(designGraph g) {
            bool changed = true;
            int guard = 0;
            while (changed && guard++ < 200) {
                changed = false;
                var dirPairs = g.arcs
                    .Where(a => a.localLabels.Contains("dir"))
                    .Select(a => (From: a.From, To: a.To))
                    .ToHashSet();

                foreach (arc a in g.arcs.ToList()) {
                    if (a.localLabels.Contains("dir") || a.From == null || a.To == null) {
                        continue;
                    }
                    if (dirPairs.Contains((a.From, a.To)) || dirPairs.Contains((a.To, a.From))) {
                        continue;
                    }

                    // Determine natural power direction for any bond missed by forward-only dir_propagation_simple
                    bool fromIsLeaf = a.From.localLabels.Any(l => l is "I:" or "C:" or "R:");
                    bool toIsLeaf = a.To.localLabels.Any(l => l is "I:" or "C:" or "R:");
                    bool fromIsSource = a.From.localLabels.Any(l => l is "Se" or "Sf");
                    bool toIsSource = a.To.localLabels.Any(l => l is "Se" or "Sf");

                    node dirFrom = a.From;
                    node dirTo = a.To;
                    if (fromIsLeaf && !toIsLeaf) {
                        dirFrom = a.To;
                        dirTo = a.From;
                    } else if (toIsSource && !fromIsSource) {
                        dirFrom = a.To;
                        dirTo = a.From;
                    } else if (!toIsLeaf && !fromIsSource) {
                        bool toHasIncomingDir = dirPairs.Any(p => ReferenceEquals(p.To, a.To));
                        bool fromHasIncomingDir = dirPairs.Any(p => ReferenceEquals(p.To, a.From));
                        if (!fromHasIncomingDir && toHasIncomingDir) {
                            dirFrom = a.To;
                            dirTo = a.From;
                        }
                    }

                    arc dirArc = new("dir") { directed = true };
                    dirArc.localLabels.Add("dir");
                    g.addArc(dirArc, dirFrom, dirTo);
                    dirPairs.Add((dirFrom, dirTo));
                    changed = true;
                }
            }
            g.internallyConnectGraph();
        }

        /// <summary>
        /// Applies V2 junction/flowthrough/ground simplification rules and finalizes power directions and source flips.
        /// </summary>
        private void bondgraphSimplifiedV2() {
            ApplyRuleSetExhaustively(this.systemGraph, "Rules_V2/Simplification_dir_Ruleset");
            EnsureAllBondsHaveDirection(this.systemGraph);
            ApplyVelocityDirectionFlipsV2(this.systemGraph);
            this.simplifiedBG = this.systemGraph.copy();
        }

        /// <summary>
        /// Removes transient velocity-frame metadata tags (<c>vf_*</c>) while optionally preserving
        /// <c>vf_neg_source</c> so opposing-source BondGraph labels (<c>Se:-F</c>, <c>Sf:-v</c>) remain intact.
        /// </summary>
        private static void StripVelocityMetadata(designGraph g, bool keepNegSource = false) {
            g.globalLabels.RemoveAll(l => l.StartsWith("vf_", StringComparison.Ordinal));
            foreach (node n in g.nodes) {
                n.localLabels.RemoveAll(l =>
                    l.StartsWith("vf_", StringComparison.Ordinal)
                    && !(keepNegSource && l == "vf_neg_source"));
                n.localVariables.RemoveAll(l => l.StartsWith("vf_", StringComparison.Ordinal));
            }
        }

        /// <summary>
        /// Normalizes all 8 UI velocity glyphs relative to the active VelocityFrame global labels
        /// before GraphSynth transformation rules run.
        /// </summary>
        private static void PrecomputeVelocityMetadataV2(designGraph g) {
            bool xPosRight = !g.globalLabels.Contains("vf_x_neg");
            bool yPosUp = !g.globalLabels.Contains("vf_y_neg");
            bool rotPosCCW = !g.globalLabels.Contains("vf_rot_neg");
            VelocityFrame frame = new(xPosRight, yPosUp, rotPosCCW);

            foreach (node n in g.nodes) {
                if (n.localLabels.Contains("Rack") && n.localLabels.RemoveAll(l => l == "Include_Inertia") > 0) {
                    if (!n.localLabels.Contains("Include_Mass")) {
                        n.localLabels.Add("Include_Mass");
                    }
                }
                bool isRot = n.localLabels.RemoveAll(l => l == "vf_rot_domain") > 0
                    || n.localLabels.Any(l => l is "Torque_Input" or "Flywheel" or "Shaft" or "Gear" or "Belt" or "Pulley_Grounded");

                int velId = 0;
                for (int k = 1; k <= 8; k++) {
                    string lbl = "vel" + k;
                    if (n.localLabels.RemoveAll(l => l == lbl) > 0) {
                        velId = k;
                    }
                }
                if (velId == 0) {
                    continue;
                }
                n.localLabels.Add("vf_screen_vel:" + velId);
                if (!isRot) {
                    n.localVariables.Add("vf_trans_vel:" + velId);
                }

                string axis = VelocityFrame.GetVelocityAxis(velId, isRot);
                int sign = frame.GetVelocitySign(velId, isRot);
                if (!string.IsNullOrEmpty(axis)) {
                    n.localLabels.Add("vf_axis_" + axis);
                }

                bool isSourceEl = n.localLabels.Any(l => l is "Force_Input" or "Torque_Input" or "Velocity_Input" or "Current_Input" or "Voltage_Input");
                if (isSourceEl) {
                    n.localLabels.Add(sign < 0 ? "vf_src_neg" : "vf_src_pos");
                } else {
                    n.localLabels.Add(sign < 0 ? "vf_body_neg" : "vf_body_pos");
                }
            }
        }

        /// <summary>
        /// Resolves Source direction reversals and negative body coordinates prior to junction simplification,
        /// while all original Source-to-1-junction and Mass-to-1-junction pairs are intact.
        /// </summary>
        private static void ResolveVelocitySignsBeforeSimplificationV2(designGraph g) {
            int gravSign = g.globalLabels.Contains("vf_y_neg") ? 1 : -1;

            // Propagate body coordinate sign, translational screen arrow, and canvas coordinates onto localVariables
            // of both the body junction and adjacent inertial storage (I:) so 1-1 merges never erase them and
            // containsAllLocalLabels=true rules are never blocked by transient vf_* tags.
            foreach (node n in g.nodes) {
                bool bodyNeg = n.localLabels.Contains("vf_body_neg");
                bool bodyPos = n.localLabels.Contains("vf_body_pos");
                if (!bodyNeg && !bodyPos) {
                    continue;
                }
                string coordTag = bodyNeg ? "vf_coord_neg" : "vf_coord_pos";
                string? transVelTag = n.localVariables.FirstOrDefault(l => l.StartsWith("vf_trans_vel:", StringComparison.Ordinal));
                string? xyTag = n.localVariables.FirstOrDefault(l => l.StartsWith("vf_xy:", StringComparison.Ordinal));
                if (!n.localVariables.Contains(coordTag)) {
                    n.localVariables.Add(coordTag);
                }
                foreach (arc a in g.arcs) {
                    node? other = a.From == n ? a.To : (a.To == n ? a.From : null);
                    if (other != null && other.localLabels.Contains("I:")) {
                        if (!other.localVariables.Contains(coordTag)) other.localVariables.Add(coordTag);
                        if (transVelTag != null && !other.localVariables.Any(l => l.StartsWith("vf_trans_vel:", StringComparison.Ordinal))) {
                            other.localVariables.Add(transVelTag);
                        }
                        if (xyTag != null && !other.localVariables.Any(l => l.StartsWith("vf_xy:", StringComparison.Ordinal))) {
                            other.localVariables.Add(xyTag);
                        }
                    }
                }
            }

            foreach (node src in g.nodes) {
                if (!src.localLabels.Contains("Se") && !src.localLabels.Contains("Sf")) {
                    continue;
                }
                if (src.localLabels.Contains("vf_port_resolved")) {
                    continue;
                }
                node? adj = g.arcs
                    .Select(a => a.From == src ? a.To : (a.To == src ? a.From : null))
                    .FirstOrDefault(o => o != null);
                if (adj == null) {
                    continue;
                }
                if (adj.localLabels.Contains("vf_port_resolved")) {
                    if (!adj.localLabels.Contains("vf_neg_source") && !src.localLabels.Contains("vf_neg_source")) {
                        // Already reconciled directly with a Lever/Pulley attachment port
                    } else if (adj.localLabels.Contains("vf_neg_source") && !src.localLabels.Contains("vf_neg_source")) {
                        src.localLabels.Add("vf_neg_source");
                    }
                    continue;
                }

                if (src.localLabels.Contains("_Gravity")) {
                    node? massNode = adj.localLabels.Contains("vf_axis_y") ? adj : FindNearestNodeWithLabel(g, adj, src, "vf_axis_y", maxDepth: 2);
                    if (massNode != null && (massNode.localLabels.Contains("vf_body_pos") || massNode.localLabels.Contains("vf_body_neg"))) {
                        int massYSign = massNode.localLabels.Contains("vf_body_neg") ? -1 : 1;
                        if (massYSign != gravSign && !src.localLabels.Contains("vf_neg_source")) {
                            src.localLabels.Add("vf_neg_source");
                        }
                    }
                    continue;
                }

                bool hasSrcNeg = adj.localLabels.Contains("vf_src_neg");
                bool hasSrcPos = adj.localLabels.Contains("vf_src_pos");
                if (!hasSrcNeg && !hasSrcPos) {
                    continue;
                }

                int srcSign = hasSrcNeg ? -1 : 1;
                node? bodyNode = FindNearestBodyNode(g, adj, src);
                int bodySign = (bodyNode != null && bodyNode.localLabels.Contains("vf_body_neg")) ? -1 : 1;
                if (srcSign != bodySign && !src.localLabels.Contains("vf_neg_source")) {
                    src.localLabels.Add("vf_neg_source");
                }
            }

            // Strip transient vf_* labels from localLabels (preserving vf_neg_source) before Simplification_dir_Ruleset,
            // since rules with containsAllLocalLabels=true (e.g. Simplification11Step1_dir) reject nodes with extra labels.
            foreach (node n in g.nodes) {
                n.localLabels.RemoveAll(l => l.StartsWith("vf_", StringComparison.Ordinal) && l != "vf_neg_source");
            }
        }

        private static node? FindNearestNodeWithLabel(designGraph g, node start, node blocked, string label, int maxDepth) {
            var visited = new HashSet<node> { blocked, start };
            var queue = new Queue<(node Node, int Depth)>();
            queue.Enqueue((start, 0));
            while (queue.Count > 0) {
                var (curr, depth) = queue.Dequeue();
                if (curr.localLabels.Contains(label)) {
                    return curr;
                }
                if (depth >= maxDepth) {
                    continue;
                }
                foreach (arc a in g.arcs) {
                    node? next = a.From == curr ? a.To : (a.To == curr ? a.From : null);
                    if (next == null || !visited.Add(next)) {
                        continue;
                    }
                    queue.Enqueue((next, depth + 1));
                }
            }
            return null;
        }

        private static node? FindNearestBodyNode(designGraph g, node start, node sourceLeaf) {
            var visited = new HashSet<node> { sourceLeaf, start };
            var queue = new Queue<node>();
            queue.Enqueue(start);
            while (queue.Count > 0) {
                node curr = queue.Dequeue();
                if (curr.localLabels.Contains("vf_body_pos") || curr.localLabels.Contains("vf_body_neg")) {
                    return curr;
                }
                foreach (arc a in g.arcs) {
                    node? next = a.From == curr ? a.To : (a.To == curr ? a.From : null);
                    if (next == null || !visited.Add(next)) {
                        continue;
                    }
                    if (next.localLabels.Contains("Se") || next.localLabels.Contains("Sf") ||
                        next.localLabels.Contains("TF") || next.localLabels.Contains("GY")) {
                        continue;
                    }
                    queue.Enqueue(next);
                }
            }
            return null;
        }

        private static int GetJunctionCoordSignV2(designGraph g, node bodyEnd) {
            if (bodyEnd.localVariables.Contains("vf_coord_neg")
                || bodyEnd.localLabels.Contains("vf_coord_neg")
                || g.arcs.Any(a => (a.From == bodyEnd ? a.To : (a.To == bodyEnd ? a.From : null)) is node adj
                    && adj.localLabels.Contains("I:") && (adj.localVariables.Contains("vf_coord_neg") || adj.localLabels.Contains("vf_coord_neg")))) {
                return -1;
            }
            if (bodyEnd.localVariables.Contains("vf_coord_pos")
                || bodyEnd.localLabels.Contains("vf_coord_pos")
                || g.arcs.Any(a => (a.From == bodyEnd ? a.To : (a.To == bodyEnd ? a.From : null)) is node adj
                    && adj.localLabels.Contains("I:") && (adj.localVariables.Contains("vf_coord_pos") || adj.localLabels.Contains("vf_coord_pos")))) {
                return 1;
            }
            return 0;
        }

        /// <summary>
        /// Reverses passive 0-junction body bonds between opposite-signed bodies while keeping Source (Se/Sf)
        /// power half-arrows directed from Source into the system (negative Sources retain vf_neg_source).
        /// </summary>
        private static void ApplyVelocityDirectionFlipsV2(designGraph g) {
            var dirArcsToReverse = new HashSet<arc>();

            // Opposite-signed body branches across a shared 0-junction (including I: leaves after Flowthrough1)
            foreach (node j0 in g.nodes) {
                if (!j0.localLabels.Contains("0")) {
                    continue;
                }
                List<node> bodyNeighbors = g.arcs
                    .Select(a => a.From == j0 ? a.To : (a.To == j0 ? a.From : null))
                    .Where(n => n != null && (n.localLabels.Contains("1") || n.localLabels.Contains("I:")))
                    .Distinct()
                    .ToList()!;
                if (bodyNeighbors.Count < 2) {
                    continue;
                }
                bool hasNonNegativeSide = bodyNeighbors.Any(n => GetJunctionCoordSignV2(g, n) >= 0);
                if (!hasNonNegativeSide) {
                    continue;
                }
                foreach (node bodyEnd in bodyNeighbors) {
                    if (GetJunctionCoordSignV2(g, bodyEnd) != -1) {
                        continue;
                    }
                    foreach (arc a in g.arcs) {
                        if (a.localLabels.Contains("dir")
                            && ((a.From == j0 && a.To == bodyEnd) || (a.From == bodyEnd && a.To == j0))) {
                            dirArcsToReverse.Add(a);
                        }
                    }
                }
            }

            foreach (arc a in dirArcsToReverse) {
                (a.From, a.To) = (a.To, a.From);
            }

            AlignPulleyLegDirectionsV2(g);
            AlignSameVelocityBodyBridgesV2(g);
            StripVelocityMetadata(g, keepNegSource: true);
        }

        /// <summary>
        /// Aligns Pulley branch spine bond directions (between the pulley hub, TF, and attached 0/1 leg junctions)
        /// with the physical coordinate velocity directions (e.g. Down on a descending leg, Up on an ascending leg).
        /// </summary>
        private static void AlignPulleyLegDirectionsV2(designGraph g) {
            foreach (node hub in g.nodes) {
                if (!hub.localVariables.Contains("vf_pulley_hub")) continue;
                var tfArcs = g.arcs.Where(a => a.localLabels.Contains("dir") && (a.From == hub || a.To == hub)).ToList();
                foreach (arc hubTfArc in tfArcs) {
                    node? tf = hubTfArc.From == hub ? hubTfArc.To : hubTfArc.From;
                    if (tf == null || !tf.localLabels.Contains("TF")) continue;
                    arc? tfPortArc = g.arcs.FirstOrDefault(a => a.localLabels.Contains("dir") && a != hubTfArc && (a.From == tf || a.To == tf));
                    if (tfPortArc == null) continue;
                    node? port = tfPortArc.From == tf ? tfPortArc.To : tfPortArc.From;
                    if (port == null) continue;

                    bool isNeg = port.localVariables.Contains("vf_coord_neg");
                    bool isPos = port.localVariables.Contains("vf_coord_pos");
                    if (!isNeg && !isPos) continue;

                    // Desired flow relative to hub: descending (neg) leg flows hub -> TF -> port -> leg;
                    // ascending (pos) leg flows leg -> port -> TF -> hub.
                    bool currentlyHubToTf = hubTfArc.From == hub;
                    bool wantHubToTf = isNeg;
                    if (currentlyHubToTf == wantHubToTf) continue;

                    // Walk spine dir arcs on this leg (excluding 1-port leaves I:, C:, R:, Se, Sf) and reverse them
                    var legVisited = new HashSet<node> { hub };
                    var legQueue = new Queue<node>();
                    legQueue.Enqueue(tf);
                    legVisited.Add(tf);
                    var toFlip = new HashSet<arc> { hubTfArc };
                    while (legQueue.Count > 0) {
                        node cur = legQueue.Dequeue();
                        foreach (arc a in g.arcs) {
                            if (!a.localLabels.Contains("dir")) continue;
                            node? next = a.From == cur ? a.To : (a.To == cur ? a.From : null);
                            if (next == null || legVisited.Contains(next)) continue;
                            if (next.localLabels.Any(l => l is "I:" or "C:" or "R:" or "Se" or "Sf")) continue;
                            toFlip.Add(a);
                            legVisited.Add(next);
                            legQueue.Enqueue(next);
                        }
                    }
                    foreach (arc a in toFlip) {
                        (a.From, a.To) = (a.To, a.From);
                    }
                }
            }
        }

        private static bool TryGetBodyScreenVectorAndPosV2(designGraph g, node bodyEnd, out int vx, out int vy, out double px, out double py) {
            vx = 0; vy = 0; px = 0; py = 0;
            bool isBody = bodyEnd.localLabels.Contains("I:")
                || g.arcs.Any(a => (a.From == bodyEnd ? a.To : (a.To == bodyEnd ? a.From : null)) is node adj
                    && adj.localLabels.Contains("I:"));
            if (!isBody) return false;

            IEnumerable<string> CandidateVars() {
                foreach (string l in bodyEnd.localVariables) yield return l;
                foreach (arc a in g.arcs) {
                    node? adj = a.From == bodyEnd ? a.To : (a.To == bodyEnd ? a.From : null);
                    if (adj != null && adj.localLabels.Contains("I:")) {
                        foreach (string l in adj.localVariables) yield return l;
                    }
                }
            }

            int velId = 0;
            double x = 0, y = 0;
            bool hasXy = false;
            foreach (string l in CandidateVars()) {
                if (velId == 0 && l.StartsWith("vf_trans_vel:", StringComparison.Ordinal)
                    && int.TryParse(l["vf_trans_vel:".Length..], out int parsedVel)) {
                    velId = parsedVel;
                } else if (!hasXy && l.StartsWith("vf_xy:", StringComparison.Ordinal)) {
                    string[] parts = l["vf_xy:".Length..].Split(',');
                    if (parts.Length == 2
                        && double.TryParse(parts[0], NumberStyles.Float, CultureInfo.InvariantCulture, out x)
                        && double.TryParse(parts[1], NumberStyles.Float, CultureInfo.InvariantCulture, out y)) {
                        hasXy = true;
                    }
                }
            }
            if (!hasXy || velId == 0) return false;
            (vx, vy) = velId switch {
                2 or 5 => (1, 0),
                1 or 6 => (-1, 0),
                3 or 8 => (0, -1),
                4 or 7 => (0, 1),
                _ => (0, 0)
            };
            px = x;
            py = y;
            return vx != 0 || vy != 0;
        }

        /// <summary>
        /// Aligns passive 1-0-1 bridges between inertial bodies sharing the same velocity arrow direction
        /// so both Simplified and Causal bond graphs point along the indicated body velocity.
        /// </summary>
        private static void AlignSameVelocityBodyBridgesV2(designGraph g) {
            foreach (node j0 in g.nodes) {
                if (!j0.localLabels.Contains("0")) {
                    continue;
                }
                List<(node Node, int Vx, int Vy, double X, double Y)> bodyCandidates = new();
                foreach (node? n in g.arcs
                    .Select(a => a.From == j0 ? a.To : (a.To == j0 ? a.From : null))
                    .Where(n => n != null && (n.localLabels.Contains("1") || n.localLabels.Contains("I:")))
                    .Distinct()) {
                    if (n != null && TryGetBodyScreenVectorAndPosV2(g, n, out int vx, out int vy, out double x, out double y)) {
                        bodyCandidates.Add((n, vx, vy, x, y));
                    }
                }
                if (bodyCandidates.Count != 2) {
                    continue;
                }

                var (b1, vx1, vy1, x1, y1) = bodyCandidates[0];
                var (b2, vx2, vy2, x2, y2) = bodyCandidates[1];
                if (vx1 != vx2 || vy1 != vy2) {
                    continue;
                }

                double paraDiff = (x2 - x1) * vx1 + (y2 - y1) * vy1;
                double perpDiff = (x2 - x1) * (-vy1) + (y2 - y1) * vx1;
                if (Math.Abs(paraDiff) < 20.0 || Math.Abs(paraDiff) < Math.Abs(perpDiff)) {
                    continue;
                }

                node upstream = paraDiff > 0 ? b1 : b2;
                node downstream = paraDiff > 0 ? b2 : b1;
                foreach (arc a in g.arcs) {
                    if (!a.localLabels.Contains("dir")) continue;
                    if (ReferenceEquals(a.From, j0) && ReferenceEquals(a.To, upstream)) {
                        (a.From, a.To) = (a.To, a.From);
                    } else if (ReferenceEquals(a.From, downstream) && ReferenceEquals(a.To, j0)) {
                        (a.From, a.To) = (a.To, a.From);
                    }
                }
            }
            g.internallyConnectGraph();
        }

        /// <summary>
        /// Phase 1: Assigns fixed causality, branches over non-fixed integral/derivative storage elements
        /// using best-first search prioritized by maximum integral causality, repairs unfixed bonds via
        /// constraint propagation, and filters out zero-gain causal loops.
        /// </summary>
        private void obtainCausalityV2() {
            const int MaxExploredStates = 96;
            const int MaxCausalOptions = 16;
            const long MaxSearchMs = 8000;

            this.causalBGs.Clear();
            this.finalresult.Clear();
            this.exploredStates = 0;
            Stopwatch searchTimer = Stopwatch.StartNew();

            ruleSet rsFixed = RuleSetMap.getInstance().getRuleSet("Rules_V2/Causality_Assign_Fixed");
            ruleSet rsDeriv = RuleSetMap.getInstance().getRuleSet("Rules_V2/Causality_Assign_NonFixed_Derivative");
            ruleSet rsInteg = RuleSetMap.getInstance().getRuleSet("Rules_V2/Causality_Assign_NonFixed_Integral");
            ruleSet rsProp = RuleSetMap.getInstance().getRuleSet("Rules_V2/Causality_Propagation_Ruleset");
            ruleSet rsProp1 = RuleSetMap.getInstance().getRuleSet("Rules_V2/Causality_Propagation1_Ruleset");
            ruleSet rsCleanValid = RuleSetMap.getInstance().getRuleSet("Rules_V2/Causality_CleanValidRuleset");
            ruleSet rsFinalCheck = RuleSetMap.getInstance().getRuleSet("Rules_V2/Causality_FinalCheck");
            ruleSet rsCleanExtra = RuleSetMap.getInstance().getRuleSet("Rules_V2/Clean_Extra_Labels_Ruleset");

            List<grammarRule> assignFixedAndJunctionRules = rsInteg.rules
                .Where(r => r.name.Contains("AssignFixed", StringComparison.OrdinalIgnoreCase)
                         || r.name.Contains("Junction_Fixed", StringComparison.OrdinalIgnoreCase))
                .ToList();
            List<grammarRule> setIntegralRules = rsInteg.rules
                .Where(r => !r.name.Contains("AssignFixed", StringComparison.OrdinalIgnoreCase)
                         && !r.name.Contains("Junction_Fixed", StringComparison.OrdinalIgnoreCase))
                .ToList();
            List<grammarRule> setDerivativeRules = rsDeriv.rules.ToList();

            List<grammarRule> fixedCausalityRules = rsFixed.rules
                .Where(r => !r.name.StartsWith("Causality_SetIntegral_I_AroundTF", StringComparison.OrdinalIgnoreCase)
                         && !r.name.StartsWith("Label_IElements_AroundTF", StringComparison.OrdinalIgnoreCase)
                         && !r.name.StartsWith("Causality_Two_IElements_1Junc", StringComparison.OrdinalIgnoreCase))
                .ToList();

            designGraph root = this.systemGraph.copy();
            ApplyRulesListExhaustively(root, fixedCausalityRules);
            // Clear TFEnd after rsFixed so unassigned I: elements adjacent to 2-port TF/1 junctions remain eligible for Causality_SetIntegral_I
            foreach (node n in root.nodes) {
                n.localLabels.Remove("TFEnd");
            }
            ApplyRulesListExhaustively(root, assignFixedAndJunctionRules);

            Stack<designGraph> stack = new();
            HashSet<string> visitedSearchStates = new(StringComparer.Ordinal);
            HashSet<string> finalSignatures = new(StringComparer.Ordinal);
            List<designGraph> loopedFallback = new();
            HashSet<string> loopedFallbackSignatures = new(StringComparer.Ordinal);

            bool TryFinalizeLeaf(designGraph candidate, List<designGraph> targetList, HashSet<string> targetSigs) {
                ApplyRulesListExhaustively(candidate, rsCleanExtra.rules);
                if (checkINVD(candidate)) return false;
                if (!candidate.arcs.All(a => a.localLabels.Contains("OPP") || a.localLabels.Contains("SAME"))) return false;
                string sig = GetFinalCausalSignature(candidate);
                if (targetSigs.Add(sig)) {
                    targetList.Add(candidate);
                }
                return true;
            }

            bool preferLoopFree = CanCompleteLoopFree(root);

            stack.Push(root);
            visitedSearchStates.Add(GetSearchStateSignature(root));

            while (stack.Count > 0 && this.exploredStates < MaxExploredStates && this.finalresult.Count < MaxCausalOptions && (preferLoopFree || loopedFallback.Count < MaxCausalOptions) && searchTimer.ElapsedMilliseconds < MaxSearchMs) {
                designGraph cur = stack.Pop();
                this.exploredStates++;

                // Single-pivot deterministic branching over unassigned I:/C: storage nodes
                List<(string NodeName, option Opt, bool IsIntegral)> candidates = new();
                foreach (grammarRule rule in setIntegralRules) {
                    foreach (option opt in rule.recognize(cur, false, null)) {
                        string? target = FindStorageNodeName(opt);
                        if (target != null) {
                            candidates.Add((target, opt, true));
                        }
                    }
                }
                foreach (grammarRule rule in setDerivativeRules) {
                    foreach (option opt in rule.recognize(cur, false, null)) {
                        string? target = FindStorageNodeName(opt);
                        if (target != null) {
                            candidates.Add((target, opt, false));
                        }
                    }
                }

                if (candidates.Count > 0) {
                    string pivotNode = candidates
                        .Select(c => c.NodeName)
                        .OrderBy(n => n, StringComparer.Ordinal)
                        .First();

                    option? integralOpt = candidates.FirstOrDefault(c => c.NodeName == pivotNode && c.IsIntegral).Opt;
                    option? derivativeOpt = candidates.FirstOrDefault(c => c.NodeName == pivotNode && !c.IsIntegral).Opt;

                    // Push derivative first so integral is popped and explored first
                    if (derivativeOpt != null) {
                        designGraph derivChild = cur.copy();
                        GraphSynth.Search.SearchProcess.transferLmappingToChild(
                            derivChild, cur, derivativeOpt.nodes, derivativeOpt.arcs, derivativeOpt.hyperarcs);
                        derivativeOpt.apply(derivChild, null);
                        ApplyRulesListExhaustively(derivChild, assignFixedAndJunctionRules);
                        if ((!preferLoopFree || CanCompleteLoopFree(derivChild)) &&
                            visitedSearchStates.Add(GetSearchStateSignature(derivChild))) {
                            stack.Push(derivChild);
                        }
                    }

                    if (integralOpt != null) {
                        designGraph integChild = cur.copy();
                        GraphSynth.Search.SearchProcess.transferLmappingToChild(
                            integChild, cur, integralOpt.nodes, integralOpt.arcs, integralOpt.hyperarcs);
                        integralOpt.apply(integChild, null);
                        ApplyRulesListExhaustively(integChild, assignFixedAndJunctionRules);
                        if ((!preferLoopFree || CanCompleteLoopFree(integChild)) &&
                            visitedSearchStates.Add(GetSearchStateSignature(integChild))) {
                            stack.Push(integChild);
                        }
                    }

                    continue;
                }

                // All storage elements are resolved; propagate and validate causality
                designGraph leaf = cur.copy();
                ApplyRulesListExhaustively(leaf, rsProp.rules);
                for (int fixPass = 0; fixPass < 4; fixPass++) {
                    ApplyRulesListExhaustively(leaf, rsProp1.rules);
                    ApplyRulesListExhaustively(leaf, rsCleanValid.rules);
                    ApplyRulesListExhaustively(leaf, rsFinalCheck.rules);
                    if (!checkINVD(leaf)) {
                        break;
                    }
                }

                EnsureAllBondsHaveCslArc(leaf);

                bool hasLoop = false;
                if (checkINVD(leaf) || !IsExactCausalityValid(leaf)) {
                    // Repair unfixed junction / 2-port / R causal orientations while preserving all I / C / Se / Sf causality
                    if (TryRepairUnfixedCausality(leaf, respectFixedArcs: true, requireLoopFree: true) ||
                        TryRepairUnfixedCausality(leaf, respectFixedArcs: false, requireLoopFree: true)) {
                        foreach (node n in leaf.nodes) n.localLabels.Remove("invd");
                    } else if (TryRepairUnfixedCausality(leaf, respectFixedArcs: true, requireLoopFree: false) ||
                               TryRepairUnfixedCausality(leaf, respectFixedArcs: false, requireLoopFree: false)) {
                        foreach (node n in leaf.nodes) n.localLabels.Remove("invd");
                        hasLoop = true;
                    } else {
                        continue;
                    }
                } else if (HasPureJunctionCausalLoop(leaf)) {
                    // Valid local degrees, but 0-1-TF-GY causal cycle exists: try breaking it by re-orienting unfixed / R bonds
                    designGraph loopFreeCandidate = leaf.copy();
                    if (TryRepairUnfixedCausality(loopFreeCandidate, respectFixedArcs: true, requireLoopFree: true) ||
                        TryRepairUnfixedCausality(loopFreeCandidate, respectFixedArcs: false, requireLoopFree: true)) {
                        leaf = loopFreeCandidate;
                        foreach (node n in leaf.nodes) n.localLabels.Remove("invd");
                    } else {
                        hasLoop = true;
                    }
                }

                if (hasLoop) {
                    TryFinalizeLeaf(leaf, loopedFallback, loopedFallbackSignatures);
                    continue;
                }

                TryFinalizeLeaf(leaf, this.finalresult, finalSignatures);
            }

            if (this.finalresult.Count == 0 && loopedFallback.Count > 0) {
                this.finalresult.AddRange(loopedFallback);
            }

            if (this.finalresult.Count == 0) {
                const string message = "An error has occurred with respect to Causality assignment. Please check that your System Diagram is correct and then select generate again.";
                Console.WriteLine(message);
                throw new ArgumentException(message);
            }
        }

        private static void EnsureAllBondsHaveCslArc(designGraph g) {
            List<arc> dirArcs = g.arcs.Where(a => a.localLabels.Contains("dir") && a.From != null && a.To != null).ToList();
            List<arc> existingCsl = g.arcs.Where(a => a.localLabels.Contains("csl")).ToList();
            HashSet<arc> matchedCsl = new();

            foreach (arc d in dirArcs) {
                arc? pairedCsl = existingCsl.FirstOrDefault(c => !matchedCsl.Contains(c) &&
                    ((ReferenceEquals(c.From, d.From) && ReferenceEquals(c.To, d.To)) ||
                     (ReferenceEquals(c.From, d.To) && ReferenceEquals(c.To, d.From))));
                if (pairedCsl != null) {
                    matchedCsl.Add(pairedCsl);
                    continue;
                }

                // Promote any unlabelled bond arc between the same nodes, or add a fresh csl arc
                arc? plainBond = g.arcs.FirstOrDefault(a =>
                    !a.localLabels.Contains("dir") && !a.localLabels.Contains("csl") &&
                    ((ReferenceEquals(a.From, d.From) && ReferenceEquals(a.To, d.To)) ||
                     (ReferenceEquals(a.From, d.To) && ReferenceEquals(a.To, d.From))));
                if (plainBond != null) {
                    plainBond.directed = true;
                    plainBond.localLabels.Add("csl");
                    matchedCsl.Add(plainBond);
                    existingCsl.Add(plainBond);
                } else {
                    arc cslArc = new("csl") { directed = true };
                    cslArc.localLabels.Add("csl");
                    g.addArc(cslArc, d.From, d.To);
                    matchedCsl.Add(cslArc);
                    existingCsl.Add(cslArc);
                }
            }
            g.internallyConnectGraph();
        }

        private static char ClassifyCausalityNode(node? n) {
            if (n == null) return '?';
            foreach (string l in n.localLabels) {
                if (l == "0") return '0';
                if (l == "1") return '1';
                string stripped = l.Replace("_Added", "");
                if (BondGraph.bondGraphLabels.TryGetValue(stripped, out string? mapped)) {
                    if (mapped.StartsWith("Se", StringComparison.Ordinal)) return 'E';
                    if (mapped.StartsWith("Sf", StringComparison.Ordinal)) return 'F';
                    if (mapped.StartsWith("TF", StringComparison.Ordinal)) return 'T';
                    if (mapped.StartsWith("GY", StringComparison.Ordinal)) return 'G';
                    return mapped[0];
                }
            }
            if (n.localLabels.Contains("0")) return '0';
            if (n.localLabels.Contains("1")) return '1';
            if (n.localLabels.Contains("_Gravity") || n.localLabels.Contains("Se") || n.localLabels.Contains("Se:")) return 'E';
            if (n.localLabels.Contains("Sf") || n.localLabels.Contains("Sf:")) return 'F';
            if (n.localLabels.Contains("I:")) return 'I';
            if (n.localLabels.Contains("C:") || (n.localLabels.Contains("_Belt") && n.localLabels.Contains("C:"))) return 'C';
            if (n.localLabels.Contains("R:") || n.localLabels.Contains("_Bearing") || n.localLabels.Contains("_Belt")) return 'R';
            if (n.localLabels.Contains("TF") || n.localLabels.Contains("TF:")) return 'T';
            if (n.localLabels.Contains("GY") || n.localLabels.Contains("GY:")) return 'G';
            return '?';
        }

        /// <summary>
        /// Verifies that every element in <paramref name="g"/> satisfies local causal stroke constraints
        /// (Se=out, Sf=in, 0-junc=1 effort in, 1-junc=1 flow out, TF=1+1, GY=0 or 2 effort-in).
        /// </summary>
        private static bool IsExactCausalityValid(designGraph g) {
            List<arc> cslArcs = g.arcs.Where(a => a.localLabels.Contains("csl")).ToList();
            List<arc> dirArcs = g.arcs.Where(a => a.localLabels.Contains("dir")).ToList();
            if (cslArcs.Count == 0 || cslArcs.Count != dirArcs.Count) {
                return false;
            }

            foreach (node n in g.nodes) {
                char kind = ClassifyCausalityNode(n);
                int inCsl = cslArcs.Count(a => ReferenceEquals(a.To, n) && !ReferenceEquals(a.From, n));
                int outCsl = cslArcs.Count(a => ReferenceEquals(a.From, n) && !ReferenceEquals(a.To, n));
                int total = inCsl + outCsl;
                if (total == 0) continue;

                switch (kind) {
                    case '0':
                        if (inCsl != 1) return false;
                        break;
                    case '1':
                        if (outCsl != 1) return false;
                        break;
                    case 'T':
                        if (inCsl != 1 || outCsl != 1) return false;
                        break;
                    case 'G':
                        if (inCsl != 0 && outCsl != 0) return false;
                        break;
                    case 'E':
                        if (outCsl != 1 || inCsl != 0) return false;
                        break;
                    case 'F':
                        if (inCsl != 1 || outCsl != 0) return false;
                        break;
                }
            }
            return true;
        }

        private static bool HasPureJunctionCausalLoop(designGraph g) {
            List<arc> cslArcs = g.arcs.Where(a => a.localLabels.Contains("csl") && a.From != null && a.To != null && !ReferenceEquals(a.From, a.To)).ToList();
            if (cslArcs.Count == 0) return false;
            var nodeList = g.nodes.ToList();
            var nodeKinds = nodeList.Select(ClassifyCausalityNode).ToArray();
            var nodeIncident = new List<(int arcIdx, bool dirMeansIntoNode)>[nodeList.Count];
            var nodeIndex = new Dictionary<node, int>();
            for (int ni = 0; ni < nodeList.Count; ni++) {
                nodeIndex[nodeList[ni]] = ni;
                nodeIncident[ni] = new List<(int, bool)>();
            }
            for (int i = 0; i < cslArcs.Count; i++) {
                if (nodeIndex.TryGetValue(cslArcs[i].From, out int fi)) nodeIncident[fi].Add((i, false));
                if (nodeIndex.TryGetValue(cslArcs[i].To, out int ti)) nodeIncident[ti].Add((i, true));
            }
            bool?[] allTrue = Enumerable.Repeat<bool?>(true, cslArcs.Count).ToArray();
            return HasPureJunctionCausalLoop(cslArcs, allTrue, nodeList, nodeKinds, nodeIncident);
        }

        private static bool HasPureJunctionCausalLoop(
            List<arc> cslArcs,
            bool?[] assign,
            List<node> nodeList,
            char[] nodeKinds,
            List<(int arcIdx, bool dirMeansIntoNode)>[] nodeIncident) {
            var arcEndpoints = new (int fromIdx, int toIdx)[cslArcs.Count];
            var nodeIndex = new Dictionary<node, int>();
            for (int i = 0; i < nodeList.Count; i++) nodeIndex[nodeList[i]] = i;
            for (int i = 0; i < cslArcs.Count; i++) {
                arcEndpoints[i] = (nodeIndex[cslArcs[i].From], nodeIndex[cslArcs[i].To]);
            }

            bool ArcIntoNode(int arcIdx, bool dirMeansIntoNode) => assign[arcIdx].HasValue && assign[arcIdx]!.Value == dirMeansIntoNode;
            bool ArcOutOfNode(int arcIdx, bool dirMeansIntoNode) => assign[arcIdx].HasValue && assign[arcIdx]!.Value != dirMeansIntoNode;
            int OtherNode(int arcIdx, int ni) {
                var (fi, ti) = arcEndpoints[arcIdx];
                return fi == ni ? ti : fi;
            }

            bool Dfs(int ni, bool wantEffort, int inArcIdx, HashSet<(int, bool, int)> visiting) {
                char kind = nodeKinds[ni];
                if (kind is not ('0' or '1' or 'T' or 'G')) return false;

                int portIdx = -1;
                if (kind is 'T' or 'G') {
                    var inc = nodeIncident[ni];
                    for (int k = 0; k < inc.Count; k++) {
                        if (inc[k].arcIdx == inArcIdx) { portIdx = k; break; }
                    }
                }
                var key = (ni, wantEffort, portIdx);
                if (!visiting.Add(key)) return true;
                try {
                    var inc = nodeIncident[ni];
                    if (kind == '0') {
                        if (wantEffort) {
                            foreach (var (ai, into) in inc) {
                                if (ai == inArcIdx) continue;
                                if (ArcIntoNode(ai, into) && Dfs(OtherNode(ai, ni), true, ai, visiting)) return true;
                            }
                        } else {
                            foreach (var (ai, _) in inc) {
                                if (ai == inArcIdx) continue;
                                if (Dfs(OtherNode(ai, ni), false, ai, visiting)) return true;
                            }
                        }
                    } else if (kind == '1') {
                        if (!wantEffort) {
                            foreach (var (ai, into) in inc) {
                                if (ai == inArcIdx) continue;
                                if (ArcOutOfNode(ai, into) && Dfs(OtherNode(ai, ni), false, ai, visiting)) return true;
                            }
                        } else {
                            foreach (var (ai, _) in inc) {
                                if (ai == inArcIdx) continue;
                                if (Dfs(OtherNode(ai, ni), true, ai, visiting)) return true;
                            }
                        }
                    } else if (kind == 'T') {
                        foreach (var (ai, _) in inc) {
                            if (ai != inArcIdx && Dfs(OtherNode(ai, ni), wantEffort, ai, visiting)) return true;
                        }
                    } else if (kind == 'G') {
                        foreach (var (ai, _) in inc) {
                            if (ai != inArcIdx && Dfs(OtherNode(ai, ni), !wantEffort, ai, visiting)) return true;
                        }
                    }
                    return false;
                } finally {
                    visiting.Remove(key);
                }
            }

            HashSet<(int, bool, int)> visiting = new();
            for (int ni = 0; ni < nodeList.Count; ni++) {
                if (nodeKinds[ni] is not ('I' or 'C' or 'R')) continue;
                foreach (var (ai, into) in nodeIncident[ni]) {
                    if (!assign[ai].HasValue) continue;
                    bool wantEffortFromNeighbor = ArcIntoNode(ai, into);
                    if (Dfs(OtherNode(ai, ni), wantEffortFromNeighbor, ai, visiting)) {
                        return true;
                    }
                }
            }
            return false;
        }

        /// <summary>
        /// Sound lower-bound feasibility check: returns true if the partial search state cur
        /// (keeping all currently assigned I/C/Se/Sf causalities fixed and remaining bonds free)
        /// still admits at least one loop-free valid causal assignment.
        /// </summary>
        private static bool CanCompleteLoopFree(designGraph cur) {
            List<arc> dirArcs = cur.arcs.Where(a => a.localLabels.Contains("dir") && a.From != null && a.To != null && !ReferenceEquals(a.From, a.To)).ToList();
            if (dirArcs.Count == 0) return true;
            List<arc> cslArcs = cur.arcs.Where(a => a.localLabels.Contains("csl") && a.From != null && a.To != null && !ReferenceEquals(a.From, a.To)).ToList();

            List<arc> bondReps = new(dirArcs.Count);
            bool?[] assign = new bool?[dirArcs.Count];
            HashSet<arc> usedCsl = new();

            for (int i = 0; i < dirArcs.Count; i++) {
                arc d = dirArcs[i];
                arc? match = cslArcs.FirstOrDefault(c => !usedCsl.Contains(c) &&
                    ((ReferenceEquals(c.From, d.From) && ReferenceEquals(c.To, d.To)) ||
                     (ReferenceEquals(c.From, d.To) && ReferenceEquals(c.To, d.From))));
                arc rep = match ?? d;
                if (match != null) usedCsl.Add(match);
                bondReps.Add(rep);

                char fromKind = ClassifyCausalityNode(rep.From);
                char toKind = ClassifyCausalityNode(rep.To);
                if (match != null && (fromKind is 'I' or 'C' || toKind is 'I' or 'C')) {
                    assign[i] = true;
                } else if (fromKind == 'E' || toKind == 'F') {
                    assign[i] = true;
                } else if (toKind == 'E' || fromKind == 'F') {
                    assign[i] = false;
                }
            }

            return SolveCausalityConstraints(cur, bondReps, assign, requireLoopFree: true, maxSteps: 10000) != null;
        }

        /// <summary>
        /// Constraint-propagation + bounded backtracking repair over unfixed csl arc orientations.
        /// Keeps all I/C storage causality and Se/Sf source causality strictly intact.
        /// </summary>
        private static bool TryRepairUnfixedCausality(designGraph g, bool respectFixedArcs, bool requireLoopFree = true) {
            List<arc> cslArcs = g.arcs.Where(a => a.localLabels.Contains("csl") && a.From != null && a.To != null && !ReferenceEquals(a.From, a.To)).ToList();
            if (cslArcs.Count == 0) return false;

            bool?[] assign = new bool?[cslArcs.Count];
            for (int i = 0; i < cslArcs.Count; i++) {
                arc a = cslArcs[i];
                char fromKind = ClassifyCausalityNode(a.From);
                char toKind = ClassifyCausalityNode(a.To);

                bool? forced = null;
                if ((respectFixedArcs && a.localLabels.Contains("fixed")) || fromKind is 'I' or 'C' || toKind is 'I' or 'C') {
                    forced = true;
                }
                if (fromKind == 'E' || toKind == 'F') {
                    if (forced == false) return false;
                    forced = true;
                }
                if (toKind == 'E' || fromKind == 'F') {
                    if (forced == true) return false;
                    forced = false;
                }
                assign[i] = forced;
            }

            bool?[]? solution = SolveCausalityConstraints(g, cslArcs, assign, requireLoopFree, maxSteps: 50000);
            if (solution == null) return false;

            for (int i = 0; i < cslArcs.Count; i++) {
                if (solution[i] == false) {
                    arc a = cslArcs[i];
                    node origFrom = a.From;
                    a.From = a.To;
                    a.To = origFrom;
                }
            }
            g.internallyConnectGraph();
            return IsExactCausalityValid(g);
        }

        /// <summary>
        /// Backtracking constraint solver (MRV heuristic) used by V2 causality repair to complete remaining
        /// unfixed R/C/I/junction bonds without introducing causal conflicts or pure junction loops.
        /// </summary>
        private static bool?[]? SolveCausalityConstraints(
            designGraph g,
            List<arc> bondArcs,
            bool?[] initialAssign,
            bool requireLoopFree,
            int maxSteps) {
            int m = bondArcs.Count;
            static bool SetArc(bool?[] arr, int idx, bool val) {
                if (arr[idx].HasValue) return arr[idx]!.Value == val;
                arr[idx] = val;
                return true;
            }

            var nodeList = g.nodes.ToList();
            var nodeKinds = nodeList.Select(ClassifyCausalityNode).ToArray();
            var nodeIncident = new List<(int arcIdx, bool dirMeansIntoNode)>[nodeList.Count];
            var nodeIndex = new Dictionary<node, int>();
            for (int ni = 0; ni < nodeList.Count; ni++) {
                nodeIndex[nodeList[ni]] = ni;
                nodeIncident[ni] = new List<(int, bool)>();
            }
            for (int i = 0; i < m; i++) {
                if (nodeIndex.TryGetValue(bondArcs[i].From, out int fi)) nodeIncident[fi].Add((i, false));
                if (nodeIndex.TryGetValue(bondArcs[i].To, out int ti)) nodeIncident[ti].Add((i, true));
            }

            bool Propagate(bool?[] state) {
                bool changed = true;
                while (changed) {
                    changed = false;
                    for (int ni = 0; ni < nodeList.Count; ni++) {
                        var inc = nodeIncident[ni];
                        if (inc.Count == 0) continue;
                        char kind = nodeKinds[ni];
                        if (kind is not ('0' or '1' or 'T' or 'G' or 'E' or 'F')) continue;

                        int inCount = 0, outCount = 0;
                        List<(int arcIdx, bool dirMeansIntoNode)> free = new();
                        foreach (var (arcIdx, into) in inc) {
                            if (!state[arcIdx].HasValue) {
                                free.Add((arcIdx, into));
                            } else {
                                bool isIn = state[arcIdx]!.Value == into;
                                if (isIn) inCount++; else outCount++;
                            }
                        }

                        switch (kind) {
                            case '0':
                                if (inCount > 1 || inCount + free.Count < 1) return false;
                                if (inCount == 1 && free.Count > 0) {
                                    foreach (var (ai, into) in free) {
                                        if (!SetArc(state, ai, !into)) return false;
                                    }
                                    changed = true;
                                } else if (inCount == 0 && free.Count == 1) {
                                    if (!SetArc(state, free[0].arcIdx, free[0].dirMeansIntoNode)) return false;
                                    changed = true;
                                }
                                break;
                            case '1':
                                if (outCount > 1 || outCount + free.Count < 1) return false;
                                if (outCount == 1 && free.Count > 0) {
                                    foreach (var (ai, into) in free) {
                                        if (!SetArc(state, ai, into)) return false;
                                    }
                                    changed = true;
                                } else if (outCount == 0 && free.Count == 1) {
                                    if (!SetArc(state, free[0].arcIdx, !free[0].dirMeansIntoNode)) return false;
                                    changed = true;
                                }
                                break;
                            case 'T':
                                if (inCount > 1 || outCount > 1 || inCount + free.Count < 1 || outCount + free.Count < 1) return false;
                                if (inCount == 1 && free.Count > 0) {
                                    foreach (var (ai, into) in free) {
                                        if (!SetArc(state, ai, !into)) return false;
                                    }
                                    changed = true;
                                } else if (outCount == 1 && free.Count > 0) {
                                    foreach (var (ai, into) in free) {
                                        if (!SetArc(state, ai, into)) return false;
                                    }
                                    changed = true;
                                }
                                break;
                            case 'G':
                                if (inCount > 0 && outCount > 0) return false;
                                if (inCount > 0 && free.Count > 0) {
                                    foreach (var (ai, into) in free) {
                                        if (!SetArc(state, ai, into)) return false;
                                    }
                                    changed = true;
                                } else if (outCount > 0 && free.Count > 0) {
                                    foreach (var (ai, into) in free) {
                                        if (!SetArc(state, ai, !into)) return false;
                                    }
                                    changed = true;
                                }
                                break;
                            case 'E':
                                if (inCount > 0 || inc.Count != 1) return false;
                                break;
                            case 'F':
                                if (outCount > 0 || inc.Count != 1) return false;
                                break;
                        }
                    }
                }
                return true;
            }

            int steps = 0;
            bool?[]? solution = null;

            bool Solve(bool?[] cur) {
                if (++steps > maxSteps) return false;
                if (!Propagate(cur)) return false;
                if (requireLoopFree && HasPureJunctionCausalLoop(bondArcs, cur, nodeList, nodeKinds, nodeIncident)) {
                    return false;
                }

                int pick = -1;
                // Prefer internal junction/2-port arcs first so topological loops prune early
                for (int i = 0; i < m; i++) {
                    if (!cur[i].HasValue && ClassifyCausalityNode(bondArcs[i].From) != 'R' && ClassifyCausalityNode(bondArcs[i].To) != 'R') {
                        pick = i;
                        break;
                    }
                }
                if (pick == -1) {
                    for (int i = 0; i < m; i++) {
                        if (!cur[i].HasValue) { pick = i; break; }
                    }
                }
                if (pick == -1) {
                    solution = cur;
                    return true;
                }

                foreach (bool choice in new[] { true, false }) {
                    bool?[] next = (bool?[])cur.Clone();
                    next[pick] = choice;
                    if (Solve(next)) return true;
                }
                return false;
            }

            return Solve(initialAssign) ? solution : null;
        }

        private static string? FindStorageNodeName(option opt) {
            foreach (node n in opt.nodes) {
                if (n != null && (n.localLabels.Contains("I:") || n.localLabels.Contains("C:"))) {
                    return n.name;
                }
            }
            return null;
        }

        private static string GetSearchStateSignature(designGraph g) {
            var nodeTags = g.nodes
                .OrderBy(n => n.name, StringComparer.Ordinal)
                .Select(n => n.name + ":" + string.Join(",", n.localLabels
                    .Where(l => l is "set_integral" or "set_derivative" or "invd" or "valid" or "TFEnd")
                    .OrderBy(l => l, StringComparer.Ordinal)));
            var arcTags = g.arcs
                .Select(a => $"{a.From?.name}->{a.To?.name}:{(a.localLabels.Contains("csl") ? "1" : "0")}{(a.localLabels.Contains("fixed") ? "F" : "")}{(a.localLabels.Contains("dir") ? "D" : "")}")
                .OrderBy(s => s, StringComparer.Ordinal);
            return string.Join("|", nodeTags) + "||" + string.Join("|", arcTags);
        }

        private static string GetFinalCausalSignature(designGraph g) {
            return string.Join("|", g.arcs
                .Select(a => $"{a.From?.name}->{a.To?.name}:{(a.localLabels.Contains("OPP") ? "OPP" : a.localLabels.Contains("SAME") ? "SAME" : "?")}")
                .OrderBy(s => s, StringComparer.Ordinal));
        }

    }

}

