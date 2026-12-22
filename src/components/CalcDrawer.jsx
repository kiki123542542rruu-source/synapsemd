import { useState } from 'react';

const n = (v) => {
  const f = parseFloat(v);
  return Number.isFinite(f) ? f : null;
};

export default function CalcDrawer({ open, onClose }) {
  const [f, setF] = useState({
    na: '', cl: '', hco3: '',
    cna: '', glu: '',
    ona: '', oglu: '', obun: '', omsm: '',
    pao2: '', paco2: '',
    cer: '', eer: '',
    sens: '90', spec: '90', prev: '1',
  });
  if (!open) return null;

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  // 1. Anion Gap + Winter's
  const na = n(f.na), cl = n(f.cl), hco3 = n(f.hco3);
  const agRes = na !== null && cl !== null && hco3 !== null
    ? (() => {
        const ag = na - (cl + hco3);
        const wLo = 1.5 * hco3 + 8 - 2;
        const wHi = 1.5 * hco3 + 8 + 2;
        return `AG = ${ag.toFixed(1)} (${ag > 12 ? 'HIGH' : 'Normal'}) · Winter's PaCO2: ${wLo.toFixed(1)}–${wHi.toFixed(1)} mm Hg`;
      })()
    : "Enter Na+, Cl−, HCO3− to compute AG & Winter's.";

  // 2. Corrected Na
  const cna = n(f.cna), glu = n(f.glu);
  const cnaRes = cna !== null && glu !== null
    ? `Corrected Na+ ≈ ${(cna + 1.6 * ((glu - 100) / 100)).toFixed(1)} mEq/L`
    : 'Formula: Na + 1.6 × ((Glucose − 100) / 100)';

  // 3. Osmolar Gap
  const ona = n(f.ona), oglu = n(f.oglu), obun = n(f.obun), omsm = n(f.omsm);
  const osmRes = ona !== null && oglu !== null && obun !== null && omsm !== null
    ? (() => {
        const calc = 2 * ona + oglu / 18 + obun / 2.8;
        const gap = omsm - calc;
        return `Calc = ${calc.toFixed(1)} · Gap = ${gap.toFixed(1)} (${gap > 10 ? 'ELEVATED' : 'Normal'})`;
      })()
    : 'Gap > 10 suggests toxic alcohol / unmeasured osmole.';

  // 4. A-a Gradient
  const pao2 = n(f.pao2), paco2 = n(f.paco2);
  const aaRes = pao2 !== null && paco2 !== null
    ? (() => {
        const pAO2 = 150 - paco2 / 0.8;
        const aa = pAO2 - pao2;
        return `PAO2 = ${pAO2.toFixed(1)} · A-a Gradient = ${aa.toFixed(1)} mm Hg`;
      })()
    : 'PAO2 = 150 − (PaCO2 / 0.8) · PJP steroid cutoff ≥ 35';

  // 5. NNT / ARR / RRR
  const cer = n(f.cer), eer = n(f.eer);
  const nntRes = cer !== null && eer !== null
    ? (() => {
        const arr = (cer - eer) / 100;
        const rrr = cer !== 0 ? ((cer - eer) / cer) * 100 : 0;
        if (arr > 0) return `ARR = ${(arr * 100).toFixed(1)}% · RRR = ${rrr.toFixed(1)}% · NNT = ${(1 / arr).toFixed(1)}`;
        if (arr < 0) return `ARI = ${(Math.abs(arr) * 100).toFixed(1)}% · NNH = ${(1 / Math.abs(arr)).toFixed(1)}`;
        return 'ARR = 0% (no difference)';
      })()
    : 'NNT = 1 / ARR (use decimal rates, never RRR).';

  // 6. PPV / NPV 2x2 calculator
  const sens = n(f.sens), spec = n(f.spec), prev = n(f.prev);
  const ppvRes = sens !== null && spec !== null && prev !== null && prev > 0 && prev < 100
    ? (() => {
        const s = sens / 100, sp = spec / 100, p = prev / 100;
        const tp = s * p, fp = (1 - sp) * (1 - p);
        const tn = sp * (1 - p), fn = (1 - s) * p;
        const ppv = (tp / (tp + fp)) * 100;
        const npv = (tn / (tn + fn)) * 100;
        return `PPV = ${ppv.toFixed(1)}% · NPV = ${npv.toFixed(1)}%`;
      })()
    : 'Enter Sensitivity, Specificity, and Prevalence (%).';

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Clinical calculators">
      <div className="drawer-right" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <h2 style={{ margin: 0, fontSize: 15 }}>Clinical &amp; Biostats Calculators</h2>
            <p className="text-muted" style={{ margin: 0, fontSize: 12 }}>Verify vignette math step-by-step</p>
          </div>
          <button className="btn btn-sm" onClick={onClose}>Close</button>
        </div>
        <div className="drawer-body stack-md">
          <div className="calc-card">
            <div style={{ fontWeight: 600, fontSize: 13 }}>Anion Gap &amp; Winter&apos;s Formula</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <label className="field-label">Na+<input className="input mono" type="number" placeholder="140" value={f.na} onChange={set('na')} /></label>
              <label className="field-label">Cl−<input className="input mono" type="number" placeholder="100" value={f.cl} onChange={set('cl')} /></label>
              <label className="field-label">HCO3−<input className="input mono" type="number" placeholder="12" value={f.hco3} onChange={set('hco3')} /></label>
            </div>
            <div className="mono" style={{ fontSize: 12.5 }}>{agRes}</div>
          </div>

          <div className="calc-card">
            <div style={{ fontWeight: 600, fontSize: 13 }}>Corrected Sodium (Hyperglycemia)</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              <label className="field-label">Measured Na+<input className="input mono" type="number" placeholder="129" value={f.cna} onChange={set('cna')} /></label>
              <label className="field-label">Glucose<input className="input mono" type="number" placeholder="620" value={f.glu} onChange={set('glu')} /></label>
            </div>
            <div className="mono" style={{ fontSize: 12.5 }}>{cnaRes}</div>
          </div>

          <div className="calc-card">
            <div style={{ fontWeight: 600, fontSize: 13 }}>Serum Osmolar Gap</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              <label className="field-label">Na+<input className="input mono" type="number" placeholder="140" value={f.ona} onChange={set('ona')} /></label>
              <label className="field-label">Glucose<input className="input mono" type="number" placeholder="90" value={f.oglu} onChange={set('oglu')} /></label>
              <label className="field-label">BUN<input className="input mono" type="number" placeholder="14" value={f.obun} onChange={set('obun')} /></label>
              <label className="field-label">Measured Osm<input className="input mono" type="number" placeholder="325" value={f.omsm} onChange={set('omsm')} /></label>
            </div>
            <div className="mono" style={{ fontSize: 12.5 }}>{osmRes}</div>
          </div>

          <div className="calc-card">
            <div style={{ fontWeight: 600, fontSize: 13 }}>A-a Gradient (Room Air)</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              <label className="field-label">PaO2<input className="input mono" type="number" placeholder="62" value={f.pao2} onChange={set('pao2')} /></label>
              <label className="field-label">PaCO2<input className="input mono" type="number" placeholder="32" value={f.paco2} onChange={set('paco2')} /></label>
            </div>
            <div className="mono" style={{ fontSize: 12.5 }}>{aaRes}</div>
          </div>

          <div className="calc-card">
            <div style={{ fontWeight: 600, fontSize: 13 }}>NNT / ARR / RRR</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              <label className="field-label">Control %<input className="input mono" type="number" placeholder="20" value={f.cer} onChange={set('cer')} /></label>
              <label className="field-label">Treatment %<input className="input mono" type="number" placeholder="15" value={f.eer} onChange={set('eer')} /></label>
            </div>
            <div className="mono" style={{ fontSize: 12.5 }}>{nntRes}</div>
          </div>

          <div className="calc-card">
            <div style={{ fontWeight: 600, fontSize: 13 }}>PPV / NPV (Prevalence Effect)</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <label className="field-label">Sens %<input className="input mono" type="number" value={f.sens} onChange={set('sens')} /></label>
              <label className="field-label">Spec %<input className="input mono" type="number" value={f.spec} onChange={set('spec')} /></label>
              <label className="field-label">Prev %<input className="input mono" type="number" value={f.prev} onChange={set('prev')} /></label>
            </div>
            <div className="mono" style={{ fontSize: 12.5 }}>{ppvRes}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
