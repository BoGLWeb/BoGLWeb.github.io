var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
define("types/elements/GraphElement", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.GraphElement = void 0;
    class GraphElement {
        constructor(id, x, y, label) {
            this.id = id;
            this.x = x;
            this.y = y;
        }
        copy(id) {
            return new GraphElement(id, this.x, this.y);
        }
    }
    exports.GraphElement = GraphElement;
});
define("types/bonds/GraphBond", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.GraphBond = void 0;
    class GraphBond {
        constructor(source, target, velocity = 0, leverOffset = null, leverArm = "") {
            this.source = source;
            this.target = target;
            this.velocity = velocity;
            this.leverOffset = leverOffset;
            this.leverArm = leverArm !== null && leverArm !== void 0 ? leverArm : "";
        }
        copy(source, target) {
            return new GraphBond(source, target, this.velocity, this.leverOffset, this.leverArm);
        }
    }
    exports.GraphBond = GraphBond;
});
define("types/bonds/BondGraphBond", ["require", "exports", "types/bonds/GraphBond"], function (require, exports, GraphBond_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BondGraphBond = void 0;
    class BondGraphBond extends GraphBond_1.GraphBond {
        constructor(id, source, target, causalStroke, causalStrokeDirection, hasDirection, effortLabel, flowLabel, velocity = 0, srclbl, tarlbl, srcId, tarID, effortSubscript = "", flowSubscript = "") {
            super(source, target, velocity);
            this.id = 0;
            this.srcID = 700;
            this.tarID = 800;
            this.id = id;
            this.causalStroke = causalStroke;
            this.causalStrokeDirection = causalStrokeDirection;
            this.hasDirection = hasDirection;
            this.effortLabel = effortLabel;
            this.flowLabel = flowLabel;
            this.effortSubscript = effortSubscript;
            this.flowSubscript = flowSubscript;
            this.srclbl = srclbl;
            this.tarlbl = tarlbl;
            this.srcID = srcId;
            this.tarID = tarID;
        }
    }
    exports.BondGraphBond = BondGraphBond;
});
define("types/bonds/GraphBondID", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.GraphBondID = void 0;
    class GraphBondID {
        constructor(source, target, velID = 0) {
            this.source = source;
            this.target = target;
            this.velID = velID;
        }
        checkEquality(source, target) {
            return source == this.source && target == this.target;
        }
    }
    exports.GraphBondID = GraphBondID;
});
define("types/graphs/BaseGraph", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BaseGraph = void 0;
    class BaseGraph {
        constructor(nodes, edges) {
            this.nodes = nodes;
            this.edges = edges;
        }
    }
    exports.BaseGraph = BaseGraph;
});
define("types/elements/Category", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Category = void 0;
    class Category {
        constructor(id, name, folderName) {
            this.id = id;
            this.folderName = folderName;
            this.name = name;
        }
    }
    exports.Category = Category;
});
define("types/elements/ElementType", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ElementType = void 0;
    class ElementType {
        constructor(id, name, category, image, allowedModifiers, velocityAllowed, maxConnections = Number.MAX_SAFE_INTEGER, isMultiElement = false) {
            this.id = id;
            this.name = name;
            this.category = category;
            this.allowedModifiers = allowedModifiers;
            this.image = image;
            this.velocityAllowed = velocityAllowed;
            this.maxConnections = maxConnections;
            this.isMultiElement = isMultiElement;
        }
    }
    exports.ElementType = ElementType;
});
define("types/elements/Modifier", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Modifier = void 0;
    class Modifier {
        constructor(id, name) {
            this.id = id;
            this.name = name;
        }
    }
    exports.Modifier = Modifier;
});
define("types/elements/SystemDiagramElement", ["require", "exports", "types/elements/GraphElement"], function (require, exports, GraphElement_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SystemDiagramElement = void 0;
    class SystemDiagramElement extends GraphElement_1.GraphElement {
        constructor(id, type, x, y, velocity, modifiers) {
            super(id, x, y);
            this.modifiers = modifiers;
            this.velocity = velocity;
            this.type = type;
        }
        copy(id, offset = 0) {
            return new SystemDiagramElement(id, this.type, this.x + offset, this.y + offset, this.velocity, [...this.modifiers]);
        }
    }
    exports.SystemDiagramElement = SystemDiagramElement;
});
define("types/elements/MultiElementType", ["require", "exports", "types/elements/ElementType"], function (require, exports, ElementType_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MultiElementType = void 0;
    class MultiElementType extends ElementType_1.ElementType {
        constructor(id, name, category, image, allowedModifiers, velocityAllowed, subElements, subElementEdges, offsets, maxConnections = Number.MAX_SAFE_INTEGER) {
            super(id, name, category, image, allowedModifiers, velocityAllowed, maxConnections, true);
            this.subElements = subElements;
            this.subElementEdges = subElementEdges;
            this.offsets = offsets;
        }
    }
    exports.MultiElementType = MultiElementType;
});
define("types/elements/ElementNamespace", ["require", "exports", "types/elements/Category", "types/elements/ElementType", "types/elements/Modifier", "types/elements/MultiElementType"], function (require, exports, Category_1, ElementType_2, Modifier_1, MultiElementType_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ElementNamespace = void 0;
    var ElementNamespace;
    (function (ElementNamespace) {
        ElementNamespace.categories = [
            new Category_1.Category(0, "Basic Mechanical Translation", "mechTrans"),
            new Category_1.Category(1, "Basic Mechanical Rotation", "mechRot"),
            new Category_1.Category(2, "Transmission Elements", "transElem"),
            new Category_1.Category(3, "Electrical", "electrical"),
            new Category_1.Category(4, "Actuators", "actuators"),
            new Category_1.Category(5, "Hydraulics", "hydraulics")
        ];
        ElementNamespace.modifiers = [
            new Modifier_1.Modifier(0, "Mass"),
            new Modifier_1.Modifier(1, "Inertia"),
            new Modifier_1.Modifier(2, "Stiffness"),
            new Modifier_1.Modifier(3, "Friction"),
            new Modifier_1.Modifier(4, "Damping"),
            new Modifier_1.Modifier(5, "Parallel"),
            new Modifier_1.Modifier(6, "Tooth Wear")
        ];
        ElementNamespace.elementTypes = [
            new ElementType_2.ElementType(0, "Mass", 0, "mass", [3], true),
            new ElementType_2.ElementType(1, "Spring", 0, "transSpring", [5], true, 2),
            new ElementType_2.ElementType(2, "Damper", 0, "damper", [5], true, 2),
            new ElementType_2.ElementType(3, "Ground", 0, "mech_ground", [], false),
            new ElementType_2.ElementType(4, "Force Input", 0, "force_input", [], true),
            new ElementType_2.ElementType(5, "Gravity", 0, "gravity", [], false),
            new ElementType_2.ElementType(6, "Velocity Input", 0, "velocity_input", [], true),
            new ElementType_2.ElementType(7, "Flywheel", 1, "flywheel", [], true),
            new ElementType_2.ElementType(8, "Rotational Spring", 1, "rotSpring", [5], true, 2),
            new ElementType_2.ElementType(9, "Rotational Damper", 1, "damper", [5], true, 2),
            new ElementType_2.ElementType(10, "Torque Input", 1, "torque_input", [], true),
            new ElementType_2.ElementType(11, "Velocity Input", 1, "velocity_input", [], true),
            new ElementType_2.ElementType(12, "Lever", 2, "lever", [3, 1], true),
            new ElementType_2.ElementType(13, "Belt", 2, "belt", [5, 2, 4], true),
            new ElementType_2.ElementType(14, "Shaft", 2, "shaft", [2, 4], true, 2),
            new ElementType_2.ElementType(15, "Gear", 2, "gear", [3, 1, 6], true),
            new MultiElementType_1.MultiElementType(16, "Gear Pair", 2, "gear_pair", [], false, [16, 16], [[0, 1]], [[0, 0], [100, 0]]),
            new ElementType_2.ElementType(17, "Rack", 2, "rack", [3, 0, 6, 0], true),
            new ElementType_2.ElementType(19, "Inductor", 3, "inductor", [], false, 2),
            new ElementType_2.ElementType(20, "Capacitor", 3, "capacitor", [], false, 2),
            new ElementType_2.ElementType(21, "Resistor", 3, "resistor", [], false, 2),
            new ElementType_2.ElementType(22, "Transformer", 3, "transformer", [], false, 4),
            new ElementType_2.ElementType(23, "Junction Palette", 3, "junction_palette", [], false, 4),
            new ElementType_2.ElementType(24, "Ground", 3, "elec_ground", [], false, 2),
            new ElementType_2.ElementType(25, "Current Input", 3, "current_input", [], false),
            new ElementType_2.ElementType(26, "Voltage Input", 3, "voltage_input", [], false),
            new ElementType_2.ElementType(27, "PM Motor", 4, "pm_motor", [], false),
            new ElementType_2.ElementType(28, "VC Transducer", 4, "vc_transducer", [], false),
            new ElementType_2.ElementType(29, "Grounded Pulley", 2, "pulley_grounded", [3, 1], true),
            new ElementType_2.ElementType(30, "Hydraulic Pump", 5, "hydraulic_pump", [], false),
            new ElementType_2.ElementType(31, "Fluid Storage Tank", 5, "fluid_storage_tank", [], false),
            new ElementType_2.ElementType(32, "Pipe Restriction", 5, "pipe_restriction", [], false),
            new ElementType_2.ElementType(33, "Fluid Inertia", 5, "fluid_inertia", [], false),
            new ElementType_2.ElementType(34, "Pressure Source", 5, "pressure_source", [], false),
            new ElementType_2.ElementType(35, "Flow Source", 5, "flow_source", [], false),
            new ElementType_2.ElementType(36, "Pressure Junction", 5, "pressure_junction", [], false),
            new ElementType_2.ElementType(37, "Atmospheric Reservoir", 5, "hydraulic_reservoir", [], false),
            new ElementType_2.ElementType(38, "Positive Disp. Pump", 5, "positive_disp_pump", [], false),
            new ElementType_2.ElementType(39, "Centrifugal Pump", 5, "centrifugal_pump", [], false),
            new ElementType_2.ElementType(40, "Piston-Cylinder", 5, "piston_cylinder", [], false),
            new ElementType_2.ElementType(41, "Hydraulic Jack", 5, "hydraulic_jack", [], false)
        ];
        const elementTypesById = new Map(ElementNamespace.elementTypes.map(t => [t.id, t]));
        function getElementType(id) {
            return elementTypesById.get(id);
        }
        ElementNamespace.getElementType = getElementType;
        ElementNamespace.mtCompatibilityGroup = new Set([0, 1, 2, 3, 4, 5, 6, 17, 12, 13, 29, 40]);
        ElementNamespace.mrCompatibilityGroup = new Set([8, 9, 7, 12, 14, 13, 10, 11, 15, 17, 27, 29, 30, 38, 39]);
        ElementNamespace.eCompatibilityGroup = new Set([20, 21, 24, 23, 22, 19, 26, 25, 27]);
        ElementNamespace.oCompatibilityGroup = new Set([28, 27]);
        ElementNamespace.hCompatibilityGroup = new Set([30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41]);
        function isCompatible(e1, e2, graph) {
            var _a, _b, _c, _d;
            if (e1 === null || e2 === null || e1.id === e2.id)
                return false;
            let mtCompatible = ElementNamespace.mtCompatibilityGroup.has(e1.type) && ElementNamespace.mtCompatibilityGroup.has(e2.type);
            let mrCompatible = ElementNamespace.mrCompatibilityGroup.has(e1.type) && ElementNamespace.mrCompatibilityGroup.has(e2.type);
            let eCompatible = ElementNamespace.eCompatibilityGroup.has(e1.type) && ElementNamespace.eCompatibilityGroup.has(e2.type);
            let oCompatible = ElementNamespace.oCompatibilityGroup.has(e1.type) && ElementNamespace.oCompatibilityGroup.has(e2.type);
            let hCompatible = ElementNamespace.hCompatibilityGroup.has(e1.type) && ElementNamespace.hCompatibilityGroup.has(e2.type);
            let maxSourceBonds = (_b = (_a = getElementType(e1.type)) === null || _a === void 0 ? void 0 : _a.maxConnections) !== null && _b !== void 0 ? _b : 0;
            let maxTargetBonds = (_d = (_c = getElementType(e2.type)) === null || _c === void 0 ? void 0 : _c.maxConnections) !== null && _d !== void 0 ? _d : 0;
            let numTargetBonds = graph.bonds.filter(b => b.target.id == e2.id || b.source.id == e2.id).length;
            let numSourceBonds = graph.bonds.filter(b => b.target.id == e1.id || b.source.id == e1.id).length;
            let edgesLikeThisCount = graph.bonds.filter(b => (b.target.id == e1.id && b.source.id == e2.id) || (b.target.id == e2.id && b.source.id == e1.id)).length;
            return (mtCompatible || mrCompatible || eCompatible || oCompatible || hCompatible) && (numSourceBonds < maxSourceBonds) && (numTargetBonds < maxTargetBonds) && (edgesLikeThisCount === 0);
        }
        ElementNamespace.isCompatible = isCompatible;
    })(ElementNamespace = exports.ElementNamespace || (exports.ElementNamespace = {}));
});
define("types/graphs/SystemDiagram", ["require", "exports", "types/graphs/BaseGraph"], function (require, exports, BaseGraph_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SystemDiagram = void 0;
    class SystemDiagram extends BaseGraph_1.BaseGraph {
        constructor(nodes, edges) {
            super(nodes, edges);
            this.nodes = nodes;
        }
    }
    exports.SystemDiagram = SystemDiagram;
});
define("types/display/SystemDiagramDisplay", ["require", "exports", "types/bonds/GraphBond", "types/elements/ElementNamespace", "types/elements/SystemDiagramElement", "types/display/BaseGraphDisplay", "backendManager"], function (require, exports, GraphBond_2, ElementNamespace_1, SystemDiagramElement_1, BaseGraphDisplay_1, backendManager_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SystemDiagramDisplay = void 0;
    class SystemDiagramDisplay extends BaseGraphDisplay_1.BaseGraphDisplay {
        constructor(svg, systemDiagram) {
            super(svg, systemDiagram);
            this.velocityOffsets = [[-15, -37], [-5, -37], [30, -5], [30, 7], [18, 40], [3, 40], [-30, 10], [-30, 0]];
            this.velocityMap = {
                0: "",
                1: "⮢",
                2: "⮣",
                3: "⮥",
                4: "⮧",
                5: "⮡",
                6: "⮠",
                7: "⮦",
                8: "⮤"
            };
            this.edgeOrigin = null;
            this.justClickedEdge = false;
            this.selectedElements = [];
            this.copiedElements = [];
            this.copiedEdges = [];
            this.draggingLeverBond = null;
            this.pendingLeverOffset = null;
            this.ctrlPressed = false;
            this.highestElemId = systemDiagram.nodes.length + 1;
            this.edgeCircle = this.svgG.append("circle");
            this.edgeCircle.attr("r", "5")
                .attr("fill", "green")
                .attr("style", "cursor: pointer; display: none;");
            this.rejectX = this.svgG.append("path");
            this.rejectX
                .attr("d", d3.svg.symbol().type("cross").size(100))
                .style("fill", "red")
                .style("display", "none");
        }
        getSelection() {
            return [].concat(this.selectedElements).concat(this.selectedBonds);
        }
        moveIndicator(e) {
            if (this.draggingLeverBond) {
                return;
            }
            d3.event.stopPropagation();
            let coordinates = d3.mouse(d3.event.currentTarget);
            let x = coordinates[0];
            let y = coordinates[1];
            if (this.isLever(e)) {
                let maxOff = this.getMaxPortOffset(e);
                let lx = Math.max(-maxOff, Math.min(maxOff, x));
                this.edgeCircle.attr("cx", e.x + lx).attr("cy", e.y);
                this.rejectX.attr("transform", "translate(" + (e.x + lx) + "," + e.y + ") rotate(45)");
                return;
            }
            let theta = (Math.atan2(x, y) + (3 * Math.PI / 2)) % (2 * Math.PI);
            let fourth = 1 / 4 * Math.PI;
            let s = 30;
            let coords = [];
            if ((theta >= 0 && theta < fourth) || (theta >= 7 * fourth && theta < 8 * fourth)) {
                coords = [s, -s * Math.tan(theta)];
            }
            else if (theta >= fourth && theta < 3 * fourth) {
                coords = [s * 1 / Math.tan(theta), -s];
            }
            else if (theta >= 3 * fourth && theta < 5 * fourth) {
                coords = [-s, s * Math.tan(theta)];
            }
            else {
                coords = [-s * 1 / Math.tan(theta), s];
            }
            this.edgeCircle.attr("cx", e.x + coords[0]).attr("cy", e.y + coords[1]);
            this.rejectX.attr("transform", "translate(" + (e.x + coords[0]) + "," + (e.y + coords[1]) + ") rotate(45)");
        }
        setFollowingEdge(sourceNode) {
            this.edgeOrigin = sourceNode;
            if (sourceNode == null) {
                this.dragBond.classed("hidden", true);
                this.pendingLeverOffset = null;
            }
            else {
                let sx = sourceNode.x;
                if (this.isLever(sourceNode)) {
                    let maxOff = this.getMaxPortOffset(sourceNode);
                    let mx = d3.mouse(this.svgG.node())[0];
                    this.pendingLeverOffset = Math.max(-maxOff, Math.min(maxOff, mx - sourceNode.x));
                    sx += this.pendingLeverOffset;
                }
                this.dragBond.attr("d", "M" + sx + "," + sourceNode.y + "L" + d3.mouse(this.svgG.node())[0] + "," + d3.mouse(this.svgG.node())[1]);
                this.dragBond.classed("hidden", false);
            }
        }
        setEdgeMarkerVisible(e) {
            if (!this.edgeOrigin || ElementNamespace_1.ElementNamespace.isCompatible(this.edgeOrigin, e, this)) {
                this.edgeCircle.style("display", "block");
                this.rejectX.style("display", "none");
            }
            else {
                this.rejectX.style("display", "block");
                this.edgeCircle.style("display", "none");
            }
        }
        renderElements(newElements) {
            let graph = this;
            newElements.classed("boglElem", true)
                .on("mouseout", function () {
                d3.select(this).classed(graph.bondClass, false);
            })
                .on("mousedown", function (d) {
                graph.nodeMouseDown.call(graph, d);
            })
                .call(this.drag);
            let group = newElements.append("g");
            group.attr("style", "fill:inherit;")
                .attr("index", function (d, i) { return d.id.toString(); });
            let edgeHover = group.append("rect");
            edgeHover
                .attr("width", (d) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "180px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "128px" : "80px"))
                .attr("height", (d) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "64px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "76px" : "80px"))
                .attr("x", (d) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "-90px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "-64px" : "-40px"))
                .attr("y", (d) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "-32px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "-38px" : "-40px"))
                .classed("edgeHover", true)
                .on("mousemove", function (e) {
                graph.moveSelectionRect();
                graph.moveIndicator.call(graph, e);
            })
                .on("mouseenter", function (e) {
                graph.setEdgeMarkerVisible.call(graph, e);
            })
                .on("mouseleave", function () {
                graph.edgeCircle.style("display", "none");
            })
                .on("mouseup", function (d) {
                graph.handleEdgeUp.call(graph, d);
            })
                .on("mousedown", function (d) {
                graph.handleEdgeDown.call(graph, d);
            })
                .call(this.edgeDrag);
            let hoverBox = group.append("g");
            let box = hoverBox.append("rect");
            box.classed("outline", true)
                .attr("width", (d) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "160px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "108px" : "60px"))
                .attr("height", (d) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "44px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "62px" : "60px"))
                .attr("x", (d) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "-80px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "-54px" : "-30px"))
                .attr("y", (d) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "-22px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "-31px" : "-30px"));
            let image = hoverBox.filter((d) => !this.isLever(d)).append("image");
            image.attr("href", function (d) { var _a, _b; return "/images/elements/" + ((_b = (_a = ElementNamespace_1.ElementNamespace.getElementType(d.type)) === null || _a === void 0 ? void 0 : _a.image) !== null && _b !== void 0 ? _b : "unknown") + ".svg"; })
                .classed("hoverImg", true)
                .attr("x", "-25px")
                .attr("y", "-25px")
                .attr("preserveAspectRatio", "xMidYMid meet")
                .attr("height", "50px")
                .attr("width", "50px");
            let leverG = hoverBox.filter((d) => d.type === SystemDiagramDisplay.LEVER_TYPE).append("g")
                .classed("leverBeamGraphic", true);
            leverG.append("line")
                .attr("x1", -SystemDiagramDisplay.LEVER_MAX_OFFSET)
                .attr("y1", 0)
                .attr("x2", SystemDiagramDisplay.LEVER_MAX_OFFSET)
                .attr("y2", 0)
                .attr("stroke", "#0f172a")
                .attr("stroke-width", "3.5")
                .attr("stroke-linecap", "round");
            leverG.append("polygon")
                .attr("points", "0,2 -8,15 8,15")
                .attr("fill", "#0f172a");
            let leverHit = leverG.append("rect")
                .attr("x", "-74px")
                .attr("y", "-17px")
                .attr("width", "148px")
                .attr("height", "34px")
                .attr("fill", "transparent");
            let pulleyG = hoverBox.filter((d) => d.type === SystemDiagramDisplay.PULLEY_TYPE).append("g")
                .classed("pulleyWheelGraphic", true);
            pulleyG.append("circle")
                .attr("cx", 0)
                .attr("cy", 0)
                .attr("r", 25)
                .attr("fill", "#ffffff")
                .attr("stroke", "#0f172a")
                .attr("stroke-width", "2.4");
            pulleyG.append("polygon")
                .attr("points", "0,2 -6,14 6,14")
                .attr("fill", "#0f172a");
            pulleyG.append("circle")
                .attr("cx", 0)
                .attr("cy", 0)
                .attr("r", 2.5)
                .attr("fill", "#0f172a");
            let pulleyHit = pulleyG.append("rect")
                .attr("x", "-48px")
                .attr("y", "-25px")
                .attr("width", "96px")
                .attr("height", "50px")
                .attr("fill", "transparent");
            let asterisk = newElements.append("text");
            asterisk
                .text("*")
                .attr("x", (d) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "66" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "40" : "16"))
                .attr("y", (d) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "-8" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "-15" : "-13"))
                .style("font-size", "30px")
                .style("display", e => {
                return e.modifiers.length > 0 ? "block" : "none";
            });
            group.each(function (d) {
                if (d.velocity != 0) {
                    let text = d3.select(this).append("text");
                    text.text((d) => graph.velocityMap[d.velocity])
                        .each(function (d) {
                        if (d.velocity != 0) {
                            let velocityClass = "";
                            if (d.velocity == 1 || d.velocity == 2) {
                                velocityClass = "topVelocity";
                            }
                            else if (d.velocity == 3 || d.velocity == 4) {
                                velocityClass = "rightVelocity";
                            }
                            else if (d.velocity == 5 || d.velocity == 6) {
                                velocityClass = "bottomVelocity";
                            }
                            else {
                                velocityClass = "leftVelocity";
                            }
                            this.classList.add("velocityArrow");
                            this.classList.add(velocityClass);
                            this.classList.add("velocity_" + d.velocity + "_element");
                        }
                    })
                        .attr("x", (d) => {
                        if (d.velocity == 0)
                            return 0;
                        let baseX = graph.velocityOffsets[d.velocity - 1][0];
                        if (d.type === SystemDiagramDisplay.LEVER_TYPE) {
                            if (d.velocity === 3 || d.velocity === 4)
                                return 86;
                            if (d.velocity === 7 || d.velocity === 8)
                                return -86;
                        }
                        else if (d.type === SystemDiagramDisplay.PULLEY_TYPE) {
                            if (d.velocity === 3 || d.velocity === 4)
                                return 60;
                            if (d.velocity === 7 || d.velocity === 8)
                                return -60;
                        }
                        return baseX;
                    })
                        .attr("y", (d) => {
                        if (d.velocity == 0)
                            return 0;
                        let baseY = graph.velocityOffsets[d.velocity - 1][1];
                        if (d.type === SystemDiagramDisplay.LEVER_TYPE && (d.velocity === 5 || d.velocity === 6)) {
                            return 34;
                        }
                        else if (d.type === SystemDiagramDisplay.PULLEY_TYPE) {
                            if (d.velocity === 1 || d.velocity === 2)
                                return -40;
                            if (d.velocity === 5 || d.velocity === 6)
                                return 42;
                        }
                        return baseY;
                    });
                }
            });
            image.on("mouseenter", function () {
                graph.edgeCircle.style("display", "none");
            })
                .on("mouseup", function (d) {
                graph.nodeMouseUp.call(graph, d);
            })
                .on("mouseleave", function (e) {
                graph.setEdgeMarkerVisible.call(graph, e);
            });
            leverHit.on("mouseenter", function () {
                graph.edgeCircle.style("display", "none");
            })
                .on("mouseup", function (d) {
                graph.nodeMouseUp.call(graph, d);
            })
                .on("mouseleave", function (e) {
                graph.setEdgeMarkerVisible.call(graph, e);
            });
            pulleyHit.on("mouseenter", function () {
                graph.edgeCircle.style("display", "none");
            })
                .on("mouseup", function (d) {
                graph.nodeMouseUp.call(graph, d);
            })
                .on("mouseleave", function (e) {
                graph.setEdgeMarkerVisible.call(graph, e);
            });
            box.on("mousemove", function (e) {
                graph.moveSelectionRect();
                graph.moveIndicator.call(graph, e);
            })
                .on("mouseenter", function (e) {
                graph.setEdgeMarkerVisible.call(graph, e);
            })
                .on("mouseup", function (d) {
                graph.handleEdgeUp.call(graph, d);
            })
                .on("mousedown", function (d) {
                graph.handleEdgeDown.call(graph, d);
            })
                .call(this.edgeDrag);
        }
        isLever(el) {
            if (el == null)
                return false;
            let t = el.type;
            return t === SystemDiagramDisplay.LEVER_TYPE || t === SystemDiagramDisplay.PULLEY_TYPE;
        }
        getMaxPortOffset(el) {
            return (el === null || el === void 0 ? void 0 : el.type) === SystemDiagramDisplay.PULLEY_TYPE
                ? SystemDiagramDisplay.PULLEY_MAX_OFFSET
                : SystemDiagramDisplay.LEVER_MAX_OFFSET;
        }
        getLeverOffsetForBond(bond, leverEl) {
            let maxOff = this.getMaxPortOffset(leverEl);
            if (bond.leverOffset !== null && bond.leverOffset !== undefined && !isNaN(bond.leverOffset)) {
                return Math.max(-maxOff, Math.min(maxOff, bond.leverOffset));
            }
            let other = bond.source.id === leverEl.id ? bond.target : bond.source;
            if (SystemDiagramDisplay.ROTATIONAL_TYPES.has(other.type)) {
                return 0;
            }
            return Math.max(-maxOff, Math.min(maxOff, other.x - leverEl.x));
        }
        getBondEndpoints(d) {
            let sx = this.isLever(d.source) ? d.source.x + this.getLeverOffsetForBond(d, d.source) : d.source.x;
            let sy = d.source.y;
            let tx = this.isLever(d.target) ? d.target.x + this.getLeverOffsetForBond(d, d.target) : d.target.x;
            let ty = d.target.y;
            if (!this.isLever(d.source)) {
                let off = this.getEdgePosition(d.source, { x: tx, y: ty });
                sx = d.source.x + off[0];
                sy = d.source.y + off[1];
            }
            if (!this.isLever(d.target)) {
                let off = this.getEdgePosition(d.target, { x: sx, y: sy });
                tx = d.target.x + off[0];
                ty = d.target.y + off[1];
            }
            return [sx, sy, tx, ty];
        }
        getLeverBoxExitPoint(leverEl, portX, portY, otherX, otherY) {
            let dx = otherX - portX;
            let dy = otherY - portY;
            if (dx === 0 && dy === 0)
                return null;
            let minX = leverEl.x - 80;
            let maxX = leverEl.x + 80;
            let minY = leverEl.y - 22;
            let maxY = leverEl.y + 22;
            let bestT = Infinity;
            if (dx > 0)
                bestT = Math.min(bestT, (maxX - portX) / dx);
            else if (dx < 0)
                bestT = Math.min(bestT, (minX - portX) / dx);
            if (dy > 0)
                bestT = Math.min(bestT, (maxY - portY) / dy);
            else if (dy < 0)
                bestT = Math.min(bestT, (minY - portY) / dy);
            if (!isFinite(bestT) || bestT <= 0)
                return null;
            bestT = Math.min(1, bestT);
            return [portX + bestT * dx, portY + bestT * dy];
        }
        appendFormattedArmLabel(textEl, rawArm) {
            let unsigned = rawArm.replace(/^[+-]/, "").trim();
            let match = /^([A-Za-z\u0370-\u03FF]+)_?([A-Za-z0-9]+)$/.exec(unsigned);
            if (match) {
                textEl.text(match[1]);
                textEl.append("tspan")
                    .attr("baseline-shift", "sub")
                    .style("font-size", "9.5px")
                    .text(match[2]);
            }
            else {
                textEl.text(unsigned);
            }
        }
        pathExtraRendering(paths, pathGroup) {
            let graph = this;
            paths.classed("hoverablePath", true);
            this.svgG.selectAll("g:not(.boglElem) > g > .velocityArrow").remove();
            this.svgG.selectAll("g:not(.boglElem) > g > .leverBadgeGroup").remove();
            this.svgG.selectAll("#leverOverlayGroup").remove();
            let leverOverlayG = this.svgG.append("g").attr("id", "leverOverlayGroup");
            let leverGroups = new Map();
            paths.each((e) => {
                var _a;
                if (graph.isLever(e.source) || graph.isLever(e.target)) {
                    let leverEl = (graph.isLever(e.source) ? e.source : e.target);
                    let otherEl = graph.isLever(e.source) ? e.target : e.source;
                    let off = graph.getLeverOffsetForBond(e, leverEl);
                    let px = leverEl.x + off;
                    let py = leverEl.y;
                    let armStr = ((_a = e.leverArm) !== null && _a !== void 0 ? _a : "").trim();
                    let isSelected = graph.selectedBonds.includes(e);
                    let isZero = armStr === "0" || (armStr === "" && Math.abs(off) <= SystemDiagramDisplay.LEVER_PIVOT_SNAP);
                    if (!leverGroups.has(leverEl.id)) {
                        leverGroups.set(leverEl.id, { leverEl, items: [] });
                    }
                    leverGroups.get(leverEl.id).items.push({
                        bond: e,
                        off,
                        px,
                        py,
                        otherX: otherEl.x,
                        otherY: otherEl.y,
                        armStr,
                        isSelected,
                        isZero
                    });
                }
            });
            let drawDimBracket = (x1, x2, beamY, dimY, item, drawPivotWitness) => {
                let lineStroke = item.isSelected ? "#2563eb" : "#334155";
                let textFill = item.isSelected ? "#2563eb" : "#0f172a";
                let minX = Math.min(x1, x2);
                let maxX = Math.max(x1, x2);
                let midX = (minX + maxX) / 2;
                if (drawPivotWitness) {
                    leverOverlayG.append("line")
                        .classed("leverWitnessLine", true)
                        .attr("x1", item.px)
                        .attr("y1", beamY - 4)
                        .attr("x2", item.px)
                        .attr("y2", dimY)
                        .attr("stroke", "#94a3b8")
                        .attr("stroke-width", "1")
                        .attr("stroke-dasharray", "2,2")
                        .style("pointer-events", "none");
                }
                leverOverlayG.append("line")
                    .classed("leverDimLine", true)
                    .attr("x1", minX + 2)
                    .attr("y1", dimY)
                    .attr("x2", maxX - 2)
                    .attr("y2", dimY)
                    .attr("stroke", lineStroke)
                    .attr("stroke-width", item.isSelected ? "1.8" : "1.3")
                    .style("pointer-events", "none");
                if (maxX - minX >= 14) {
                    leverOverlayG.append("polygon")
                        .classed("leverDimArrow", true)
                        .attr("points", `${minX},${dimY} ${minX + 6},${dimY - 3} ${minX + 6},${dimY + 3}`)
                        .attr("fill", lineStroke)
                        .style("pointer-events", "none");
                    leverOverlayG.append("polygon")
                        .classed("leverDimArrow", true)
                        .attr("points", `${maxX},${dimY} ${maxX - 6},${dimY - 3} ${maxX - 6},${dimY + 3}`)
                        .attr("fill", lineStroke)
                        .style("pointer-events", "none");
                }
                let unsignedLen = item.armStr.replace(/^[+-]/, "").trim().length;
                let haloW = Math.max(18, unsignedLen * 7 + 8);
                let dimG = leverOverlayG.append("g")
                    .classed("leverDimGroup", true)
                    .attr("transform", `translate(${midX},${dimY})`)
                    .style("cursor", "pointer")
                    .style("pointer-events", "all")
                    .on("mousedown", function () {
                    d3.event.stopPropagation();
                    graph.pathMouseDown.call(graph, item.bond);
                    graph.updateMenus();
                });
                dimG.append("rect")
                    .classed("leverDimHalo", true)
                    .attr("x", -haloW / 2)
                    .attr("y", -7.5)
                    .attr("width", haloW)
                    .attr("height", 15)
                    .attr("rx", 2)
                    .attr("fill", "#ffffff")
                    .attr("fill-opacity", "0.96");
                let txt = dimG.append("text")
                    .classed("leverDimLabel", true)
                    .attr("x", 0)
                    .attr("y", 3.5)
                    .attr("text-anchor", "middle")
                    .style("font-family", "\"Segoe UI\", \"SegoeUI\", system-ui, -apple-system, sans-serif")
                    .style("font-size", "12.5px")
                    .style("font-weight", "400")
                    .style("fill", textFill)
                    .style("paint-order", "stroke")
                    .style("stroke", "#ffffff")
                    .style("stroke-width", "3px");
                graph.appendFormattedArmLabel(txt, item.armStr);
            };
            let drawZeroPivotLabel = (leverEl, item) => {
                let textFill = item.isSelected ? "#2563eb" : "#0f172a";
                let dimG = leverOverlayG.append("g")
                    .classed("leverDimGroup", true)
                    .attr("transform", `translate(${leverEl.x},${leverEl.y + 18})`)
                    .style("cursor", "pointer")
                    .style("pointer-events", "all")
                    .on("mousedown", function () {
                    d3.event.stopPropagation();
                    graph.pathMouseDown.call(graph, item.bond);
                    graph.updateMenus();
                });
                dimG.append("rect")
                    .classed("leverDimHalo", true)
                    .attr("x", -9)
                    .attr("y", -7.5)
                    .attr("width", 18)
                    .attr("height", 15)
                    .attr("rx", 2)
                    .attr("fill", "#ffffff")
                    .attr("fill-opacity", "0.96");
                dimG.append("text")
                    .classed("leverDimLabel", true)
                    .attr("x", 0)
                    .attr("y", 3.5)
                    .attr("text-anchor", "middle")
                    .style("font-family", "\"Segoe UI\", \"SegoeUI\", system-ui, -apple-system, sans-serif")
                    .style("font-size", "12.5px")
                    .style("font-weight", "400")
                    .style("fill", textFill)
                    .style("paint-order", "stroke")
                    .style("stroke", "#ffffff")
                    .style("stroke-width", "3px")
                    .text("0");
            };
            leverGroups.forEach(({ leverEl, items }) => {
                let isLeverEl = leverEl.type === SystemDiagramDisplay.LEVER_TYPE;
                let nonZero = items.filter(it => it.armStr !== "" && it.armStr !== "0" && Math.abs(it.off) > SystemDiagramDisplay.LEVER_PIVOT_SNAP);
                let leftItems = nonZero.filter(it => it.off < 0).sort((a, b) => Math.abs(a.off) - Math.abs(b.off));
                let rightItems = nonZero.filter(it => it.off > 0).sort((a, b) => Math.abs(a.off) - Math.abs(b.off));
                if (isLeverEl) {
                    for (const item of items) {
                        let exitPt = graph.getLeverBoxExitPoint(leverEl, item.px, item.py, item.otherX, item.otherY);
                        if (exitPt) {
                            leverOverlayG.append("line")
                                .classed("leverInnerConnector", true)
                                .attr("x1", item.px)
                                .attr("y1", item.py)
                                .attr("x2", exitPt[0])
                                .attr("y2", exitPt[1])
                                .attr("stroke", item.isSelected ? "#2563eb" : "#475569")
                                .attr("stroke-width", "1.8")
                                .attr("stroke-dasharray", "3,3")
                                .style("pointer-events", "none");
                        }
                    }
                    let baseDimY = leverEl.y - 38;
                    let tierStep = 22;
                    let maxTier = Math.max(leftItems.length, rightItems.length);
                    if (maxTier > 0) {
                        let topWitnessY = baseDimY - (maxTier - 1) * tierStep - 6;
                        leverOverlayG.append("line")
                            .classed("leverWitnessLine", true)
                            .attr("x1", leverEl.x)
                            .attr("y1", leverEl.y - 4)
                            .attr("x2", leverEl.x)
                            .attr("y2", topWitnessY)
                            .attr("stroke", "#94a3b8")
                            .attr("stroke-width", "1")
                            .attr("stroke-dasharray", "2,2")
                            .style("pointer-events", "none");
                    }
                    leftItems.forEach((item, idx) => {
                        drawDimBracket(item.px, leverEl.x, leverEl.y, baseDimY - idx * tierStep, item, true);
                    });
                    rightItems.forEach((item, idx) => {
                        drawDimBracket(leverEl.x, item.px, leverEl.y, baseDimY - idx * tierStep, item, true);
                    });
                }
                else {
                    if (leftItems.length <= 1 && rightItems.length <= 1) {
                        for (const item of nonZero) {
                            let sign = Math.sign(item.off);
                            let lineStroke = item.isSelected ? "#2563eb" : "#334155";
                            let textFill = item.isSelected ? "#2563eb" : "#0f172a";
                            let endX = item.px - sign * 5.5;
                            leverOverlayG.append("line")
                                .classed("leverDimLine", true)
                                .attr("x1", leverEl.x)
                                .attr("y1", leverEl.y)
                                .attr("x2", endX)
                                .attr("y2", leverEl.y)
                                .attr("stroke", lineStroke)
                                .attr("stroke-width", item.isSelected ? "1.8" : "1.4")
                                .style("pointer-events", "none");
                            if (Math.abs(item.off) >= 12) {
                                let tipX = endX;
                                let baseX = tipX - sign * 6;
                                leverOverlayG.append("polygon")
                                    .classed("leverDimArrow", true)
                                    .attr("points", `${tipX},${leverEl.y} ${baseX},${leverEl.y - 3} ${baseX},${leverEl.y + 3}`)
                                    .attr("fill", lineStroke)
                                    .style("pointer-events", "none");
                            }
                            let lblX = leverEl.x + (Math.abs(item.off) < 22 ? sign * 14 : item.off / 2);
                            let lblY = leverEl.y - 12;
                            let unsignedLen = item.armStr.replace(/^[+-]/, "").trim().length;
                            let haloW = Math.max(16, unsignedLen * 7 + 6);
                            let dimG = leverOverlayG.append("g")
                                .classed("leverDimGroup", true)
                                .attr("transform", `translate(${lblX},${lblY})`)
                                .style("cursor", "pointer")
                                .style("pointer-events", "all")
                                .on("mousedown", function () {
                                d3.event.stopPropagation();
                                graph.pathMouseDown.call(graph, item.bond);
                                graph.updateMenus();
                            });
                            dimG.append("rect")
                                .classed("leverDimHalo", true)
                                .attr("x", -haloW / 2)
                                .attr("y", -7.5)
                                .attr("width", haloW)
                                .attr("height", 15)
                                .attr("rx", 2)
                                .attr("fill", "#ffffff")
                                .attr("fill-opacity", "0.96");
                            let txt = dimG.append("text")
                                .classed("leverDimLabel", true)
                                .attr("x", 0)
                                .attr("y", 3.5)
                                .attr("text-anchor", "middle")
                                .style("font-family", "\"Segoe UI\", \"SegoeUI\", system-ui, -apple-system, sans-serif")
                                .style("font-size", "12.5px")
                                .style("font-weight", "400")
                                .style("fill", textFill)
                                .style("paint-order", "stroke")
                                .style("stroke", "#ffffff")
                                .style("stroke-width", "3px");
                            graph.appendFormattedArmLabel(txt, item.armStr);
                        }
                    }
                    else {
                        let baseDimY = leverEl.y - 44;
                        let tierStep = 20;
                        let maxTier = Math.max(leftItems.length, rightItems.length);
                        if (maxTier > 0) {
                            let topWitnessY = baseDimY - (maxTier - 1) * tierStep - 6;
                            leverOverlayG.append("line")
                                .classed("leverWitnessLine", true)
                                .attr("x1", leverEl.x)
                                .attr("y1", leverEl.y - 4)
                                .attr("x2", leverEl.x)
                                .attr("y2", topWitnessY)
                                .attr("stroke", "#94a3b8")
                                .attr("stroke-width", "1")
                                .attr("stroke-dasharray", "2,2")
                                .style("pointer-events", "none");
                        }
                        leftItems.forEach((item, idx) => {
                            drawDimBracket(item.px, leverEl.x, leverEl.y, baseDimY - idx * tierStep, item, true);
                        });
                        rightItems.forEach((item, idx) => {
                            drawDimBracket(leverEl.x, item.px, leverEl.y, baseDimY - idx * tierStep, item, true);
                        });
                    }
                }
                for (const item of items) {
                    if (item.armStr === "0") {
                        drawZeroPivotLabel(leverEl, item);
                    }
                }
                for (const item of items) {
                    leverOverlayG.append("circle")
                        .classed("leverPortDot", true)
                        .classed("leverPortSelected", item.isSelected)
                        .attr("cx", item.px)
                        .attr("cy", item.py)
                        .attr("r", item.isSelected ? 6.5 : 5)
                        .attr("fill", item.isSelected ? "#2563eb" : "#334155")
                        .attr("stroke", "#ffffff")
                        .attr("stroke-width", "1.5")
                        .style("cursor", "ew-resize")
                        .on("mousedown", function () {
                        d3.event.stopPropagation();
                        graph.justClickedEdge = true;
                        graph.setSelection([], [item.bond]);
                        graph.draggingLeverBond = item.bond;
                        graph.updateGraph();
                        graph.updateMenus();
                    });
                }
            });
        }
        updateModifierMenu() {
            if (this.selectedElements.length > 0) {
                let allAllowedModifiers = [];
                let selectedModifiers = [0, 0, 0, 0, 0, 0, 0];
                for (const e of this.selectedElements) {
                    const elemType = ElementNamespace_1.ElementNamespace.getElementType(e.type);
                    if (elemType) {
                        allAllowedModifiers = allAllowedModifiers.concat(elemType.allowedModifiers);
                    }
                    e.modifiers.forEach(m => selectedModifiers[m]++);
                }
                selectedModifiers = selectedModifiers.map(m => {
                    if (m == this.selectedElements.length) {
                        return 2;
                    }
                    else if (m > 0) {
                        return 1;
                    }
                    return 0;
                });
                DotNet.invokeMethodAsync("BoGLWeb", "SetCheckboxes", selectedModifiers);
                DotNet.invokeMethodAsync("BoGLWeb", "SetDisabled", [...new Set(allAllowedModifiers)]);
            }
            else {
                DotNet.invokeMethodAsync("BoGLWeb", "ClearCheckboxes");
                DotNet.invokeMethodAsync("BoGLWeb", "SetDisabled", []);
            }
            this.updateLeverArmPanel();
        }
        updateLeverArmPanel() {
            var _a, _b, _c;
            let singleBond = (this.selectedBonds.length === 1 && this.selectedElements.length === 0) ? this.selectedBonds[0] : null;
            let singleLever = (this.selectedElements.length === 1 && this.selectedBonds.length === 0 && this.isLever(this.selectedElements[0]))
                ? this.selectedElements[0] : null;
            let leverEl = null;
            if (singleBond && (this.isLever(singleBond.source) || this.isLever(singleBond.target))) {
                leverEl = (this.isLever(singleBond.source) ? singleBond.source : singleBond.target);
            }
            else if (singleLever) {
                leverEl = singleLever;
            }
            if (!leverEl) {
                DotNet.invokeMethodAsync("BoGLWeb", "SetLeverArmState", JSON.stringify({ visible: false }));
                return;
            }
            let attached = this.bonds.filter(b => b.source.id === leverEl.id || b.target.id === leverEl.id);
            let allArms = attached.map(b => {
                var _a, _b, _c;
                let other = (b.source.id === leverEl.id ? b.target : b.source);
                let otherName = (_b = (_a = ElementNamespace_1.ElementNamespace.getElementType(other.type)) === null || _a === void 0 ? void 0 : _a.name) !== null && _b !== void 0 ? _b : ("Elem " + other.id);
                return {
                    sourceId: b.source.id,
                    targetId: b.target.id,
                    label: otherName + " #" + other.id,
                    offsetPx: Math.round(this.getLeverOffsetForBond(b, leverEl)),
                    armText: (_c = b.leverArm) !== null && _c !== void 0 ? _c : ""
                };
            });
            if (singleBond) {
                let other = (singleBond.source.id === leverEl.id ? singleBond.target : singleBond.source);
                let otherName = (_b = (_a = ElementNamespace_1.ElementNamespace.getElementType(other.type)) === null || _a === void 0 ? void 0 : _a.name) !== null && _b !== void 0 ? _b : ("Elem " + other.id);
                let off = Math.round(this.getLeverOffsetForBond(singleBond, leverEl));
                DotNet.invokeMethodAsync("BoGLWeb", "SetLeverArmState", JSON.stringify({
                    visible: true,
                    mode: "bond",
                    title: otherName + " #" + other.id,
                    sourceId: singleBond.source.id,
                    targetId: singleBond.target.id,
                    offsetPx: off,
                    armText: (_c = singleBond.leverArm) !== null && _c !== void 0 ? _c : "",
                    allArms
                }));
            }
            else {
                let isPulley = leverEl.type === SystemDiagramDisplay.PULLEY_TYPE;
                DotNet.invokeMethodAsync("BoGLWeb", "SetLeverArmState", JSON.stringify({
                    visible: true,
                    mode: "lever",
                    title: isPulley ? "Pulley Arms" : "Lever Arms",
                    sourceId: -1,
                    targetId: -1,
                    offsetPx: 0,
                    armText: "",
                    allArms
                }));
            }
        }
        updateVelocityMenu() {
            var _a;
            const hasVelocityTarget = this.selectedElements.some(el => { var _a; return (_a = ElementNamespace_1.ElementNamespace.getElementType(el.type)) === null || _a === void 0 ? void 0 : _a.velocityAllowed; });
            DotNet.invokeMethodAsync("BoGLWeb", "SetVelocityDisabled", !hasVelocityTarget);
            let velocities = [];
            for (const el of this.selectedElements) {
                if (!((_a = ElementNamespace_1.ElementNamespace.getElementType(el.type)) === null || _a === void 0 ? void 0 : _a.velocityAllowed)) {
                    continue;
                }
                if (velocities.find(e => e == el.velocity) == null) {
                    velocities.push(el.velocity);
                }
            }
            let kind = "mixed";
            if (this.selectedElements.length > 0) {
                let allRot = this.selectedElements.every(el => SystemDiagramDisplay.ROTATIONAL_TYPES.has(el.type));
                let noneRot = this.selectedElements.every(el => !SystemDiagramDisplay.ROTATIONAL_TYPES.has(el.type));
                if (allRot)
                    kind = "rotary";
                else if (noneRot)
                    kind = "element";
            }
            DotNet.invokeMethodAsync("BoGLWeb", "SetVelocityContext", kind);
            DotNet.invokeMethodAsync("BoGLWeb", "SetVelocity", velocities);
        }
        pathMouseDown(bond) {
            this.justClickedEdge = true;
            super.pathMouseDown(bond);
        }
        handleEdgeDown(el) {
            d3.event.stopPropagation();
            if (!this.edgeOrigin) {
                this.setFollowingEdge(el);
                d3.event.stopPropagation();
            }
        }
        handleEdgeUp(el) {
            d3.event.stopPropagation();
            if (this.draggingLeverBond) {
                this.draggingLeverBond = null;
                this.justClickedEdge = false;
                this.updateMenus();
                return;
            }
            if (this.handleAreaSelectionEnd())
                return;
            if (this.edgeOrigin && el !== this.edgeOrigin) {
                let dropOffset = null;
                if (this.isLever(el)) {
                    let maxOff = this.getMaxPortOffset(el);
                    let mx = d3.mouse(this.svgG.node())[0];
                    dropOffset = Math.max(-maxOff, Math.min(maxOff, mx - el.x));
                }
                this.addBond(this.edgeOrigin, el, dropOffset);
            }
            else if (!this.edgeOrigin) {
                this.setFollowingEdge(el);
                d3.event.stopPropagation();
            }
        }
        nodeMouseDown(el) {
            d3.event.stopPropagation();
            this.mouseDownNode = el;
            if (this.edgeOrigin == el) {
                if (this.draggingLeverBond) {
                    this.draggingLeverBond = null;
                    this.justClickedEdge = false;
                    this.updateMenus();
                    return;
                }
                this.setFollowingEdge(null);
            }
            this.justDragged = false;
        }
        setSelection(elList, bondList) {
            this.selectedElements = elList;
            this.selectedBonds = bondList;
        }
        assignDefaultLeverPort(bond, leverEl, otherEl, dropOffset) {
            if (SystemDiagramDisplay.ROTATIONAL_TYPES.has(otherEl.type)) {
                bond.leverOffset = 0;
                bond.leverArm = "0";
                return;
            }
            let maxOff = this.getMaxPortOffset(leverEl);
            let rawOff = dropOffset !== null ? dropOffset : (otherEl.x - leverEl.x);
            rawOff = Math.round(Math.max(-maxOff, Math.min(maxOff, rawOff)));
            if (Math.abs(rawOff) <= SystemDiagramDisplay.LEVER_PIVOT_SNAP) {
                bond.leverOffset = 0;
                bond.leverArm = "0";
                return;
            }
            if (leverEl.type === SystemDiagramDisplay.PULLEY_TYPE) {
                bond.leverOffset = rawOff < 0 ? -Math.min(maxOff, Math.max(24, Math.abs(rawOff))) : Math.min(maxOff, Math.max(24, Math.abs(rawOff)));
                bond.leverArm = rawOff < 0 ? "-r" : "r";
                return;
            }
            let existingCount = this.bonds.filter(b => b !== bond && (b.source.id === leverEl.id || b.target.id === leverEl.id)).length;
            let sym = "d" + (existingCount + 1);
            bond.leverOffset = rawOff;
            bond.leverArm = rawOff < 0 ? "-" + sym : sym;
        }
        addBond(source, target, dropOffset = null) {
            let isCompatible = ElementNamespace_1.ElementNamespace.isCompatible(source, target, this);
            if (isCompatible) {
                let bond = new GraphBond_2.GraphBond(source, target);
                if (this.isLever(source) || this.isLever(target)) {
                    let leverEl = this.isLever(source) ? source : target;
                    let otherEl = this.isLever(source) ? target : source;
                    let chosenOff = this.isLever(source) ? this.pendingLeverOffset : dropOffset;
                    this.assignDefaultLeverPort(bond, leverEl, otherEl, chosenOff);
                }
                this.bonds.push(bond);
                let selectedElements = this.selectedElements;
                let selectedBonds = this.selectedBonds;
                this.setSelection([], [bond]);
                if (this.draggingLeverBond) {
                    this.draggingLeverBond = null;
                    this.justClickedEdge = false;
                    this.updateMenus();
                    return;
                }
                this.setFollowingEdge(null);
                this.updateGraph();
                DotNet.invokeMethodAsync("BoGLWeb", "URAddSelection", [JSON.stringify(bond)], ...this.listToIDObjects([].concat(selectedElements).concat(selectedBonds)), true);
            }
            else {
                if (this.draggingLeverBond) {
                    this.draggingLeverBond = null;
                    this.justClickedEdge = false;
                    this.updateMenus();
                    return;
                }
                this.setFollowingEdge(null);
                this.updateGraph();
            }
            this.updateMenus();
        }
        nodeMouseUp(el) {
            d3.event.stopPropagation();
            this.mouseDownNode = null;
            if (this.draggingLeverBond) {
                this.draggingLeverBond = null;
                this.justClickedEdge = false;
                this.updateMenus();
                return;
            }
            if (this.handleAreaSelectionEnd())
                return;
            if (this.edgeOrigin !== el && this.edgeOrigin !== null) {
                let dropOffset = null;
                if (this.isLever(el)) {
                    let maxOff = this.getMaxPortOffset(el);
                    let mx = d3.mouse(this.svgG.node())[0];
                    dropOffset = Math.max(-maxOff, Math.min(maxOff, mx - el.x));
                }
                this.addBond(this.edgeOrigin, el, dropOffset);
            }
            else {
                if (!this.justDragged) {
                    let addEl = [];
                    let removeEl = [];
                    let removeEdges = [];
                    if (d3.event.ctrlKey || d3.event.metaKey) {
                        if (this.selectionContains(el)) {
                            this.removeFromSelection(el, false);
                            removeEl = [el];
                        }
                        else {
                            this.addToSelection(el, false);
                            addEl = [el];
                        }
                    }
                    else {
                        if (!this.selectionContains(el)) {
                            addEl = [el];
                            removeEl = this.selectedElements;
                            removeEdges = this.selectedBonds;
                            this.setSelection([el], []);
                        }
                    }
                    this.updateGraph();
                    DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), ...this.listToIDObjects(addEl.concat([])), ...this.listToIDObjects(removeEl.concat(removeEdges)));
                    this.updateMenus();
                }
            }
            this.justDragged = false;
        }
        updateMenus() {
            this.updateModifierMenu();
            this.updateVelocityMenu();
            this.updateTopMenu();
        }
        svgMouseUp() {
            if (this.draggingLeverBond) {
                this.draggingLeverBond = null;
                this.justClickedEdge = false;
                this.updateMenus();
                return;
            }
            this.setFollowingEdge(null);
            let selectedElements = this.selectedElements;
            let selectedBonds = this.selectedBonds;
            if (this.justClickedEdge) {
                this.justClickedEdge = false;
            }
            else if (this.draggingElement != null) {
                let newElementSelection;
                let newBondSelection;
                const draggedType = ElementNamespace_1.ElementNamespace.getElementType(this.draggingElement);
                if (draggedType === null || draggedType === void 0 ? void 0 : draggedType.isMultiElement) {
                    document.body.style.cursor = "auto";
                    let xycoords = d3.mouse(this.svgG.node());
                    let multiElementType = draggedType;
                    let subElementList = [];
                    let subBondList = [];
                    let baseX = this.snapValue(xycoords[0]);
                    let baseY = this.snapValue(xycoords[1]);
                    for (let i = 0; i < multiElementType.subElements.length; i++) {
                        let subElementType = multiElementType.subElements[i];
                        let subElementOffset = multiElementType.offsets[i];
                        let element = new SystemDiagramElement_1.SystemDiagramElement(this.highestElemId++, subElementType, baseX + subElementOffset[0], baseY + subElementOffset[1], 0, []);
                        subElementList.push(element);
                        this.elements.push(subElementList[i]);
                        this.addToSelection(element, false);
                    }
                    for (let i = 0; i < multiElementType.subElementEdges.length; i++) {
                        let element1 = subElementList[multiElementType.subElementEdges[i][0]];
                        let element2 = subElementList[multiElementType.subElementEdges[i][1]];
                        let bond = new GraphBond_2.GraphBond(element1, element2, 0);
                        this.bonds.push(bond);
                        this.addToSelection(bond, false);
                        subBondList.push(bond);
                    }
                    newElementSelection = subElementList;
                    newBondSelection = subBondList;
                }
                else {
                    document.body.style.cursor = "auto";
                    let xycoords = d3.mouse(this.svgG.node());
                    let element = new SystemDiagramElement_1.SystemDiagramElement(this.highestElemId++, this.draggingElement, this.snapValue(xycoords[0]), this.snapValue(xycoords[1]), 0, []);
                    this.elements.push(element);
                    newElementSelection = [element];
                    newBondSelection = [];
                }
                this.setSelection(newElementSelection, newBondSelection);
                this.updateGraph();
                DotNet.invokeMethodAsync("BoGLWeb", "URAddSelection", [].concat(newElementSelection).concat(newBondSelection).map(e => JSON.stringify(e)), ...this.listToIDObjects([].concat(selectedElements).concat(selectedBonds)), true);
                this.updateMenus();
            }
            else if (!this.justScaleTransGraph) {
                this.setSelection([], []);
                this.updateGraph();
                DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), [], [], ...this.listToIDObjects([].concat(selectedElements).concat(selectedBonds)));
                this.updateMenus();
            }
            if (this.justScaleTransGraph) {
                this.justScaleTransGraph = false;
            }
        }
        checkCtrlCombo(a) {
            return (d3.event.keyCode == a && this.ctrlPressed) || (this.ctrlPressed && this.lastKeyDown == a);
        }
        copySelection() {
            this.copiedElements = this.selectedElements.map(e => e.copy(this.highestElemId++, 75));
            this.copiedEdges = this.selectedBonds.filter(b => this.selectionContains(b.source) && this.selectionContains(b.target))
                .map(b => b.copy(this.copiedElements[this.selectedElements.findIndex(a => a.id == b.source.id)], this.copiedElements[this.selectedElements.findIndex(a => a.id == b.target.id)]));
            DotNet.invokeMethodAsync("BoGLWeb", "SetHasCopied", true);
        }
        deleteSelection(needsConfirmation = true) {
            return __awaiter(this, void 0, void 0, function* () {
                let result;
                let graph = this;
                if (needsConfirmation) {
                    result = yield DotNet.invokeMethodAsync("BoGLWeb", "showDeleteConfirmationModal", this.getSelection().length > 1);
                }
                if (!needsConfirmation || result) {
                    let splicedBonds = [];
                    for (let e of this.selectedBonds) {
                        this.bonds = this.bonds.filter(bond => bond != e);
                    }
                    for (let e of this.selectedElements) {
                        let toSplice = this.bonds.filter(function (l) {
                            return (l.source === e || l.target === e);
                        });
                        toSplice.forEach(function (l) {
                            splicedBonds.push(l);
                            graph.bonds.splice(graph.bonds.indexOf(l), 1);
                        });
                        this.updateVelocityMenu();
                        this.elements = this.elements.filter(el => el != e);
                    }
                    let selectionStrings = this.getSelection().map(e => JSON.stringify(e));
                    this.setSelection([], []);
                    this.updateGraph();
                    DotNet.invokeMethodAsync("BoGLWeb", "URDeleteSelection", selectionStrings, splicedBonds.map(e => JSON.stringify(e)));
                    this.updateMenus();
                }
            });
        }
        paste() {
            let selectedElements = this.selectedElements;
            let selectedBonds = this.selectedBonds;
            this.elements = this.elements.concat(this.copiedElements);
            this.bonds = this.bonds.concat(this.copiedEdges);
            this.setSelection(this.copiedElements, this.copiedEdges);
            this.updateGraph();
            DotNet.invokeMethodAsync("BoGLWeb", "URAddSelection", [].concat(this.copiedElements).concat(this.copiedEdges).map(e => JSON.stringify(e)), ...this.listToIDObjects([].concat(selectedElements).concat(selectedBonds)), true);
            this.copySelection();
            this.updateMenus();
        }
        svgKeyDown() {
            return __awaiter(this, void 0, void 0, function* () {
                let graph = this;
                if (this.lastKeyDown == d3.event.keyCode)
                    return;
                if (!this.ctrlPressed) {
                    this.ctrlPressed = d3.event.keyCode == this.CTRL_KEY;
                }
                this.lastKeyDown = d3.event.keyCode;
                switch (d3.event.keyCode) {
                    case this.BACKSPACE_KEY:
                    case this.DELETE_KEY:
                        d3.event.preventDefault();
                        this.deleteSelection();
                        break;
                    case this.ARROW_LEFT:
                        this.changeScale(this.svgX - this.PAN_SPEED, this.svgY, this.prevScale);
                        break;
                    case this.ARROW_UP:
                        this.changeScale(this.svgX, this.svgY - this.PAN_SPEED, this.prevScale);
                        break;
                    case this.ARROW_RIGHT:
                        this.changeScale(this.svgX + this.PAN_SPEED, this.svgY, this.prevScale);
                        break;
                    case this.ARROW_DOWN:
                        this.changeScale(this.svgX, this.svgY + this.PAN_SPEED, this.prevScale);
                        break;
                }
                if (this.checkCtrlCombo(this.A_KEY)) {
                    DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), ...graph.listToIDObjects([].concat(this.elements.filter(e => !this.selectedElements.includes(e))).concat(this.bonds.filter(e => !this.selectedBonds.includes(e)))), [], []);
                    this.setSelection(this.elements, this.bonds);
                    this.updateGraph();
                    this.updateMenus();
                }
                else if (this.checkCtrlCombo(this.C_KEY)) {
                    this.copySelection();
                }
                else if (this.checkCtrlCombo(this.X_KEY)) {
                    this.copySelection();
                    this.deleteSelection();
                }
                else if (this.checkCtrlCombo(this.V_KEY)) {
                    this.paste();
                }
                else if (this.checkCtrlCombo(this.Z_KEY)) {
                    backendManager_1.backendManager.getBackendManager().handleUndoRedo(true);
                }
                else if (this.checkCtrlCombo(this.Y_KEY)) {
                    backendManager_1.backendManager.getBackendManager().handleUndoRedo(false);
                }
            });
        }
        svgMouseMove() {
            this.edgeCircle.style("display", "none");
            this.rejectX.style("display", "none");
            if (this.draggingLeverBond) {
                let bond = this.draggingLeverBond;
                let leverEl = this.isLever(bond.source) ? bond.source : bond.target;
                let maxOff = this.getMaxPortOffset(leverEl);
                let mx = d3.mouse(this.svgG.node())[0];
                let off = Math.round(Math.max(-maxOff, Math.min(maxOff, mx - leverEl.x)));
                this.applyLeverPortUpdate(bond, off, null);
            }
        }
        applyLeverPortUpdate(bond, offsetPx, customArmText) {
            var _a, _b;
            let leverEl = this.isLever(bond.source) ? bond.source : (this.isLever(bond.target) ? bond.target : null);
            let maxOff = this.getMaxPortOffset(leverEl);
            let defaultOff = 36;
            let defaultSym = (leverEl === null || leverEl === void 0 ? void 0 : leverEl.type) === SystemDiagramDisplay.PULLEY_TYPE ? "r" : "d1";
            let off = offsetPx !== null
                ? Math.round(Math.max(-maxOff, Math.min(maxOff, offsetPx)))
                : ((_a = bond.leverOffset) !== null && _a !== void 0 ? _a : 0);
            bond.leverOffset = off;
            if (customArmText !== null) {
                let trimmed = customArmText.trim();
                if (trimmed === "0") {
                    bond.leverOffset = 0;
                    bond.leverArm = "0";
                }
                else {
                    bond.leverArm = trimmed;
                    if (trimmed.startsWith("-") && bond.leverOffset > 0) {
                        bond.leverOffset = -Math.abs(bond.leverOffset || defaultOff);
                    }
                    else if (trimmed !== "" && !trimmed.startsWith("-") && bond.leverOffset < 0) {
                        bond.leverOffset = Math.abs(bond.leverOffset || defaultOff);
                    }
                }
            }
            else {
                if (Math.abs(off) <= SystemDiagramDisplay.LEVER_PIVOT_SNAP) {
                    bond.leverOffset = 0;
                    bond.leverArm = "0";
                }
                else {
                    let prev = ((_b = bond.leverArm) !== null && _b !== void 0 ? _b : "").trim();
                    let unsigned = prev.startsWith("-") ? prev.slice(1) : prev;
                    if (!unsigned || unsigned === "0") {
                        unsigned = defaultSym;
                    }
                    bond.leverArm = off < 0 ? "-" + unsigned : unsigned;
                }
            }
            this.updateGraph();
            this.updateLeverArmPanel();
        }
        svgKeyUp() {
            if (d3.event.keyCode == this.CTRL_KEY) {
                this.ctrlPressed = false;
            }
            this.lastKeyDown = -1;
        }
        get edgeDrag() {
            let graph = this;
            return d3.behavior.drag()
                .origin(function (d) {
                return { x: d.x, y: d.y };
            })
                .on("drag", function (d) {
                graph.dragmoveEdge.call(graph, d);
            });
        }
        dragmoveEdge() {
            if (this.edgeOrigin) {
                let sx = this.edgeOrigin.x + (this.isLever(this.edgeOrigin) && this.pendingLeverOffset != null ? this.pendingLeverOffset : 0);
                this.dragBond.attr("d", "M" + sx + "," + this.edgeOrigin.y + "L" + d3.mouse(this.svgG.node())[0] + "," + d3.mouse(this.svgG.node())[1]);
            }
        }
        zoomed() {
            if (!this.edgeOrigin) {
                this.justScaleTransGraph = true;
                if (this.prevScale !== d3.event.scale || d3.event.sourceEvent.buttons == 2) {
                    this.changeScale(d3.event.translate[0], d3.event.translate[1], d3.event.scale);
                }
            }
        }
        ;
    }
    exports.SystemDiagramDisplay = SystemDiagramDisplay;
    SystemDiagramDisplay.LEVER_TYPE = 12;
    SystemDiagramDisplay.PULLEY_TYPE = 29;
    SystemDiagramDisplay.LEVER_MAX_OFFSET = 70;
    SystemDiagramDisplay.PULLEY_MAX_OFFSET = 44;
    SystemDiagramDisplay.LEVER_PIVOT_SNAP = 8;
    SystemDiagramDisplay.ROTATIONAL_TYPES = new Set([7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 29]);
});
define("types/display/BaseGraphDisplay", ["require", "exports", "types/bonds/GraphBond", "types/elements/GraphElement", "types/display/SystemDiagramDisplay"], function (require, exports, GraphBond_3, GraphElement_2, SystemDiagramDisplay_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BaseGraphDisplay = void 0;
    class BaseGraphDisplay {
        constructor(svg, baseGraph) {
            this.selectedClass = "selected";
            this.bondClass = "bond";
            this.PAN_SPEED = 2.0;
            this.BACKSPACE_KEY = 8;
            this.DELETE_KEY = 46;
            this.ENTER_KEY = 13;
            this.A_KEY = 65;
            this.C_KEY = 67;
            this.X_KEY = 88;
            this.V_KEY = 86;
            this.Z_KEY = 90;
            this.Y_KEY = 89;
            this.CTRL_KEY = 17;
            this.ARROW_LEFT = 37;
            this.ARROW_UP = 38;
            this.ARROW_RIGHT = 39;
            this.ARROW_DOWN = 40;
            this.prevScale = 1;
            this.initXPos = null;
            this.initYPos = null;
            this.initWidth = 0;
            this.initHeight = 0;
            this.svgX = 0;
            this.svgY = 0;
            this.draggingElement = null;
            this.selectedElements = [];
            this.selectedBonds = [];
            this.highestElemId = 0;
            this.mouseDownNode = null;
            this.justDragged = false;
            this.justScaleTransGraph = false;
            this.lastKeyDown = -1;
            this.dragAllowed = false;
            this.dragXOffset = 0;
            this.dragYOffset = 0;
            this.dragRawDx = 0;
            this.dragRawDy = 0;
            this.dragInitialPositions = new Map();
            this.startedSelectionDrag = false;
            this.gridRect = null;
            this.gridPattern = null;
            this.elements = baseGraph.nodes || [];
            this.bonds = baseGraph.edges || [];
            svg.selectAll('*').remove();
            this.svg = svg;
            this.gridPatternId = "canvasGrid_" + Math.random().toString(36).slice(2, 9);
            let defs = svg.append("defs");
            this.gridPattern = defs.append("pattern")
                .attr("id", this.gridPatternId)
                .attr("width", BaseGraphDisplay.GRID_SIZE)
                .attr("height", BaseGraphDisplay.GRID_SIZE)
                .attr("patternUnits", "userSpaceOnUse");
            this.gridPattern.append("path")
                .attr("d", `M ${BaseGraphDisplay.GRID_SIZE} 0 L 0 0 0 ${BaseGraphDisplay.GRID_SIZE}`)
                .attr("fill", "none")
                .attr("stroke", "#d8e2ec")
                .attr("stroke-width", "1");
            this.gridRect = svg.append("rect")
                .attr("class", "canvasGridBg")
                .attr("width", "100%")
                .attr("height", "100%")
                .attr("fill", `url(#${this.gridPatternId})`)
                .style("pointer-events", "none")
                .style("display", BaseGraphDisplay.snapToGrid ? null : "none");
            this.svgG = svg.append("g");
            let svgG = this.svgG;
            this.dragBond = this.svgG.append("svg:path");
            this.dragBond.attr("class", "link dragline hidden")
                .attr("d", "M0,0L0,0");
            let bondElements = svgG.append("g");
            bondElements.attr("id", "bondGroup");
            this.bondSelection = bondElements.selectAll("g");
            this.elementSelection = svgG.append("g").selectAll("g");
            svg.call(this.dragSvg()).on("dblclick.zoom", null);
            let graph = this;
            svg.on("mouseup", function (d) { graph.svgMouseUp.call(graph, d); });
            svg.on("mousemove", function (d) { graph.svgMouseMove.call(graph, d); });
        }
        svgMouseMove() { }
        pathExtraRendering(paths, pathGroup) { }
        renderElements(newElements) { }
        getSelection() {
            return [].concat(this.selectedElements).concat(this.selectedBonds);
        }
        updateMenus() {
            this.updateTopMenu();
        }
        svgMouseUp() {
            if (!this.justScaleTransGraph) {
                let prevSelection = this.getSelection();
                this.setSelection([], []);
                this.updateGraph();
                DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), [], [], ...this.listToIDObjects(prevSelection));
            }
            else {
                this.justScaleTransGraph = false;
            }
        }
        svgKeyDown() {
            this.lastKeyDown = d3.event.keyCode;
            switch (d3.event.keyCode) {
                case this.ARROW_LEFT:
                    this.changeScale(this.svgX - this.PAN_SPEED, this.svgY, this.prevScale);
                    break;
                case this.ARROW_UP:
                    this.changeScale(this.svgX, this.svgY - this.PAN_SPEED, this.prevScale);
                    break;
                case this.ARROW_RIGHT:
                    this.changeScale(this.svgX + this.PAN_SPEED, this.svgY, this.prevScale);
                    break;
                case this.ARROW_DOWN:
                    this.changeScale(this.svgX, this.svgY + this.PAN_SPEED, this.prevScale);
                    break;
            }
        }
        checkCtrlCombo(a) {
            return d3.event && ((d3.event.keyCode == a && this.lastKeyDown == this.CTRL_KEY) || (d3.event.keyCode == this.CTRL_KEY && this.lastKeyDown == a));
        }
        selectAll() {
            let removeFromSelection = [].concat(this.elements.filter(e => !this.selectedElements.includes(e))).concat(this.bonds.filter(e => !this.selectedBonds.includes(e)));
            this.setSelection(this.elements, this.bonds);
            this.updateGraph();
            DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), ...this.listToIDObjects(removeFromSelection), [], []);
            this.updateMenus();
        }
        svgKeyUp() {
            if (this.checkCtrlCombo(this.A_KEY)) {
                this.selectAll();
            }
        }
        pathMouseDown(bond) {
            d3.event.stopPropagation();
            let addEdges = [];
            let removeEl = [];
            let removeEdges = [];
            if (d3.event.ctrlKey || d3.event.metaKey) {
                if (this.selectionContains(bond)) {
                    this.removeFromSelection(bond);
                    removeEdges = [bond];
                }
                else {
                    this.addToSelection(bond);
                    addEdges = [bond];
                }
            }
            else {
                if (!this.selectionContains(bond)) {
                    addEdges = [bond];
                    removeEl = this.selectedElements;
                    removeEdges = this.selectedBonds;
                    this.setSelection([], [bond]);
                }
            }
            this.updateGraph();
            DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), ...this.listToIDObjects([].concat(addEdges)), ...this.listToIDObjects(removeEl.concat(removeEdges)));
            this.updateMenus();
        }
        handleAreaSelectionEnd() {
            var _a, _b;
            if (!d3.select("#selectionRect").node())
                return false;
            let selectionBounds = d3.select("#selectionRect").node().getBoundingClientRect();
            if (Math.round(selectionBounds.width) > 0 && Math.round(selectionBounds.height) > 0) {
                let newSelection = [];
                if (this instanceof SystemDiagramDisplay_1.SystemDiagramDisplay) {
                    for (const el of this.elementSelection.selectAll(".outline")) {
                        if (this.checkOverlap(selectionBounds, el[0].getBoundingClientRect())) {
                            newSelection.push(el[0].__data__);
                        }
                    }
                }
                else {
                    for (const el of this.elementSelection[0]) {
                        if (this.checkOverlap(selectionBounds, el.getBoundingClientRect())) {
                            newSelection.push(el.__data__);
                        }
                    }
                }
                for (const bond of this.bondSelection.selectAll("path")) {
                    if (bond[0] && this.checkOverlap(selectionBounds, bond[0].getBoundingClientRect())) {
                        newSelection.push(bond[0].__data__);
                    }
                }
                let removeList = [];
                let addList = [];
                if (((_a = d3.event.sourceEvent) === null || _a === void 0 ? void 0 : _a.ctrlKey) || ((_b = d3.event.sourceEvent) === null || _b === void 0 ? void 0 : _b.metaKey)) {
                    for (const e of newSelection) {
                        if (this.selectionContains(e)) {
                            this.removeFromSelection(e, false);
                            removeList.push(e);
                        }
                        else {
                            this.addToSelection(e, false);
                            addList.push(e);
                        }
                    }
                }
                else {
                    this.setSelection(newSelection.filter(e => e instanceof GraphElement_2.GraphElement), newSelection.filter(e => e instanceof GraphBond_3.GraphBond));
                    addList = newSelection;
                }
                d3.select("body").style("cursor", "auto");
                this.updateGraph();
                DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), ...this.listToIDObjects(addList), ...this.listToIDObjects(removeList));
                this.updateMenus();
                document.getElementById("selectionRect").remove();
                return true;
            }
            document.getElementById("selectionRect").remove();
            return false;
        }
        nodeMouseUp(el) {
            d3.event.stopPropagation();
            this.mouseDownNode = null;
            if (this.handleAreaSelectionEnd())
                return;
            if (!this.justDragged) {
                let addEl = [];
                let remove = [];
                if (d3.event.ctrlKey || d3.event.metaKey) {
                    if (this.selectionContains(el)) {
                        this.removeFromSelection(el);
                        remove = [el];
                    }
                    else {
                        this.addToSelection(el);
                        addEl = [el];
                    }
                }
                else {
                    if (!this.selectionContains(el)) {
                        addEl = [el];
                        remove = this.getSelection();
                        this.setSelection([el], []);
                    }
                }
                this.updateGraph();
                DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), ...this.listToIDObjects(addEl), ...this.listToIDObjects(remove));
                this.updateMenus();
            }
            this.justDragged = false;
        }
        updateTopMenu() {
            DotNet.invokeMethodAsync("BoGLWeb", "SetIsSelecting", this.selectedElements.length > 0 || this.selectedBonds.length > 0);
        }
        addToSelection(e, undoRedo = true) {
            if (e instanceof GraphElement_2.GraphElement) {
                this.selectedElements.push(e);
            }
            else {
                this.selectedBonds.push(e);
            }
            if (undoRedo) {
                DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), ...this.listToIDObjects([e]), [], []);
            }
        }
        selectionContains(e) {
            if (e instanceof GraphElement_2.GraphElement) {
                return this.selectedElements.includes(e);
            }
            else {
                return this.selectedBonds.includes(e);
            }
        }
        removeFromSelection(e, undoRedo = true) {
            if (e instanceof GraphElement_2.GraphElement) {
                this.selectedElements = this.selectedElements.filter(d => d != e);
            }
            else {
                this.selectedBonds = this.selectedBonds.filter(d => d != e);
            }
            if (undoRedo) {
                DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), [], [], ...this.listToIDObjects([e]));
            }
        }
        setSelection(elList, bondList) {
            this.selectedElements = elList;
            this.selectedBonds = bondList;
        }
        nodeMouseDown(el) {
            d3.event.stopPropagation();
            this.mouseDownNode = el;
            this.justDragged = false;
        }
        getEdgePosition(sourceEl, targetEl) {
            let x = targetEl.x - sourceEl.x;
            let y = targetEl.y - sourceEl.y;
            let theta = (Math.atan2(x, y) + (3 * Math.PI / 2)) % (2 * Math.PI);
            let thetaUR = Math.atan2(30, 30);
            let thetaUL = Math.PI - thetaUR;
            let thetaLL = Math.PI + thetaUR;
            let thetaLR = 2 * Math.PI - thetaUR;
            let coords = [];
            if ((theta >= 0 && theta < thetaUR) || (theta >= thetaLR && theta < 2 * Math.PI)) {
                coords = [30, -30 * Math.tan(theta)];
            }
            else if (theta >= thetaUR && theta < thetaUL) {
                coords = [30 * 1 / Math.tan(theta), -30];
            }
            else if (theta >= thetaUL && theta < thetaLL) {
                coords = [-30, 30 * Math.tan(theta)];
            }
            else {
                coords = [-30 * 1 / Math.tan(theta), 30];
            }
            return coords;
        }
        getBondEndpoints(d) {
            let sourceEnd = this.getEdgePosition(d.source, d.target);
            let targetEnd = this.getEdgePosition(d.target, d.source);
            return [d.source.x + sourceEnd[0], d.source.y + sourceEnd[1], d.target.x + targetEnd[0], d.target.y + targetEnd[1]];
        }
        drawPath(d) {
            if (this.startedSelectionDrag && this instanceof SystemDiagramDisplay_1.SystemDiagramDisplay) {
                return "M" + d.source.x + "," + d.source.y + "L" + d.target.x + "," + d.target.y;
            }
            else {
                let [x1, y1, x2, y2] = this.getBondEndpoints(d);
                return "M" + x1 + "," + y1 + "L" + x2 + "," + y2;
            }
        }
        get drag() {
            let graph = this;
            return d3.behavior.drag()
                .origin(function (d) {
                return { x: d.x, y: d.y };
            })
                .on("drag", function (args) {
                graph.justDragged = true;
                graph.dragmove.call(graph, args);
            });
        }
        snapValue(v) {
            return BaseGraphDisplay.snapToGrid
                ? Math.round(v / BaseGraphDisplay.GRID_SIZE) * BaseGraphDisplay.GRID_SIZE
                : v;
        }
        updateGridTransform() {
            if (this.gridRect) {
                this.gridRect.style("display", BaseGraphDisplay.snapToGrid ? null : "none");
            }
            if (this.gridPattern) {
                this.gridPattern.attr("patternTransform", "translate(" + this.svgX + ", " + this.svgY + ") scale(" + this.prevScale + ")");
            }
        }
        changeScale(x, y, scale) {
            this.svgX = x;
            this.svgY = y;
            if (this.initXPos == null) {
                this.initXPos = x;
                this.initYPos = y;
            }
            this.prevScale = scale;
            this.svgG.attr("transform", "translate(" + x + ", " + y + ") scale(" + scale + ")");
            this.updateGridTransform();
            this.svg.call(this.dragSvg().scaleExtent([0.25, 1.75]).scale(scale).translate([x, y])).on("dblclick.zoom", null);
            DotNet.invokeMethodAsync("BoGLWeb", "SetScale", scale);
        }
        checkOverlap(rect1, rect2) {
            return rect1.top <= rect2.bottom && rect1.bottom >= rect2.top && rect1.left <= rect2.right && rect1.right >= rect2.left;
        }
        listToIDObjects(eList) {
            let elements = eList.filter(e => e instanceof GraphElement_2.GraphElement).map(e => e.id);
            let bonds = eList.filter(e => e instanceof GraphBond_3.GraphBond).map(e => JSON.stringify({ source: e.source.id, target: e.target.id }));
            return [elements, bonds];
        }
        moveSelectionRect() {
            let mouse = d3.mouse(this.svgG.node());
            this.dragX = this.svgX;
            this.dragY = this.svgY;
            let width = mouse[0] - this.dragStartX;
            let height = mouse[1] - this.dragStartY;
            if (d3.select("#selectionRect").node()) {
                d3.select("#selectionRect").attr("width", Math.abs(width))
                    .attr("height", Math.abs(height))
                    .attr("x", width >= 0 ? this.dragStartX : mouse[0])
                    .attr("y", height >= 0 ? this.dragStartY : mouse[1]);
            }
        }
        dragSvg() {
            let graph = this;
            return d3.behavior.zoom()
                .on("zoom", function () {
                graph.zoomed.call(graph);
                if (graph.dragAllowed) {
                    graph.dragX = d3.event.translate[0];
                    graph.dragY = d3.event.translate[1];
                }
                else {
                    graph.moveSelectionRect();
                }
            })
                .on("zoomstart", function () {
                var _a, _b;
                graph.dragAllowed = d3.event.sourceEvent.buttons === 2;
                graph.dragX = (_a = graph.dragX) !== null && _a !== void 0 ? _a : graph.svgX;
                graph.dragY = (_b = graph.dragY) !== null && _b !== void 0 ? _b : graph.svgY;
                let coordinates = d3.mouse(graph.svgG.node());
                graph.dragStartX = coordinates[0];
                graph.dragStartY = coordinates[1];
                if (document.getElementById("selectionRect")) {
                    document.getElementById("selectionRect").remove();
                }
                graph.svgG.append("rect")
                    .attr("id", "selectionRect")
                    .attr("x", graph.dragStartX)
                    .attr("y", graph.dragStartY)
                    .attr("width", 0)
                    .attr("height", 0)
                    .style("stroke", "black")
                    .style("fill", "blue")
                    .style("opacity", "0.3");
                graph.svg.call(graph.dragSvg().scaleExtent([0.25, 1.75]).scale(graph.prevScale).translate([graph.dragX, graph.dragY])).on("dblclick.zoom", null);
                if (!(d3.event.sourceEvent.shiftKey))
                    d3.select("body").style("cursor", "move");
            })
                .on("zoomend", function () {
                graph.handleAreaSelectionEnd();
            });
        }
        drawPaths() {
            let graph = this;
            this.bondSelection = this.bondSelection.data(this.bonds, function (d) {
                return String(d.source.id) + "+" + String(d.target.id);
            });
            let paths = this.bondSelection;
            paths.selectAll('path').remove();
            paths.selectAll('text').remove();
            paths.enter().append("g");
            let pathObjects = paths.append("path")
                .classed("link", true)
                .attr("d", function (d) { return graph.drawPath.call(graph, d); })
                .on("mousedown", function (d) {
                graph.pathMouseDown.call(graph, d);
            });
            paths.selectAll("path").classed(this.selectedClass, function (d) {
                return graph.selectedBonds.includes(d);
            }).attr("d", function (d) { return graph.drawPath.call(graph, d); });
            this.pathExtraRendering(pathObjects, paths);
            paths.exit().remove();
        }
        fullRenderElements(dragmove = false) {
            if (dragmove) {
                this.elementSelection.filter(e => this.selectedElements.includes(e)).attr("transform", function (d) { return "translate(" + d.x + "," + d.y + ")"; });
                return;
            }
            this.elementSelection = this.elementSelection.data(this.elements, function (d) { return d.id.toString(); });
            this.elementSelection.attr("transform", function (d) { return "translate(" + d.x + "," + d.y + ")"; });
            this.elementSelection.selectAll("*").remove();
            let newElements = this.elementSelection;
            newElements.enter().append("g");
            newElements.attr("transform", function (d) { return "translate(" + d.x + "," + d.y + ")"; });
            let graph = this;
            newElements.classed(this.selectedClass, function (d) {
                return graph.selectedElements.includes(d);
            });
            this.renderElements(newElements);
            this.elementSelection.exit().remove();
        }
        dragmove(el) {
            if (this.mouseDownNode) {
                if (!this.selectedElements.includes(el)) {
                    let selection = this.getSelection();
                    this.setSelection([el], []);
                    this.updateGraph();
                    DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), ...this.listToIDObjects([el]), ...this.listToIDObjects(selection));
                }
                if (!this.startedSelectionDrag) {
                    this.dragRawDx = 0;
                    this.dragRawDy = 0;
                    this.dragInitialPositions.clear();
                    for (const sEl of this.selectedElements) {
                        this.dragInitialPositions.set(sEl.id, [sEl.x, sEl.y]);
                    }
                }
                this.startedSelectionDrag = true;
                let dx = d3.event.dx;
                let dy = d3.event.dy;
                this.dragRawDx += dx;
                this.dragRawDy += dy;
                let appliedDx = dx;
                let appliedDy = dy;
                if (BaseGraphDisplay.snapToGrid && this.dragInitialPositions.has(el.id)) {
                    let orig = this.dragInitialPositions.get(el.id);
                    let targetX = this.snapValue(orig[0] + this.dragRawDx);
                    let targetY = this.snapValue(orig[1] + this.dragRawDy);
                    appliedDx = targetX - el.x;
                    appliedDy = targetY - el.y;
                }
                this.dragXOffset += appliedDx;
                this.dragYOffset += appliedDy;
                for (const sEl of this.selectedElements) {
                    sEl.x += appliedDx;
                    sEl.y += appliedDy;
                }
                this.updateGraph(true);
            }
            else {
                if (this.startedSelectionDrag) {
                    DotNet.invokeMethodAsync("BoGLWeb", "URMoveSelection", parseInt(window.tabNum), this.selectedElements.map(e => e.id), this.dragXOffset, this.dragYOffset);
                    this.dragXOffset = 0;
                    this.dragYOffset = 0;
                    this.dragRawDx = 0;
                    this.dragRawDy = 0;
                    this.dragInitialPositions.clear();
                    this.startedSelectionDrag = false;
                    this.updateGraph();
                    this.updateMenus();
                }
            }
        }
        updateGraph(dragmove = false) {
            this.drawPaths();
            this.fullRenderElements(dragmove);
        }
        zoomed() {
            this.justScaleTransGraph = true;
            if (this.prevScale !== d3.event.scale || d3.event.sourceEvent.buttons == 2) {
                this.changeScale(d3.event.translate[0], d3.event.translate[1], d3.event.scale);
            }
        }
    }
    exports.BaseGraphDisplay = BaseGraphDisplay;
    BaseGraphDisplay.snapToGrid = false;
    BaseGraphDisplay.GRID_SIZE = 24;
});
define("types/elements/BondGraphElement", ["require", "exports", "types/elements/GraphElement"], function (require, exports, GraphElement_3) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BondGraphElement = void 0;
    class BondGraphElement extends GraphElement_3.GraphElement {
        constructor(id, backendId, label, x, y) {
            super(id, x, y);
            this.labelSize = null;
            this.label = label;
            this.backendId = backendId;
        }
    }
    exports.BondGraphElement = BondGraphElement;
});
define("types/graphs/BondGraph", ["require", "exports", "types/graphs/BaseGraph"], function (require, exports, BaseGraph_2) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BondGraph = void 0;
    class BondGraph extends BaseGraph_2.BaseGraph {
        constructor(nodes, edges) {
            super(nodes, edges);
            this.nodes = nodes;
            this.edges = edges;
        }
    }
    exports.BondGraph = BondGraph;
});
define("types/display/BondGraphDisplay", ["require", "exports", "types/display/BaseGraphDisplay"], function (require, exports, BaseGraphDisplay_2) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.BondGraphDisplay = void 0;
    class BondGraphDisplay extends BaseGraphDisplay_2.BaseGraphDisplay {
        constructor(id, svg, bondGraph) {
            super(svg, bondGraph);
            this.dragging = false;
            this.buffer = 14;
            this.id = id;
            this.testSVG = d3.select("#app").append("svg");
            this.testSVG.style("position", "absolute")
                .style("left", "-10000000px")
                .style("top", "-10000000px");
            this.defs = this.svgG.append("svg:defs");
            this.makeBaseMarker("causal_stroke_" + id, 1, 5, 10, 10, false)
                .append("path")
                .attr("d", "M1,10L1,-10");
            this.makeBaseMarker("causal_stroke_" + id + "_selected", 1, 5, 10, 10, true)
                .append("path")
                .attr("d", "M1,10L1,-10");
            this.makeBaseMarker("arrow_" + id, 10, 0, 10, 10, false)
                .append("path")
                .attr("d", "M10,0L2,5");
            this.makeBaseMarker("arrow_" + id + "_selected", 10, 0, 10, 10, true)
                .append("path")
                .attr("d", "M10,0L2,5");
            let arrowAndFlat = this.makeBaseMarker("causal_stroke_and_arrow_" + id, 10, 10, 20, 20, false);
            arrowAndFlat.append("path")
                .attr("d", "M10,10L2,15");
            arrowAndFlat.append("path")
                .attr("d", "M10,5L10,15");
            arrowAndFlat = this.makeBaseMarker("causal_stroke_and_arrow_" + id + "_selected", 10, 10, 20, 20, true);
            arrowAndFlat.append("path")
                .attr("d", "M10,10L2,15");
            arrowAndFlat.append("path")
                .attr("d", "M10,5L10,15");
            this.elements.forEach((d) => {
                let testText = this.testSVG.append("text");
                testText.attr("text-anchor", "middle")
                    .classed("bondGraphElementText", true);
                testText.append("tspan")
                    .text(d.label);
                testText.append("tspan")
                    .text(["0", "1"].indexOf(d.label) == -1 ? d.backendId : "")
                    .classed("bondGraphElementSubscript", true)
                    .style('font-size', '9.5px')
                    .style('baseline-shift', 'sub');
                let bb = testText.node().getBBox();
                d.labelSize = { width: bb.width, height: bb.height };
            });
            this.bonds.forEach((b) => {
                let testText = this.testSVG.append("text");
                testText.attr("text-anchor", "middle")
                    .classed("bondGraphVariableText", true);
                let l1 = testText.append("tspan")
                    .text(b.effortLabel);
                let l2 = testText.append("tspan")
                    .text(b.id)
                    .classed("bondGraphVariableSubscript", true)
                    .style('font-size', '8.5px')
                    .style('baseline-shift', 'sub');
                let bb = testText.node().getBBox();
                b.effortLabelAngle = (Math.PI / 2) - Math.acos(this.buffer / Math.sqrt(Math.pow(bb.width, 2) + Math.pow(bb.height, 2)));
                l1.text(b.flowLabel);
                l2.text(b.id);
                bb = testText.node().getBBox();
                b.flowLabelAngle = (Math.PI / 2) - Math.acos(this.buffer / Math.sqrt(Math.pow(bb.width, 2) + Math.pow(bb.height, 2)));
                testText.remove();
            });
        }
        makeBaseMarker(id, refX, refY, w, h, isSelected) {
            let marker = this.defs.append("svg:marker");
            marker.attr("id", id)
                .attr("refX", refX)
                .attr("refY", refY)
                .attr("markerWidth", w)
                .attr("markerHeight", h)
                .attr("orient", "auto")
                .style("stroke", isSelected ? "rgb(6, 82, 255)" : "#333");
            return marker;
        }
        updateGraph(dragmove = false) {
            this.fullRenderElements(dragmove);
            this.drawPaths();
        }
        getEdgePosition(source, target) {
            let sourceEl = source;
            let targetEl = target;
            let margin = 10;
            let width = sourceEl.labelSize.width / 2 + margin;
            let height = sourceEl.labelSize.height / 2 + margin;
            let x = targetEl.x - sourceEl.x;
            let y = targetEl.y - sourceEl.y;
            let theta = (Math.atan2(x, y) + (3 * Math.PI / 2)) % (2 * Math.PI);
            let thetaUR = Math.atan2(height, width);
            let thetaUL = Math.PI - thetaUR;
            let thetaLL = Math.PI + thetaUR;
            let thetaLR = 2 * Math.PI - thetaUR;
            let coords = [];
            if ((theta >= 0 && theta < thetaUR) || (theta >= thetaLR && theta < 2 * Math.PI)) {
                coords = [width, -width * Math.tan(theta)];
            }
            else if (theta >= thetaUR && theta < thetaUL) {
                coords = [height * 1 / Math.tan(theta), -height];
            }
            else if (theta >= thetaUL && theta < thetaLL) {
                coords = [-width, width * Math.tan(theta)];
            }
            else {
                coords = [-height * 1 / Math.tan(theta), height];
            }
            return coords;
        }
        renderElements(newElements) {
            let graph = this;
            newElements.classed("boglElem", true)
                .on("mousedown", function (d) {
                graph.nodeMouseDown.call(graph, d);
            })
                .on("mouseup", function (d) {
                graph.nodeMouseUp.call(graph, d);
            })
                .call(this.drag);
            let text = newElements.append("text");
            text.attr("text-anchor", "middle")
                .classed("bondGraphElementText", true);
            text.append("tspan")
                .text((d) => d.label);
            text.append("tspan")
                .text((d) => ["0", "1"].indexOf(d.label) == -1 ? d.backendId : "")
                .classed("bondGraphElementSubscript", true)
                .style('font-size', '9.5px')
                .style('baseline-shift', 'sub');
        }
        getAngle(d) {
            return Math.atan2(d.source.y - d.target.y, d.source.x - d.target.x);
        }
        getNormAngle(d) {
            return (this.getAngle(d) + (2 * Math.PI)) % (2 * Math.PI);
        }
        isEffortLabel(d, label1) {
            return (this.getNormAngle(d) > (Math.PI / 4) && this.getNormAngle(d) < (5 * Math.PI / 4)) ? label1 : !label1;
        }
        getTextAnchor(d, label1) {
            let absAngle = Math.abs(this.getAngle(d));
            let threshAngle = this.isEffortLabel(d, label1) ? d.effortLabelAngle : d.flowLabelAngle;
            if (absAngle < threshAngle || absAngle > (Math.PI - threshAngle)) {
                return "middle";
            }
            return (label1 && this.getAngle(d) > 0) || (!label1 && this.getAngle(d) < 0) ? "end" : "start";
        }
        pathExtraRendering(paths, pathGroup) {
            let flows = ['v', 'i'];
            let specs = ['x', 'q'];
            let effs = ['p', 'ϕ'];
            paths.style('marker-end', (d) => {
                if (d.hasDirection) {
                    return "url('#" + (d.causalStroke && !d.causalStrokeDirection ? "causal_stroke_and_arrow_" : "arrow_") + this.id + (this.selectedBonds.includes(d) ? "_selected" : "") + "')";
                }
            })
                .style('marker-start', (d) => {
                if (d.hasDirection) {
                    return (d.causalStroke && d.causalStrokeDirection ? "url('#causal_stroke_" + this.id + (this.selectedBonds.includes(d) ? "_selected" : "") + "')" : "");
                }
            })
                .style('stroke-width', 2);
            pathGroup.selectAll("circle").remove();
            if (this.id == 2) {
                let label1 = pathGroup.append("text")
                    .attr("x", d => {
                    return (d.source.x + d.target.x) / 2 - Math.sin(this.getAngle(d)) * this.buffer;
                })
                    .attr("y", d => {
                    return (d.source.y + d.target.y) / 2 + Math.cos(this.getAngle(d)) * this.buffer;
                })
                    .style("text-anchor", (d) => this.getTextAnchor(d, true))
                    .style("fill", d => this.selectedBonds.includes(d) ? "rgb(6, 82, 255)" : "#333");
                label1.append("tspan")
                    .text((d) => this.isEffortLabel(d, true) ? d.effortLabel : d.flowLabel)
                    .classed("bondGraphVariableText", true);
                label1.append("tspan")
                    .attr("text-anchor", "middle")
                    .text((d) => {
                    if (this.isEffortLabel(d, true) && d.effortSubscript)
                        return d.effortSubscript;
                    if (!this.isEffortLabel(d, true) && d.flowSubscript)
                        return d.flowSubscript;
                    let flow = flows.indexOf(d.flowLabel[0]);
                    let spec = specs.indexOf(d.flowLabel[0]);
                    let eff = effs.indexOf(d.effortLabel[0]);
                    if (this.isEffortLabel(d, true)) {
                        if (d.effortLabel[0] == 'F') {
                            if (d.srclbl.includes('F'))
                                return d.srcID;
                            return d.tarID;
                        }
                        if (eff >= 0) {
                            return d.tarID;
                        }
                        return d.srcID;
                    }
                    else {
                        if (spec >= 0) {
                            return d.tarID;
                        }
                        if (spec >= 0) {
                            return d.tarID;
                        }
                        if (flow >= 0) {
                            if (d.flowLabel[0] == flows[flow]) {
                                if (d.srclbl[2] == flows[flow]) {
                                    return d.srcID;
                                }
                                else {
                                    return d.tarID;
                                }
                            }
                            else {
                                return d.tarID;
                            }
                        }
                        if (d.srclbl.includes(d.flowLabel[0])) {
                            return d.srcID;
                        }
                        else if (d.tarlbl.includes(d.flowLabel[0])) {
                            return d.srcID;
                        }
                        else {
                            return d.srcID;
                        }
                    }
                })
                    .classed("bondGraphVariableSubscript", true)
                    .style('font-size', '8.5px')
                    .style('baseline-shift', 'sub');
                let label2 = pathGroup.append("text")
                    .attr("x", d => {
                    return (d.source.x + d.target.x) / 2 + Math.sin(this.getAngle(d)) * this.buffer;
                })
                    .attr("y", d => {
                    return (d.source.y + d.target.y) / 2 - Math.cos(this.getAngle(d)) * this.buffer;
                })
                    .style("text-anchor", (d) => this.getTextAnchor(d, false))
                    .style("fill", d => this.selectedBonds.includes(d) ? "rgb(6, 82, 255)" : "#333");
                label2.append("tspan")
                    .text((d) => this.isEffortLabel(d, false) ? d.effortLabel : d.flowLabel)
                    .classed("bondGraphVariableText", true);
                label2.append("tspan")
                    .attr("text-anchor", "middle")
                    .text((d) => {
                    if (this.isEffortLabel(d, false) && d.effortSubscript)
                        return d.effortSubscript;
                    if (!this.isEffortLabel(d, false) && d.flowSubscript)
                        return d.flowSubscript;
                    let flow = flows.indexOf(d.flowLabel[0]);
                    let spec = specs.indexOf(d.flowLabel[0]);
                    let eff = effs.indexOf(d.effortLabel[0]);
                    if (this.isEffortLabel(d, false)) {
                        if (d.effortLabel[0] == 'F') {
                            if (d.srclbl.includes('F'))
                                return d.srcID;
                            return d.tarID;
                        }
                        if (eff >= 0) {
                            return d.tarID;
                        }
                        return d.srcID;
                    }
                    else {
                        if (flow >= 0) {
                            if (d.flowLabel[0] == flows[flow]) {
                                if (d.srclbl[2] == flows[flow]) {
                                    return d.srcID;
                                }
                                else {
                                    return d.tarID;
                                }
                            }
                            else {
                                return d.tarID;
                            }
                        }
                        if (eff >= 0) {
                            return d.tarID;
                        }
                        if (d.srclbl.includes(d.flowLabel[0])) {
                            return d.srcID;
                        }
                        else if (d.tarlbl.includes(d.flowLabel[0])) {
                            return d.srcID;
                        }
                        else {
                            return d.srcID;
                        }
                    }
                })
                    .classed("bondGraphVariableSubscript", true)
                    .style('font-size', '8.5px')
                    .style('baseline-shift', 'sub');
            }
        }
    }
    exports.BondGraphDisplay = BondGraphDisplay;
});
define("backendManager", ["require", "exports", "types/bonds/BondGraphBond", "types/bonds/GraphBond", "types/bonds/GraphBondID", "types/display/BaseGraphDisplay", "types/display/BondGraphDisplay", "types/display/SystemDiagramDisplay", "types/elements/BondGraphElement", "types/elements/ElementNamespace", "types/elements/SystemDiagramElement", "types/graphs/BondGraph", "types/graphs/SystemDiagram"], function (require, exports, BondGraphBond_1, GraphBond_4, GraphBondID_1, BaseGraphDisplay_3, BondGraphDisplay_1, SystemDiagramDisplay_2, BondGraphElement_1, ElementNamespace_2, SystemDiagramElement_2, BondGraph_1, SystemDiagram_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.backendManager = void 0;
    var backendManager;
    (function (backendManager) {
        let numsRan = 0;
        let currentReferenceFrame = {
            xPositiveRight: true,
            yPositiveUp: true,
            rotPositiveCCW: true
        };
        class BackendManager {
            constructor() {
                this.imageBuffer = 15;
            }
            adjustTwoPoints(E1, E2, elementSize) {
                const copy1 = [...E1];
                const copy2 = [...E2];
                let arr = [];
                const dist = ([x, y]) => Math.sqrt(x * x + y * y);
                let dist1 = dist(copy1);
                let dist2 = dist(copy2);
                if (dist1 === dist2) {
                    if (dist1 > 0) {
                        copy1[0] = copy1[0] + ((copy1[0] / dist1) * elementSize);
                        copy1[1] = copy1[1] + ((copy1[1] / dist1) * elementSize);
                    }
                    else {
                        const angle = Math.random() * 2 * Math.PI;
                        const dx = Math.cos(angle);
                        const dy = Math.sin(angle);
                        copy1[0] = copy1[0] + (elementSize * dx);
                        copy1[1] = copy1[1] + (elementSize * dy);
                    }
                }
                else {
                    if (dist1 > dist2) {
                        copy1[0] = copy1[0] + ((copy1[0] / dist1) * elementSize);
                        copy1[1] = copy1[1] + ((copy1[1] / dist1) * elementSize);
                    }
                    else {
                        copy2[0] = copy2[0] + ((copy2[0] / dist2) * elementSize);
                        copy2[1] = copy2[1] + ((copy2[1] / dist2) * elementSize);
                    }
                }
                arr.push(copy1);
                arr.push(copy2);
                return arr;
            }
            adjustOverlap(elementLocations, elementSize, minX, maxX, minY, maxY) {
                let screenSizeX = Math.abs(maxX - minX);
                if (screenSizeX < elementSize) {
                    screenSizeX = elementSize;
                }
                let screenSizeY = Math.abs(maxY - minY);
                if (screenSizeY < elementSize) {
                    screenSizeY = elementSize;
                }
                let xIndexes = Math.ceil(screenSizeX / elementSize);
                let yIndexes = Math.ceil(screenSizeY / elementSize);
                let generalElementLocations;
                let noOffendingElements = false;
                while (!noOffendingElements) {
                    screenSizeX = Math.abs(maxX - minX);
                    if (screenSizeX < elementSize) {
                        screenSizeX = elementSize;
                    }
                    screenSizeY = Math.abs(maxY - minY);
                    if (screenSizeY < elementSize) {
                        screenSizeY = elementSize;
                    }
                    xIndexes = Math.ceil(screenSizeX / elementSize);
                    yIndexes = Math.ceil(screenSizeY / elementSize);
                    generalElementLocations =
                        Array.from({ length: xIndexes }, () => Array.from({ length: yIndexes }, () => []));
                    let offendingElements = [];
                    for (let i = 0; i < elementLocations.length; i++) {
                        let n1 = elementLocations[i][0];
                        let n2 = elementLocations[i][1];
                        let arr = [n1, n2];
                        let x = Math.abs((arr[0] - minX) / elementSize);
                        let y = Math.abs((arr[1] - minY) / elementSize);
                        let roundedDownX = Math.floor(x);
                        let roundedUpX = Math.ceil(x);
                        let roundedDownY = Math.floor(y);
                        let roundedUpY = Math.ceil(y);
                        roundedDownX = Math.min(roundedDownX, generalElementLocations.length - 1);
                        roundedUpX = Math.min(roundedUpX, generalElementLocations.length - 1);
                        roundedDownY = Math.min(roundedDownY, generalElementLocations[0].length - 1);
                        roundedUpY = Math.min(roundedUpY, generalElementLocations[0].length - 1);
                        if (roundedUpX != roundedDownX && roundedUpY != roundedDownY) {
                            generalElementLocations[roundedUpX][roundedUpY].push(i);
                        }
                        generalElementLocations[roundedDownX][roundedDownY].push(i);
                    }
                    for (let x = 0; x < generalElementLocations.length; x++) {
                        for (let y = 0; y < generalElementLocations[0].length; y++) {
                            let length = generalElementLocations[x][y].length;
                            if (length > 1) {
                                for (let z = 0; z < length; z++) {
                                    for (let z2 = 0; z2 < length; z2++) {
                                        let arr = [];
                                        if (z != z2) {
                                            arr.push(generalElementLocations[x][y][z]);
                                            arr.push(generalElementLocations[x][y][z2]);
                                            let firstElement = elementLocations[generalElementLocations[x][y][z]];
                                            let secondElement = elementLocations[generalElementLocations[x][y][z2]];
                                            let absX = Math.abs(firstElement[0] - secondElement[0]);
                                            let absY = Math.abs(firstElement[1] - secondElement[1]);
                                            if ((absX < elementSize) && (absY < elementSize)) {
                                                console.log('Problem: ', firstElement, secondElement);
                                                offendingElements.push(arr);
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    if (offendingElements.length === 0) {
                        noOffendingElements = true;
                        console.log('Terminated Successfully');
                    }
                    for (let i = 0; i < offendingElements.length; i++) {
                        console.log('Started');
                        let firstElement = elementLocations[offendingElements[i][0]];
                        let secondElement = elementLocations[offendingElements[i][1]];
                        let newLocations = [];
                        newLocations = this.adjustTwoPoints(firstElement, secondElement, elementSize);
                        if (minX > newLocations[0][0]) {
                            minX = newLocations[0][0];
                        }
                        else if (maxX < newLocations[0][0]) {
                            maxX = newLocations[0][0];
                        }
                        if (minY > newLocations[0][1]) {
                            minY = newLocations[0][1];
                        }
                        else if (maxY < newLocations[0][1]) {
                            maxY = newLocations[0][1];
                        }
                        if (minX > newLocations[1][0]) {
                            minX = newLocations[1][0];
                        }
                        else if (maxX < newLocations[1][0]) {
                            maxX = newLocations[1][0];
                        }
                        if (minY > newLocations[1][1]) {
                            minY = newLocations[1][1];
                        }
                        else if (maxY < newLocations[1][1]) {
                            maxY = newLocations[1][1];
                        }
                        elementLocations[offendingElements[i][0]] = newLocations[0];
                        elementLocations[offendingElements[i][1]] = newLocations[1];
                    }
                }
                console.log("Completed Successfully");
                return elementLocations;
            }
            centerElements(jsonElements, bondGraph) {
                var _a;
                numsRan++;
                let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
                let elements = new Map();
                let i = 0;
                for (let e of jsonElements) {
                    if (e.x < minX)
                        minX = e.x;
                    if (e.y < minY)
                        minY = e.y;
                    if (e.x > maxX)
                        maxX = e.x;
                    if (e.y > maxY)
                        maxY = e.y;
                    let id = (_a = e.id) !== null && _a !== void 0 ? _a : i++;
                    let builtEl = bondGraph ? new BondGraphElement_1.BondGraphElement(i, e.ID, e.label, e.x, e.y)
                        : new SystemDiagramElement_2.SystemDiagramElement(id, e.type, e.x, e.y, e.velocity, e.modifiers);
                    if (!bondGraph && e && typeof e === "object") {
                        for (const k of Object.keys(e)) {
                            if (!(k in builtEl)) {
                                builtEl[k] = e[k];
                            }
                        }
                    }
                    elements.set(id, builtEl);
                }
                if (bondGraph) {
                    return elements;
                }
                let normal_ElementSize = 64;
                let BG_ElementSize = 40;
                let elementLocations = [];
                elements.forEach(e => {
                    let arr = [];
                    arr.push(e.x);
                    arr.push(e.y);
                    elementLocations.push(arr);
                });
                let adjustedLocations;
                if (numsRan > 1) {
                    adjustedLocations = this.adjustOverlap(elementLocations, BG_ElementSize, minX, maxX, minY, maxY);
                    if (numsRan === 3) {
                        numsRan = 0;
                    }
                }
                else {
                    adjustedLocations = this.adjustOverlap(elementLocations, normal_ElementSize, minX, maxX, minY, maxY);
                }
                let iterator = 0;
                elements.forEach(e => {
                    e.x = adjustedLocations[iterator][0];
                    e.y = adjustedLocations[iterator][1];
                    iterator++;
                });
                return elements;
            }
            parseAndDisplayBondGraph(id, jsonString, svg) {
                let bg = JSON.parse(jsonString);
                let elements = Array.from(this.centerElements(JSON.parse(bg.elements), true).values());
                const rawBonds = JSON.parse(bg.bonds);
                const directedPairs = new Set();
                if (id === 1) {
                    for (const b of rawBonds) {
                        if (b.hasDirection) {
                            const lo = Math.min(b.sourceID, b.targetID);
                            const hi = Math.max(b.sourceID, b.targetID);
                            directedPairs.add(`${lo}:${hi}`);
                        }
                    }
                }
                const filteredRawBonds = (id === 1)
                    ? rawBonds.filter(b => {
                        if (b.hasDirection)
                            return true;
                        const lo = Math.min(b.sourceID, b.targetID);
                        const hi = Math.max(b.sourceID, b.targetID);
                        return !directedPairs.has(`${lo}:${hi}`);
                    })
                    : rawBonds;
                let bonds = filteredRawBonds.map(b => {
                    const showDir = (id === 1) ? Boolean(b.hasDirection) : (id === 2);
                    return new BondGraphBond_1.BondGraphBond(b.ID, elements[b.sourceID], elements[b.targetID], b.causalStroke, b.causalStrokeDirection, showDir, b.effortLabel, b.flowLabel, 0, elements[b.sourceID].label, elements[b.targetID].label, b.sourceID, b.targetID, b.effortSubscript || "", b.flowSubscript || "");
                });
                let bondGraph = new BondGraphDisplay_1.BondGraphDisplay(id, svg, new BondGraph_1.BondGraph(elements, bonds));
                if (id == 0) {
                    window.unsimpBG = bondGraph;
                }
                else if (id == 1) {
                    window.simpBG = bondGraph;
                }
                else {
                    window.causalBG = bondGraph;
                }
                bondGraph.updateGraph();
                this.zoomCenterGraph(JSON.stringify(id + 2));
            }
            parseElementAndEdgeStrings(objects) {
                var _a, _b;
                let elements = [];
                let bonds = [];
                for (const object of objects) {
                    let json = JSON.parse(object);
                    if (json.hasOwnProperty("id")) {
                        elements.push(new SystemDiagramElement_2.SystemDiagramElement(json.id, json.type, json.x, json.y, json.velocity, json.modifiers));
                    }
                    else {
                        bonds.push(new GraphBond_4.GraphBond(json.source, json.target, json.velocity, (_a = json.leverOffset) !== null && _a !== void 0 ? _a : null, (_b = json.leverArm) !== null && _b !== void 0 ? _b : ""));
                    }
                }
                return [elements, bonds];
            }
            parseEdgeIDStrings(edgeIDs) {
                let edges = [];
                let i = 0;
                for (const edgeString of edgeIDs) {
                    let json = JSON.parse(edgeString);
                    edges.push(new GraphBondID_1.GraphBondID(json.source, json.target, i));
                    i++;
                }
                return edges;
            }
            checkBondIDs(bondIDs, b) {
                let sourceID = b.source.id;
                let targetID = b.target.id;
                return bondIDs.find(e => e.checkEquality(sourceID, targetID));
            }
            markerToString(marker) {
                return marker.replaceAll('"', "&quot;").replaceAll("#", encodeURIComponent("#")).replace("_selected", "");
            }
            extractScale(oldSVG) {
                const tr = oldSVG.select("g").attr("transform") || "";
                const m = tr.match(/scale\(\s*([-\d.eE]+)\s*\)/);
                const parsed = m ? parseFloat(m[1]) : 1;
                return isFinite(parsed) && parsed > 0 ? parsed : 1;
            }
            getUnscaledContentBBox(oldSVG) {
                const gNode = oldSVG.select("g").node();
                if (!gNode)
                    return null;
                const host = gNode.closest(".ant-tabs-tabpane");
                const prevDisplay = host ? host.style.display : "";
                if (host && getComputedStyle(host).display === "none") {
                    host.style.display = "block";
                }
                const gridEl = oldSVG.select(".canvasGridBg").node();
                const prevGridDisplay = gridEl ? gridEl.style.display : "";
                if (gridEl)
                    gridEl.style.display = "none";
                const bbox = gNode.getBBox();
                if (gridEl)
                    gridEl.style.display = prevGridDisplay;
                if (host)
                    host.style.display = prevDisplay;
                if (!bbox || bbox.width <= 0 || bbox.height <= 0 || !isFinite(bbox.width) || !isFinite(bbox.height)) {
                    return null;
                }
                return { x: bbox.x, y: bbox.y, width: bbox.width, height: bbox.height };
            }
            svgToCanvas(oldSVG, svg, graph, onReady) {
                var _a, _b;
                if (!graph || !graph.elements || graph.elements.length === 0) {
                    console.warn("Export skipped: canvas has no elements.");
                    return;
                }
                const bbox = this.getUnscaledContentBBox(oldSVG);
                let w = bbox ? (bbox.width + this.imageBuffer * 2) : 200;
                let h = bbox ? (bbox.height + this.imageBuffer * 2) : 200;
                svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
                svg.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
                svg.setAttribute("viewBox", "0 0 " + w + " " + h);
                svg.setAttribute("width", w + "px");
                svg.setAttribute("height", h + "px");
                let pxW = Math.round(w * 5);
                let pxH = Math.round(h * 5);
                let markers = {};
                if (this.getTabNum() > 1) {
                    svg.id = "currentSVG";
                    document.body.appendChild(svg);
                    let paths = d3.selectAll("#currentSVG > g > #bondGroup > g > .link");
                    for (let i = 0; i < paths[0].length; i++) {
                        let path = paths[0][i];
                        let hasMarkerEnd = (_a = path.style) === null || _a === void 0 ? void 0 : _a.markerEnd;
                        let hasMarkerStart = (_b = path.style) === null || _b === void 0 ? void 0 : _b.markerStart;
                        if (hasMarkerEnd) {
                            markers["~~~" + i] = this.markerToString(path.style.markerEnd);
                        }
                        if (hasMarkerStart) {
                            markers["@@@" + i] = this.markerToString(path.style.markerStart);
                        }
                        path.setAttribute("style", (hasMarkerEnd ? "marker-end: ~~~" + i + "; " : "") + (hasMarkerStart ? "marker-start: @@@" + i + "; " : "") + "stroke-width: 2px; fill: none; stroke: black;");
                    }
                    svg.id = "";
                }
                let serializer = new XMLSerializer();
                let svgStr = serializer.serializeToString(svg);
                d3.select("#currentSVG").remove();
                for (const i in markers) {
                    svgStr = svgStr.replaceAll(i, markers[i]);
                }
                const cleanSvgStr = svgStr.replaceAll("%23", "#");
                if (onReady) {
                    onReady(cleanSvgStr, pxW, pxH);
                }
                const svgBlob = new Blob([cleanSvgStr], { type: "image/svg+xml;charset=utf-8" });
                const svgObjectUrl = URL.createObjectURL(svgBlob);
                let img = new Image(pxW, pxH);
                var canvas = document.createElement("canvas");
                canvas.width = pxW;
                canvas.height = pxH;
                img.onerror = (err) => {
                    URL.revokeObjectURL(svgObjectUrl);
                    console.error("Image export SVG rasterization error", err);
                };
                img.onload = () => {
                    URL.revokeObjectURL(svgObjectUrl);
                    const ctx = canvas.getContext("2d");
                    if (ctx) {
                        ctx.fillStyle = "#FFFFFF";
                        ctx.fillRect(0, 0, pxW, pxH);
                        ctx.drawImage(img, 0, 0, pxW, pxH);
                    }
                    let filenames = ["systemDiagram.png", "unsimpBG.png", "simpBG.png", "causalBG.png"];
                    canvas.toBlob(pngBlob => {
                        let pickerOptions = {
                            suggestedName: filenames[this.getTabNum() - 1],
                            types: [
                                {
                                    description: 'PNG File',
                                    accept: {
                                        'image/png': ['.png'],
                                    },
                                },
                                {
                                    description: 'SVG File',
                                    accept: {
                                        'image/svg+xml': ['.svg'],
                                    },
                                },
                                {
                                    description: 'JPEG File',
                                    accept: {
                                        'image/jpeg': ['.jpeg', '.jpg'],
                                    },
                                }
                            ],
                        };
                        this.saveAsBlob(pngBlob, pickerOptions, new Blob([cleanSvgStr], { type: "image/svg+xml;charset=utf-8" }), canvas);
                        graph.updateGraph();
                    }, "image/png");
                };
                img.src = svgObjectUrl;
            }
            applyInlineStyles(oldSVG, svg, graph) {
                svg.append("style").text(`
                @font-face {
                    font-family: Symbola;
                    src: url(data:application/octet-stream;base64,AAEAAAAOAIAAAwBgRkZUTZPIsvEAAArcAAAAHEdERUYAKQARAAAKvAAAAB5PUy8yfRQHlgAAAWgAAABgY21hcAAPL1IAAAHwAAABQmN2dCAARAURAAADNAAAAARnYXNw//8AAwAACrQAAAAIZ2x5ZhKJbH4AAANQAAAByGhlYWQZujKEAAAA7AAAADZoaGVhDKYFQwAAASQAAAAkaG10eCgUA8gAAAHIAAAAJmxvY2ECSgLQAAADOAAAABhtYXhwAA4ANwAAAUgAAAAgbmFtZctDhmIAAAUYAAAFMXBvc3TmEefaAAAKTAAAAGgAAQAAAAkAAAErz0dfDzz1AAsIAAAAAADToHxWAAAAAOBRa2kARAAABl4FyAAAAAgAAgAAAAAAAAABAAAGRv5GAAAG9AAAAAAGXgABAAAAAAAAAAAAAAAAAAAACAABAAAACwAJAAIAAAAAAAAAAAAAAAAAAAAAAC4AAAAAAAQGOwGQAAQAAAV4BRQAAADIBXgFFAAAAooAUgH0AQUCAgUDBggFAgIEgAAi/woD//8PBAAnBYCgaEZyZWUAQCugK6cGRv5GAAAGRgG6QAAADZIDAAADmwVCAAAAIAABAuwARAAAAAACqgAABvQAlgb0AJYG9ACWBvQAlgWCAJYAlgCWAJYAAAAAAAMAAAADAAAAHAABAAAAAAA8AAMAAQAAABwABAAgAAAABAAEAAEAACun//8AACug///UYwABAAAAAAAAAQYAAAEAAAAAAAAAAQIAAAACAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABEBREAAAAsACwALABEAFoAcACGAJ4AtADMAOQAAgBEAAACZAVVAAMABwAusQEALzyyBwQA7TKxBgXcPLIDAgDtMgCxAwAvPLIFBADtMrIHBgH8PLIBAgDtMjMRIRElIREhRAIg/iQBmP5oBVX6q0QEzQAAAAEAlgFyBl4FyAAIAAABIREJAREhETMGXvuq/o4BcgPClAKa/tgBcgFy/tgCmgAAAAEAlgFyBl4FyAAIAAAJAREhETMRIREGXv6O+6qUA8IC5P6OASgDLv1mASgAAQCWAAAGXgRWAAgAACEjESERCQERIQZelPw+/o4BcgRWApr+2AFyAXL+2AABAJYAAAZeBFYACAAACQERIREjESERBl7+jvw+lARWAuT+jgEo/WYDLgEoAAEAlgAABOwFyAAIAAApAREhCQEhESEE7PzS/tgBcgFy/tgCmgRWAXL+jvw+AAAAAAEAlgAABOwFyAAIAAABIREhNSERIQEE7P7Y/NICmv7YAXIEVvuqlAPCAXIAAQCWAAAE7AXIAAgAAAEhESEJASERIQTs/WYBKP6O/o4BKAMuBTT8Pv6OAXIEVgAAAQCWAAAE7AXIAAgAAAkCIREhNSERBOz+jv6OASj9ZgMuAXL+jgFyA8KU+6oAAAAAAAAeAW4AAQAAAAAAAAA2AG4AAQAAAAAAAQAHALUAAQAAAAAAAgAHAM0AAQAAAAAAAwAHAOUAAQAAAAAABAAHAP0AAQAAAAAABQAMAR8AAQAAAAAABgAHATwAAQAAAAAABwAdAYAAAQAAAAAACAAEAagAAQAAAAAACQANAckAAQAAAAAACgAiAh0AAQAAAAAACwAfAoAAAQAAAAAADAAXAtAAAQAAAAAADQAoAzoAAQAAAAAADgAfA6MAAwABBAkAAABsAAAAAwABBAkAAQAOAKUAAwABBAkAAgAOAL0AAwABBAkAAwAOANUAAwABBAkABAAOAO0AAwABBAkABQAYAQUAAwABBAkABgAOASwAAwABBAkABwA6AUQAAwABBAkACAAIAZ4AAwABBAkACQAaAa0AAwABBAkACgBEAdcAAwABBAkACwA+AkAAAwABBAkADAAuAqAAAwABBAkADQBQAugAAwABBAkADgA+A2MAVQBuAGkAYwBvAGQAZQAgAEYAbwBuAHQAcwAgAGYAbwByACAAQQBuAGMAaQBlAG4AdAAgAFMAYwByAGkAcAB0AHMAOwAgAEcAZQBvAHIAZwBlACAARABvAHUAcgBvAHMAOwAgADIAMAAxADYAAFVuaWNvZGUgRm9udHMgZm9yIEFuY2llbnQgU2NyaXB0czsgR2VvcmdlIERvdXJvczsgMjAxNgAAUwB5AG0AYgBvAGwAYQAAU3ltYm9sYQAAUgBlAGcAdQBsAGEAcgAAUmVndWxhcgAAUwB5AG0AYgBvAGwAYQAAU3ltYm9sYQAAUwB5AG0AYgBvAGwAYQAAU3ltYm9sYQAAVgBlAHIAcwBpAG8AbgAgADkALgAwADAAAFZlcnNpb24gOS4wMAAAUwB5AG0AYgBvAGwAYQAAU3ltYm9sYQAAUwB5AG0AYgBvAGwAYQAgAGkAcwAgAG4AbwB0ACAAYQAgAG0AZQByAGMAaABhAG4AZABpAHMAZQAuAABTeW1ib2xhIGlzIG5vdCBhIG1lcmNoYW5kaXNlLgAARgByAGUAZQAARnJlZQAARwBlAG8AcgBnAGUAIABEAG8AdQByAG8AcwAAR2VvcmdlIERvdXJvcwAAUwB5AG0AYgBvAGwAcwAgAGkAbgAgAFQAaABlACAAVQBuAGkAYwBvAGQAZQAgAFMAdABhAG4AZABhAHIAZAAuAC4ALgAAU3ltYm9scyBpbiBUaGUgVW5pY29kZSBTdGFuZGFyZC4uLgAAaAB0AHQAcAA6AC8ALwB1AHMAZQByAHMALgB0AGUAaQBsAGEAcgAuAGcAcgAvAH4AZwAxADkANQAxAGQALwAAaHR0cDovL3VzZXJzLnRlaWxhci5nci9+ZzE5NTFkLwAAbQBhAGkAbAB0AG8AOgBnADEAOQA1ADEAZABAAHQAZQBpAGwAYQByAC4AZwByAABtYWlsdG86ZzE5NTFkQHRlaWxhci5ncgAARgBvAG4AdABzACAAaQBuACAAdABoAGkAcwAgAHMAaQB0AGUAIABhAHIAZQAgAGYAcgBlAGUAIABmAG8AcgAgAGEAbgB5ACAAdQBzAGUALgAARm9udHMgaW4gdGhpcyBzaXRlIGFyZSBmcmVlIGZvciBhbnkgdXNlLgAAaAB0AHQAcAA6AC8ALwB1AHMAZQByAHMALgB0AGUAaQBsAGEAcgAuAGcAcgAvAH4AZwAxADkANQAxAGQALwAAaHR0cDovL3VzZXJzLnRlaWxhci5nci9+ZzE5NTFkLwAAAAAAAgAAAAAAAP5GABQAAAAAAAAAAAAAAAAAAAAAAAAAAAALAAAAAQACAQIBAwEEAQUBBgEHAQgBCQV1MkJBMAV1MkJBMQV1MkJBMgV1MkJBMwV1MkJBNAV1MkJBNQV1MkJBNgV1MkJBNwAAAAH//wACAAEAAAAMAAAAFgAAAAIAAQADAAoAAQAEAAAAAgAAAAAAAAABAAAAAN/WyzEAAAAA06B8VgAAAADgUWtp);
                }
            `);
                svg.selectAll(".link")
                    .style("fill", "none")
                    .style("stroke", this.getTabNum() === 1 ? "#333333" : "#000000")
                    .style("stroke-width", "4px");
                svg.style("font-family", "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif");
                svg.selectAll(".outline")
                    .style("fill", "#ffffff")
                    .style("fill-opacity", "1")
                    .style("stroke", "#000000")
                    .style("stroke-width", "2px");
                svg.selectAll(".leverDimLine")
                    .style("fill", "none")
                    .style("stroke-linecap", "round");
                svg.selectAll(".leverDimArrow")
                    .style("stroke", "none");
                svg.selectAll(".leverDimHalo")
                    .style("fill", "#ffffff")
                    .style("fill-opacity", "0.96");
                svg.selectAll(".leverDimLabel")
                    .style("font-family", "\"Segoe UI\", \"SegoeUI\", system-ui, -apple-system, sans-serif")
                    .style("font-size", "12.5px")
                    .style("font-weight", "400")
                    .style("paint-order", "stroke")
                    .style("stroke", "#ffffff")
                    .style("stroke-width", "3px");
                svg.selectAll(".leverWitnessLine")
                    .style("stroke", "#94a3b8")
                    .style("stroke-width", "1px")
                    .style("stroke-dasharray", "2,2");
                svg.selectAll(".leverInnerConnector")
                    .style("stroke-width", "1.8px")
                    .style("stroke-dasharray", "3,3");
                svg.selectAll(".velocityArrow")
                    .attr("style", "fill: black; font-size: 25px; font-family: Symbola !important; fill-opacity: 1;");
                svg.selectAll(".topVelocity")
                    .style("dominant-baseline", "middle")
                    .style("text-anchor", "start");
                svg.selectAll(".rightVelocity")
                    .style("alignment-baseline", "central")
                    .style("text-anchor", "start");
                svg.selectAll(".bottomVelocity")
                    .style("dominant-baseline", "central")
                    .style("text-anchor", "end");
                svg.selectAll(".leftVelocity")
                    .style("dominant-baseline", "middle")
                    .style("text-anchor", "end");
                svg.selectAll(".rightVelocityMath")
                    .style("alignment-baseline", "mathematical")
                    .style("text-anchor", "start");
                svg.selectAll(".bottomVelocityMath")
                    .style("dominant-baseline", "mathematical")
                    .style("text-anchor", "end");
                svg.selectAll(".dragline, .canvasGridBg")
                    .style("display", "none");
                svg.style("background-color", "white");
                svg.select("circle.dragDot")
                    .style("display", "none");
                svg.selectAll(".bondGraphElementText, .bondGraphText")
                    .style("fill", "#0f172a")
                    .style("fill-opacity", "1")
                    .style("font-size", "13px")
                    .style("font-family", "'Segoe UI', Arial, sans-serif !important")
                    .style("font-weight", "600");
                svg.selectAll(".bondGraphElementSubscript")
                    .style("fill", "#0f172a")
                    .style("fill-opacity", "1")
                    .style("font-size", "9.5px")
                    .style("baseline-shift", "sub");
                svg.selectAll(".bondGraphVariableText")
                    .style("fill", "#0f172a")
                    .style("fill-opacity", "1")
                    .style("font-size", "11px")
                    .style("font-family", "'Segoe UI', Arial, sans-serif !important")
                    .style("font-weight", "500");
                svg.selectAll(".bondGraphVariableSubscript")
                    .style("font-size", "8.5px")
                    .style("baseline-shift", "sub");
                oldSVG.select(".dragline").remove();
                if (graph.bonds.length == 0) {
                    oldSVG.select("#bondGroup").remove();
                }
                svg.selectAll(".edgeHover").remove();
                if (graph.elements.length > 0) {
                    const bbox = this.getUnscaledContentBBox(oldSVG);
                    if (bbox) {
                        svg.select("g").attr("transform", "translate(" + (-bbox.x + this.imageBuffer) + ", " + (-bbox.y + this.imageBuffer) + ") scale(1)");
                    }
                }
            }
            getTabNum() {
                return parseInt(window.tabNum);
            }
            saveFileNoPicker(fileName, blob) {
                const urlToBlob = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.setProperty('display', 'none');
                document.body.appendChild(a);
                a.href = urlToBlob;
                a.download = fileName;
                a.click();
                window.URL.revokeObjectURL(urlToBlob);
                a.remove();
            }
            hideMenu(menuId) {
                let el = document.getElementById(menuId);
                if (document.getElementById(menuId)) {
                    el = el.parentElement.parentElement;
                    if (el.getAttribute("hidden-menu") != "true") {
                        el.setAttribute("hidden-menu", "true");
                    }
                }
            }
            getSystemDiagramDisplay() {
                return this.getGraphByIndex("1");
            }
            convertImages(root) {
                var _a, _b;
                return __awaiter(this, void 0, void 0, function* () {
                    const images = typeof root === "string"
                        ? document.querySelectorAll(root)
                        : root.querySelectorAll("image.hoverImg");
                    for (let i = 0; i < images.length; i++) {
                        let image = images.item(i);
                        const href = image.getAttribute("href") || image.getAttribute("xlink:href") || ((_a = image.href) === null || _a === void 0 ? void 0 : _a.baseVal);
                        if (!href)
                            continue;
                        try {
                            const data = yield fetch(href).then(res => res.text());
                            const parser = new DOMParser();
                            const parsedSvg = parser.parseFromString(data, 'image/svg+xml').querySelector('svg');
                            if (!parsedSvg)
                                continue;
                            if (image.id)
                                parsedSvg.id = image.id;
                            const cls = image.getAttribute("class");
                            if (cls)
                                parsedSvg.setAttribute("class", cls);
                            parsedSvg.setAttribute("data-inline-icon", "true");
                            parsedSvg.setAttribute("height", image.getAttribute("height") || "50px");
                            parsedSvg.setAttribute("width", image.getAttribute("width") || "50px");
                            parsedSvg.setAttribute("x", image.getAttribute("x") || "-25px");
                            parsedSvg.setAttribute("y", image.getAttribute("y") || "-25px");
                            (_b = image.parentNode) === null || _b === void 0 ? void 0 : _b.replaceChild(parsedSvg, image);
                        }
                        catch (error) {
                            console.error("Failed to inline element SVG:", href, error);
                        }
                    }
                });
            }
            saveAsBlob(blob, pickerOptions, svgBlob, canvas) {
                var _a;
                return __awaiter(this, void 0, void 0, function* () {
                    if (window.showSaveFilePicker) {
                        try {
                            const fileHandle = yield window.showSaveFilePicker(pickerOptions);
                            if ((_a = pickerOptions === null || pickerOptions === void 0 ? void 0 : pickerOptions.suggestedName) === null || _a === void 0 ? void 0 : _a.endsWith(".bogl")) {
                                window.filePath = fileHandle;
                            }
                            const lowerName = (fileHandle.name || "").toLowerCase();
                            let outBlob = blob;
                            if ((lowerName.endsWith(".svg") || lowerName.endsWith(".svgz")) && svgBlob) {
                                outBlob = svgBlob;
                            }
                            else if ((lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) && canvas) {
                                outBlob = yield new Promise(resolve => canvas.toBlob(b => resolve(b !== null && b !== void 0 ? b : blob), "image/jpeg", 0.95));
                            }
                            const writableFileStream = yield fileHandle.createWritable();
                            yield writableFileStream.write(outBlob);
                            yield writableFileStream.close();
                        }
                        catch (err) {
                            if ((err === null || err === void 0 ? void 0 : err.name) === "AbortError")
                                return;
                            this.saveFileNoPicker(pickerOptions.suggestedName, blob);
                        }
                    }
                    else {
                        this.saveFileNoPicker(pickerOptions.suggestedName, blob);
                    }
                });
            }
            displayUnsimplifiedBondGraph(jsonString) {
                this.parseAndDisplayBondGraph(0, jsonString, window.unsimpBGSVG);
            }
            displaySimplifiedBondGraph(jsonString) {
                this.parseAndDisplayBondGraph(1, jsonString, window.simpBGSVG);
            }
            displayCausalBondGraphOption(jsonStrings, index) {
                this.parseAndDisplayBondGraph(2, jsonStrings[index], window.causalBGSVG);
            }
            loadSystemDiagram(jsonString) {
                var _a, _b, _c, _d, _e, _f, _g;
                let edges = [];
                let parsedJson = JSON.parse(jsonString);
                let elements = this.centerElements(parsedJson.elements, false);
                for (let edge of ((_a = parsedJson.edges) !== null && _a !== void 0 ? _a : [])) {
                    let off = (edge.leverOffset !== undefined && edge.leverOffset !== null) ? edge.leverOffset : null;
                    let bond = new GraphBond_4.GraphBond(elements.get(edge.source), elements.get(edge.target), (_b = edge.velocity) !== null && _b !== void 0 ? _b : 0, off, (_c = edge.leverArm) !== null && _c !== void 0 ? _c : "");
                    if (edge && typeof edge === "object") {
                        for (const k of Object.keys(edge)) {
                            if (k !== "source" && k !== "target" && k !== "velocity" && k !== "leverOffset" && k !== "leverArm" && !(k in bond)) {
                                bond[k] = edge[k];
                            }
                        }
                    }
                    edges.push(bond);
                }
                window.filePath = null;
                this.clearBondGraphs();
                window.systemDiagram = new SystemDiagramDisplay_2.SystemDiagramDisplay(window.systemDiagramSVG, new SystemDiagram_1.SystemDiagram([], []));
                DotNet.invokeMethodAsync("BoGLWeb", "URAddSelection", Array.from(elements.values()).map(e => JSON.stringify(e)).concat(edges.map(e => JSON.stringify(e))), ...window.systemDiagram.listToIDObjects([].concat(window.systemDiagram.selectedElements).concat(window.systemDiagram.selectedBonds)), false);
                let systemDiagram = new SystemDiagramDisplay_2.SystemDiagramDisplay(window.systemDiagramSVG, new SystemDiagram_1.SystemDiagram(Array.from(elements.values()), edges));
                systemDiagram.draggingElement = null;
                window.systemDiagram = systemDiagram;
                systemDiagram.updateGraph();
                this.zoomCenterGraph("1");
                let bounds = systemDiagram.svg.select("g").node().getBoundingClientRect();
                systemDiagram.initWidth = bounds.width;
                systemDiagram.initHeight = bounds.height;
                let loadedFrame = (_d = parsedJson.frame) !== null && _d !== void 0 ? _d : { xPositiveRight: true, yPositiveUp: true, rotPositiveCCW: true };
                currentReferenceFrame = {
                    xPositiveRight: ((_e = loadedFrame.xPositiveRight) !== null && _e !== void 0 ? _e : loadedFrame.XPositiveRight) !== false,
                    yPositiveUp: ((_f = loadedFrame.yPositiveUp) !== null && _f !== void 0 ? _f : loadedFrame.YPositiveUp) !== false,
                    rotPositiveCCW: ((_g = loadedFrame.rotPositiveCCW) !== null && _g !== void 0 ? _g : loadedFrame.RotPositiveCCW) !== false
                };
                DotNet.invokeMethodAsync("BoGLWeb", "SetReferenceFrameFromJS", currentReferenceFrame.xPositiveRight, currentReferenceFrame.yPositiveUp, currentReferenceFrame.rotPositiveCCW);
            }
            updateSelectedLeverBond(offsetPx, armText) {
                let sysDiag = window.systemDiagram;
                if (!sysDiag || sysDiag.selectedBonds.length !== 1)
                    return;
                sysDiag.applyLeverPortUpdate(sysDiag.selectedBonds[0], offsetPx, armText);
            }
            selectLeverBond(sourceId, targetId) {
                let sysDiag = window.systemDiagram;
                if (!sysDiag)
                    return;
                let bond = sysDiag.bonds.find(b => b.source.id === sourceId && b.target.id === targetId);
                if (!bond)
                    return;
                sysDiag.setSelection([], [bond]);
                sysDiag.updateGraph();
                sysDiag.updateMenus();
            }
            setReferenceFrame(xPositiveRight, yPositiveUp, rotPositiveCCW) {
                currentReferenceFrame = { xPositiveRight, yPositiveUp, rotPositiveCCW };
            }
            setSnapToGrid(enabled) {
                BaseGraphDisplay_3.BaseGraphDisplay.snapToGrid = enabled;
                for (const graph of [window.systemDiagram, window.unsimpBG, window.simpBG, window.causalBG]) {
                    if (graph) {
                        graph.updateGridTransform();
                    }
                }
            }
            getSystemDiagram() {
                return JSON.stringify({
                    elements: window.systemDiagram.elements,
                    bonds: window.systemDiagram.bonds,
                    frame: currentReferenceFrame
                });
            }
            zoomCenterGraph(index) {
                let graph = this.getGraphByIndex(index);
                let prevDisplay = graph.svgG.node().parentElement.parentElement.parentElement.style.display;
                graph.svgG.node().parentElement.parentElement.parentElement.style.display = "block";
                let svgDim = graph.svgG.node().getBBox();
                let windowDim = graph.svgG.node().parentElement.getBoundingClientRect();
                let scale = 1;
                if (svgDim.width / svgDim.height > windowDim.width / windowDim.height) {
                    scale = (0.8 * windowDim.width) / svgDim.width;
                }
                else {
                    scale = (0.8 * windowDim.height) / svgDim.height;
                }
                scale = Math.min(Math.max(scale, 0.60), 1.25);
                let xTrans = -svgDim.x * scale + (windowDim.width / 2) - (svgDim.width * scale / 2);
                let yTrans = -svgDim.y * scale + (windowDim.height / 2) - (svgDim.height * scale / 2);
                graph.changeScale(xTrans, yTrans, scale);
                graph.svgG.node().parentElement.parentElement.parentElement.style.display = prevDisplay;
            }
            saveAsFile(fileName, contentStreamReference, pickerOptions) {
                return __awaiter(this, void 0, void 0, function* () {
                    const arrayBuffer = yield contentStreamReference.arrayBuffer();
                    const blob = new Blob([arrayBuffer]);
                    pickerOptions = pickerOptions !== null && pickerOptions !== void 0 ? pickerOptions : {
                        suggestedName: fileName,
                        types: [
                            {
                                description: 'A BoGL File',
                                accept: {
                                    'text/plain': ['.bogl'],
                                },
                            },
                        ],
                    };
                    yield this.saveAsBlob(blob, pickerOptions, null);
                });
            }
            saveFile(fileName, contentStreamReference) {
                return __awaiter(this, void 0, void 0, function* () {
                    const arrayBuffer = yield contentStreamReference.arrayBuffer();
                    const blob = new Blob([arrayBuffer]);
                    const pickerOptions = {
                        suggestedName: fileName,
                        types: [
                            {
                                description: 'A BoGL File',
                                accept: {
                                    'text/plain': ['.bogl'],
                                },
                            },
                        ],
                    };
                    if (window.filePath != null && window.filePath.createWritable) {
                        const writableFileStream = yield window.filePath.createWritable();
                        yield writableFileStream.write(blob);
                        yield writableFileStream.close();
                    }
                    else if (window.showSaveFilePicker) {
                        try {
                            window.filePath = yield window.showSaveFilePicker(pickerOptions);
                            const writableFileStream = yield window.filePath.createWritable();
                            yield writableFileStream.write(blob);
                            yield writableFileStream.close();
                        }
                        catch (err) {
                            if ((err === null || err === void 0 ? void 0 : err.name) === "AbortError")
                                return;
                            this.saveFileNoPicker(pickerOptions.suggestedName, blob);
                        }
                    }
                    else {
                        this.saveFileNoPicker(fileName || "systemDiagram.bogl", blob);
                    }
                });
            }
            buildExportSvgString(tabIndex) {
                return __awaiter(this, void 0, void 0, function* () {
                    const idx = tabIndex !== null && tabIndex !== void 0 ? tabIndex : window.tabNum;
                    const prevTab = window.tabNum;
                    window.tabNum = idx;
                    let graph = this.getGraphByIndex(idx);
                    if (!graph || !graph.elements || graph.elements.length === 0) {
                        window.tabNum = prevTab;
                        return "";
                    }
                    let svg = graph.svg;
                    let copy = svg.node().cloneNode(true);
                    if (idx == "1") {
                        yield this.convertImages(copy);
                    }
                    this.applyInlineStyles(svg, d3.select(copy), graph);
                    let exported = "";
                    yield new Promise(resolve => {
                        this.svgToCanvas(svg, copy, graph, (svgStr) => {
                            exported = svgStr;
                            resolve();
                        });
                    });
                    window.tabNum = prevTab;
                    return exported;
                });
            }
            exportAsImage() {
                return __awaiter(this, void 0, void 0, function* () {
                    let graph = this.getGraphByIndex(window.tabNum);
                    if (!graph || !graph.elements || graph.elements.length === 0) {
                        return;
                    }
                    let svg = graph.svg;
                    let copy = svg.node().cloneNode(true);
                    if (this.getTabNum() == 1) {
                        yield this.convertImages(copy);
                    }
                    this.applyInlineStyles(svg, d3.select(copy), graph);
                    this.svgToCanvas(svg, copy, graph);
                });
            }
            generateURL() {
                return JSON.stringify({
                    elements: window.systemDiagram.elements.map(e => (Object.assign(Object.assign({}, e), { x: Math.round(e.x * 10) / 10, y: Math.round(e.y * 10) / 10 }))),
                    bonds: window.systemDiagram.bonds,
                    frame: currentReferenceFrame
                }, function (key, val) {
                    return (val !== null && val !== undefined && typeof val === "number" && val.toFixed)
                        ? Number(val.toFixed(3))
                        : val;
                });
            }
            runTutorial() {
                this.closeMenu("Help");
                window.introJs().setOptions({
                    showStepNumbers: false,
                    scrollToElement: false,
                    steps: [{
                            intro: '<p><b>Welcome To BoGL Web</b></p><p>' +
                                'This application is used to construct system diagrams and generate bond graphs from those diagrams</p>'
                        }, {
                            element: document.querySelector('.graphSVG'),
                            intro: '<p><b>The Canvas</b></p><p>The highlighted space is the Canvas where you can construct, move, and rearrange your system diagrams.</p>'
                        }, {
                            element: document.querySelector('#graphMenu'),
                            intro: '<p><b>The Element Palette</b></p><p>This is the element palette. After expanding the menus, you can select and drag elements onto the canvas to construct system diagrams</p>'
                        }, {
                            intro: '<p><b>Constructing a System Diagram</b></p><div style="display: flex; align-items: center"><p style="margin-right: 10px; margin-bottom: 0px; text-align: right">Select and drag an element to add it to the Canvas, and then select near its black border to start creating an edge. You can then select near a second element to finish making the edge. If you see a green circle, your edge is valid, if you see a red X when you try to make an edge, it means the edge you are trying to make is invalid (the two elements do not make sense to be connected). All elements should have a connection to another element except for the gravity element. </p><img src="images/tutorial/EdgeCreationGif-Edited.gif" width="60%"></div>',
                            tooltipClass: 'wideTooltip'
                        },
                        {
                            element: document.querySelector('#modifierMenu'),
                            intro: '<p><b>The Modifier Menu</b></p><p>Use this menu to add modifiers to the selected element. Some modifiers require multiple elements to be selected. You can do this by holding down the control key and clicking elements you want to select, or drag the cursor across the canvas with the left mouse button to create a selection region. All elements that are completely or partially inside the region will be selected.</p>',
                            position: 'left'
                        }, {
                            element: document.querySelector('#zoomMenu'),
                            intro: '<p><b>The Zoom Menu</b></p><p>This menu allows you to zoom in and out of the canvas. You can use the zoom slider, or your scroll wheel. You can also pan around the canvas by holding right click.' +
                                '<br><br><img src="images/tutorial/ZoomGif-Edited.gif" width="100%">' +
                                '</p>',
                            position: 'top'
                        }, {
                            element: document.querySelector('#generateButton'),
                            intro: '<p><b>The Generate Button</b></p><p>The generate button allows you to turn your system diagram into a bond graph. While the bond graph is generating you will see a loading bar which signifies that BoGL Web is processing your System Diagram. This can take a few seconds.</p>'
                        }, {
                            element: document.querySelector('.ant-tabs-nav-list'),
                            intro: '<p><b>The Tabs</b></p><p>These tabs change what stage of the bond graph generation is being displayed. You can look at the unsimplified bond graph, the simplified bond graph, or the causal bond graph</p>'
                        }, {
                            element: document.querySelector('.ant-menu-horizontal > :nth-child(2)'),
                            intro: '<p><b>The File Menu</b></p>' +
                                '<p>This is the file menu. Selecting it opens a menu which allows you to:' +
                                '<ul>' +
                                '<li>Create a new system diagram</li>' +
                                '<li>Open a previously saved .bogl file from your computer</li>' +
                                '<li>Save a .bogl file representing the System Diagram to your computer</li>' +
                                '<li>Generate a URL that that can be used to share your System Diagram</li>' +
                                '</ul></p>'
                        }, {
                            element: document.querySelector('.ant-menu-horizontal > :nth-child(3)'),
                            intro: '<p><b>The Edit Menu</b></p>' +
                                '<p>This is the edit menu. Selecting it open a menu which allows you to:' +
                                '<ul>' +
                                '<li>Copy, cut, and paste elements of the system diagram</li>' +
                                '<li>Undo and redo changes</li>' +
                                '<li>Delete elements from the System Diagram</li>' +
                                '</ul></p>'
                        }, {
                            element: document.querySelector('#iconButtons'),
                            intro: '<p><b>The Toolbar</b></p><p>You can perform similar features to the edit menu here. By selecting the icons you can save a System Diagram, cut, copy, paste, undo, redo, and delete an element or edge from the System Diagram.</p>'
                        }, {
                            element: document.querySelector('.ant-menu-horizontal > :nth-child(4)'),
                            intro: '<p><b>The Help Menu</b></p>' +
                                '<p>This is the help menu. Selecting it opens a menu which allows you to:' +
                                '<ul>' +
                                '<li>Confirm deleting many items at once. Selecting this option will allow you to select multiple items and then delete them all at once.</li>' +
                                '<li>Start this tutorial again</li>' +
                                '<li>Load example System Diagrams</li>' +
                                '<li>Report bugs that you find</li>' +
                                '<li>Learn about who created BoGL Web System</li>' +
                                '</ul></p>'
                        }]
                }).onbeforechange(function () {
                    window.dispatchEvent(new Event('resize'));
                }).start();
            }
            handleUndoRedo(undo) {
                return __awaiter(this, void 0, void 0, function* () {
                    DotNet.invokeMethodAsync("BoGLWeb", "UndoRedoHandler", parseInt(window.tabNum), undo);
                });
            }
            urDoAddSelection(newObjects, prevSelElIDs, prevSelectedEdges, highlight, isUndo) {
                let sysDiag = window.systemDiagram;
                let [elements, bonds] = this.parseElementAndEdgeStrings(newObjects);
                if (isUndo) {
                    let elIDs = elements.map(e => e.id);
                    let elBonds = bonds.map(b => { return new GraphBondID_1.GraphBondID(b.source.id, b.target.id); });
                    sysDiag.elements = sysDiag.elements.filter(e => !elIDs.includes(e.id));
                    sysDiag.bonds = sysDiag.bonds.filter(b => !this.checkBondIDs(elBonds, b));
                    let prevSelEdgeIDs = this.parseEdgeIDStrings(prevSelectedEdges);
                    if (highlight) {
                        sysDiag.setSelection(sysDiag.elements.filter(e => prevSelElIDs.includes(e.id)), sysDiag.bonds.filter(b => this.checkBondIDs(prevSelEdgeIDs, b)));
                    }
                    else {
                        sysDiag.setSelection([], []);
                    }
                }
                else {
                    sysDiag.elements = sysDiag.elements.concat(elements);
                    sysDiag.bonds = sysDiag.bonds.concat(bonds);
                    if (highlight) {
                        sysDiag.setSelection(elements, bonds);
                    }
                    else {
                        sysDiag.setSelection([], []);
                    }
                }
                sysDiag.updateGraph();
                sysDiag.updateMenus();
            }
            urDoDeleteSelection(deletedObjects, unselectedDeletedEdges, isUndo) {
                let sysDiag = window.systemDiagram;
                let [elements, bonds] = this.parseElementAndEdgeStrings(deletedObjects);
                let [_, unselectedBonds] = this.parseElementAndEdgeStrings(unselectedDeletedEdges);
                if (isUndo) {
                    sysDiag.elements = sysDiag.elements.concat(elements);
                    unselectedBonds = unselectedBonds.map(b => {
                        b.source = sysDiag.elements.find(e => e.id == b.source.id);
                        b.target = sysDiag.elements.find(e => e.id == b.target.id);
                        return b;
                    });
                    bonds = bonds.map(b => {
                        b.source = sysDiag.elements.find(e => e.id == b.source.id);
                        b.target = sysDiag.elements.find(e => e.id == b.target.id);
                        return b;
                    });
                    sysDiag.bonds = sysDiag.bonds.concat(bonds).concat(unselectedBonds);
                    sysDiag.setSelection(elements, bonds);
                }
                else {
                    let elIDs = elements.map(e => e.id);
                    let elBonds = bonds.concat(unselectedBonds).map(b => { return new GraphBondID_1.GraphBondID(b.source.id, b.target.id); });
                    sysDiag.elements = sysDiag.elements.filter(e => !elIDs.includes(e.id));
                    sysDiag.bonds = sysDiag.bonds.filter(b => !this.checkBondIDs(elBonds, b));
                    sysDiag.setSelection([], []);
                }
                sysDiag.updateGraph();
                sysDiag.updateMenus();
            }
            urDoChangeSelection(elIDsToAdd, edgesToAdd, elIDsToRemove, edgesToRemove, isUndo) {
                let diagram = this.getGraphByIndex(window.tabNum);
                let addToSelectionEdges = this.parseEdgeIDStrings(edgesToAdd);
                let removeFromSelectionEdges = this.parseEdgeIDStrings(edgesToRemove);
                let elAddSet = isUndo ? elIDsToRemove : elIDsToAdd;
                let elRemoveSet = isUndo ? elIDsToAdd : elIDsToRemove;
                let edgeAddSet = isUndo ? removeFromSelectionEdges : addToSelectionEdges;
                let edgeRemoveSet = isUndo ? addToSelectionEdges : removeFromSelectionEdges;
                diagram.selectedElements = diagram.selectedElements.concat(diagram.elements.filter(e => elAddSet.includes(e.id)));
                diagram.selectedBonds = diagram.selectedBonds.concat(diagram.bonds.filter(b => this.checkBondIDs(edgeAddSet, b)));
                diagram.selectedElements = diagram.selectedElements.filter(e => !elRemoveSet.includes(e.id));
                diagram.selectedBonds = diagram.selectedBonds.filter(b => !this.checkBondIDs(edgeRemoveSet, b));
                diagram.updateGraph();
                diagram.updateMenus();
            }
            urDoMoveSelection(elements, xOffset, yOffset, isUndo) {
                let diagram = this.getGraphByIndex(window.tabNum);
                diagram.elements.filter(e => elements.includes(e.id)).forEach(e => {
                    e.x = e.x + (isUndo ? -1 : 1) * xOffset;
                    e.y = e.y + (isUndo ? -1 : 1) * yOffset;
                });
                diagram.updateGraph();
            }
            urDoChangeSelectionVelocity(elIDs, edgeIDs, velID, prevVelVals, isUndo) {
                let sysDiag = window.systemDiagram;
                let bondIDs = this.parseEdgeIDStrings(edgeIDs);
                sysDiag.elements.filter(e => elIDs.includes(e.id)).forEach(e => e.velocity = isUndo ? prevVelVals[elIDs.findIndex(i => i == e.id)] : velID);
                sysDiag.bonds.filter(b => this.checkBondIDs(bondIDs, b)).forEach(b => b.velocity = isUndo ? prevVelVals[elIDs.length
                    + this.checkBondIDs(bondIDs, b).velID] : velID);
                sysDiag.updateGraph();
                sysDiag.updateVelocityMenu();
            }
            urDoChangeSelectionModifier(elIDs, modID, modVal, prevModVals, isUndo) {
                let sysDiag = window.systemDiagram;
                let backend = this;
                elIDs.forEach(function (id, i) {
                    let el = sysDiag.elements.find(e => e.id == id);
                    if (isUndo) {
                        backend.setModifierNoUR(el, modID, prevModVals[i]);
                    }
                    else {
                        backend.setModifierNoUR(el, modID, modVal);
                    }
                });
                sysDiag.updateGraph();
                sysDiag.updateModifierMenu();
            }
            cut() {
                this.getSystemDiagramDisplay().copySelection();
                this.getSystemDiagramDisplay().deleteSelection();
            }
            copy() {
                this.getSystemDiagramDisplay().copySelection();
            }
            paste() {
                this.getSystemDiagramDisplay().paste();
            }
            delete(needsConfirmation = true) {
                this.getSystemDiagramDisplay().deleteSelection(needsConfirmation);
            }
            hasExistingWork() {
                var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q;
                const hasElements = ((_c = (_b = (_a = window.systemDiagram) === null || _a === void 0 ? void 0 : _a.elements) === null || _b === void 0 ? void 0 : _b.length) !== null && _c !== void 0 ? _c : 0) > 0;
                const hasBonds = ((_f = (_e = (_d = window.systemDiagram) === null || _d === void 0 ? void 0 : _d.bonds) === null || _e === void 0 ? void 0 : _e.length) !== null && _f !== void 0 ? _f : 0) > 0;
                const hasBondGraphs = ((_j = (_h = (_g = window.unsimpBG) === null || _g === void 0 ? void 0 : _g.elements) === null || _h === void 0 ? void 0 : _h.length) !== null && _j !== void 0 ? _j : 0) > 0 ||
                    ((_m = (_l = (_k = window.simpBG) === null || _k === void 0 ? void 0 : _k.elements) === null || _l === void 0 ? void 0 : _l.length) !== null && _m !== void 0 ? _m : 0) > 0 ||
                    ((_q = (_p = (_o = window.causalBG) === null || _o === void 0 ? void 0 : _o.elements) === null || _p === void 0 ? void 0 : _p.length) !== null && _q !== void 0 ? _q : 0) > 0;
                return hasElements || hasBonds || hasBondGraphs;
            }
            clearBondGraphs() {
                var _a, _b, _c;
                (_a = window.unsimpBGSVG) === null || _a === void 0 ? void 0 : _a.selectAll("*").remove();
                (_b = window.simpBGSVG) === null || _b === void 0 ? void 0 : _b.selectAll("*").remove();
                (_c = window.causalBGSVG) === null || _c === void 0 ? void 0 : _c.selectAll("*").remove();
                window.unsimpBG = null;
                window.simpBG = null;
                window.causalBG = null;
                window.tabNum = "1";
            }
            clear() {
                window.filePath = null;
                const sysDiag = this.getSystemDiagramDisplay();
                if (sysDiag && (sysDiag.elements.length > 0 || sysDiag.bonds.length > 0)) {
                    sysDiag.selectAll();
                    sysDiag.deleteSelection(false);
                }
                this.clearBondGraphs();
            }
            setModifierNoUR(el, i, value) {
                var _a;
                if (value) {
                    if (((_a = ElementNamespace_2.ElementNamespace.getElementType(el.type)) === null || _a === void 0 ? void 0 : _a.allowedModifiers.includes(i)) && !el.modifiers.includes(i)) {
                        el.modifiers.push(i);
                    }
                }
                else {
                    if (el.modifiers.includes(i)) {
                        el.modifiers.splice(el.modifiers.indexOf(i), 1);
                    }
                }
            }
            setModifier(i, value) {
                let prevModVals = window.systemDiagram.selectedElements.map(e => e.modifiers.includes(i));
                for (const el of window.systemDiagram.selectedElements) {
                    this.setModifierNoUR(el, i, value);
                }
                window.systemDiagram.updateGraph();
                DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelectionModifier", window.systemDiagram.selectedElements.map(e => e.id), i, value, prevModVals);
                window.systemDiagram.updateModifierMenu();
            }
            setVelocity(velocity) {
                return __awaiter(this, void 0, void 0, function* () {
                    const changeable = window.systemDiagram.selectedElements.filter(e => { var _a; return (_a = ElementNamespace_2.ElementNamespace.getElementType(e.type)) === null || _a === void 0 ? void 0 : _a.velocityAllowed; });
                    if (changeable.length === 0) {
                        window.systemDiagram.updateVelocityMenu();
                        return;
                    }
                    const prevVelVals = changeable.map(e => e.velocity);
                    for (const e of changeable) {
                        e.velocity = velocity;
                    }
                    window.systemDiagram.updateGraph();
                    window.systemDiagram.updateVelocityMenu();
                    yield DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelectionVelocity", ...window.systemDiagram.listToIDObjects(changeable), velocity, prevVelVals);
                });
            }
            setZoom(i) {
                let graph = this.getGraphByIndex(window.tabNum);
                let windowDim = graph.svg.node().parentElement.getBoundingClientRect();
                let xOffset = (graph.prevScale * 100 - i) * (graph.svgX - graph.initXPos) / ((graph.prevScale + (i > graph.prevScale ? 0.01 : -0.01)) * 100);
                let yOffset = (graph.prevScale * 100 - i) * (graph.svgY - graph.initYPos) / ((graph.prevScale + (i > graph.prevScale ? 0.01 : -0.01)) * 100);
                if (graph.prevScale * 100 - i != 0) {
                    graph.changeScale(windowDim.width / 2 - (windowDim.width / 2 - graph.svgX) - xOffset, windowDim.height / 2 - (windowDim.height / 2 - graph.svgY) - yOffset, i / 100);
                }
            }
            setTab(key) {
                window.tabNum = key;
                DotNet.invokeMethodAsync("BoGLWeb", "SetScale", this.getGraphByIndex(key).prevScale);
            }
            getGraphByIndex(i) {
                if (i == "1") {
                    return window.systemDiagram;
                }
                else if (i == "2") {
                    return window.unsimpBG;
                }
                else if (i == "3") {
                    return window.simpBG;
                }
                else {
                    return window.causalBG;
                }
            }
            renderEquations(ids, eqStrings) {
                for (let i = 0; i < ids.length; i++) {
                    let parent = document.getElementById(ids[i]);
                    if (!parent)
                        continue;
                    let html = katex.renderToString(eqStrings[i], {
                        throwOnError: false
                    });
                    parent.innerHTML = html;
                }
            }
            textToClipboard(text) {
                navigator.clipboard.writeText(text);
            }
            closeMenu(menuName) {
                switch (menuName) {
                    case "File":
                        this.hideMenu("fileMenu");
                        break;
                    case "Edit":
                        this.hideMenu("editMenu");
                        break;
                    case "Help":
                        this.hideMenu("helpMenu");
                        this.hideMenu("exampleMenu");
                        this.hideMenu("mechTransMenu");
                        this.hideMenu("velDirMenu");
                        this.hideMenu("mechRotMenu");
                        this.hideMenu("leverMenu");
                        this.hideMenu("elecMenu");
                        this.hideMenu("hydraulicsMenu");
                }
            }
        }
        backendManager.BackendManager = BackendManager;
        function getBackendManager() {
            return new BackendManager();
        }
        backendManager.getBackendManager = getBackendManager;
    })(backendManager = exports.backendManager || (exports.backendManager = {}));
});
define("types/display/SubmenuID", ["require", "exports"], function (require, exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.SubmenuID = void 0;
    class SubmenuID {
        constructor(index, id) {
            this.index = index;
            this.id = id;
            this.hasClickAction = false;
        }
    }
    exports.SubmenuID = SubmenuID;
});
define("main", ["require", "exports", "types/elements/ElementNamespace", "types/display/SystemDiagramDisplay", "backendManager", "types/graphs/SystemDiagram", "types/display/SubmenuID"], function (require, exports, ElementNamespace_3, SystemDiagramDisplay_3, backendManager_2, SystemDiagram_2, SubmenuID_1) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var getBackendManager = backendManager_2.backendManager.getBackendManager;
    var topMenuButtons;
    let hasAssignedInputClick = false;
    var menuClickingDone = false;
    var menuIdMap = {
        0: "fileMenu",
        1: "editMenu",
        2: "helpMenu",
        3: "exampleMenu",
        4: "mechTransMenu",
        5: "velDirMenu",
        6: "mechRotMenu",
        7: "leverMenu",
        8: "elecMenu",
        9: "hydraulicsMenu"
    };
    var submenuMap = {
        2: [new SubmenuID_1.SubmenuID(3, 3)],
        3: [
            new SubmenuID_1.SubmenuID(1, 4),
            new SubmenuID_1.SubmenuID(2, 5),
            new SubmenuID_1.SubmenuID(3, 6),
            new SubmenuID_1.SubmenuID(4, 7),
            new SubmenuID_1.SubmenuID(5, 8),
            new SubmenuID_1.SubmenuID(6, 9)
        ]
    };
    function loadSystemDiagram(text) {
        return __awaiter(this, void 0, void 0, function* () {
            let systemDiagramText = yield DotNet.invokeMethodAsync("BoGLWeb", "openSystemDiagram", text);
            if (systemDiagramText != null) {
                const mgr = getBackendManager();
                if (mgr.hasExistingWork()) {
                    yield DotNet.invokeMethodAsync("BoGLWeb", "RequestClearBeforeLoadJson", systemDiagramText);
                }
                else {
                    mgr.clearBondGraphs();
                    yield DotNet.invokeMethodAsync("BoGLWeb", "ResetBondGraphStateFromJS");
                    mgr.loadSystemDiagram(systemDiagramText);
                }
            }
        });
    }
    function waitForMenuClickingDone(func) {
        if (menuClickingDone) {
            func();
        }
        else {
            setTimeout(() => waitForMenuClickingDone(func), 20);
        }
    }
    function findParentMenu(menuId) {
        for (let key of Object.keys(submenuMap)) {
            if (submenuMap[key].some(sub => sub.id == menuId)) {
                return parseInt(key);
            }
        }
        return null;
    }
    function findAllParentMenus(menuId) {
        let parent = findParentMenu(menuId);
        if (parent != null) {
            return [parent, ...findAllParentMenus(parent)];
        }
        return [];
    }
    function menuClickAction(menuTitle, k) {
        menuTitle.addEventListener("click", (e) => {
            e.stopPropagation();
            let parents = findAllParentMenus(k);
            waitForMenuClickingDone(() => {
                var _a;
                if (k == 0 && !hasAssignedInputClick) {
                    hasAssignedInputClick = true;
                    let input = document.getElementById("fileUpload");
                    input.onchange = () => __awaiter(this, void 0, void 0, function* () {
                        if (!input.files || input.files.length === 0)
                            return;
                        const file = input.files[0];
                        if (file.text) {
                            let text = yield file.text();
                            yield loadSystemDiagram(text);
                        }
                        else {
                            const reader = new FileReader();
                            reader.onload = (event) => __awaiter(this, void 0, void 0, function* () {
                                yield loadSystemDiagram(event.target.result);
                            });
                            reader.readAsText(file);
                        }
                        input.value = "";
                        window.filePath = null;
                    });
                }
                let el = document.getElementById(menuIdMap[k]);
                if (el) {
                    el = (_a = el.parentElement) === null || _a === void 0 ? void 0 : _a.parentElement;
                    el.setAttribute("hidden-menu", (el.getAttribute("hidden-menu") == "false").toString());
                    if (![0, 1, 2].includes(k)) {
                        let menuTitleBounds = menuTitle.getBoundingClientRect();
                        el.style.top = menuTitleBounds.top + "px";
                        el.style.left = (menuTitleBounds.left + menuTitleBounds.width + 4) + "px";
                    }
                    if (el.getAttribute("hidden-menu") == "false" && submenuMap.hasOwnProperty(k)) {
                        for (let sub of submenuMap[k]) {
                            if (!sub.hasClickAction) {
                                let el = document.getElementById(menuIdMap[k]).parentElement.children[sub.index];
                                menuClickAction(el, sub.id);
                                sub.hasClickAction = true;
                            }
                        }
                    }
                    for (let i = 0; i < Object.keys(menuIdMap).length; i++) {
                        el = document.getElementById(menuIdMap[i]);
                        if (i == k || parents.includes(i) || !el)
                            continue;
                        el = el.parentElement.parentElement;
                        el.setAttribute("hidden-menu", "true");
                    }
                }
            });
        });
    }
    function clickSubmenus(menuId) {
        var _a, _b, _c;
        const cond = (_b = (_a = document.getElementById(menuIdMap[menuId])) === null || _a === void 0 ? void 0 : _a.parentElement) === null || _b === void 0 ? void 0 : _b.parentElement;
        if (cond) {
            for (let submenu of ((_c = submenuMap[menuId]) !== null && _c !== void 0 ? _c : [])) {
                let submenuEl = document.getElementById(menuIdMap[menuId]).parentElement.children[submenu.index];
                submenuEl.click();
                clickSubmenus(submenu.id);
            }
        }
        else if (submenuMap.hasOwnProperty(menuId)) {
            setTimeout(() => clickSubmenus(menuId), 20);
        }
        if (menuId == 9) {
            menuClickingDone = true;
        }
    }
    function populateElementMenu() {
        try {
            ElementNamespace_3.ElementNamespace.categories.forEach((c, i) => {
                const container = document.getElementById(c.folderName);
                if (!container) {
                    console.warn(`Category container not found in DOM: ${c.folderName}`);
                    return;
                }
                container.innerHTML = "";
                ElementNamespace_3.ElementNamespace.elementTypes.filter(e => e.category === i).forEach(e => {
                    const group = document.createElement('div');
                    group.classList.add("groupDiv");
                    group.addEventListener("mousedown", function () {
                        document.body.style.cursor = "grabbing";
                        window.systemDiagram.draggingElement = e.id;
                    });
                    var box = document.createElement('div');
                    box.classList.add("box");
                    group.appendChild(box);
                    var image = document.createElement('img');
                    image.src = "images/elements/" + e.image + ".svg";
                    image.draggable = false;
                    image.classList.add("elemImage");
                    image.title = e.name;
                    image.onerror = () => {
                        box.innerHTML = `<span class="elemFallback">${e.name}</span>`;
                    };
                    box.appendChild(image);
                    container.appendChild(group);
                });
            });
        }
        catch (err) {
            console.error("Failed to populate element menu:", err);
        }
    }
    function loadPage() {
        return __awaiter(this, void 0, void 0, function* () {
            delete window.jQuery;
            window.tabNum = "1";
            let sliderHolder = document.querySelector("#zoomMenu .ant-slider-handle");
            let sliderImg = document.createElement("img");
            sliderImg.src = "images/sliderIcon.svg";
            sliderImg.id = "sliderImg";
            sliderImg.draggable = false;
            sliderHolder.appendChild(sliderImg);
            window.backendManager = backendManager_2.backendManager;
            window.systemDiagramSVG = d3.select("#systemDiagram").append("svg");
            window.systemDiagramSVG.classed("graphSVG", true);
            const urlParams = new URLSearchParams(window.location.search);
            const myParam = urlParams.get('q');
            if (myParam !== null) {
                let sysDiagramString = yield DotNet.invokeMethodAsync("BoGLWeb", "uncompressUrl", myParam);
                getBackendManager().loadSystemDiagram(sysDiagramString);
            }
            else {
                window.systemDiagram = new SystemDiagramDisplay_3.SystemDiagramDisplay(window.systemDiagramSVG, new SystemDiagram_2.SystemDiagram([], []));
                window.systemDiagram.updateGraph();
                backendManager_2.backendManager.getBackendManager().zoomCenterGraph("1");
                window.systemDiagram.changeScale(window.systemDiagram.svgX, window.systemDiagram.svgY, 1);
            }
            document.addEventListener("mouseup", function () {
                document.body.style.cursor = "auto";
                window.systemDiagram.draggingElement = null;
                if (window.systemDiagram.draggingLeverBond) {
                    window.systemDiagram.draggingLeverBond = null;
                    window.systemDiagram.justClickedEdge = false;
                    window.systemDiagram.updateMenus();
                }
            });
            populateElementMenu();
            window.unsimpBGSVG = d3.select("#unsimpBG").append("svg");
            window.unsimpBGSVG.classed("graphSVG", true);
            window.simpBGSVG = d3.select("#simpBG").append("svg");
            window.simpBGSVG.classed("graphSVG", true);
            window.causalBGSVG = d3.select("#causalBG").append("svg");
            window.causalBGSVG.classed("graphSVG", true);
            function isEditableElement(el) {
                if (!(el instanceof HTMLElement)) {
                    return false;
                }
                const tag = el.tagName;
                return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
            }
            d3.select(window).on("keydown", function () {
                var _a, _b;
                if (isEditableElement(document.activeElement) || isEditableElement((_b = (_a = d3.event) === null || _a === void 0 ? void 0 : _a.target) !== null && _b !== void 0 ? _b : null)) {
                    return;
                }
                let graph = backendManager_2.backendManager.getBackendManager().getGraphByIndex(window.tabNum);
                graph.svgKeyDown.call(graph);
            })
                .on("keyup", function () {
                let graph = backendManager_2.backendManager.getBackendManager().getGraphByIndex(window.tabNum);
                graph.svgKeyUp.call(graph);
            });
            topMenuButtons = document.getElementsByClassName('topMenu');
            for (let i = 0; i < 3; i++) {
                topMenuButtons.item(i).click();
                clickSubmenus(i);
                menuClickAction(topMenuButtons.item(i), i);
            }
            document.getElementsByClassName("page").item(0).addEventListener("click", () => {
                for (let i = 0; i < Object.keys(menuIdMap).length; i++) {
                    let el = document.getElementById(menuIdMap[i]);
                    if (el) {
                        el.parentElement.parentElement.setAttribute("hidden-menu", "true");
                    }
                }
            });
            window.onbeforeunload = function (e) {
                return "Are you sure you want to exit BoGL Web? Your current progress will be lost unless you download it or make a URL from it.";
            };
            const ele = document.getElementById('graphMenu');
            let x = 0;
            let w = 0;
            const mouseDownHandler = function (e) {
                x = e.clientX;
                const styles = window.getComputedStyle(ele);
                w = parseInt(styles.width, 10);
                document.addEventListener('mousemove', mouseMoveHandler);
                document.addEventListener('mouseup', mouseUpHandler);
            };
            const mouseMoveHandler = function (e) {
                const dx = e.clientX - x;
                ele.style.flex = "0 0 " + Math.max(Math.min(w + dx, 700), 225) + "px";
            };
            const mouseUpHandler = function () {
                document.removeEventListener('mousemove', mouseMoveHandler);
                document.removeEventListener('mouseup', mouseUpHandler);
            };
            const resizers = ele.querySelectorAll('.resizer');
            [].forEach.call(resizers, function (resizer) {
                resizer.addEventListener('mousedown', mouseDownHandler);
            });
            let examples = [
                "basic-two-mass-system", "basic-two-mass-system1", "basic-two-mass-system2",
                "masses_on_a_spring", "moving_masses", "spring_&_damper",
                "se_opposing_force_mass", "sf_opposing_velocity_spring", "gravity_upward_mass_se",
                "moving_masses_opposing", "quarter_car_opposing_road", "half_car_opposing_road",
                "rack_pinion", "motor-gear-pair",
                "lever_seesaw_opposite_arms", "lever_numeric_advantage", "lever_three_arms_inertia",
                "lrc_circuit",
                "hyd_pump_relief_motor", "hyd_pipe_tank_system", "hyd_piston_cylinder_mass",
                "hyd_motor_pos_disp_pump", "hyd_jack_lift"
            ];
            for (let i in examples) {
                fetch("examples/" + examples[i] + ".bogl");
            }
            document.querySelectorAll('.ant-checkbox-wrapper').forEach(e => e.addEventListener("mouseenter", () => e.children[0].children[0].focus()));
            if (innerHeight < 635) {
                document.querySelector("#zoomMenu > div > div > div").click();
            }
        });
    }
    function pollDOM() {
        const hasMenus = document.getElementById('graphMenu') && document.getElementsByClassName('topMenu').length > 0;
        const hasCategoryContainers = ElementNamespace_3.ElementNamespace.categories.every(c => document.getElementById(c.folderName) !== null);
        if (hasMenus && hasCategoryContainers) {
            loadPage();
        }
        else {
            setTimeout(pollDOM, 20);
        }
    }
    pollDOM();
    const min_width = 800;
    const min_height = 800;
    const modal = document.getElementById("resolution-warning-modal");
    const closeBtn = document.querySelector(".resolution-modal-close");
    function checkWindowSize() {
        const isTooSmall = window.innerWidth < min_width || window.innerHeight < min_height;
        if (isTooSmall) {
            modal.classList.remove("hidden");
        }
        else {
            modal.classList.add("hidden");
        }
    }
    closeBtn.addEventListener("click", () => {
        modal.classList.add("hidden");
    });
    window.addEventListener("resize", checkWindowSize);
    checkWindowSize();
});
//# sourceMappingURL=build.js.map