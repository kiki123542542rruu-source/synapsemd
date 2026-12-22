import { useRef, useState } from 'react';
import { CONF_LABELS, ERROR_LABELS } from '../lib/labs';
import { getDueLabel, previewIntervals } from '../lib/sm2';
import { FlagIcon, HighlightIcon } from './Icons';
import RichText from './RichText';

function renderStemNodes(text, highlights, onRemove) {
  if (!highlights || !highlights.length) return text;
  const sorted = [...new Set(highlights.filter((h) => h && h.length >= 2))].sort((a, b) => b.length - a.length);
  const ranges = [];
  for (const phrase of sorted) {
    let startIdx = 0;
    while (true) {
      const idx = text.indexOf(phrase, startIdx);
      if (idx === -1) break;
      const end = idx + phrase.length;
      if (!ranges.some((r) => !(end <= r.s || idx >= r.e))) {
        ranges.push({ s: idx, e: end, phrase });
      }
      startIdx = end;
    }
  }
  ranges.sort((a, b) => a.s - b.s);
  const nodes = [];
  let pos = 0;
  ranges.forEach((r, i) => {
    if (r.s > pos) nodes.push(<span key={`t${i}`}>{text.slice(pos, r.s)}</span>);
    nodes.push(
      <mark
        key={`h${i}`}
        className="user-hl"
        title="Click to remove highlight"
        onClick={(e) => {
          e.stopPropagation();
          onRemove(r.phrase);
        }}
      >
        {text.slice(r.s, r.e)}
      </mark>
    );
    pos = r.e;
  });
  if (pos < text.length) nodes.push(<span key="end">{text.slice(pos)}</span>);
  return nodes;
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export default function StudyView({
  block,
  currentId,
  onSelectId,
  mode,
  onChangeMode,
  timedSubmitted,
  onGradeTimed,
  onResetBlock,
  onOpenLauncher,
  blockLabel,
  timerSeconds,
  timedDuration,
  timerRunning,
  onToggleTimer,
  getAns,
  onUpdateAns,
  onSubmitItem,
  onRateSM2,
  highlightMode,
  onToggleHighlightMode,
  onToast,
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const stemRef = useRef(null);
  const expRef = useRef(null);

  if (!block.length) {
    return (
      <div className="card card-pad" style={{ textAlign: 'center', padding: 40 }}>
        <h2 style={{ margin: '0 0 6px', fontSize: 16 }}>No items in this block</h2>
        <p className="text-muted" style={{ margin: '0 0 14px', fontSize: 13 }}>Build a custom block or reset your filter to keep studying.</p>
        <button className="btn btn-primary" onClick={onOpenLauncher}>Configure Block</button>
      </div>
    );
  }

  const idx = Math.max(0, block.findIndex((q) => q.id === currentId));
  const q = block[idx] || block[0];
  const ans = getAns(q.id);
  const revealed = (mode === 'tutor' && ans.submitted) || (mode === 'timed' && timedSubmitted);
  const answeredCount = block.filter((item) => {
    const a = getAns(item.id);
    return mode === 'timed' ? Boolean(a.selected) : a.submitted;
  }).length;
  const flaggedCount = block.filter((item) => getAns(item.id).flagged).length;

  const tryAddHighlight = () => {
    if (!highlightMode) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const raw = sel.toString().trim();
    if (raw.length < 2 || !stemRef.current) return;
    if (!stemRef.current.contains(sel.anchorNode) || !stemRef.current.contains(sel.focusNode)) return;
    if (!q.stem.includes(raw)) return;
    if (!ans.highlights.includes(raw)) {
      onUpdateAns(q.id, { highlights: [...ans.highlights, raw] });
      onToast('Highlighted');
    }
    sel.removeAllRanges();
  };

  const toggleStrike = (k) => {
    if (revealed) return;
    const struck = ans.struck.includes(k) ? ans.struck.filter((x) => x !== k) : [...ans.struck, k];
    const selected = ans.selected === k && struck.includes(k) ? null : ans.selected;
    onUpdateAns(q.id, { struck, selected });
  };

  const intervals = previewIntervals(ans.sm2);
  const isRight = ans.selected === q.correct;
  const gradedScore = timedSubmitted ? block.filter((it) => getAns(it.id).selected === it.correct).length : 0;

  const renderRailButtons = (onPick) => (
    <div className="rail-grid">
      {block.map((item, i) => {
        const a = getAns(item.id);
        const rev = (mode === 'tutor' && a.submitted) || (mode === 'timed' && timedSubmitted);
        const cls = [
          'rail-num',
          item.id === q.id ? 'current' : '',
          rev ? (a.selected === item.correct ? 'correct' : 'incorrect') : a.selected ? 'answered' : '',
        ].join(' ');
        return (
          <button
            key={item.id}
            className={cls}
            title={item.title}
            onClick={() => {
              onSelectId(item.id);
              onPick?.();
            }}
          >
            {i + 1}
            {a.flagged && <span className="rail-flag-dot" />}
          </button>
        );
      })}
    </div>
  );

  return (
    <div>
      {/* Block Control Strip */}
      <div className="card control-bar">
        <div className="control-group">
          <div className="seg-group" role="group" aria-label="Study mode">
            <button className={`seg-btn ${mode === 'tutor' ? 'active' : ''}`} onClick={() => onChangeMode('tutor')}>Tutor</button>
            <button className={`seg-btn ${mode === 'timed' ? 'active' : ''}`} onClick={() => onChangeMode('timed')}>Timed</button>
          </div>
          <button className="btn btn-alt btn-sm" onClick={onOpenLauncher}>
            {blockLabel} · Edit Block
          </button>
          <span className="text-muted tnum" style={{ fontSize: 12.5 }}>
            {answeredCount} / {block.length} done
          </span>
        </div>

        <div className="control-group">
          <div className="timer-box">
            <span>{formatTime(mode === 'timed' ? Math.max(0, timedDuration - timerSeconds) : timerSeconds)}</span>
            <button
              onClick={onToggleTimer}
              style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', fontSize: 12, padding: 0 }}
            >
              {timerRunning ? 'Pause' : 'Resume'}
            </button>
          </div>
          {mode === 'timed' && !timedSubmitted && (
            <button className="btn btn-primary btn-sm" onClick={onGradeTimed}>End &amp; Grade</button>
          )}
          <button className="btn btn-alt btn-sm mobile-only" onClick={() => setMobileNavOpen(true)}>Items</button>
        </div>
      </div>

      {mode === 'timed' && timedSubmitted && (
        <div className="status-banner">
          <span>
            <strong>Timed Block Graded:</strong> {gradedScore} / {block.length} ({Math.round((gradedScore / block.length) * 100)}%) — Review explanations below each item.
          </span>
          <button className="btn btn-sm" onClick={onResetBlock}>Reset Block</button>
        </div>
      )}

      {/* Split Layout */}
      <div className="study-grid">
        <aside className="card item-rail" aria-label="Question navigator">
          <div className="rail-head">
            <strong>Block Items</strong>
            <span className="text-muted tnum">{flaggedCount} flagged</span>
          </div>
          {renderRailButtons()}
          <div className="rail-legend">
            <div className="legend-row"><span className="swatch" style={{ background: 'var(--success)' }} />Correct</div>
            <div className="legend-row"><span className="swatch" style={{ background: 'var(--danger)' }} />Incorrect</div>
            <div className="legend-row"><span className="swatch" style={{ background: 'var(--warn)' }} />Flagged</div>
          </div>
          <div className="kbd-list">
            <strong style={{ color: 'var(--text)', marginBottom: 2 }}>Shortcuts</strong>
            <div><kbd>A–E</kbd> Select · <kbd>Enter</kbd> Submit</div>
            <div><kbd>N</kbd>/<kbd>P</kbd> Next / Prev</div>
            <div><kbd>L</kbd> Labs · <kbd>C</kbd> Calc</div>
            <div><kbd>F</kbd> Flag · <kbd>H</kbd> Highlight</div>
          </div>
        </aside>

        <div>
          <article className="card">
            <div className="q-header">
              <div className="row-wrap" style={{ gap: 6 }}>
                <strong className="tnum" style={{ fontSize: 13 }}>Item {idx + 1} of {block.length}</strong>
                <span className="pill pill-strong">{q.system}</span>
                <span className="pill">{q.focus}</span>
                {ans.sm2?.lastReviewedAt && (
                  <span className="pill" title="SM-2 next due date">SRS: {getDueLabel(ans.sm2)}</span>
                )}
              </div>
              <div className="row-wrap" style={{ gap: 6 }}>
                <button
                  className={`btn btn-sm ${highlightMode ? 'btn-active-warn' : ''}`}
                  onClick={onToggleHighlightMode}
                  title="Highlight stem text (H)"
                >
                  <HighlightIcon size={13} />
                  <span>Highlight</span>
                </button>
                {ans.highlights?.length > 0 && (
                  <button className="btn btn-sm" onClick={() => onUpdateAns(q.id, { highlights: [] })}>Clear</button>
                )}
                <button
                  className={`btn btn-sm ${ans.flagged ? 'btn-active-warn' : ''}`}
                  onClick={() => onUpdateAns(q.id, { flagged: !ans.flagged })}
                  title="Flag for review (F)"
                >
                  <FlagIcon size={13} filled={ans.flagged} />
                  <span>{ans.flagged ? 'Flagged' : 'Flag'}</span>
                </button>
              </div>
            </div>

            {highlightMode && (
              <div className="hl-banner">
                <span>Select any phrase in the vignette to highlight it. Click a highlight to remove it.</span>
                <button className="btn btn-sm" onClick={onToggleHighlightMode}>Done</button>
              </div>
            )}

            <div className="q-body">
              <p
                ref={stemRef}
                className="q-stem"
                onMouseUp={tryAddHighlight}
                onTouchEnd={() => setTimeout(tryAddHighlight, 80)}
              >
                {renderStemNodes(q.stem, ans.highlights, (phrase) =>
                  onUpdateAns(q.id, { highlights: ans.highlights.filter((h) => h !== phrase) })
                )}
              </p>

              {q.image && (
                <figure className="q-image-wrap" style={{ margin: 0 }}>
                  <img src={q.image} alt={q.imageCaption || q.title} />
                  {q.imageCaption && <figcaption className="q-image-cap">{q.imageCaption}</figcaption>}
                </figure>
              )}

              {q.labs && q.labs.length > 0 && (
                <div className="labs-box">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Parameter</th>
                        <th>Patient</th>
                        <th>Reference</th>
                      </tr>
                    </thead>
                    <tbody>
                      {q.labs.map((l) => (
                        <tr key={l.name}>
                          <td style={{ fontWeight: 500 }}>{l.name}</td>
                          <td className="mono">
                            {l.val}
                            {l.flag === 'H' && <span className="text-danger" style={{ marginLeft: 5, fontWeight: 700 }}>↑</span>}
                            {l.flag === 'L' && <span style={{ marginLeft: 5, fontWeight: 700, color: 'var(--primary)' }}>↓</span>}
                          </td>
                          <td className="text-muted mono">{l.ref}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="q-leadin">{q.leadIn}</p>

              <div className="choices-list" role="radiogroup" aria-label="Answer choices">
                {q.choices.map((c) => {
                  const isSel = ans.selected === c.k;
                  const isCorr = c.k === q.correct;
                  const isStruck = ans.struck.includes(c.k);
                  const rowCls = [
                    'choice-row',
                    revealed ? 'locked' : '',
                    revealed ? (isCorr ? 'correct' : isSel ? 'incorrect' : '') : isSel ? 'selected' : '',
                    isStruck && !revealed ? 'struck' : '',
                  ].join(' ');
                  return (
                    <div
                      key={c.k}
                      className={rowCls}
                      onContextMenu={(e) => {
                        if (revealed) return;
                        e.preventDefault();
                        toggleStrike(c.k);
                      }}
                    >
                      <button
                        type="button"
                        className="choice-select-btn"
                        disabled={revealed}
                        onClick={() => {
                          onUpdateAns(q.id, {
                            selected: c.k,
                            struck: ans.struck.filter((x) => x !== c.k),
                          });
                        }}
                      >
                        <span className="choice-letter">{c.k}</span>
                        <span className="choice-text">{c.text}</span>
                      </button>
                      {revealed && isCorr && <span className="text-success" style={{ fontSize: 12, fontWeight: 700, flexShrink: 0, paddingTop: 4 }}>Correct</span>}
                      {revealed && isSel && !isCorr && <span className="text-danger" style={{ fontSize: 12, fontWeight: 700, flexShrink: 0, paddingTop: 4 }}>Yours</span>}
                      {!revealed && (
                        <button
                          type="button"
                          className="strike-btn"
                          title={`Strikethrough ${c.k}`}
                          onClick={() => toggleStrike(c.k)}
                        >
                          {isStruck ? '↺' : '×'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="row-between text-muted" style={{ fontSize: 12 }}>
                <span>Tip: Right-click or tap × to rule out distractors.</span>
                {mode === 'timed' && !revealed && <span>{ans.selected ? `Selected ${ans.selected} (locked on End & Grade)` : 'Unanswered'}</span>}
              </div>

              <div className="q-footer">
                <div className="row-wrap">
                  <button className="btn" disabled={idx === 0} onClick={() => onSelectId(block[idx - 1].id)}>← Previous</button>
                  <button className="btn" disabled={idx === block.length - 1} onClick={() => onSelectId(block[idx + 1].id)}>Next →</button>
                </div>

                <div className="row-wrap">
                  {!revealed && (
                    <div className="row-wrap" style={{ gap: 4 }}>
                      <span className="text-muted hide-sm" style={{ fontSize: 12 }}>Confidence:</span>
                      {['sure', '5050', 'guess'].map((c) => (
                        <button
                          key={c}
                          className={`pill-btn ${ans.confidence === c ? 'active' : ''}`}
                          onClick={() => onUpdateAns(q.id, { confidence: ans.confidence === c ? null : c })}
                        >
                          {CONF_LABELS[c]}
                        </button>
                      ))}
                    </div>
                  )}
                  {mode === 'tutor' && !revealed && (
                    <button
                      className="btn btn-primary"
                      disabled={!ans.selected}
                      onClick={() => {
                        onSubmitItem(q);
                        setTimeout(() => expRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
                      }}
                    >
                      Submit Answer
                    </button>
                  )}
                </div>
              </div>
            </div>
          </article>

          {/* Explanation & SM-2 Assimilation Panel */}
          {revealed && (
            <div ref={expRef} className="exp-stack">
              <div className={`verdict-card ${isRight ? 'ok' : 'bad'}`}>
                <div className="row-between" style={{ marginBottom: 8 }}>
                  <div className="row-wrap">
                    <strong className={isRight ? 'text-success' : 'text-danger'} style={{ fontSize: 15 }}>
                      {isRight ? 'Correct!' : ans.selected ? 'Incorrect' : 'Unanswered'}
                    </strong>
                    <span className="text-muted" style={{ fontSize: 12.5 }}>
                      {isRight ? `You chose ${q.correct}.` : `You chose ${ans.selected || 'none'} · Correct answer: ${q.correct}.`}
                    </span>
                  </div>
                  <span className="pill">{ans.confidence ? `Confidence: ${CONF_LABELS[ans.confidence]}` : 'Untagged confidence'}</span>
                </div>
                <div className="section-label">Educational Objective</div>
                <p style={{ margin: 0, fontSize: 14.5, fontWeight: 550, lineHeight: 1.55 }}>
                  <RichText text={q.objective} />
                </p>
              </div>

              {/* SM-2 Spaced Repetition Rating */}
              <div className="card card-pad stack-sm">
                <div className="row-between">
                  <div>
                    <div className="section-label" style={{ margin: 0 }}>Schedule Next Review (SM-2 Spaced Repetition)</div>
                    <p className="text-muted" style={{ margin: '2px 0 0', fontSize: 12 }}>
                      Rate how cleanly you assimilated this illness script to queue your next active recall.
                    </p>
                  </div>
                  <span className="pill pill-strong">{getDueLabel(ans.sm2)}</span>
                </div>
                <div className="sm2-strip">
                  {[
                    { r: 1, label: 'Again', cls: 'again' },
                    { r: 2, label: 'Hard', cls: 'hard' },
                    { r: 3, label: 'Good', cls: 'good' },
                    { r: 4, label: 'Easy', cls: 'easy' },
                  ].map((btn) => (
                    <button
                      key={btn.r}
                      className={`sm2-btn ${btn.cls} ${ans.sm2?.lastRating === btn.r ? 'active' : ''}`}
                      onClick={() => onRateSM2(q.id, btn.r)}
                    >
                      <span className="sm2-title">{btn.label}</span>
                      <span className="sm2-sub">{intervals[btn.r]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Illness Script Chain + Dual Lens */}
              <div className="card card-pad">
                <div className="section-label">Integrated Illness Script (Step 1 ↔ Step 2 CK)</div>
                <div className="chain-grid">
                  {[
                    { label: '1. Vignette Clues', text: q.chain?.clues, color: 'var(--c-clue)' },
                    { label: '2. Step 1 Mechanism', text: q.chain?.step1, color: 'var(--c-step1)' },
                    { label: '3. Diagnosis / Concept', text: q.chain?.dx, color: 'var(--c-dx)' },
                    { label: '4. Step 2 Next Step', text: q.chain?.step2, color: 'var(--c-step2)' },
                  ].map((node) => (
                    <div key={node.label} className="chain-node">
                      <div className="chain-step">
                        <span className="dot" style={{ background: node.color }} />
                        <span>{node.label}</span>
                      </div>
                      <div style={{ fontSize: 12.5, lineHeight: 1.45 }}>{node.text || '—'}</div>
                    </div>
                  ))}
                </div>

                <div className="dual-lens">
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="dot" style={{ background: 'var(--c-step1)' }} />
                      Step 1 Lens — Mechanism &amp; Basic Science
                    </div>
                    <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6 }}><RichText text={q.step1} /></p>
                  </div>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="dot" style={{ background: 'var(--c-step2)' }} />
                      Step 2 CK Lens — Clinical Action &amp; Guidelines
                    </div>
                    <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6 }}><RichText text={q.step2} /></p>
                  </div>
                </div>

                {q.trap && (
                  <div className="trap-box">
                    <strong style={{ display: 'block', marginBottom: 2, fontSize: 12.5 }}>Classic Exam Trap</strong>
                    <RichText text={q.trap} />
                  </div>
                )}
              </div>

              {/* Distractor Rationale */}
              <div className="card card-pad stack-sm">
                <div className="section-label">Option-by-Option Breakdown (Why Right / When Distractor Applies)</div>
                {q.choices.map((c) => {
                  const corr = c.k === q.correct;
                  const picked = c.k === ans.selected;
                  return (
                    <div key={c.k} className={`distractor-card ${corr ? 'ok' : picked ? 'bad' : ''}`}>
                      <div className="row-between" style={{ marginBottom: 4 }}>
                        <div className="row-wrap" style={{ gap: 8 }}>
                          <span className="pill pill-strong" style={{ padding: '1px 7px' }}>{c.k}</span>
                          <span style={{ fontWeight: 600, fontSize: 13.5 }}>{c.text}</span>
                        </div>
                        {corr && <span className="text-success" style={{ fontSize: 12, fontWeight: 700 }}>Correct</span>}
                        {!corr && picked && <span className="text-danger" style={{ fontSize: 12, fontWeight: 700 }}>Your choice</span>}
                      </div>
                      <p className="text-muted" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55 }}>
                        <RichText text={c.why} />
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Metacognition & Note */}
              <div className="card card-pad stack-sm">
                <div className="row-between">
                  <div className="section-label" style={{ margin: 0 }}>Error Journal &amp; Personal Rule</div>
                  <span className="text-muted" style={{ fontSize: 12 }}>Auto-saved to IndexedDB</span>
                </div>
                <div className="row-wrap" style={{ gap: 6 }}>
                  <span className="text-muted" style={{ fontSize: 12 }}>Tag reason:</span>
                  {Object.entries(ERROR_LABELS).map(([k, lbl]) => (
                    <button
                      key={k}
                      className={`pill-btn ${ans.errTag === k ? 'active' : ''}`}
                      onClick={() => onUpdateAns(q.id, { errTag: ans.errTag === k ? null : k })}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <textarea
                  className="textarea"
                  rows={2}
                  value={ans.note || ''}
                  onChange={(e) => onUpdateAns(q.id, { note: e.target.value })}
                  placeholder="Write a 1-line rule to yourself (e.g., 'Always check K+ before insulin in DKA; hold if < 3.3')..."
                />
                <div className="row-between" style={{ paddingTop: 4 }}>
                  <button
                    className="btn btn-sm"
                    onClick={() => onUpdateAns(q.id, { selected: null, submitted: false, confidence: null, struck: [] })}
                  >
                    Retry Question
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={idx === block.length - 1}
                    onClick={() => {
                      onSelectId(block[idx + 1].id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    Next Case →
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigator Drawer */}
      {mobileNavOpen && (
        <div className="overlay" onClick={() => setMobileNavOpen(false)} role="dialog" aria-modal="true" aria-label="Block items">
          <div className="drawer-left" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <strong>Block Items ({block.length})</strong>
              <button className="btn btn-sm" onClick={() => setMobileNavOpen(false)}>Close</button>
            </div>
            <div className="drawer-body">
              {renderRailButtons(() => setMobileNavOpen(false))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
