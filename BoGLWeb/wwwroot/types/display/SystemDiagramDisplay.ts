import { ZoomEvent } from "../../type_libraries/d3";
import { BGBondSelection, GraphElementSelection, SVGSelection } from "../../type_libraries/d3-selection";
import { GraphBond } from "../bonds/GraphBond";
import { ElementNamespace } from "../elements/ElementNamespace";
import { SystemDiagramElement } from "../elements/SystemDiagramElement";
import { SystemDiagram } from "../graphs/SystemDiagram";
import { BaseGraphDisplay } from "./BaseGraphDisplay";
import { MultiElementType } from "../elements/MultiElementType";
import { GraphElement } from "../elements/GraphElement";
import { backendManager } from "../../backendManager";

// describes the specialized functionality needed for a system diagram
export class SystemDiagramDisplay extends BaseGraphDisplay {
    // velocity constants
    velocityOffsets = [[-15, -37], [-5, -37], [30, -5], [30, 7], [18, 40], [3, 40], [-30, 10], [-30, 0]];
    velocityMap = {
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

    // edge and edge creation variables
    edgeCircle: SVGSelection;
    rejectX: SVGSelection;
    edgeOrigin: SystemDiagramElement = null;
    justClickedEdge: boolean = false;

    // element and edge variables
    selectedElements: SystemDiagramElement[] = [];
    copiedElements: SystemDiagramElement[] = [];
    copiedEdges: GraphBond[] = [];
    draggingLeverBond: GraphBond | null = null;
    pendingLeverOffset: number | null = null;

    static readonly LEVER_TYPE = 12;
    static readonly PULLEY_TYPE = 29;
    static readonly LEVER_MAX_OFFSET = 70;
    static readonly PULLEY_MAX_OFFSET = 44;
    static readonly LEVER_PIVOT_SNAP = 8;
    static readonly ROTATIONAL_TYPES = new Set([7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 29]);

    ctrlPressed: boolean = false;
    elements: SystemDiagramElement[];

    constructor(svg: SVGSelection, systemDiagram: SystemDiagram) {
        super(svg, systemDiagram);

        // increments the highest element ID on element creation to prevent duplicate IDs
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

    // returns a combined list of selected elements and bonds
    getSelection() {
        return ([] as (SystemDiagramElement | GraphBond)[]).concat(this.selectedElements).concat(this.selectedBonds);
    }

    // moves a green circle or red X around the perimeter of the element (or along the Lever/Pulley bar)
    moveIndicator(e: SystemDiagramElement) {
        if (this.draggingLeverBond) {
            return;
        }
        d3.event.stopPropagation();
        let coordinates = d3.mouse(<Event>d3.event.currentTarget);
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
        // handles quads 1, 2, 3, and 4
        if ((theta >= 0 && theta < fourth) || (theta >= 7 * fourth && theta < 8 * fourth)) {
            coords = [s, -s * Math.tan(theta)]
        } else if (theta >= fourth && theta < 3 * fourth) {
            coords = [s * 1 / Math.tan(theta), -s]
        } else if (theta >= 3 * fourth && theta < 5 * fourth) {
            coords = [-s, s * Math.tan(theta)]
        } else {
            coords = [-s * 1 / Math.tan(theta), s]
        }
        this.edgeCircle.attr("cx", e.x + coords[0]).attr("cy", e.y + coords[1]);
        this.rejectX.attr("transform", "translate(" + (e.x + coords[0]) + "," + (e.y + coords[1]) + ") rotate(45)")
    }

    // draws an edge that extends from a source node to the current mouse position
    setFollowingEdge(sourceNode: SystemDiagramElement) {
        this.edgeOrigin = sourceNode;
        if (sourceNode == null) {
            // hide edge if there is no source
            this.dragBond.classed("hidden", true);
            this.pendingLeverOffset = null;
        } else {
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

    // sets the visibility of the edge marker
    setEdgeMarkerVisible(e: SystemDiagramElement) {
        if (!this.edgeOrigin || ElementNamespace.isCompatible(this.edgeOrigin, e, this)) {
            this.edgeCircle.style("display", "block");
            this.rejectX.style("display", "none");
        } else {
            this.rejectX.style("display", "block");
            this.edgeCircle.style("display", "none");
        }
    }

    // renders the system diagram elements
    renderElements(newElements: GraphElementSelection) {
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

        // creates the invisible outer boundary that shows the edge indicator when hovered over
        let edgeHover = group.append("rect");
        edgeHover
            .attr("width", (d: SystemDiagramElement) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "180px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "128px" : "80px"))
            .attr("height", (d: SystemDiagramElement) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "64px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "76px" : "80px"))
            .attr("x", (d: SystemDiagramElement) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "-90px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "-64px" : "-40px"))
            .attr("y", (d: SystemDiagramElement) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "-32px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "-38px" : "-40px"))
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

        // creates the outline of the element
        let box = hoverBox.append("rect");
        box.classed("outline", true)
            .attr("width", (d: SystemDiagramElement) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "160px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "108px" : "60px"))
            .attr("height", (d: SystemDiagramElement) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "44px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "62px" : "60px"))
            .attr("x", (d: SystemDiagramElement) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "-80px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "-54px" : "-30px"))
            .attr("y", (d: SystemDiagramElement) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "-22px" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "-31px" : "-30px"));

        // adds the image representing non-lever/non-pulley elements
        let image = hoverBox.filter((d: SystemDiagramElement) => !this.isLever(d)).append("image");
        image.attr("href", function (d) { return "/images/elements/" + (ElementNamespace.getElementType((<SystemDiagramElement>d).type)?.image ?? "unknown") + ".svg"; })
            .classed("hoverImg", true)
            .attr("x", "-25px")
            .attr("y", "-25px")
            .attr("preserveAspectRatio", "xMidYMid meet")
            .attr("height", "50px")
            .attr("width", "50px");

        // adds wide multi-port visual Lever beam + fulcrum triangle for Lever elements
        let leverG = hoverBox.filter((d: SystemDiagramElement) => d.type === SystemDiagramDisplay.LEVER_TYPE).append("g")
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

        // adds multi-port visual Grounded Pulley sheave wheel + axle fulcrum
        let pulleyG = hoverBox.filter((d: SystemDiagramElement) => d.type === SystemDiagramDisplay.PULLEY_TYPE).append("g")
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

        // adds an asterisk that is visible when the element has a modifier applied
        let asterisk = newElements.append("text");
        asterisk
            .text("*")
            .attr("x", (d: SystemDiagramElement) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "66" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "40" : "16"))
            .attr("y", (d: SystemDiagramElement) => d.type === SystemDiagramDisplay.LEVER_TYPE ? "-8" : (d.type === SystemDiagramDisplay.PULLEY_TYPE ? "-15" : "-13"))
            .style("font-size", "30px")
            .style("display", e => {
                return (e as SystemDiagramElement).modifiers.length > 0 ? "block" : "none";
            });

        // adds velocity markers to elements (on this element's own <g>, never across all elements in group)
        group.each(function (d: SystemDiagramElement) {
            if (d.velocity != 0) {
                let text = d3.select(this).append("text");
                text.text((d: SystemDiagramElement) => graph.velocityMap[d.velocity])
                    .each(function (d: SystemDiagramElement) {
                        if (d.velocity != 0) {
                            let velocityClass = "";
                            if (d.velocity == 1 || d.velocity == 2) {
                                velocityClass = "topVelocity";
                            } else if (d.velocity == 3 || d.velocity == 4) {
                                velocityClass = "rightVelocity";
                            } else if (d.velocity == 5 || d.velocity == 6) {
                                velocityClass = "bottomVelocity";
                            } else {
                                velocityClass = "leftVelocity";
                            }
                            this.classList.add("velocityArrow");
                            this.classList.add(velocityClass);
                            this.classList.add("velocity_" + d.velocity + "_element");
                        }
                    })
                    .attr("x", (d: SystemDiagramElement) => {
                        if (d.velocity == 0) return 0;
                        let baseX = graph.velocityOffsets[d.velocity - 1][0];
                        if (d.type === SystemDiagramDisplay.LEVER_TYPE) {
                            if (d.velocity === 3 || d.velocity === 4) return 86;
                            if (d.velocity === 7 || d.velocity === 8) return -86;
                        } else if (d.type === SystemDiagramDisplay.PULLEY_TYPE) {
                            if (d.velocity === 3 || d.velocity === 4) return 60;
                            if (d.velocity === 7 || d.velocity === 8) return -60;
                        }
                        return baseX;
                    })
                    .attr("y", (d: SystemDiagramElement) => {
                        if (d.velocity == 0) return 0;
                        let baseY = graph.velocityOffsets[d.velocity - 1][1];
                        if (d.type === SystemDiagramDisplay.LEVER_TYPE && (d.velocity === 5 || d.velocity === 6)) {
                            return 34;
                        } else if (d.type === SystemDiagramDisplay.PULLEY_TYPE) {
                            if (d.velocity === 1 || d.velocity === 2) return -40;
                            if (d.velocity === 5 || d.velocity === 6) return 42;
                        }
                        return baseY;
                    });
            }
        });

        // initializes mouse events for inner element hitboxes (images & lever beam interior)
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

        // initializes mouse events for outline box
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

    // returns true if a graph element is a multi-port rotary beam/pulley (Lever = 12 or Grounded Pulley = 29)
    isLever(el: GraphElement | null | undefined): boolean {
        if (el == null) return false;
        let t = (el as SystemDiagramElement).type;
        return t === SystemDiagramDisplay.LEVER_TYPE || t === SystemDiagramDisplay.PULLEY_TYPE;
    }

    // max horizontal port offset in px for Lever (70) or Grounded Pulley (44)
    getMaxPortOffset(el: GraphElement | null | undefined): number {
        return (el as SystemDiagramElement | null | undefined)?.type === SystemDiagramDisplay.PULLEY_TYPE
            ? SystemDiagramDisplay.PULLEY_MAX_OFFSET
            : SystemDiagramDisplay.LEVER_MAX_OFFSET;
    }

    // computes clamped x-offset along a Lever bar or Pulley rim for a bond
    getLeverOffsetForBond(bond: GraphBond, leverEl: GraphElement): number {
        let maxOff = this.getMaxPortOffset(leverEl);
        if (bond.leverOffset !== null && bond.leverOffset !== undefined && !isNaN(bond.leverOffset)) {
            return Math.max(-maxOff, Math.min(maxOff, bond.leverOffset));
        }
        let other = bond.source.id === leverEl.id ? bond.target : bond.source;
        if (SystemDiagramDisplay.ROTATIONAL_TYPES.has((other as SystemDiagramElement).type)) {
            return 0;
        }
        return Math.max(-maxOff, Math.min(maxOff, other.x - leverEl.x));
    }

    // overrides BaseGraphDisplay so bonds attached to a Lever connect directly to their visual port on the beam
    getBondEndpoints(d: GraphBond): [number, number, number, number] {
        let sx = this.isLever(d.source) ? d.source.x + this.getLeverOffsetForBond(d, d.source) : d.source.x;
        let sy = d.source.y;
        let tx = this.isLever(d.target) ? d.target.x + this.getLeverOffsetForBond(d, d.target) : d.target.x;
        let ty = d.target.y;

        if (!this.isLever(d.source)) {
            let off = this.getEdgePosition(d.source, { x: tx, y: ty } as GraphElement);
            sx = d.source.x + off[0];
            sy = d.source.y + off[1];
        }
        if (!this.isLever(d.target)) {
            let off = this.getEdgePosition(d.target, { x: sx, y: sy } as GraphElement);
            tx = d.target.x + off[0];
            ty = d.target.y + off[1];
        }
        return [sx, sy, tx, ty];
    }

    // computes exact ray-AABB intersection from a Lever port toward its attached element against the Lever box
    getLeverBoxExitPoint(leverEl: GraphElement, portX: number, portY: number, otherX: number, otherY: number): [number, number] | null {
        let dx = otherX - portX;
        let dy = otherY - portY;
        if (dx === 0 && dy === 0) return null;
        let minX = leverEl.x - 80;
        let maxX = leverEl.x + 80;
        let minY = leverEl.y - 22;
        let maxY = leverEl.y + 22;
        let bestT = Infinity;
        if (dx > 0) bestT = Math.min(bestT, (maxX - portX) / dx);
        else if (dx < 0) bestT = Math.min(bestT, (minX - portX) / dx);
        if (dy > 0) bestT = Math.min(bestT, (maxY - portY) / dy);
        else if (dy < 0) bestT = Math.min(bestT, (minY - portY) / dy);
        if (!isFinite(bestT) || bestT <= 0) return null;
        bestT = Math.min(1, bestT);
        return [portX + bestT * dx, portY + bestT * dy];
    }

    // formats a Lever/Pulley arm label as base + optional subscript without sign prefix
    appendFormattedArmLabel(textEl: SVGSelection, rawArm: string) {
        let unsigned = rawArm.replace(/^[+-]/, "").trim();
        let match = /^([A-Za-z\u0370-\u03FF]+)_?([A-Za-z0-9]+)$/.exec(unsigned);
        if (match) {
            textEl.text(match[1]);
            textEl.append("tspan")
                .attr("baseline-shift", "sub")
                .style("font-size", "9.5px")
                .text(match[2]);
        } else {
            textEl.text(unsigned);
        }
    }

    // completes extra path rendering for system diagram paths
    pathExtraRendering(paths: BGBondSelection, pathGroup: BGBondSelection) {
        let graph = this;

        paths.classed("hoverablePath", true);

        // removes dynamic edge overlays because they are recreated cleanly on update
        this.svgG.selectAll("g:not(.boglElem) > g > .velocityArrow").remove();
        this.svgG.selectAll("g:not(.boglElem) > g > .leverBadgeGroup").remove();
        this.svgG.selectAll("#leverOverlayGroup").remove();
        let leverOverlayG = this.svgG.append("g").attr("id", "leverOverlayGroup");

            interface LeverBondItem {
                bond: GraphBond;
                off: number;
                px: number;
                py: number;
                otherX: number;
                otherY: number;
                armStr: string;
                isSelected: boolean;
                isZero: boolean;
            }
            let leverGroups = new Map<number, { leverEl: SystemDiagramElement; items: LeverBondItem[] }>();

            paths.each((e) => {
                if (graph.isLever(e.source) || graph.isLever(e.target)) {
                    let leverEl = (graph.isLever(e.source) ? e.source : e.target) as SystemDiagramElement;
                    let otherEl = graph.isLever(e.source) ? e.target : e.source;
                    let off = graph.getLeverOffsetForBond(e, leverEl);
                    let px = leverEl.x + off;
                    let py = leverEl.y;
                    let armStr = (e.leverArm ?? "").trim();
                    let isSelected = graph.selectedBonds.includes(e);
                    let isZero = armStr === "0" || (armStr === "" && Math.abs(off) <= SystemDiagramDisplay.LEVER_PIVOT_SNAP);
                    if (!leverGroups.has(leverEl.id)) {
                        leverGroups.set(leverEl.id, { leverEl, items: [] });
                    }
                    leverGroups.get(leverEl.id)!.items.push({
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

                let drawDimBracket = (
                    x1: number,
                    x2: number,
                    beamY: number,
                    dimY: number,
                    item: LeverBondItem,
                    drawPivotWitness: boolean
                ) => {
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

                let drawZeroPivotLabel = (leverEl: SystemDiagramElement, item: LeverBondItem) => {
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
                        // 1. Dotted internal connectors from each port dot to the Lever box exit point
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

                        // 2. Monochrome tiered dimension brackets above the beam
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
                    } else {
                        // Pulley: clean horizontal radial arrow(s) inside the wheel when <= 1 per side, or tiered above if 2+ on a side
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
                        } else {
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

                    // Pivot ("0") attachment label below fulcrum
                    for (const item of items) {
                        if (item.armStr === "0") {
                            drawZeroPivotLabel(leverEl, item);
                        }
                    }

                    // 3. Monochrome draggable port dots on top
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

            // updates the modifier menu
            updateModifierMenu() {
                if (this.selectedElements.length > 0) {
                    // if some elements are selected, update the modifier menu to match their modifiers
                    let allAllowedModifiers = [];
                    let selectedModifiers = [0, 0, 0, 0, 0, 0, 0];
                    // count the number of times a modifier is applied to determine whether the checkbox is unchecked, partially
                    // checked, or fully checked. Also record which modifiers are allowed for the selected elements
                    for (const e of this.selectedElements) {
                        const elemType = ElementNamespace.getElementType(e.type);
                        if (elemType) {
                            allAllowedModifiers = allAllowedModifiers.concat(elemType.allowedModifiers);
                        }
                        e.modifiers.forEach(m => selectedModifiers[m]++);
                    }
                    // if a modifier count matches the number of elements in the selection, check it fully;
                    // if it is lower than that but not 0, check partially, otherwise leave unchecked
                    selectedModifiers = selectedModifiers.map(m => {
                        if (m == this.selectedElements.length) {
                            return 2;
                        } else if (m > 0) {
                            return 1;
                        }
                        return 0;
                    });
                    DotNet.invokeMethodAsync("BoGLWeb", "SetCheckboxes", selectedModifiers);
                    DotNet.invokeMethodAsync("BoGLWeb", "SetDisabled", [...new Set(allAllowedModifiers)]);
                } else {
                    // if no elements are selected, clear checkboxes and disable them all
                    DotNet.invokeMethodAsync("BoGLWeb", "ClearCheckboxes");
                    DotNet.invokeMethodAsync("BoGLWeb", "SetDisabled", []);
                }
                this.updateLeverArmPanel();
            }

            // syncs the Modifiers panel Lever Arm section with current Lever / Lever-bond selection
            updateLeverArmPanel() {
                let singleBond = (this.selectedBonds.length === 1 && this.selectedElements.length === 0) ? this.selectedBonds[0] : null;
                let singleLever = (this.selectedElements.length === 1 && this.selectedBonds.length === 0 && this.isLever(this.selectedElements[0]))
                    ? this.selectedElements[0] : null;

                let leverEl: SystemDiagramElement | null = null;
                if (singleBond && (this.isLever(singleBond.source) || this.isLever(singleBond.target))) {
                    leverEl = (this.isLever(singleBond.source) ? singleBond.source : singleBond.target) as SystemDiagramElement;
                } else if (singleLever) {
                    leverEl = singleLever;
                }

                if (!leverEl) {
                    DotNet.invokeMethodAsync("BoGLWeb", "SetLeverArmState", JSON.stringify({ visible: false }));
                    return;
                }

                let attached = this.bonds.filter(b => b.source.id === leverEl!.id || b.target.id === leverEl!.id);
                let allArms = attached.map(b => {
                    let other = (b.source.id === leverEl!.id ? b.target : b.source) as SystemDiagramElement;
                    let otherName = ElementNamespace.getElementType(other.type)?.name ?? ("Elem " + other.id);
                    return {
                        sourceId: b.source.id,
                        targetId: b.target.id,
                        label: otherName + " #" + other.id,
                        offsetPx: Math.round(this.getLeverOffsetForBond(b, leverEl!)),
                        armText: b.leverArm ?? ""
                    };
                });

                if (singleBond) {
                    let other = (singleBond.source.id === leverEl.id ? singleBond.target : singleBond.source) as SystemDiagramElement;
                    let otherName = ElementNamespace.getElementType(other.type)?.name ?? ("Elem " + other.id);
                    let off = Math.round(this.getLeverOffsetForBond(singleBond, leverEl));
                    DotNet.invokeMethodAsync("BoGLWeb", "SetLeverArmState", JSON.stringify({
                        visible: true,
                        mode: "bond",
                        title: otherName + " #" + other.id,
                        sourceId: singleBond.source.id,
                        targetId: singleBond.target.id,
                        offsetPx: off,
                        armText: singleBond.leverArm ?? "",
                        allArms
                    }));
                } else {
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

            // updates the velocity menu (elements only; connections do not carry velocities)
            updateVelocityMenu() {
                const hasVelocityTarget = this.selectedElements.some(el => ElementNamespace.getElementType(el.type)?.velocityAllowed);
                DotNet.invokeMethodAsync("BoGLWeb", "SetVelocityDisabled", !hasVelocityTarget);
                let velocities = [];
                for (const el of this.selectedElements) {
                    if (!ElementNamespace.getElementType(el.type)?.velocityAllowed) {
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
                    if (allRot) kind = "rotary";
                    else if (noneRot) kind = "element";
                }
                DotNet.invokeMethodAsync("BoGLWeb", "SetVelocityContext", kind);
                DotNet.invokeMethodAsync("BoGLWeb", "SetVelocity", velocities);
            }

            // handles clicking on an edge
            pathMouseDown(bond: GraphBond) {
                this.justClickedEdge = true;
                super.pathMouseDown(bond);
            }

            // handles clicking on the edge of an element, in the invisible border around it, starts edge creation
            handleEdgeDown(el: SystemDiagramElement) {
                d3.event.stopPropagation();
                if (!this.edgeOrigin) {
                    this.setFollowingEdge(el);
                    d3.event.stopPropagation();
                }
            }

            // handle ending a click or drag on the edge of an element in the invisible portion, can add a new bond or start bond creation
            handleEdgeUp(el: SystemDiagramElement) {
                d3.event.stopPropagation();
                if (this.draggingLeverBond) {
                    this.draggingLeverBond = null;
                    this.justClickedEdge = false;
                    this.updateMenus();
                    return;
                }

                if (this.handleAreaSelectionEnd()) return;
                if (this.edgeOrigin && el !== this.edgeOrigin) {
                    let dropOffset: number | null = null;
                    if (this.isLever(el)) {
                        let maxOff = this.getMaxPortOffset(el);
                        let mx = d3.mouse(this.svgG.node())[0];
                        dropOffset = Math.max(-maxOff, Math.min(maxOff, mx - el.x));
                    }
                    this.addBond(this.edgeOrigin, el, dropOffset);
                } else if (!this.edgeOrigin) {
                    this.setFollowingEdge(el);
                    d3.event.stopPropagation();
                }
            }

            // handles mousedown on element, can start edge creation
            nodeMouseDown(el: SystemDiagramElement) {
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

            // sets the selection to an element list and edge list
            setSelection(elList: GraphElement[], bondList: GraphBond[]) {
                this.selectedElements = elList as SystemDiagramElement[];
                this.selectedBonds = bondList;
            }

            // computes next default symbolic lever arm (d1, d2, ...) or pulley radius (-r / r) and signed offset
            assignDefaultLeverPort(bond: GraphBond, leverEl: SystemDiagramElement, otherEl: SystemDiagramElement, dropOffset: number | null) {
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

            // adds an edge if the edge is valid
            addBond(source, target, dropOffset: number | null = null) {
                // checks whether the source and target are compatible
                let isCompatible = ElementNamespace.isCompatible(source, target, this);

                if (isCompatible) {
                    // if compatible, creates an edge and selects it
                    let bond = new GraphBond(source, target);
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
                } else {
                    // if not compatible, stops edge creation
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

            // handles ending a click or drag on an element (not the invisible border)
            nodeMouseUp(el: SystemDiagramElement) {
                d3.event.stopPropagation();

                this.mouseDownNode = null;
                if (this.draggingLeverBond) {
                    this.draggingLeverBond = null;
                    this.justClickedEdge = false;
                    this.updateMenus();
                    return;
                }
                if (this.handleAreaSelectionEnd()) return;

                if (this.edgeOrigin !== el && this.edgeOrigin !== null) {
                    // if coming from an element that is not this one, make an edge
                    let dropOffset: number | null = null;
                    if (this.isLever(el)) {
                        let maxOff = this.getMaxPortOffset(el);
                        let mx = d3.mouse(this.svgG.node())[0];
                        dropOffset = Math.max(-maxOff, Math.min(maxOff, mx - el.x));
                    }
                    this.addBond(this.edgeOrigin, el, dropOffset);
                } else {
                    // we're in the same node, change the current selection
                    if (!this.justDragged) {
                        let addEl = [];
                        let removeEl = [];
                        let removeEdges = [];
                        if (d3.event.ctrlKey || d3.event.metaKey) {
                            // if CTRL+click, toggle element inclusion in the current selection
                            if (this.selectionContains(el)) {
                                this.removeFromSelection(el, false);
                                removeEl = [el];
                            } else {
                                this.addToSelection(el, false);
                                addEl = [el];
                            }
                        } else {
                            // if th element is not included in the current selection, replace the current selection with this element
                            if (!this.selectionContains(el)) {
                                addEl = [el];
                                removeEl = this.selectedElements;
                                removeEdges = this.selectedBonds;
                                this.setSelection([el], []);
                            }
                        }
                        // update graph and undo/redo
                        this.updateGraph();
                        DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), ...this.listToIDObjects(addEl.concat([])), ...this.listToIDObjects(removeEl.concat(removeEdges)));
                        this.updateMenus();
                    }
                }
                this.justDragged = false;
            }

            // update the modifier, velocity, and top menus
            updateMenus() {
                this.updateModifierMenu();
                this.updateVelocityMenu();
                this.updateTopMenu();
            }

            // handles mouseup on SVG background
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
                } else if (this.draggingElement != null) {
                    // if dragging an element from the element menu, add it to the system diagram
                    let newElementSelection;
                    let newBondSelection;
                    const draggedType = ElementNamespace.getElementType(this.draggingElement);
                    // if the element is a multi-element, add the multi-element
                    if (draggedType?.isMultiElement) {
                        // get mouse location
                        document.body.style.cursor = "auto";
                        let xycoords = d3.mouse(this.svgG.node());

                        // store the multi-element type so it can be accessed easier later in the function
                        let multiElementType = <MultiElementType>draggedType;

                        // create a list of the sub-elements
                        let subElementList: SystemDiagramElement[] = [];
                        let subBondList: GraphBond[] = [];

                        // place sub-elements
                        let baseX = this.snapValue(xycoords[0]);
                        let baseY = this.snapValue(xycoords[1]);
                        for (let i = 0; i < multiElementType.subElements.length; i++) {
                            let subElementType = multiElementType.subElements[i];
                            let subElementOffset = multiElementType.offsets[i];
                            let element = new SystemDiagramElement(this.highestElemId++, subElementType, baseX + subElementOffset[0], baseY + subElementOffset[1], 0, []);
                            subElementList.push(element);
                            this.elements.push(subElementList[i]);
                            this.addToSelection(element, false);
                        }

                        // add edges between sub-elements
                        for (let i = 0; i < multiElementType.subElementEdges.length; i++) {
                            let element1 = subElementList[multiElementType.subElementEdges[i][0]];
                            let element2 = subElementList[multiElementType.subElementEdges[i][1]];
                            let bond = new GraphBond(element1, element2, 0);
                            this.bonds.push(bond);
                            this.addToSelection(bond, false);
                            subBondList.push(bond);
                        }

                        newElementSelection = subElementList;
                        newBondSelection = subBondList;
                    } else {
                        document.body.style.cursor = "auto";
                        let xycoords = d3.mouse(this.svgG.node());
                        let element = new SystemDiagramElement(this.highestElemId++, this.draggingElement, this.snapValue(xycoords[0]), this.snapValue(xycoords[1]), 0, []);
                        this.elements.push(element);
                        newElementSelection = [element];
                        newBondSelection = [];
                    }
                    // update the system diagram
                    this.setSelection(newElementSelection, newBondSelection);
                    this.updateGraph();
                    DotNet.invokeMethodAsync("BoGLWeb", "URAddSelection", [].concat(newElementSelection).concat(newBondSelection).map(e => JSON.stringify(e)), ...this.listToIDObjects([].concat(selectedElements).concat(selectedBonds)), true);
                    this.updateMenus();
                } else if (!this.justScaleTransGraph) {
                    // if the background is clicked, clear the selection
                    this.setSelection([], []);
                    this.updateGraph();
                    DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), [], [], ...this.listToIDObjects([].concat(selectedElements).concat(selectedBonds)));
                    this.updateMenus();
                }
                if (this.justScaleTransGraph) {
                    // the graph was dragged, not clicked
                    this.justScaleTransGraph = false;
                }
            }

            // checks whether a CTRL combo has occurred
            checkCtrlCombo(a: number) {
                return (d3.event.keyCode == a && this.ctrlPressed) || (this.ctrlPressed && this.lastKeyDown == a);
            }

            // copies the selection
            copySelection() {
                this.copiedElements = this.selectedElements.map(e => e.copy(this.highestElemId++, 75));
                this.copiedEdges = this.selectedBonds.filter(b => this.selectionContains(b.source) && this.selectionContains(b.target))
                    .map(b => b.copy(this.copiedElements[this.selectedElements.findIndex(a => a.id == b.source.id)], this.copiedElements[this.selectedElements.findIndex(a => a.id == b.target.id)]));
                DotNet.invokeMethodAsync("BoGLWeb", "SetHasCopied", true);
            }

    // deletes the selection, with an option to disable confirmation for deleting more than one thing
    async deleteSelection(needsConfirmation = true) {
                let result;
                let graph = this;

                // if the deletion needs confirmation, open the confirmation modal
                if (needsConfirmation) {
                    result = await DotNet.invokeMethodAsync("BoGLWeb", "showDeleteConfirmationModal", this.getSelection().length > 1);
                }

                if (!needsConfirmation || result) {
                    // if deletion is not refused, delete the selection
                    let splicedBonds = [];
                    // delete selected bonds
                    for (let e of this.selectedBonds) {
                        this.bonds = this.bonds.filter(bond => bond != e);
                    }
                    // delete selected elements and the bonds connected to them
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
            }

            // pastes the currently copied selection
            paste() {
                let selectedElements = this.selectedElements;
                let selectedBonds = this.selectedBonds;
                this.elements = this.elements.concat(this.copiedElements);
                this.bonds = this.bonds.concat(this.copiedEdges);
                this.setSelection(this.copiedElements, this.copiedEdges);
                this.updateGraph();
                DotNet.invokeMethodAsync("BoGLWeb", "URAddSelection", [].concat(this.copiedElements).concat(this.copiedEdges).map(e => JSON.stringify(e)),
                    ...this.listToIDObjects([].concat(selectedElements).concat(selectedBonds)), true);
                this.copySelection();
                this.updateMenus();
            }

    // handles keydown on main svg, determines current and last key pressed to determine what action should be taken
    async svgKeyDown() {
                let graph = this;

                if (this.lastKeyDown == (<KeyboardEvent>d3.event).keyCode) return;
                if (!this.ctrlPressed) {
                    this.ctrlPressed = (<KeyboardEvent>d3.event).keyCode == this.CTRL_KEY;
                }

                // makes sure repeated key presses don't register for each keydown
                this.lastKeyDown = (<KeyboardEvent>d3.event).keyCode;

                // handle single key commands
                switch ((<KeyboardEvent>d3.event).keyCode) {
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

                // handle multi-key command combos
                if (this.checkCtrlCombo(this.A_KEY)) {
                    DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelection", parseInt(window.tabNum), ...graph.listToIDObjects(
                        [].concat(this.elements.filter(e => !this.selectedElements.includes(e as SystemDiagramElement))).concat(this.bonds.filter(e => !this.selectedBonds.includes(e)))), [], []);
                    this.setSelection(this.elements, this.bonds);
                    this.updateGraph();
                    this.updateMenus();
                } else if (this.checkCtrlCombo(this.C_KEY)) {
                    this.copySelection();
                } else if (this.checkCtrlCombo(this.X_KEY)) {
                    this.copySelection();
                    this.deleteSelection();
                } else if (this.checkCtrlCombo(this.V_KEY)) {
                    this.paste();
                } else if (this.checkCtrlCombo(this.Z_KEY)) {
                    backendManager.getBackendManager().handleUndoRedo(true);
                } else if (this.checkCtrlCombo(this.Y_KEY)) {
                    backendManager.getBackendManager().handleUndoRedo(false);
                }
            }

            // handles mouse movement on SVG background (including dragging a Lever/Pulley port dot along the rim/beam)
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

            // updates a Lever/Pulley bond offset/arm consistently and redraws
            applyLeverPortUpdate(bond: GraphBond, offsetPx: number | null, customArmText: string | null) {
                let leverEl = this.isLever(bond.source) ? bond.source : (this.isLever(bond.target) ? bond.target : null);
                let maxOff = this.getMaxPortOffset(leverEl);
                let defaultOff = 36;
                let defaultSym = (leverEl as SystemDiagramElement)?.type === SystemDiagramDisplay.PULLEY_TYPE ? "r" : "d1";
                let off = offsetPx !== null
                    ? Math.round(Math.max(-maxOff, Math.min(maxOff, offsetPx)))
                    : (bond.leverOffset ?? 0);
                bond.leverOffset = off;

                if (customArmText !== null) {
                    let trimmed = customArmText.trim();
                    if (trimmed === "0") {
                        bond.leverOffset = 0;
                        bond.leverArm = "0";
                    } else {
                        bond.leverArm = trimmed;
                        if (trimmed.startsWith("-") && bond.leverOffset > 0) {
                            bond.leverOffset = -Math.abs(bond.leverOffset || defaultOff);
                        } else if (trimmed !== "" && !trimmed.startsWith("-") && bond.leverOffset < 0) {
                            bond.leverOffset = Math.abs(bond.leverOffset || defaultOff);
                        }
                    }
                } else {
                    if (Math.abs(off) <= SystemDiagramDisplay.LEVER_PIVOT_SNAP) {
                        bond.leverOffset = 0;
                        bond.leverArm = "0";
                    } else {
                        let prev = (bond.leverArm ?? "").trim();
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

            // record whether we're in the middle of a CTRL combo
            svgKeyUp() {
                if (d3.event.keyCode == this.CTRL_KEY) {
                    this.ctrlPressed = false;
                }
                this.lastKeyDown = -1;
            }

    // handles edge drag behavior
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

            // draws an edge that follows the mouse from a source node if the source node is not null
            dragmoveEdge() {
                if (this.edgeOrigin) {
                    let sx = this.edgeOrigin.x + (this.isLever(this.edgeOrigin) && this.pendingLeverOffset != null ? this.pendingLeverOffset : 0);
                    this.dragBond.attr("d", "M" + sx + "," + this.edgeOrigin.y + "L" + d3.mouse(this.svgG.node())[0] + "," + d3.mouse(this.svgG.node())[1]);
                }
            }

            // handles all scaling and translation in the system diagram
            zoomed() {
                if (!this.edgeOrigin) {
                    this.justScaleTransGraph = true;
                    if (this.prevScale !== d3.event.scale || d3.event.sourceEvent.buttons == 2) {
                        this.changeScale((<ZoomEvent>d3.event).translate[0], (<ZoomEvent>d3.event).translate[1], (<ZoomEvent>d3.event).scale);
                    }
                }
            };
        }
