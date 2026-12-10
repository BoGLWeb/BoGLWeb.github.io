 import { BondGraphBond } from "./types/bonds/BondGraphBond";
import { GraphBond } from "./types/bonds/GraphBond";
import { GraphBondID } from "./types/bonds/GraphBondID";
import { BaseGraphDisplay } from "./types/display/BaseGraphDisplay";
import { BondGraphDisplay } from "./types/display/BondGraphDisplay";
import { SystemDiagramDisplay } from "./types/display/SystemDiagramDisplay";
import { BondGraphElement } from "./types/elements/BondGraphElement";
import { ElementNamespace } from "./types/elements/ElementNamespace";
import { GraphElement } from "./types/elements/GraphElement";
import { SystemDiagramElement } from "./types/elements/SystemDiagramElement";
import { BondGraph } from "./types/graphs/BondGraph";
import { SystemDiagram } from "./types/graphs/SystemDiagram";
import { SVGSelection } from "./type_libraries/d3-selection";

export namespace backendManager {
    let numsRan: number = 0;
    let currentReferenceFrame = {
        xPositiveRight: true,
        yPositiveUp: true,
        rotPositiveCCW: true
    };
    export class BackendManager {

        imageBuffer = 15;
        
        adjustTwoPoints(E1: number[], E2: number[], elementSize: number): number[][] {
            const copy1 = [...E1];
            const copy2 = [...E2];
            let arr: number[][] = [];
            const dist = ([x, y]: number[]) => Math.sqrt(x * x + y * y);
            let dist1: number = dist(copy1);
            let dist2: number = dist(copy2);
            if(dist1 === dist2){
                if(dist1 > 0){
                    copy1[0] = copy1[0] + ((copy1[0] / dist1)*elementSize);
                    copy1[1] = copy1[1] + ((copy1[1] / dist1)*elementSize);
                }else{
                    const angle = Math.random() * 2 * Math.PI; // random angle in radians (0 to 2π)
                    const dx = Math.cos(angle); // X direction
                    const dy = Math.sin(angle); // Y direction
                    
                    copy1[0] = copy1[0] + (elementSize*dx); // moving the first element a random point on a circle away from the collision
                    copy1[1] = copy1[1] + (elementSize*dy);
                }
            }else{
                if(dist1 > dist2){
                    copy1[0] = copy1[0] + ((copy1[0] / dist1)*elementSize);
                    copy1[1] = copy1[1] + ((copy1[1] / dist1)*elementSize);
                }else{
                    copy2[0] = copy2[0] + ((copy2[0] / dist2)*elementSize);
                    copy2[1] = copy2[1] + ((copy2[1] / dist2)*elementSize);
                }
            }
            arr.push(copy1);
            arr.push(copy2);
            return arr;
        }
        
        // takes in an 2d array of locations of elements
        adjustOverlap(elementLocations: number[][], elementSize: number, minX: number, maxX: number, minY: number, maxY: number): number[][] {
            let screenSizeX: number = Math.abs(maxX - minX);
            if(screenSizeX < elementSize){screenSizeX = elementSize;}
            let screenSizeY: number = Math.abs(maxY - minY);
            if(screenSizeY < elementSize){screenSizeY = elementSize;}
            
            // Generating Screen Sizes
            let xIndexes: number = Math.ceil(screenSizeX / elementSize);
            let yIndexes: number = Math.ceil(screenSizeY / elementSize);
            
            
            let generalElementLocations: number[][][];
            let noOffendingElements: boolean = false;
            while(!noOffendingElements){
                screenSizeX= Math.abs(maxX - minX);
                if(screenSizeX < elementSize){screenSizeX = elementSize;}
                screenSizeY = Math.abs(maxY - minY);
                if(screenSizeY < elementSize){screenSizeY = elementSize;}
                
                // updating number of indexes in either directions
                xIndexes = Math.ceil(screenSizeX / elementSize);
                yIndexes = Math.ceil(screenSizeY / elementSize);
                generalElementLocations=
                    Array.from({ length: xIndexes }, () =>
                        Array.from({ length: yIndexes }, () =>
                            [] // Initialize each element as an empty array
                        )
                    );
                // initiallizing an empty array for numbers
                let offendingElements: number[][] = [];
                for(let i: number = 0; i < elementLocations.length; i++) {
                    // 
                    let n1: number = elementLocations[i][0];
                    let n2: number = elementLocations[i][1];
                    let arr: number[] = [n1, n2];
                    let x = Math.abs((arr[0] - minX) / elementSize);
                    let y = Math.abs((arr[1] - minY) / elementSize);
                    let roundedDownX: number = Math.floor(x);
                    let roundedUpX: number = Math.ceil(x);
                    let roundedDownY: number = Math.floor(y);
                    let roundedUpY: number = Math.ceil(y);
                    roundedDownX = Math.min(roundedDownX, generalElementLocations.length - 1);
                    roundedUpX = Math.min(roundedUpX, generalElementLocations.length - 1);
                    roundedDownY = Math.min(roundedDownY, generalElementLocations[0].length - 1);
                    roundedUpY = Math.min(roundedUpY, generalElementLocations[0].length - 1);
                    if(roundedUpX != roundedDownX && roundedUpY != roundedDownY){
                        generalElementLocations[roundedUpX][roundedUpY].push(i);
                    }
                    generalElementLocations[roundedDownX][roundedDownY].push(i);
                }

                // finding elements close together
                for(let x: number = 0; x < generalElementLocations.length; x++) {
                    for(let y: number = 0; y < generalElementLocations[0].length; y++) {
                        let length: number = generalElementLocations[x][y].length; // TODO fix
                        if(length > 1){
                            for(let z = 0; z < length; z++){
                                for(let z2: number = 0; z2 < length; z2++){
                                    let arr: number[] = [];
                                    if(z != z2){
                                        //TODO: FIX -resolved?
                                        // debug tools
                                        /*console.log('arr: ', arr);
                                        console.log('generalElementLocations: ', generalElementLocations);
                                        console.log('generalElementLocationsX: ', generalElementLocations.length);
                                        console.log('generalElementLocationsY: ', generalElementLocations[x].length);
                                        console.log('generalElementLocationsZ: ', generalElementLocations[x][y].length);
                                        console.log('Attempting: ', x, ', ', y, ', ', z);*/
                                        arr.push(generalElementLocations[x][y][z]);
                                        arr.push(generalElementLocations[x][y][z2]);
                                        let firstElement:number[] = elementLocations[generalElementLocations[x][y][z]];
                                        let secondElement:number[] = elementLocations[generalElementLocations[x][y][z2]];
                                        let absX: number = Math.abs(firstElement[0] - secondElement[0]);
                                        let absY: number = Math.abs(firstElement[1] - secondElement[1]);
                                        if((absX < elementSize) && (absY < elementSize)){
                                            console.log('Problem: ', firstElement,secondElement);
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
                // keeping a copy because splicing may
                for(let i: number = 0; i < offendingElements.length; i++) {
                    console.log('Started');
                    // getting the absolute value of the difference between the x and y axis of the two points
                    let firstElement: number[] = elementLocations[offendingElements[i][0]];
                    let secondElement: number[] = elementLocations[offendingElements[i][1]];
                    let newLocations: number[][] = [];
                    // checking if the first element is further away from 0
                    newLocations = this.adjustTwoPoints(firstElement, secondElement, elementSize);
                    if (minX > newLocations[0][0]) {
                        minX = newLocations[0][0];
                    } else if (maxX < newLocations[0][0]) {
                        maxX = newLocations[0][0];
                    }
                    if (minY > newLocations[0][1]) {
                        minY = newLocations[0][1];
                    } else if (maxY < newLocations[0][1]) {
                        maxY = newLocations[0][1];
                    }

                    if (minX > newLocations[1][0]) {
                        minX = newLocations[1][0];
                    } else if (maxX < newLocations[1][0]) {
                        maxX = newLocations[1][0];
                    }
                    if (minY > newLocations[1][1]) {
                        minY = newLocations[1][1];
                    } else if (maxY < newLocations[1][1]) {
                        maxY = newLocations[1][1];
                    }

                    // setting new locations
                    elementLocations[offendingElements[i][0]] = newLocations[0];
                    elementLocations[offendingElements[i][1]] = newLocations[1];
                }
            }
            console.log("Completed Successfully");
            return elementLocations; // returns all of the locations for every element adjusted
        }
        
        // takes in a list of JSON elements and centers them around (0, 0) while turning them into GraphElements
        centerElements(jsonElements: any[], bondGraph: boolean) {
            numsRan++;
            let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity ,-Infinity];

            let elements = new Map<number, GraphElement>();
            let i = 0;
            // find min and max x and y while making GraphElement objects
            for (let e of jsonElements) {
                if (e.x < minX) minX = e.x;
                if (e.y < minY) minY = e.y;
                if (e.x > maxX) maxX = e.x;
                if (e.y > maxY) maxY = e.y;

                let id = e.id ?? i++;
                let builtEl = bondGraph ? new BondGraphElement(i, e.ID, e.label, e.x, e.y)
                    : new SystemDiagramElement(id, e.type, e.x, e.y, e.velocity, e.modifiers);
                if (!bondGraph && e && typeof e === "object") {
                    for (const k of Object.keys(e)) {
                        if (!(k in builtEl)) {
                            (builtEl as any)[k] = e[k];
                        }
                    }
                }
                elements.set(id, builtEl);
            }
            
            if (bondGraph) {
                return elements;
            }
            
            let normal_ElementSize: number = 64;
            let BG_ElementSize: number = 40;
            let elementLocations:number[][] = [];
            
            // passing all elements to a list for finding collisions
            elements.forEach(e => {
                let arr:number[] = [];
                arr.push(e.x);
                arr.push(e.y);
                elementLocations.push(arr);
            });
            let adjustedLocations: number[][];
            // getting all of the adjusted locations
            if(numsRan > 1){
                adjustedLocations = this.adjustOverlap(elementLocations, BG_ElementSize, minX, maxX, minY, maxY);
                if(numsRan === 3){
                    numsRan = 0;
                }
            }else{
                adjustedLocations = this.adjustOverlap(elementLocations, normal_ElementSize, minX, maxX, minY, maxY);
            }
            let iterator: number = 0;
            // finally updating all of the positions
            elements.forEach(e => {
                e.x = adjustedLocations[iterator][0];
                e.y = adjustedLocations[iterator][1];
                iterator++;
            })
            return elements;
        }

        // parses a bond graph string into a bond graph display
        parseAndDisplayBondGraph(id: number, jsonString: string, svg: SVGSelection) {
            let bg = JSON.parse(jsonString);
            let elements = Array.from(this.centerElements(JSON.parse(bg.elements), true).values()) as BondGraphElement[];

            // makes BondGraphDisplay
            const rawBonds = JSON.parse(bg.bonds) as any[];
            // On Simplified BG (id == 1), prefer directed ("dir") bond entries when paired with an undirected ("none") duplicate
            const directedPairs = new Set<string>();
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
                    if (b.hasDirection) return true;
                    const lo = Math.min(b.sourceID, b.targetID);
                    const hi = Math.max(b.sourceID, b.targetID);
                    return !directedPairs.has(`${lo}:${hi}`);
                })
                : rawBonds;
            let bonds = filteredRawBonds.map(b => {
                const showDir = (id === 1) ? Boolean(b.hasDirection) : (id === 2);
                return new BondGraphBond(b.ID, elements[b.sourceID], elements[b.targetID], b.causalStroke, b.causalStrokeDirection, showDir, b.effortLabel, b.flowLabel, 0, elements[b.sourceID].label, elements[b.targetID].label, b.sourceID, b.targetID, b.effortSubscript || "", b.flowSubscript || "");
            }) as BondGraphBond[];
            let bondGraph = new BondGraphDisplay(id, svg, new BondGraph(elements, bonds));

            // assigns BondGraphDisplay to appropriate window attribute
            if (id == 0) {
                window.unsimpBG = bondGraph;
            } else if (id == 1) {
                window.simpBG = bondGraph;
            } else {
                window.causalBG = bondGraph;
            }

            // updates and zooms new bond graph display
            bondGraph.updateGraph();
            this.zoomCenterGraph(JSON.stringify(id + 2));
        }

        // parses a list of JSON strings representing elements and bonds into SystemDiagramElement and GraphBond lists
        parseElementAndEdgeStrings(objects: string[]): [SystemDiagramElement[], GraphBond[]] {
            let elements: SystemDiagramElement[] = [];
            let bonds: GraphBond[] = [];
            for (const object of objects) {
                let json = JSON.parse(object);
                if (json.hasOwnProperty("id")) {
                    elements.push(new SystemDiagramElement(json.id, json.type, json.x, json.y, json.velocity, json.modifiers));
                } else {
                    bonds.push(new GraphBond(json.source, json.target, json.velocity, json.leverOffset ?? null, json.leverArm ?? ""));
                }
            }
            return [elements, bonds];
        }

        // transofmrs edge IDs into GraphBondID objects
        parseEdgeIDStrings(edgeIDs: string[]): GraphBondID[] {
            let edges: GraphBondID[] = [];
            let i = 0;
            for (const edgeString of edgeIDs) {
                let json = JSON.parse(edgeString);
                edges.push(new GraphBondID(json.source, json.target, i));
                i++;
            }
            return edges;
        }

        // determines whether two GraphBondID objects are equal
        checkBondIDs(bondIDs: GraphBondID[], b: GraphBond): GraphBondID {
            let sourceID = b.source.id;
            let targetID = b.target.id;
            return bondIDs.find(e => e.checkEquality(sourceID, targetID));
        }

        // encodes a marker string safely so that it can be added to a URI
        markerToString(marker: string) {
            return marker.replaceAll('"', "&quot;").replaceAll("#", encodeURIComponent("#")).replace("_selected", "");
        }

        // Safely extracts zoom scale from an SVG <g> transform attribute
        private extractScale(oldSVG: SVGSelection): number {
            const tr = oldSVG.select("g").attr("transform") || "";
            const m = tr.match(/scale\(\s*([-\d.eE]+)\s*\)/);
            const parsed = m ? parseFloat(m[1]) : 1;
            return isFinite(parsed) && parsed > 0 ? parsed : 1;
        }

        // Computes unscaled SVG content bounding box (temporarily showing hidden tab containers if needed)
        private getUnscaledContentBBox(oldSVG: SVGSelection): { x: number; y: number; width: number; height: number } | null {
            const gNode = oldSVG.select("g").node() as unknown as SVGGraphicsElement | null;
            if (!gNode) return null;
            const host = gNode.closest(".ant-tabs-tabpane") as HTMLElement | null;
            const prevDisplay = host ? host.style.display : "";
            if (host && getComputedStyle(host).display === "none") {
                host.style.display = "block";
            }
            // Hide grid overlay so getBBox measures only actual diagram elements, bonds, and labels
            const gridEl = oldSVG.select(".canvasGridBg").node() as SVGElement | null;
            const prevGridDisplay = gridEl ? gridEl.style.display : "";
            if (gridEl) gridEl.style.display = "none";

            const bbox = gNode.getBBox();

            if (gridEl) gridEl.style.display = prevGridDisplay;
            if (host) host.style.display = prevDisplay;

            if (!bbox || bbox.width <= 0 || bbox.height <= 0 || !isFinite(bbox.width) || !isFinite(bbox.height)) {
                return null;
            }
            return { x: bbox.x, y: bbox.y, width: bbox.width, height: bbox.height };
        }

        // Serializes and rasterizes a prepared export SVG clone to PNG/JPEG/SVG
        svgToCanvas(oldSVG: SVGSelection, svg: SVGElement, graph: BaseGraphDisplay, onReady?: (svgStr: string, w: number, h: number) => void) {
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

            // For any bond graph with directed edges, replace marker strings with placeholders
            if (this.getTabNum() > 1) {
                svg.id = "currentSVG";
                document.body.appendChild(svg);
                let paths = d3.selectAll("#currentSVG > g > #bondGroup > g > .link");
                for (let i = 0; i < paths[0].length; i++) {
                    let path = paths[0][i] as HTMLElement;
                    let hasMarkerEnd = path.style?.markerEnd;
                    let hasMarkerStart = path.style?.markerStart;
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

            // Encode via ObjectURL so inline hex colors (#000000) and special symbols never break image loading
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

        // applies styles to the cloned SVG before export without disturbing embedded element SVGs or lever badges
        applyInlineStyles(oldSVG: SVGSelection, svg: SVGSelection, graph: BaseGraphDisplay) {
            // adds the Symbola font to the SVG for the eight arrow symbols used for velocity (only 8 symbols of the font encoded here)
            svg.append("style").text(`
                @font-face {
                    font-family: Symbola;
                    src: url(data:application/octet-stream;base64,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);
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
            // Style velocity arrows to match live main.css rendering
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
            // Typography Normalization (SVG Export):
            // Inlines font styles so exported SVG images retain identical typographic hierarchy
            // outside the browser without depending on external stylesheets.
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
                    svg.select("g").attr("transform",
                        "translate(" + (-bbox.x + this.imageBuffer) + ", " + (-bbox.y + this.imageBuffer) + ") scale(1)");
                }
            }
        }

        // gets the current tab numbers, starting with 1 as the system diagram tab
        getTabNum(): number {
            return parseInt(window.tabNum);
        }

        // alternative saving method that attempts to download an image automatically, workaround for Firefox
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

        // hides a menu with a particular menu id
        hideMenu(menuId: string) {
            let el = document.getElementById(menuId);
            if (document.getElementById(menuId)) {
                el = el.parentElement.parentElement;
                if (el.getAttribute("hidden-menu") != "true") {
                    el.setAttribute("hidden-menu", "true");
                }
            }
        }

        // gets the system diagram display object
        getSystemDiagramDisplay() {
            return this.getGraphByIndex("1") as SystemDiagramDisplay;
        }

        // Inlines external element SVG images inside a cloned SVG node (never mutating the live canvas DOM)
        async convertImages(root: Element | string) {
            const images = typeof root === "string"
                ? document.querySelectorAll(root)
                : root.querySelectorAll("image.hoverImg");

            for (let i = 0; i < images.length; i++) {
                let image = images.item(i) as SVGImageElement;
                const href = image.getAttribute("href") || image.getAttribute("xlink:href") || image.href?.baseVal;
                if (!href) continue;
                try {
                    const data = await fetch(href).then(res => res.text());
                    const parser = new DOMParser();
                    const parsedSvg = parser.parseFromString(data, 'image/svg+xml').querySelector('svg');
                    if (!parsedSvg) continue;

                    if (image.id) parsedSvg.id = image.id;
                    const cls = image.getAttribute("class");
                    if (cls) parsedSvg.setAttribute("class", cls);
                    parsedSvg.setAttribute("data-inline-icon", "true");
                    parsedSvg.setAttribute("height", image.getAttribute("height") || "50px");
                    parsedSvg.setAttribute("width", image.getAttribute("width") || "50px");
                    parsedSvg.setAttribute("x", image.getAttribute("x") || "-25px");
                    parsedSvg.setAttribute("y", image.getAttribute("y") || "-25px");

                    image.parentNode?.replaceChild(parsedSvg, image);
                } catch (error) {
                    console.error("Failed to inline element SVG:", href, error);
                }
            }
        }

        // saves a blob to a file (supporting PNG, SVG, JPEG, and .bogl)
        async saveAsBlob(blob: any, pickerOptions: any, svgBlob: any, canvas?: HTMLCanvasElement) {
            if (window.showSaveFilePicker) {
                try {
                    const fileHandle = await window.showSaveFilePicker(pickerOptions);
                    if (pickerOptions?.suggestedName?.endsWith(".bogl")) {
                        window.filePath = fileHandle;
                    }
                    const lowerName = (fileHandle.name || "").toLowerCase();
                    let outBlob = blob;
                    if ((lowerName.endsWith(".svg") || lowerName.endsWith(".svgz")) && svgBlob) {
                        outBlob = svgBlob;
                    } else if ((lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) && canvas) {
                        outBlob = await new Promise(resolve => canvas.toBlob(b => resolve(b ?? blob), "image/jpeg", 0.95));
                    }
                    const writableFileStream = await fileHandle.createWritable();
                    await writableFileStream.write(outBlob);
                    await writableFileStream.close();
                } catch (err: any) {
                    if (err?.name === "AbortError") return;
                    // Fall back to standard browser download if File System Access API lacks user gesture or fails
                    this.saveFileNoPicker(pickerOptions.suggestedName, blob);
                }
            } else {
                this.saveFileNoPicker(pickerOptions.suggestedName, blob);
            }
        }

        // parse and display unsimplified bond graph
        public displayUnsimplifiedBondGraph(jsonString: string) {
            this.parseAndDisplayBondGraph(0, jsonString, window.unsimpBGSVG);
        }

        // parse and display simplified bond graph
        public displaySimplifiedBondGraph(jsonString: string) {
            this.parseAndDisplayBondGraph(1, jsonString, window.simpBGSVG);
        }

        // parse and display causal bond graph
        public displayCausalBondGraphOption(jsonStrings: Array<string>, index: number) {
            this.parseAndDisplayBondGraph(2, jsonStrings[index], window.causalBGSVG);
        }

        // load a system diagram from a JSON string and display it
        public loadSystemDiagram(jsonString: string) {
            let edges = [];
            let parsedJson = JSON.parse(jsonString);
            let elements = this.centerElements(parsedJson.elements, false);

            for (let edge of (parsedJson.edges ?? [])) {
                let off = (edge.leverOffset !== undefined && edge.leverOffset !== null) ? edge.leverOffset : null;
                let bond = new GraphBond(elements.get(edge.source), elements.get(edge.target), edge.velocity ?? 0, off, edge.leverArm ?? "");
                if (edge && typeof edge === "object") {
                    for (const k of Object.keys(edge)) {
                        if (k !== "source" && k !== "target" && k !== "velocity" && k !== "leverOffset" && k !== "leverArm" && !(k in bond)) {
                            (bond as any)[k] = edge[k];
                        }
                    }
                }
                edges.push(bond);
            }

            window.filePath = null;
            this.clearBondGraphs();

            window.systemDiagram = new SystemDiagramDisplay(window.systemDiagramSVG, new SystemDiagram([], []));

            DotNet.invokeMethodAsync("BoGLWeb", "URAddSelection", Array.from(elements.values()).map(e => JSON.stringify(e)).concat(edges.map(e => JSON.stringify(e))),
                ...window.systemDiagram.listToIDObjects([].concat(window.systemDiagram.selectedElements).concat(window.systemDiagram.selectedBonds)), false);

            let systemDiagram = new SystemDiagramDisplay(window.systemDiagramSVG, new SystemDiagram((Array.from(elements.values()) as SystemDiagramElement[]), edges));
            systemDiagram.draggingElement = null;
            window.systemDiagram = systemDiagram;
            systemDiagram.updateGraph();
            this.zoomCenterGraph("1");
            let bounds = (systemDiagram.svg.select("g").node() as HTMLElement).getBoundingClientRect();
            systemDiagram.initWidth = bounds.width;
            systemDiagram.initHeight = bounds.height;

            let loadedFrame = parsedJson.frame ?? { xPositiveRight: true, yPositiveUp: true, rotPositiveCCW: true };
            currentReferenceFrame = {
                xPositiveRight: (loadedFrame.xPositiveRight ?? loadedFrame.XPositiveRight) !== false,
                yPositiveUp: (loadedFrame.yPositiveUp ?? loadedFrame.YPositiveUp) !== false,
                rotPositiveCCW: (loadedFrame.rotPositiveCCW ?? loadedFrame.RotPositiveCCW) !== false
            };
            DotNet.invokeMethodAsync(
                "BoGLWeb",
                "SetReferenceFrameFromJS",
                currentReferenceFrame.xPositiveRight,
                currentReferenceFrame.yPositiveUp,
                currentReferenceFrame.rotPositiveCCW);
        }

        // updates a selected Lever bond's visual offset and/or distance modulus
        public updateSelectedLeverBond(offsetPx: number | null, armText: string | null) {
            let sysDiag = window.systemDiagram;
            if (!sysDiag || sysDiag.selectedBonds.length !== 1) return;
            sysDiag.applyLeverPortUpdate(sysDiag.selectedBonds[0], offsetPx, armText);
        }

        // selects a specific Lever bond by endpoint element IDs
        public selectLeverBond(sourceId: number, targetId: number) {
            let sysDiag = window.systemDiagram;
            if (!sysDiag) return;
            let bond = sysDiag.bonds.find(b => b.source.id === sourceId && b.target.id === targetId);
            if (!bond) return;
            sysDiag.setSelection([], [bond]);
            sysDiag.updateGraph();
            sysDiag.updateMenus();
        }

        // updates the sign-convention reference frame stored on the canvas
        public setReferenceFrame(xPositiveRight: boolean, yPositiveUp: boolean, rotPositiveCCW: boolean) {
            currentReferenceFrame = { xPositiveRight, yPositiveUp, rotPositiveCCW };
        }

        // toggles optional 24px canvas grid & snapping across all active canvases
        public setSnapToGrid(enabled: boolean) {
            BaseGraphDisplay.snapToGrid = enabled;
            for (const graph of [window.systemDiagram, window.unsimpBG, window.simpBG, window.causalBG]) {
                if (graph) {
                    graph.updateGridTransform();
                }
            }
        }

        // get the current system diagram as a JSON string
        public getSystemDiagram() {
            return JSON.stringify({
                elements: window.systemDiagram.elements,
                bonds: window.systemDiagram.bonds,
                frame: currentReferenceFrame
            });
        }

        // zooms and centers a particular graph by finding the center of the current display and centering the graph there
        // Typography Normalization: Clamps scale to [0.60, 1.25] to decouple text legibility from extreme bounding box scaling
        // scales the graph to 80% of the screen height or width, whichever is smaller, so that the graph has a margin of empty space around it
        public zoomCenterGraph(index: string) {
            let graph = this.getGraphByIndex(index);
            let prevDisplay = graph.svgG.node().parentElement.parentElement.parentElement.style.display;
            graph.svgG.node().parentElement.parentElement.parentElement.style.display = "block";
            let svgDim = (graph.svgG.node() as SVGSVGElement).getBBox();
            let windowDim = graph.svgG.node().parentElement.getBoundingClientRect();
            let scale = 1;
            // choose which dimension to scale to 80% in
            if (svgDim.width / svgDim.height > windowDim.width / windowDim.height) {
                scale = (0.8 * windowDim.width) / svgDim.width;
            } else {
                scale = (0.8 * windowDim.height) / svgDim.height;
            }
            scale = Math.min(Math.max(scale, 0.60), 1.25);
            let xTrans = -svgDim.x * scale + (windowDim.width / 2) - (svgDim.width * scale / 2);
            let yTrans = -svgDim.y * scale + (windowDim.height / 2) - (svgDim.height * scale / 2);
            graph.changeScale(xTrans, yTrans, scale);
            graph.svgG.node().parentElement.parentElement.parentElement.style.display = prevDisplay;
        }

        // converts a contentStreamReference to a blob and saves the blob to a file
        public async saveAsFile(fileName: string, contentStreamReference: any, pickerOptions) {
            const arrayBuffer = await contentStreamReference.arrayBuffer();
            const blob = new Blob([arrayBuffer]);

            pickerOptions = pickerOptions ?? {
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

            await this.saveAsBlob(blob, pickerOptions, null);
        }

        // converts a contentStreamReference to a blob and saves the blob to a file, using a preselected filename if available
        public async saveFile(fileName: string, contentStreamReference: any) {
            const arrayBuffer = await contentStreamReference.arrayBuffer();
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
                const writableFileStream = await window.filePath.createWritable();
                await writableFileStream.write(blob);
                await writableFileStream.close();
            } else if (window.showSaveFilePicker) {
                try {
                    window.filePath = await window.showSaveFilePicker(pickerOptions);
                    const writableFileStream = await window.filePath.createWritable();
                    await writableFileStream.write(blob);
                    await writableFileStream.close();
                } catch (err: any) {
                    if (err?.name === "AbortError") return;
                    // Fall back to standard browser download if File System Access API lacks user gesture or fails
                    this.saveFileNoPicker(pickerOptions.suggestedName, blob);
                }
            } else {
                this.saveFileNoPicker(fileName || "systemDiagram.bogl", blob);
            }
        }

        // builds an inline-styled SVG export string for a given tab without mutating the live DOM
        public async buildExportSvgString(tabIndex?: string): Promise<string> {
            const idx = tabIndex ?? window.tabNum;
            const prevTab = window.tabNum;
            window.tabNum = idx;
            let graph = this.getGraphByIndex(idx);
            if (!graph || !graph.elements || graph.elements.length === 0) {
                window.tabNum = prevTab;
                return "";
            }
            let svg = graph.svg;
            let copy = svg.node().cloneNode(true) as SVGElement;
            if (idx == "1") {
                await this.convertImages(copy);
            }
            this.applyInlineStyles(svg, d3.select(copy), graph);
            let exported = "";
            await new Promise<void>(resolve => {
                this.svgToCanvas(svg, copy, graph, (svgStr) => {
                    exported = svgStr;
                    resolve();
                });
            });
            window.tabNum = prevTab;
            return exported;
        }

        // exports the current tab as an image, cloning first so live canvas <image> icons are never replaced
        public async exportAsImage() {
            let graph = this.getGraphByIndex(window.tabNum);
            if (!graph || !graph.elements || graph.elements.length === 0) {
                return;
            }
            let svg = graph.svg;
            let copy = svg.node().cloneNode(true) as SVGElement;
            if (this.getTabNum() == 1) {
                await this.convertImages(copy);
            }
            this.applyInlineStyles(svg, d3.select(copy), graph);
            this.svgToCanvas(svg, copy, graph);
        }

        // serializes the current system diagram (preserving all element/bond fields and reference frame) for URL sharing
        public generateURL() {
            return JSON.stringify({
                elements: window.systemDiagram.elements.map(e => ({
                    ...e,
                    x: Math.round(e.x * 10) / 10,
                    y: Math.round(e.y * 10) / 10
                })),
                bonds: window.systemDiagram.bonds,
                frame: currentReferenceFrame
            }, function (key, val) {
                return (val !== null && val !== undefined && typeof val === "number" && val.toFixed)
                    ? Number(val.toFixed(3))
                    : val;
            });
        }

        // runs the tutorial using Intro.js
        public runTutorial() {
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

        // handles undo/redo using the backend
        public async handleUndoRedo(undo: boolean) {
            DotNet.invokeMethodAsync("BoGLWeb", "UndoRedoHandler", parseInt(window.tabNum), undo);
        }

        // undo/redo for adding a selection, where highlight indicates whether the current selection should be modified 
        public urDoAddSelection(newObjects: string[], prevSelElIDs: number[], prevSelectedEdges: string[], highlight: boolean, isUndo: boolean) {
            let sysDiag = window.systemDiagram;
            let [elements, bonds] = this.parseElementAndEdgeStrings(newObjects);
            if (isUndo) {
                // if undo, get identifiers for all elements/edges and remove those elements/edges from the display object,
                // then restore the selection from before elements/edges were added if highlight is true
                let elIDs = elements.map(e => e.id);
                let elBonds = bonds.map(b => { return new GraphBondID(b.source.id, b.target.id); });
                sysDiag.elements = sysDiag.elements.filter(e => !elIDs.includes(e.id));
                sysDiag.bonds = sysDiag.bonds.filter(b => !this.checkBondIDs(elBonds, b));
                let prevSelEdgeIDs = this.parseEdgeIDStrings(prevSelectedEdges);
                if (highlight) {
                    sysDiag.setSelection(sysDiag.elements.filter(e => prevSelElIDs.includes(e.id)), sysDiag.bonds.filter(b => this.checkBondIDs(prevSelEdgeIDs, b)));
                } else {
                    sysDiag.setSelection([], []);
                }
            } else {
                // if redo, add the recorded elements/edges and select them if highlight is true
                sysDiag.elements = sysDiag.elements.concat(elements);
                sysDiag.bonds = sysDiag.bonds.concat(bonds);
                if (highlight) {
                    sysDiag.setSelection(elements, bonds);
                } else {
                    sysDiag.setSelection([], []);
                }
            }
            sysDiag.updateGraph();
            sysDiag.updateMenus();
        }

        // undo/redo for deleting a selection, recording bonds in unselectedDeletedEdges that are deleted automatically because one of their
        // end elements got deleted, but not re-highlighting these bonds on undo
        public urDoDeleteSelection(deletedObjects: string[], unselectedDeletedEdges: string[], isUndo: boolean) {
            let sysDiag = window.systemDiagram;
            let [elements, bonds] = this.parseElementAndEdgeStrings(deletedObjects);
            let [_, unselectedBonds] = this.parseElementAndEdgeStrings(unselectedDeletedEdges);
            if (isUndo) {
                // if undo, add back the deleted elements/edges and restore highlight for all but the unselected bonds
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
            } else {
                // if redo, remove the deleted elements from the display object
                let elIDs = elements.map(e => e.id);
                let elBonds = bonds.concat(unselectedBonds).map(b => { return new GraphBondID(b.source.id, b.target.id); });
                sysDiag.elements = sysDiag.elements.filter(e => !elIDs.includes(e.id));
                sysDiag.bonds = sysDiag.bonds.filter(b => !this.checkBondIDs(elBonds, b));
                sysDiag.setSelection([], []);
            }
            sysDiag.updateGraph();
            sysDiag.updateMenus();
        }

        // undo/redo for changing a selection
        public urDoChangeSelection(elIDsToAdd: number[], edgesToAdd: string[], elIDsToRemove: number[], edgesToRemove: string[], isUndo: boolean) {
            let diagram = this.getGraphByIndex(window.tabNum);
            let addToSelectionEdges = this.parseEdgeIDStrings(edgesToAdd);
            let removeFromSelectionEdges = this.parseEdgeIDStrings(edgesToRemove);
            // toggles whether the elements/edges are added or removed based on whether we're undoing or redoing
            let elAddSet = isUndo ? elIDsToRemove : elIDsToAdd;
            let elRemoveSet = isUndo ? elIDsToAdd : elIDsToRemove;
            let edgeAddSet = isUndo ? removeFromSelectionEdges : addToSelectionEdges;
            let edgeRemoveSet = isUndo ? addToSelectionEdges : removeFromSelectionEdges;
            diagram.selectedElements = (diagram.selectedElements as GraphElement[]).concat(diagram.elements.filter(e => elAddSet.includes(e.id)));
            diagram.selectedBonds = diagram.selectedBonds.concat(diagram.bonds.filter(b => this.checkBondIDs(edgeAddSet, b)));
            diagram.selectedElements = diagram.selectedElements.filter(e => !elRemoveSet.includes(e.id));
            diagram.selectedBonds = diagram.selectedBonds.filter(b => !this.checkBondIDs(edgeRemoveSet, b));
            diagram.updateGraph();
            diagram.updateMenus();
        }

        // undo/redo for moving a selection
        public urDoMoveSelection(elements: number[], xOffset: number, yOffset: number, isUndo: boolean) {
            let diagram = this.getGraphByIndex(window.tabNum);
            // adds or substracts the recorded offset based on whether we're undoing or redoing
            diagram.elements.filter(e => elements.includes(e.id)).forEach(e => {
                e.x = e.x + (isUndo ? -1 : 1) * xOffset;
                e.y = e.y + (isUndo ? -1 : 1) * yOffset;
            });
            diagram.updateGraph();
        }

        // undo/redo for changing a selection's velocity
        public urDoChangeSelectionVelocity(elIDs: number[], edgeIDs: string[], velID: number, prevVelVals: number[], isUndo: boolean) {
            let sysDiag = window.systemDiagram;
            let bondIDs = this.parseEdgeIDStrings(edgeIDs);
            // set the velocity of edges/elements to either the new velocity or their previous velocity depending on whether we're undoing or redoing
            sysDiag.elements.filter(e => elIDs.includes(e.id)).forEach(e => e.velocity = isUndo ? prevVelVals[elIDs.findIndex(i => i == e.id)] : velID);
            sysDiag.bonds.filter(b => this.checkBondIDs(bondIDs, b)).forEach(b => b.velocity = isUndo ? prevVelVals[elIDs.length
                + this.checkBondIDs(bondIDs, b).velID] : velID);
            sysDiag.updateGraph();
            sysDiag.updateVelocityMenu();
        }

        // undo/redo for changing a selection's modifier
        public urDoChangeSelectionModifier(elIDs: number[], modID: number, modVal: boolean, prevModVals: boolean[], isUndo: boolean) {
            let sysDiag = window.systemDiagram;
            let backend = this;

            elIDs.forEach(function (id, i) {
                let el = sysDiag.elements.find(e => e.id == id);
                if (isUndo) {
                    // if undo, reverse modifier addition or removal in selected elements
                    backend.setModifierNoUR(el, modID, prevModVals[i]);
                } else {
                    // if redo, enact modifier addition or removal in selected elements
                    backend.setModifierNoUR(el, modID, modVal);
                }
            });

            sysDiag.updateGraph();
            sysDiag.updateModifierMenu();
        }

        // copy then delete the current selection
        public cut() {
            this.getSystemDiagramDisplay().copySelection();
            this.getSystemDiagramDisplay().deleteSelection();
        }

        // copy the current selection
        public copy() {
            this.getSystemDiagramDisplay().copySelection();
        }

        // paste the current selection
        public paste() {
            this.getSystemDiagramDisplay().paste();
        }

        // delete the current selection, bringing up the confirmation modal if needsConfirmation is true and multiple
        // elements/edges are being deleted
        public delete(needsConfirmation = true) {
            this.getSystemDiagramDisplay().deleteSelection(needsConfirmation);
        }

        // returns true if the system diagram has elements/bonds or any bond graph has been generated
        public hasExistingWork(): boolean {
            const hasElements = (window.systemDiagram?.elements?.length ?? 0) > 0;
            const hasBonds = (window.systemDiagram?.bonds?.length ?? 0) > 0;
            const hasBondGraphs =
                (window.unsimpBG?.elements?.length ?? 0) > 0 ||
                (window.simpBG?.elements?.length ?? 0) > 0 ||
                (window.causalBG?.elements?.length ?? 0) > 0;
            return hasElements || hasBonds || hasBondGraphs;
        }

        // clears all generated bond graph SVG contents and references
        public clearBondGraphs() {
            window.unsimpBGSVG?.selectAll("*").remove();
            window.simpBGSVG?.selectAll("*").remove();
            window.causalBGSVG?.selectAll("*").remove();
            window.unsimpBG = null;
            window.simpBG = null;
            window.causalBG = null;
            window.tabNum = "1";
        }

        // selects all elements/edges in the canvas and deletes them without confirmation, and clears all bond graphs
        public clear() {
            window.filePath = null;
            const sysDiag = this.getSystemDiagramDisplay();
            if (sysDiag && (sysDiag.elements.length > 0 || sysDiag.bonds.length > 0)) {
                sysDiag.selectAll();
                sysDiag.deleteSelection(false);
            }
            this.clearBondGraphs();
        }

        // set a modifier to a value for a given element without doing any undo/redo
        setModifierNoUR(el: SystemDiagramElement, i: number, value: boolean) {
            if (value) { // adding modifier
                if (ElementNamespace.getElementType(el.type)?.allowedModifiers.includes(i) && !el.modifiers.includes(i)) {
                    el.modifiers.push(i);
                }
            } else { // removing modifiers
                if (el.modifiers.includes(i)) {
                    el.modifiers.splice(el.modifiers.indexOf(i), 1);
                }
            }
        }

        // sets the modifier for the current selection
        public setModifier(i: number, value: boolean) {
            // save current modifier values
            let prevModVals = window.systemDiagram.selectedElements.map(e => e.modifiers.includes(i));

            // set the modifier for each selected element
            for (const el of window.systemDiagram.selectedElements) {
                this.setModifierNoUR(el, i, value);
            }

            // update the graph and save action for undo/redo
            window.systemDiagram.updateGraph();
            DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelectionModifier", window.systemDiagram.selectedElements.map(e => e.id), i, value, prevModVals);
            window.systemDiagram.updateModifierMenu();
        }

        // set the velocity of all changeable elements in selection to a given velocity ID
        public async setVelocity(velocity: number) {
            const changeable = window.systemDiagram.selectedElements.filter(e =>
                ElementNamespace.getElementType(e.type)?.velocityAllowed);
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
            await DotNet.invokeMethodAsync("BoGLWeb", "URChangeSelectionVelocity", ...window.systemDiagram.listToIDObjects(changeable), velocity, prevVelVals);
        }

        // set the zoom of the graph to i (0 to 100), used by the zoom slider
        public setZoom(i: number) {
            let graph = this.getGraphByIndex(window.tabNum);
            let windowDim = graph.svg.node().parentElement.getBoundingClientRect();

            // calculate the x and y offsets needed to keep the window centered on its current center while zooming
            let xOffset = (graph.prevScale * 100 - i) * (graph.svgX - graph.initXPos) / ((graph.prevScale + (i > graph.prevScale ? 0.01 : -0.01)) * 100);
            let yOffset = (graph.prevScale * 100 - i) * (graph.svgY - graph.initYPos) / ((graph.prevScale + (i > graph.prevScale ? 0.01 : -0.01)) * 100);

            // only translate and scale if the zoom value has changed
            if (graph.prevScale * 100 - i != 0) {
                graph.changeScale(windowDim.width / 2 - (windowDim.width / 2 - graph.svgX) - xOffset, windowDim.height / 2 - (windowDim.height / 2 - graph.svgY) - yOffset, i / 100);
            }
        }

        // change the recorded tab number and set the zoom slider to the new graph's zoom value
        public setTab(key: string) {
            window.tabNum = key;
            DotNet.invokeMethodAsync("BoGLWeb", "SetScale", this.getGraphByIndex(key).prevScale);
        }

        // get the graph display object for a given tab ID (1 to 4)
        public getGraphByIndex(i: string) {
            if (i == "1") {
                return window.systemDiagram;
            } else if (i == "2") {
                return window.unsimpBG;
            } else if (i == "3") {
                return window.simpBG;
            } else {
                return window.causalBG;
            }
        }

        // render equation strings in DOM elements with particular IDs (match string to ID by list index)
        public renderEquations(ids: string[], eqStrings: string[]) {
            for (let i = 0; i < ids.length; i++) {
                let parent = document.getElementById(ids[i]);
                if (!parent) continue;
                let html = katex.renderToString(eqStrings[i], {
                    throwOnError: false
                });
                parent.innerHTML = html;
            }
        }

        // copies text to the clipboard
        public textToClipboard(text: string) {
            navigator.clipboard.writeText(text);
        }

        // closes a given menu and all its submenus
        public closeMenu(menuName: string) {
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

    // returns a backend manager object
    export function getBackendManager(): BackendManager {
        return new BackendManager();
    }
}
