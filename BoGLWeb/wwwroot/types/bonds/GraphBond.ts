import { GraphElement } from "../elements/GraphElement";

// provides the UI with information about a connection in a system diagram or bond in a bond graph
export class GraphBond {
    source: GraphElement;
    target: GraphElement;
    velocity: number; // set to 0 for bond graph bonds
    leverOffset: number | null; // horizontal offset in [-72, 72] px along Lever beam (null = unset)
    leverArm: string; // signed distance modulus e.g. "-d1", "d2", "0.5", "0", ""

    constructor(source: GraphElement, target: GraphElement, velocity = 0, leverOffset: number | null = null, leverArm: string = "") {
        this.source = source;
        this.target = target;
        this.velocity = velocity;
        this.leverOffset = leverOffset;
        this.leverArm = leverArm ?? "";
    }

    copy(source: GraphElement, target: GraphElement) {
        return new GraphBond(source, target, this.velocity, this.leverOffset, this.leverArm);
    }
}