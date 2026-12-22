import { useState } from 'react';
import { CONF_LABELS, ERROR_LABELS } from '../lib/labs';
import { getDueLabel, isDueNow } from '../lib/sm2';

export default function ReviewLog({ questions, getAns, onOpenCase, onLaunchSubset }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const dueItems = questions.filter((q) => isDueNow(getAns(q.id).sm2));
  const missedItems = questions.filter((q) => {
    const a = getAns(q.id);
    return a.submitted && a.selected !== q.correct;
  });
  const flaggedItems = questions.filter((q) => getAns(q.id).flagged);

  const qText = search.trim().toLowerCase();
  const rows = questions.filter((q) => {
    const a = getAns(q.id);
    if (filter === 'due' && !isDueNow(a.sm2)) return false;
    if (filter === 'incorrect' && !(a.submitted && a.selected !== q.correct)) return false;
    if (filter === 'correct' && !(a.submitted && a.selected === q.correct)) return false;
    if (filter === 'flagged' && !a.flagged) return false;
    if (filter === 'lowconf' && !['5050', 'guess'].includes(a.confidence)) return false;
    if (filter === 'notes' && !(a.note || '').trim()) return false;
    if (qText) {
      const hay = `${q.title} ${q.system} ${q.objective} ${a.note || ''} ${ERROR_LABELS[a.errTag] || ''}`.toLowerCase();
      if (!hay.includes(qText)) return false;
    }
    return true;
  });

  return (
    <div className="stack-md">
      <div className="card card-pad row-between">
        <div>
          <h2 style={{ margin: 0, fontSize: 17 }}>Review Queue &amp; Error Log</h2>
          <p className="text-muted" style={{ margin: '2px 0 0', fontSize: 12.5 }}>
            Re-test missed concepts, low-confidence guesses, and cases due in your SM-2 spaced repetition queue.
          </p>
        </div>
        <div className="row-wrap">
          <button
            className="btn btn-primary btn-sm"
            disabled={!dueItems.length}
            onClick={() => onLaunchSubset(dueItems.map((q) => q.id), `SM-2 Due (${dueItems.length})`, true)}
          >
            Review Due ({dueItems.length})
          </button>
          <button
            className="btn btn-sm"
            disabled={!missedItems.length}
            onClick={() => onLaunchSubset(missedItems.map((q) => q.id), `Incorrects (${missedItems.length})`, true)}
          >
            Retry Incorrects ({missedItems.length})
          </button>
          <button
            className="btn btn-sm"
            disabled={!flaggedItems.length}
            onClick={() => onLaunchSubset(flaggedItems.map((q) => q.id), `Flagged (${flaggedItems.length})`, false)}
          >
            Flagged ({flaggedItems.length})
          </button>
        </div>
      </div>

      <div className="row-between">
        <div className="row-wrap" style={{ gap: 6 }}>
          {[
            ['all', 'All'],
            ['due', 'SM-2 Due'],
            ['incorrect', 'Incorrect'],
            ['correct', 'Correct'],
            ['flagged', 'Flagged'],
            ['lowconf', '50/50 & Guess'],
            ['notes', 'With Notes'],
          ].map(([k, lbl]) => (
            <button key={k} className={`pill-btn ${filter === k ? 'solid-active' : ''}`} onClick={() => setFilter(k)}>
              {lbl}
            </button>
          ))}
        </div>
        <input
          className="input"
          style={{ maxWidth: 270 }}
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search diagnosis, system, note..."
        />
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Case</th>
                <th>System</th>
                <th>Status</th>
                <th>SM-2 Due</th>
                <th>Confidence</th>
                <th>Reason</th>
                <th>Takeaway Note</th>
                <th style={{ textAlign: 'right' }}>Open</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-muted" style={{ textAlign: 'center', padding: 32 }}>
                    No items match this filter yet.
                  </td>
                </tr>
              ) : (
                rows.map((q) => {
                  const a = getAns(q.id);
                  return (
                    <tr key={q.id}>
                      <td style={{ fontWeight: 550, whiteSpace: 'nowrap' }}>
                        {q.title}
                        {a.flagged && <span className="text-warn" style={{ marginLeft: 6 }} title="Flagged">●</span>}
                      </td>
                      <td className="text-muted" style={{ whiteSpace: 'nowrap' }}>{q.system}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {!a.submitted ? (
                          <span className="text-muted">Unused</span>
                        ) : a.selected === q.correct ? (
                          <span className="text-success" style={{ fontWeight: 600 }}>Correct</span>
                        ) : (
                          <span className="text-danger" style={{ fontWeight: 600 }}>Missed ({a.selected || '–'}/{q.correct})</span>
                        )}
                      </td>
                      <td className="mono" style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                        <span className={isDueNow(a.sm2) ? 'text-warn' : 'text-muted'}>
                          {getDueLabel(a.sm2)}
                        </span>
                      </td>
                      <td className="text-muted" style={{ whiteSpace: 'nowrap' }}>{a.confidence ? CONF_LABELS[a.confidence] : '—'}</td>
                      <td className="text-muted" style={{ whiteSpace: 'nowrap' }}>{a.errTag ? ERROR_LABELS[a.errTag] : '—'}</td>
                      <td style={{ maxWidth: 230, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={a.note || ''}>
                        {a.note || <span className="text-muted">—</span>}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn btn-sm" onClick={() => onOpenCase(q.id)}>Open</button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
