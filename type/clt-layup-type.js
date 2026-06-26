/**
 * CLTLayupType holds the full layer stack that defines a CLT panel cross-section.
 *
 * Layers are ordered top → bottom (index 1 = top).
 */
class CLTLayupType {
    /**
     * @param {string}         name  - Descriptive name, e.g. "5-layer CLT"
     * @param {CLTLayerType[]} layers
     * @param {number}         bEff  - Effective width (mm), default 1000 mm
     */
    constructor(name = 'CLT Layup', layers = [], bEff = 1000) {
        this.name   = name;
        /** @type {CLTLayerType[]} */
        this.layers = layers;
        this.bEff   = bEff; // mm
    }

    /** Total number of layers */
    get layerCount() { return this.layers.length; }

    /** Total panel thickness (mm) */
    get totalThickness() {
        return this.layers.reduce((sum, l) => sum + l.thickness, 0);
    }

    /** Returns a copy of the layers array */
    getLayers() { return [...this.layers]; }

    /**
     * Computes the z-coordinate of each layer's centroid measured from the
     * panel centroidal axis (positive downward).
     *
     * @returns {{ layer: CLTLayerType, zBot: number, zTop: number, zMid: number }[]}
     */
    getLayerGeometry() {
        const H  = this.totalThickness;
        let zTop = -H / 2; // distance from mid-plane (top of panel = -H/2)
        return this.layers.map(layer => {
            const zBot = zTop + layer.thickness;
            const zMid = (zTop + zBot) / 2;
            const geo  = { layer, zTop, zBot, zMid };
            zTop = zBot;
            return geo;
        });
    }

    /** Layup orientation string e.g. "0°/90°/0°/90°/0°" */
    get orientationLabel() {
        return this.layers.map(l => `${l.orientation}°`).join('/');
    }

    /**
     * Validates symmetric layup (mirror from centre).
     * Required for Shear Analogy.
     */
    isSymmetric() {
        const n = this.layers.length;
        for (let i = 0; i < Math.floor(n / 2); i++) {
            const top = this.layers[i];
            const bot = this.layers[n - 1 - i];
            if (top.thickness   !== bot.thickness   ||
                top.orientation !== bot.orientation ||
                top.grade.name  !== bot.grade.name) {
                return false;
            }
        }
        return true;
    }
}