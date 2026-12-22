import { useState } from 'react';
import { LAB_REFERENCE } from '../lib/labs';

export default function LabsDrawer({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const cats = ['All', ...LAB_REFERENCE.map((s) => s.cat)];
  const sections = LAB_REFERENCE.filter((s) => cat === 'All' || s.cat === cat)
    .map((s) => ({
      cat: s.cat,
      items: s.items.filter(
        ([k, v]) => !q || k.toLowerCase().includes(q) || v.toLowerCase().includes(q) || s.cat.toLowerCase().includes(q)
      ),
    }))
    .filter((s) => s.items.length > 0);

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="USMLE lab reference values">
      <div className="drawer-right" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <h2 style={{ margin: 0, fontSize: 15 }}>USMLE Lab Reference Values</h2>
            <p className="text-muted" style={{ margin: 0, fontSize: 12 }}>Serum, ABG, CBC, LFT, CSF &amp; Endocrine</p>
          </div>
          <button className="btn btn-sm" onClick={onClose}>Close</button>
        </div>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input
            className="input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lab (e.g., potassium, pH, lipase, INR)..."
            autoFocus
          />
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', scrollbarWidth: 'none', whiteSpace: 'nowrap' }}>
            {cats.map((c) => (
              <button key={c} className={`pill-btn ${cat === c ? 'solid-active' : ''}`} onClick={() => setCat(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="drawer-body stack-md">
          {sections.length === 0 ? (
            <div className="text-muted" style={{ textAlign: 'center', padding: 24, fontSize: 13 }}>No matching reference values.</div>
          ) : (
            sections.map((s) => (
              <div key={s.cat}>
                <div className="section-label">{s.cat}</div>
                <div className="labs-box" style={{ maxWidth: '100%' }}>
                  <table className="data-table">
                    <tbody>
                      {s.items.map(([k, v]) => (
                        <tr key={k}>
                          <td style={{ fontWeight: 500 }}>{k}</td>
                          <td className="mono text-muted" style={{ textAlign: 'right' }}>{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
