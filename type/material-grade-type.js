/**
 * MaterialGrade defines the structural properties of a wood grade used in CLT.
 * Properties are in MPa unless noted.
 */
class MaterialGrade {
    /**
     * @param {string} name - Grade name (e.g. MGP10, MGP12, F17)
     * @param {number} E0    - MOE parallel to grain (MPa)
     * @param {number} E90   - MOE perpendicular to grain (MPa)
     * @param {number} G     - Shear modulus (MPa)
     */
    constructor(name, E0, E90, G) {
        this.name = name;
        this.E0   = E0;    // Modulus of Elasticity parallel (MPa)
        this.E90  = E90;   // Modulus of Elasticity perpendicular (MPa)
        this.G    = G;     // Shear Modulus (MPa)
    }

    toString() {
        return `${this.name} (E0=${this.E0}, E90=${this.E90}, G=${this.G})`;
    }
}

/**
 * Predefined material grades catalogue.
 * Values based on standard Australian/NZ structural timber grades.
 */
const MATERIAL_GRADES = {
    MGP10: new MaterialGrade('MGP10', 10000, 300,  650),
    MGP12: new MaterialGrade('MGP12', 12700, 400,  800),
    MGP15: new MaterialGrade('MGP15', 15900, 530, 1000),
    F17:   new MaterialGrade('F17',   14000, 465,  880),
    F27:   new MaterialGrade('F27',   18500, 610, 1160),
};