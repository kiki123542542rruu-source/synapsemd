import { useState } from 'react';
import { CSV_TEMPLATE, downloadTextFile, parseImportText } from '../lib/importers';

export default function ImportModal({ open, onClose, onImportCases }) {
  const [raw, setRaw] = useState('');
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');

  if (!open) return null;

  const analyze = (text) => {
    setRaw(text);
    if (!text.trim()) {
      setPreview(null);
      setError('');
      return;
    }
    const res = parseImportText(text);
    setPreview(res.cases.length ? res.cases : null);
    setError(res.error || '');
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => analyze(String(reader.result || ''));
    reader.readAsText(file);
  };

  const confirm = () => {
    if (!preview?.length) return;
    onImportCases(preview);
    setRaw('');
    setPreview(null);
    setError('');
    onClose();
  };

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Bulk import question packs">
      <div className="modal-center" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <h2 style={{ margin: 0, fontSize: 15 }}>Bulk Import Cases (JSON / CSV / TSV)</h2>
            <p className="text-muted" style={{ margin: 0, fontSize: 12 }}>Load full question packs, spreadsheets, or Anki-exported tables</p>
          </div>
          <button className="btn btn-sm" onClick={onClose}>Close</button>
        </div>
        <div className="drawer-body stack-md">
          <div className="row-wrap">
            <label className="btn btn-primary btn-sm">
              Choose File (.json / .csv / .tsv)
              <input type="file" accept=".json,.csv,.tsv,.txt" onChange={handleFile} style={{ display: 'none' }} />
            </label>
            <button className="btn btn-sm" onClick={() => downloadTextFile('synapsemd-template.csv', CSV_TEMPLATE, 'text/csv;charset=utf-8')}>
              Download CSV Template
            </button>
          </div>

          <label className="field-label">Or paste JSON / CSV / TSV directly
            <textarea
              className="textarea mono"
              rows={8}
              value={raw}
              onChange={(e) => analyze(e.target.value)}
              placeholder='title,system,stem,leadIn,A,B,C,D,E,correct,objective,step1,step2,trap'
            />
          </label>

          {error && (
            <div className="status-banner" style={{ borderColor: 'var(--danger)', background: 'var(--danger-tint)', margin: 0 }}>
              {error}
            </div>
          )}

          {preview && (
            <div className="calc-card">
              <div style={{ fontWeight: 600, fontSize: 13 }} className="text-success">
                Ready to import {preview.length} valid case{preview.length === 1 ? '' : 's'}
              </div>
              <div className="stack-sm" style={{ maxHeight: 160, overflowY: 'auto' }}>
                {preview.slice(0, 8).map((c) => (
                  <div key={c.id} style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <span><strong>{c.title}</strong></span>
                    <span className="text-muted">{c.system} · {c.choices.length} choices · Ans {c.correct}</span>
                  </div>
                ))}
                {preview.length > 8 && <div className="text-muted" style={{ fontSize: 12 }}>+ {preview.length - 8} more…</div>}
              </div>
            </div>
          )}

          <div className="row-between" style={{ paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
            <button className="btn" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={!preview?.length} onClick={confirm}>
              Import {preview?.length ? `(${preview.length})` : ''}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
