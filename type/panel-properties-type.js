/**
 * PanelPropertiesType is the result object returned by PanelProperties.calculate().
 */
class PanelPropertiesType {
    constructor() {
        /** @type {CLTLayerPropertiesType[]} */
        this.layers = [];

        this.method          = '';    // 'Shear Analogy' | 'Gamma'
        this.bEff            = 0;    // mm

        // ── Bending stiffness ───────────────────────────────────────────────
        this.EI              = 0;    // Effective EI  (N·mm²)
        this.EI_per_m        = 0;    // EI per metre width (N·mm²/m)

        // ── Shear stiffness (Shear Analogy) ─────────────────────────────────
        this.GA              = null; // Effective GA  (N) — Shear Analogy only
        this.GA_per_m        = null;

        // ── Section modulus ──────────────────────────────────────────────────
        this.W_top           = 0;    // Effective section modulus at top face  (mm³)
        this.W_bot           = 0;    // Effective section modulus at bottom face (mm³)

        // ── Geometry summary ─────────────────────────────────────────────────
        this.totalThickness  = 0;    // mm
        this.layerCount      = 0;

        // ── Gamma method specifics ──────────────────────────────────────────
        this.gammaValues     = null; // γ array — Gamma method only
    }
}