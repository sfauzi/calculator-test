/**
 * CLTLayerType represents a single lamella/plank layer in a CLT panel.
 *
 * @property {number}        index       - 1-based layer number (top = 1)
 * @property {number}        thickness   - Layer thickness in mm
 * @property {number}        orientation - 0 = longitudinal (parallel), 90 = transverse
 * @property {MaterialGrade} grade       - Structural grade for this layer
 */
class CLTLayerType {
    /**
     * @param {number}        index
     * @param {number}        thickness   mm
     * @param {number}        orientation 0 | 90
     * @param {MaterialGrade} grade
     */
    constructor(index, thickness, orientation, grade) {
        this.index       = index;
        this.thickness   = thickness;   // mm
        this.orientation = orientation; // 0° or 90°
        this.grade       = grade;
    }

    /** Effective MOE for this layer based on orientation (MPa) */
    get E() {
        return this.orientation === 0 ? this.grade.E0 : this.grade.E90;
    }

    /** Label string: e.g. "Layer 1  0°" */
    get label() {
        return `Layer ${this.index}  ${this.orientation}°`;
    }

    toString() {
        return `${this.label} | t=${this.thickness}mm | E=${this.E} MPa`;
    }
}