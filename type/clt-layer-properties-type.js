/**
 * CLTLayerPropertiesType stores the computed structural properties for one layer.
 */
class CLTLayerPropertiesType {
    constructor() {
        this.layerIndex  = 0;
        this.thickness   = 0;   // mm
        this.orientation = 0;   // 0 or 90
        this.E           = 0;   // MOE (MPa)
        this.zMid        = 0;   // centroid distance from panel mid-plane (mm)
        this.zTop        = 0;   // top face z (mm)
        this.zBot        = 0;   // bottom face z (mm)

        // Shear Analogy results
        this.EI_self     = 0;   // E * I_self  (N·mm²)
        this.EI_steiner  = 0;   // E * A * z²  (N·mm²)
        this.EI_total    = 0;   // EI_self + EI_steiner

        // Gamma Method results
        this.gamma       = null; // γ coefficient (Gamma method, null if not computed)
        this.EI_eff      = 0;   // γ·E·A·z² + E·I_self
    }
}