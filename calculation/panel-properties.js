/**
 * PanelProperties — Abstract base
 * Concrete subclasses implement the calculate() method.
 *
 * Usage:
 *   const result = new ShearAnalogyMethod().calculate(layup);  // PanelPropertiesType
 *   const result = new GammaMethod(span).calculate(layup);     // PanelPropertiesType
 */
class PanelProperties {
    /**
     * @param {CLTLayupType} cltLayup
     * @returns {PanelPropertiesType}
     */
    calculate(cltLayup) {
        throw new Error('calculate() must be implemented by subclass');
    }
}

// ════════════════════════════════════════════════════════════════════════════
// SHEAR ANALOGY METHOD (3–9 layers, symmetric layup required)
// ════════════════════════════════════════════════════════════════════════════
class ShearAnalogyMethod extends PanelProperties {
    /**
     * @param {CLTLayupType} cltLayup
     * @returns {PanelPropertiesType}
     */
    calculate(cltLayup) {
        const n = cltLayup.layerCount;
        if (n < 3 || n > 9) {
            throw new Error(`Shear Analogy supports 3–9 layers. Got ${n}.`);
        }
        if (!cltLayup.isSymmetric()) {
            throw new Error('Shear Analogy requires a symmetric layup (layers must mirror top-to-bottom).');
        }

        const bEff   = cltLayup.bEff;          // mm
        const geos   = cltLayup.getLayerGeometry();
        const result = new PanelPropertiesType();
        result.method         = 'Shear Analogy';
        result.bEff           = bEff;
        result.totalThickness = cltLayup.totalThickness;
        result.layerCount     = n;

        // ── Per-layer stiffness ───────────────────────────────────────────
        let EI_total = 0;

        result.layers = geos.map(({ layer, zTop, zBot, zMid }) => {
            const t   = layer.thickness;
            const E   = layer.E;               // MPa
            const b   = bEff;                  // mm

            const I_self    = (b * t ** 3) / 12;        // mm⁴
            const A         = b * t;                     // mm²
            const EI_self   = E * I_self;                // N·mm²
            const EI_steiner = E * A * zMid ** 2;       // N·mm²
            const EI_lyr    = EI_self + EI_steiner;

            EI_total += EI_lyr;

            const lp            = new CLTLayerPropertiesType();
            lp.layerIndex       = layer.index;
            lp.thickness        = t;
            lp.orientation      = layer.orientation;
            lp.E                = E;
            lp.zTop             = zTop;
            lp.zBot             = zBot;
            lp.zMid             = zMid;
            lp.EI_self          = EI_self;
            lp.EI_steiner       = EI_steiner;
            lp.EI_total         = EI_lyr;
            return lp;
        });

        result.EI       = EI_total;                      // N·mm²
        result.EI_per_m = EI_total / (bEff / 1000);     // N·mm²/m

        // ── Effective shear stiffness (Shear Analogy 2-beam model) ────────
        // GA_eff = (sum(Ei*Ai*zi))² / sum(Ei*Ai*zi² / (G_i * A_i / b))
        // Simplified planar version: GA = G * A_cross for transverse layers
        // Here we use the standard CLT shear stiffness formula:
        //   1/GA_eff = sum_i( t_i / (G_i * b) )  for cross layers only
        let inv_GA = 0;
        geos.forEach(({ layer }) => {
            if (layer.orientation === 90) {
                // cross layer contributes to shear
                inv_GA += layer.thickness / (layer.grade.G * bEff);
            }
        });
        result.GA       = inv_GA > 0 ? 1 / inv_GA : null;  // N
        result.GA_per_m = result.GA != null ? result.GA / (bEff / 1000) : null;

        // ── Section moduli ────────────────────────────────────────────────
        const H2 = cltLayup.totalThickness / 2;  // distance to extreme fibre
        result.W_top = EI_total / (this._extremeFibreE(geos, 'top') * H2);
        result.W_bot = EI_total / (this._extremeFibreE(geos, 'bot') * H2);

        return result;
    }

    /** E of the outermost layer (top or bottom) */
    _extremeFibreE(geos, face) {
        return face === 'top' ? geos[0].layer.E : geos[geos.length - 1].layer.E;
    }
}

// ════════════════════════════════════════════════════════════════════════════
// GAMMA (γ) METHOD — EN 16351 / Timber Frame approach (3 or 5 layers only)
// ════════════════════════════════════════════════════════════════════════════
class GammaMethod extends PanelProperties {
    /**
     * @param {number} span - Design span in mm (used for γ calculation)
     */
    constructor(span = 5000) {
        super();
        this.span = span;   // mm
    }

    /**
     * @param {CLTLayupType} cltLayup
     * @returns {PanelPropertiesType}
     */
    calculate(cltLayup) {
        const n = cltLayup.layerCount;
        if (n !== 3 && n !== 5) {
            throw new Error(`Gamma Method only supports 3 or 5 layers. Got ${n}.`);
        }

        const bEff   = cltLayup.bEff;
        const geos   = cltLayup.getLayerGeometry();
        const L      = this.span;            // mm
        const result = new PanelPropertiesType();
        result.method         = 'Gamma';
        result.bEff           = bEff;
        result.totalThickness = cltLayup.totalThickness;
        result.layerCount     = n;

        // Identify longitudinal (0°) layers — they carry bending
        // γ for the OUTER longitudinal layers is calculated via EN formula;
        // inner longitudinal layers get γ = 1; cross layers get γ = 0.
        const gammas = this._computeGammas(geos, bEff, L);

        // ── EI_eff = Σ γ_i · E_i · A_i · z_i² + Σ E_i · I_self_i  ──────
        let EI_eff = 0;

        result.layers = geos.map(({ layer, zTop, zBot, zMid }, idx) => {
            const t        = layer.thickness;
            const E        = layer.E;
            const b        = bEff;
            const gamma    = gammas[idx];

            const A        = b * t;
            const I_self   = (b * t ** 3) / 12;
            const EI_self  = E * I_self;
            const EI_gamma = gamma * E * A * zMid ** 2;
            const EI_lyr   = EI_self + EI_gamma;

            EI_eff += EI_lyr;

            const lp          = new CLTLayerPropertiesType();
            lp.layerIndex     = layer.index;
            lp.thickness      = t;
            lp.orientation    = layer.orientation;
            lp.E              = E;
            lp.zTop           = zTop;
            lp.zBot           = zBot;
            lp.zMid           = zMid;
            lp.gamma          = gamma;
            lp.EI_self        = EI_self;
            lp.EI_steiner     = EI_gamma;
            lp.EI_total       = EI_lyr;
            lp.EI_eff         = EI_lyr;
            return lp;
        });

        result.EI          = EI_eff;
        result.EI_per_m    = EI_eff / (bEff / 1000);
        result.gammaValues = gammas;
        result.GA          = null; // not computed in Gamma method
        result.GA_per_m    = null;

        const H2          = cltLayup.totalThickness / 2;
        result.W_top      = EI_eff / (geos[0].layer.E * H2);
        result.W_bot      = EI_eff / (geos[geos.length - 1].layer.E * H2);

        return result;
    }

    /**
     * Compute γ coefficient for each layer.
     * Outer longitudinal layers: γ_i = 1 / (1 + π²·E_i·A_i·a_i / (G_cross·A_cross·L²))
     * Inner longitudinal layers (centre of 5-layer): γ = 1
     * Cross layers: γ = 0
     *
     * @returns {number[]}
     */
    _computeGammas(geos, bEff, L) {
        const n      = geos.length;
        const gammas = new Array(n).fill(0);

        if (n === 3) {
            // Layer indices: 0=long, 1=cross, 2=long
            // Cross layer shear stiffness
            const crossGeo = geos[1];
            const G_cross  = crossGeo.layer.grade.G;        // MPa
            const t_cross  = crossGeo.layer.thickness;      // mm
            const K_cross  = G_cross * bEff / t_cross;      // N/mm per mm width → N/mm²

            [0, 2].forEach(i => {
                const { layer, zMid } = geos[i];
                const E_i = layer.E;
                const A_i = bEff * layer.thickness;
                const a_i = Math.abs(zMid);
                // EN formula
                gammas[i] = 1 / (1 + (Math.PI ** 2 * E_i * A_i * a_i) / (K_cross * L ** 2));
            });
            gammas[1] = 0; // cross layer

        } else if (n === 5) {
            // Layer indices: 0=long, 1=cross, 2=long(centre), 3=cross, 4=long
            // Two cross layers
            const getK = (geoItem) => {
                const { layer } = geoItem;
                return layer.grade.G * bEff / layer.thickness;
            };

            const K1 = getK(geos[1]); // top cross layer
            const K2 = getK(geos[3]); // bottom cross layer

            // Outer longitudinal layers (0 and 4): use nearest cross layer K
            [0, 4].forEach(i => {
                const { layer, zMid } = geos[i];
                const K = i === 0 ? K1 : K2;
                const E_i = layer.E;
                const A_i = bEff * layer.thickness;
                const a_i = Math.abs(zMid);
                gammas[i] = 1 / (1 + (Math.PI ** 2 * E_i * A_i * a_i) / (K * L ** 2));
            });

            gammas[2] = 1; // centre longitudinal layer
            gammas[1] = 0; // cross layers
            gammas[3] = 0;
        }

        return gammas;
    }
}