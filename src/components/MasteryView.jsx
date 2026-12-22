import { CONF_LABELS, ERROR_LABELS } from '../lib/labs';
import { isDueNow } from '../lib/sm2';
import { UploadIcon } from './Icons';

export default function MasteryView({
  questions,
  packs,
  getAns,
  onOpenImport,
  onOpenAdd,
  onExportBackup,
  onImportBackup,
  onResetAll,
  onLaunchPack,
}) {
  const submitted = questions.filter((q) => getAns(q.id).submitted);
  const correct = submitted.filter((q) => getAns(q.id).selected === q.correct);
  const dueNow = questions.filter((q) => isDueNow(getAns(q.id).sm2));
  const customCount = questions.filter((q) => q.packId === 'custom').length;
  const notesCount = questions.filter((q) => (getAns(q.id).note || '').trim()).length;
  const acc = submitted.length ? Math.round((correct.length / submitted.length) * 100) : null;

  // Organ system map
  const sysMap = {};
  questions.forEach((q) => {
    if (!sysMap[q.system]) sysMap[q.system] = { total: 0, done: 0, right: 0 };
    sysMap[q.system].total += 1;
    const a = getAns(q.id);
    if (a.submitted) {
      sysMap[q.system].done += 1;
      if (a.selected === q.correct) sysMap[q.system].right += 1;
    }
  });
  const sysEntries = Object.entries(sysMap).sort((a, b) => a[0].localeCompare(b[0]));

  // Error tag counts
  const tagCounts = {};
  Object.keys(ERROR_LABELS).forEach((k) => { tagCounts[k] = 0; });
  questions.forEach((q) => {
    const t = getAns(q.id).errTag;
    if (t && t in tagCounts) tagCounts[t] += 1;
  });
  const totalTags = Object.values(tagCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="stack-md">
      <div className="card card-pad row-between">
        <div>
          <h2 style={{ margin: 0, fontSize: 17 }}>Mastery, Packs &amp; Offline Backup</h2>
          <p className="text-muted" style={{ margin: '2px 0 0', fontSize: 12.5 }}>
            All progress, images, notes, and SM-2 schedules live privately in your browser (IndexedDB · $0 hosting).
          </p>
        </div>
        <div className="row-wrap">
          <button className="btn btn-sm" onClick={onOpenImport}><UploadIcon size={13} /> Import CSV/JSON</button>
          <button className="btn btn-sm" onClick={onExportBackup}>Export Backup</button>
          <label className="btn btn-sm">
            Restore Backup
            <input type="file" accept="application/json" onChange={onImportBackup} style={{ display: 'none' }} />
          </label>
          <button className="btn btn-sm btn-danger" onClick={onResetAll}>Reset Progress</button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid">
        <div className="card card-pad">
          <div className="text-muted" style={{ fontSize: 12 }}>Cases Answered</div>
          <div className="kpi-val">{submitted.length} / {questions.length}</div>
          <div className="text-muted" style={{ fontSize: 12 }}>{customCount} custom/imported</div>
        </div>
        <div className="card card-pad">
          <div className="text-muted" style={{ fontSize: 12 }}>Overall Accuracy</div>
          <div className="kpi-val">{acc !== null ? `${acc}%` : '—'}</div>
          <div className="text-muted" style={{ fontSize: 12 }}>{correct.length} right · {submitted.length - correct.length} missed</div>
        </div>
        <div className="card card-pad">
          <div className="text-muted" style={{ fontSize: 12 }}>SM-2 Due Queue</div>
          <div className="kpi-val" style={{ color: dueNow.length ? 'var(--warn)' : undefined }}>{dueNow.length}</div>
          <div className="text-muted" style={{ fontSize: 12 }}>Ready for active recall</div>
        </div>
        <div className="card card-pad">
          <div className="text-muted" style={{ fontSize: 12 }}>Saved Takeaway Rules</div>
          <div className="kpi-val">{notesCount}</div>
          <div className="text-muted" style={{ fontSize: 12 }}>Auto-saved offline</div>
        </div>
      </div>

      {/* Modular Question Packs */}
      <div className="card card-pad stack-sm">
        <div className="row-between">
          <div>
            <h3 style={{ margin: 0, fontSize: 15 }}>Installed Question Packs</h3>
            <p className="text-muted" style={{ margin: '2px 0 0', fontSize: 12 }}>
              Modular JSON packs under <code className="mono">public/packs/</code> — drop in more packs anytime without rewriting the app.
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={onOpenAdd}>+ New Custom Case</button>
        </div>
        <div className="pack-grid">
          {packs.map((p) => {
            const pQs = questions.filter((q) => q.packId === p.id);
            const pDone = pQs.filter((q) => getAns(q.id).submitted).length;
            const pPct = pQs.length ? Math.round((pDone / pQs.length) * 100) : 0;
            return (
              <div key={p.id} className="calc-card">
                <div className="row-between">
                  <strong style={{ fontSize: 13.5 }}>{p.title}</strong>
                  <span className="pill tnum">{pDone}/{pQs.length}</span>
                </div>
                <p className="text-muted" style={{ margin: 0, fontSize: 12 }}>{p.description}</p>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pPct}%`, background: 'var(--primary)' }} />
                </div>
                <div className="row-between">
                  <span className="text-muted" style={{ fontSize: 11.5 }}>{(p.systems || []).join(' · ')}</span>
                  <button className="btn btn-sm" onClick={() => onLaunchPack(p.id, p.title)}>Study Pack</button>
                </div>
              </div>
            );
          })}
          {customCount > 0 && (
            <div className="calc-card">
              <div className="row-between">
                <strong style={{ fontSize: 13.5 }}>Custom &amp; Imported Cases</strong>
                <span className="pill tnum">{customCount}</span>
              </div>
              <p className="text-muted" style={{ margin: 0, fontSize: 12 }}>Your personal authored cases, uploaded images, and CSV/JSON imports.</p>
              <div className="row-between" style={{ marginTop: 'auto' }}>
                <span className="text-muted" style={{ fontSize: 11.5 }}>IndexedDB local storage</span>
                <button className="btn btn-sm" onClick={() => onLaunchPack('custom', 'Custom Cases')}>Study Custom</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Analytics Row */}
      <div className="two-col">
        <div className="card card-pad stack-sm">
          <h3 style={{ margin: 0, fontSize: 15 }}>Accuracy by Organ System</h3>
          {sysEntries.map(([sys, d]) => {
            const pct = d.done ? Math.round((d.right / d.done) * 100) : 0;
            const col = !d.done ? 'var(--border)' : pct >= 75 ? 'var(--success)' : pct >= 50 ? 'var(--warn)' : 'var(--danger)';
            return (
              <div key={sys} className="stack-sm" style={{ gap: 4 }}>
                <div className="row-between" style={{ fontSize: 12.5 }}>
                  <span style={{ fontWeight: 550 }}>{sys}</span>
                  <span className="text-muted tnum">{d.done ? `${d.right}/${d.done} (${pct}%)` : `0/${d.total} answered`}</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${d.done ? pct : 0}%`, background: col }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="stack-md">
          <div className="card card-pad stack-sm">
            <h3 style={{ margin: 0, fontSize: 15 }}>Confidence Calibration</h3>
            <p className="text-muted" style={{ margin: 0, fontSize: 12 }}>Catch overconfidence blind spots where &ldquo;Sure&rdquo; misses.</p>
            {['sure', '5050', 'guess'].map((c) => {
              const items = submitted.filter((q) => getAns(q.id).confidence === c);
              const right = items.filter((q) => getAns(q.id).selected === q.correct).length;
              const pct = items.length ? Math.round((right / items.length) * 100) : 0;
              return (
                <div key={c} className="stack-sm" style={{ gap: 4 }}>
                  <div className="row-between" style={{ fontSize: 12.5 }}>
                    <span style={{ fontWeight: 550 }}>{CONF_LABELS[c]}</span>
                    <span className="text-muted tnum">{items.length ? `${right}/${items.length} (${pct}%)` : 'No data yet'}</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${items.length ? pct : 0}%`, background: 'var(--primary)' }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card card-pad stack-sm">
            <h3 style={{ margin: 0, fontSize: 15 }}>Error Taxonomy</h3>
            {totalTags === 0 ? (
              <div className="text-muted" style={{ fontSize: 12.5 }}>Tag answered cases to surface your top miss patterns.</div>
            ) : (
              Object.entries(tagCounts).map(([k, cnt]) => (
                <div key={k} className="row-between" style={{ fontSize: 12.5 }}>
                  <span>{ERROR_LABELS[k]}</span>
                  <span className="mono text-muted">{cnt}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
