import { useState } from 'react';
import { isDueNow } from '../lib/sm2';

export default function BlockLauncher({ open, onClose, questions, packs, getAns, onStartBlock }) {
  const [status, setStatus] = useState('all'); // all | unused | incorrect | due | flagged
  const [packId, setPackId] = useState('all');
  const [system, setSystem] = useState('all');
  const [size, setSize] = useState('all'); // 5 | 10 | 20 | 40 | all
  const [mode, setMode] = useState('tutor');
  const [shuffle, setShuffle] = useState(false);

  if (!open) return null;

  const systems = [...new Set(questions.map((q) => q.system))].sort();

  const matching = questions.filter((q) => {
    const a = getAns(q.id);
    if (packId !== 'all' && q.packId !== packId) return false;
    if (system !== 'all' && q.system !== system) return false;
    if (status === 'unused' && a.submitted) return false;
    if (status === 'incorrect' && !(a.submitted && a.selected !== q.correct)) return false;
    if (status === 'due' && !isDueNow(a.sm2)) return false;
    if (status === 'flagged' && !a.flagged) return false;
    return true;
  });

  const handleLaunch = () => {
    let pool = [...matching];
    if (shuffle) {
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
    }
    const max = size === 'all' ? pool.length : Number(size);
    const ids = pool.slice(0, max).map((q) => q.id);
    if (!ids.length) return;
    const label = [
      status === 'all' ? 'All' : status[0].toUpperCase() + status.slice(1),
      system !== 'all' ? system : packId !== 'all' ? 'Pack' : '',
      `${ids.length}q`,
    ].filter(Boolean).join(' · ');
    onStartBlock({ ids, mode, label });
    onClose();
  };

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Build custom study block">
      <div className="modal-center" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <h2 style={{ margin: 0, fontSize: 15 }}>Build Study Block</h2>
            <p className="text-muted" style={{ margin: 0, fontSize: 12 }}>Supports up to 40-question stamina blocks &amp; SM-2 due queues</p>
          </div>
          <button className="btn btn-sm" onClick={onClose}>Close</button>
        </div>
        <div className="drawer-body stack-md">
          <div>
            <div className="section-label">Mode</div>
            <div className="row-wrap">
              <button className={`pill-btn ${mode === 'tutor' ? 'solid-active' : ''}`} onClick={() => setMode('tutor')}>Tutor (instant feedback)</button>
              <button className={`pill-btn ${mode === 'timed' ? 'solid-active' : ''}`} onClick={() => setMode('timed')}>Timed Exam (90s / item)</button>
            </div>
          </div>

          <div>
            <div className="section-label">Question Pool</div>
            <div className="row-wrap">
              {[
                ['all', 'All'],
                ['unused', 'Unused'],
                ['due', 'SM-2 Due'],
                ['incorrect', 'Incorrect'],
                ['flagged', 'Flagged'],
              ].map(([k, lbl]) => (
                <button key={k} className={`pill-btn ${status === k ? 'active' : ''}`} onClick={() => setStatus(k)}>{lbl}</button>
              ))}
            </div>
          </div>

          <div className="two-col">
            <label className="field-label">Pack
              <select className="select" value={packId} onChange={(e) => setPackId(e.target.value)}>
                <option value="all">All Packs</option>
                {packs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                <option value="custom">Custom / Imported</option>
              </select>
            </label>
            <label className="field-label">Organ System
              <select className="select" value={system} onChange={(e) => setSystem(e.target.value)}>
                <option value="all">All Systems</option>
                {systems.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
          </div>

          <div className="row-between">
            <div>
              <div className="section-label">Block Size</div>
              <div className="row-wrap">
                {['5', '10', '20', '40', 'all'].map((sz) => (
                  <button key={sz} className={`pill-btn ${size === sz ? 'active' : ''}`} onClick={() => setSize(sz)}>
                    {sz === 'all' ? 'All' : sz}
                  </button>
                ))}
              </div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, cursor: 'pointer', marginTop: 14 }}>
              <input type="checkbox" checked={shuffle} onChange={(e) => setShuffle(e.target.checked)} />
              Shuffle order
            </label>
          </div>

          <div className="row-between" style={{ paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
            <span className="text-muted tnum" style={{ fontSize: 12.5 }}>
              <strong>{matching.length}</strong> matching case{matching.length === 1 ? '' : 's'}
            </span>
            <button className="btn btn-primary" disabled={!matching.length} onClick={handleLaunch}>
              Start Block ({size === 'all' ? matching.length : Math.min(matching.length, Number(size))})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
