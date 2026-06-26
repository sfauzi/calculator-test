/**
 * This class to organize the input data for panel calculation
 * To Render the input data, you can use the following code:
 * 
 * const panelProperties = new PanelProperties();
 */

/**
 * calculator.js — UI Controller
 * Reads inputs → builds CLTLayupType → calls PanelProperties → renders results.
 */

// ── State ────────────────────────────────────────────────────────────────────
let currentMethod = 'shear'; // 'shear' | 'gamma'

// ── Bootstrap ────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    buildGradeOptions();
    attachListeners();
    updateLayerCount();
    switchMethod('shear');
});

// ── UI Helpers ───────────────────────────────────────────────────────────────
function buildGradeOptions() {
    const sel = document.getElementById('grade');
    Object.keys(MATERIAL_GRADES).forEach(key => {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = key;
        if (key === 'MGP10') opt.selected = true;
        sel.appendChild(opt);
    });
}

function attachListeners() {
    document.getElementById('totalLayers').addEventListener('change', updateLayerCount);
    document.getElementById('thicknessEachLayer').addEventListener('change', updateLayerTable);
    document.getElementById('method').addEventListener('change', e => switchMethod(e.target.value));
    document.getElementById('btnCalculate').addEventListener('click', runCalculation);
}

function switchMethod(method) {
    currentMethod = method;
    const isShear = method === 'shear';

    document.getElementById('shearInputs').style.display  = isShear ? '' : 'none';
    document.getElementById('gammaInputs').style.display  = isShear ? 'none' : '';
    document.getElementById('shearOutput').style.display  = 'none';
    document.getElementById('gammaOutput').style.display  = 'none';
    document.getElementById('commonOutput').style.display = 'none';
    document.getElementById('errorBox').style.display     = 'none';

    // Adjust layer count constraints
    const layerSel = document.getElementById('totalLayers');
    if (isShear) {
        // 3–9 any odd number
        layerSel.innerHTML = [3,5,7,9].map(n =>
            `<option value="${n}"${n===5?' selected':''}>${n}</option>`
        ).join('');
    } else {
        // Gamma: only 3 or 5
        layerSel.innerHTML = [3,5].map(n =>
            `<option value="${n}"${n===5?' selected':''}>${n}</option>`
        ).join('');
    }
    updateLayerCount();
}

function updateLayerCount() {
    const n         = parseInt(document.getElementById('totalLayers').value) || 5;
    const thickness = parseFloat(document.getElementById('thicknessEachLayer').value) || 35;
    buildLayerTable(n, thickness);
}

function updateLayerTable() {
    const n         = parseInt(document.getElementById('totalLayers').value) || 5;
    const thickness = parseFloat(document.getElementById('thicknessEachLayer').value) || 35;
    buildLayerTable(n, thickness);
}

/**
 * Builds the editable layer table.
 * Default orientation alternates 0°/90°/0°…
 */
function buildLayerTable(n, defaultThickness) {
    const tbody = document.getElementById('layerTableBody');
    tbody.innerHTML = '';

    for (let i = 1; i <= n; i++) {
        const orientation = (i % 2 === 1) ? 0 : 90; // 0° for odd layers
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="text-center align-middle fw-semibold text-white">Layer ${i}</td>
            <td>
                <input type="number" class="form-control form-control-sm layer-thickness"
                       value="${defaultThickness}" min="1" step="1"
                       data-layer="${i}">
            </td>
            <td>
                <select class="form-select form-select-sm layer-orientation" data-layer="${i}">
                    <option value="0"${orientation===0?' selected':''}>0° (Longitudinal →)</option>
                    <option value="90"${orientation===90?' selected':''}>90° (Transverse ↑)</option>
                </select>
            </td>`;
        tbody.appendChild(row);
    }
}

// ── Calculation ───────────────────────────────────────────────────────────────
function runCalculation() {
    const errorBox = document.getElementById('errorBox');
    errorBox.style.display = 'none';

    try {
        // ── Read inputs ──────────────────────────────────────────────────
        const gradeName = document.getElementById('grade').value;
        const grade     = MATERIAL_GRADES[gradeName];
        const bEff      = parseFloat(document.getElementById('bEff').value) || 1000;
        const n         = parseInt(document.getElementById('totalLayers').value);

        const thicknessInputs    = document.querySelectorAll('.layer-thickness');
        const orientationInputs  = document.querySelectorAll('.layer-orientation');

        const layers = [];
        for (let i = 0; i < n; i++) {
            const t   = parseFloat(thicknessInputs[i].value) || 35;
            const ori = parseInt(orientationInputs[i].value);
            layers.push(new CLTLayerType(i + 1, t, ori, grade));
        }

        const layup = new CLTLayupType(`${n}-layer CLT (${gradeName})`, layers, bEff);

        // ── Select method & calculate ────────────────────────────────────
        let panelProps;
        if (currentMethod === 'shear') {
            panelProps = new ShearAnalogyMethod().calculate(layup);
        } else {
            const span = parseFloat(document.getElementById('gammaSpan').value) * 1000 || 5000; // m→mm
            panelProps = new GammaMethod(span).calculate(layup);
        }

        // ── Render ───────────────────────────────────────────────────────
        renderResults(layup, panelProps);

    } catch (err) {
        errorBox.textContent = '⚠ ' + err.message;
        errorBox.style.display = 'block';

        document.getElementById('shearOutput').style.display  = 'none';
        document.getElementById('gammaOutput').style.display  = 'none';
        document.getElementById('commonOutput').style.display = 'none';
    }
}

// ── Rendering ─────────────────────────────────────────────────────────────────
function fmt(val, dec = 2) {
    if (val == null) return '—';
    return Number(val).toLocaleString('en-AU', { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

function renderResults(layup, props) {
    renderLayupSummary(layup);
    renderLayerTable(props);
    renderCommonOutput(props);

    if (props.method === 'Shear Analogy') {
        renderShearOutput(props);
        document.getElementById('shearOutput').style.display  = '';
        document.getElementById('gammaOutput').style.display  = 'none';
    } else {
        renderGammaOutput(props);
        document.getElementById('shearOutput').style.display  = 'none';
        document.getElementById('gammaOutput').style.display  = '';
    }
    document.getElementById('commonOutput').style.display = '';
}

function renderLayupSummary(layup) {
    document.getElementById('outLayupName').textContent       = layup.name;
    document.getElementById('outOrientation').textContent     = layup.orientationLabel;
    document.getElementById('outTotalThickness').textContent  = `${layup.totalThickness} mm`;
    document.getElementById('outBeff').textContent            = `${layup.bEff} mm`;
    document.getElementById('outSymmetric').textContent       = layup.isSymmetric() ? '✓ Yes' : '✗ No';
}

function renderLayerTable(props) {
    const tbody = document.getElementById('resultLayerBody');
    tbody.innerHTML = '';
    props.layers.forEach(lp => {
        const gammaCell = lp.gamma != null
            ? `<td class="text-end text-white">${fmt(lp.gamma, 4)}</td>`
            : '';
        tbody.innerHTML += `
        <tr>
            <td class="text-center fw-semibold text-white">Layer ${lp.layerIndex}</td>
            <td class="text-end text-white">${lp.thickness}</td>
            <td class="text-center text-white">${lp.orientation}°</td>
            <td class="text-end text-white">${fmt(lp.E, 0)}</td>
            <td class="text-end text-white">${fmt(lp.zMid, 2)}</td>
            <td class="text-end text-white">${fmt(lp.EI_self / 1e9, 4)}</td>
            <td class="text-end text-white">${fmt(lp.EI_steiner / 1e9, 4)}</td>
            <td class="text-end fw-semibold text-white">${fmt(lp.EI_total / 1e9, 4)}</td>
            ${gammaCell}
        </tr>`;
    });

    // Show/hide gamma column header
    const gammaHeader = document.getElementById('thGamma');
    if (gammaHeader) gammaHeader.style.display = props.method === 'Gamma' ? '' : 'none';
    tbody.querySelectorAll('tr').forEach(tr => {
        // sync gamma cells visibility
    });
}

function renderCommonOutput(props) {
    document.getElementById('outEI').textContent       = fmt(props.EI / 1e9, 3)      + ' ×10⁹ N·mm²';
    document.getElementById('outEIpm').textContent     = fmt(props.EI_per_m / 1e9, 3) + ' ×10⁹ N·mm²/m';
    document.getElementById('outWtop').textContent     = fmt(props.W_top / 1e3, 3)    + ' ×10³ mm³';
    document.getElementById('outWbot').textContent     = fmt(props.W_bot / 1e3, 3)    + ' ×10³ mm³';
}

function renderShearOutput(props) {
    document.getElementById('outGA').textContent    = props.GA     != null ? fmt(props.GA / 1e3, 2)    + ' ×10³ N' : '—';
    document.getElementById('outGApm').textContent  = props.GA_per_m != null ? fmt(props.GA_per_m / 1e3, 2) + ' ×10³ N/m' : '—';
}

function renderGammaOutput(props) {
    if (!props.gammaValues) return;
    const list = document.getElementById('outGammaList');
    list.innerHTML = props.gammaValues
        .map((g, i) => `<li class="list-group-item d-flex justify-content-between">
            <span>γ<sub>${i + 1}</sub> (Layer ${i + 1})</span>
            <strong>${fmt(g, 6)}</strong>
        </li>`)
        .join('');
}