import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AddCaseModal from './components/AddCaseModal';
import BlockLauncher from './components/BlockLauncher';
import CalcDrawer from './components/CalcDrawer';
import { CalcIcon, FlaskIcon, MoonIcon, SunIcon } from './components/Icons';
import ImportModal from './components/ImportModal';
import LabsDrawer from './components/LabsDrawer';
import MasteryView from './components/MasteryView';
import ReviewLog from './components/ReviewLog';
import StudyView from './components/StudyView';
import { defaultAnswer, idbClearAll, idbSet, loadAppData } from './lib/db';
import { downloadTextFile } from './lib/importers';
import { isDueNow, reviewSM2 } from './lib/sm2';

export default function App() {
  const [ready, setReady] = useState(false);
  const [packs, setPacks] = useState([]);
  const [packQuestions, setPackQuestions] = useState([]);
  const [customQuestions, setCustomQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [theme, setTheme] = useState(() =>
    window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  );

  const [view, setView] = useState('study'); // study | review | analytics
  const [mode, setMode] = useState('tutor'); // tutor | timed
  const [blockIds, setBlockIds] = useState(null);
  const [blockLabel, setBlockLabel] = useState('All Cases');
  const [currentId, setCurrentId] = useState(null);
  const [timedSubmitted, setTimedSubmitted] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timedDuration, setTimedDuration] = useState(24 * 90);
  const [timerRunning, setTimerRunning] = useState(true);
  const [highlightMode, setHighlightMode] = useState(false);

  const [labsOpen, setLabsOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2300);
  }, []);

  // Theme sync
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Boot: load modular JSON packs + IndexedDB state
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [manifestRes, saved] = await Promise.all([
          fetch('./packs/index.json').then((r) => r.json()),
          loadAppData(),
        ]);
        const packList = manifestRes?.packs || [];
        const loaded = await Promise.all(
          packList.map((p) =>
            fetch(`./${p.file}`)
              .then((r) => r.json())
              .catch(() => [])
          )
        );
        if (!alive) return;
        const merged = loaded.flat();
        setPacks(packList);
        setPackQuestions(merged);
        setCustomQuestions(saved.customQuestions || []);
        setAnswers(saved.answers || {});
        if (saved.prefs?.theme) setTheme(saved.prefs.theme);
        if (saved.prefs?.currentId) setCurrentId(saved.prefs.currentId);
        else if (merged[0]) setCurrentId(merged[0].id);
        setTimedDuration(Math.max(1, merged.length) * 90);
      } catch {
        if (alive) showToast('Could not load question packs.');
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => { alive = false; };
  }, [showToast]);

  const allQuestions = useMemo(
    () => [...packQuestions, ...customQuestions],
    [packQuestions, customQuestions]
  );

  const block = useMemo(() => {
    if (blockIds && blockIds.length) {
      const map = new Map(allQuestions.map((q) => [q.id, q]));
      return blockIds.map((id) => map.get(id)).filter(Boolean);
    }
    return allQuestions;
  }, [allQuestions, blockIds]);

  const activeId = useMemo(() => {
    if (currentId && block.some((q) => q.id === currentId)) return currentId;
    return block[0]?.id || null;
  }, [block, currentId]);

  const getAns = useCallback(
    (id) => answers[id] || defaultAnswer(),
    [answers]
  );

  const persistAnswers = useCallback((next) => {
    idbSet('answers', next);
  }, []);

  const updateAns = useCallback(
    (id, patch) => {
      setAnswers((prev) => {
        const cur = prev[id] || defaultAnswer();
        const next = { ...prev, [id]: { ...cur, ...patch } };
        persistAnswers(next);
        return next;
      });
    },
    [persistAnswers]
  );

  const submitItem = useCallback(
    (q) => {
      setAnswers((prev) => {
        const cur = prev[q.id] || defaultAnswer();
        if (!cur.selected) return prev;
        const ok = cur.selected === q.correct;
        // Pre-seed SM-2 lightly on first submit if user hasn't rated yet
        const autoSm2 = cur.sm2 || reviewSM2(null, ok ? (cur.confidence === 'sure' ? 3 : 2) : 1);
        const next = {
          ...prev,
          [q.id]: {
            ...cur,
            submitted: true,
            attempts: (cur.attempts || 0) + 1,
            lastCorrect: ok,
            sm2: cur.sm2 || autoSm2,
          },
        };
        persistAnswers(next);
        return next;
      });
    },
    [persistAnswers]
  );

  const rateSM2 = useCallback(
    (id, rating) => {
      setAnswers((prev) => {
        const cur = prev[id] || defaultAnswer();
        const next = {
          ...prev,
          [id]: { ...cur, sm2: reviewSM2(cur.sm2, rating) },
        };
        persistAnswers(next);
        return next;
      });
      const lbl = { 1: 'Re-queued in 10m', 2: 'Scheduled Hard', 3: 'Scheduled Good', 4: 'Scheduled Easy' }[rating];
      showToast(`SM-2: ${lbl}`);
    },
    [persistAnswers, showToast]
  );

  const gradeTimed = useCallback(() => {
    setTimedSubmitted(true);
    setTimerRunning(false);
    setAnswers((prev) => {
      const next = { ...prev };
      block.forEach((q) => {
        const cur = next[q.id] || defaultAnswer();
        if (cur.selected) {
          const ok = cur.selected === q.correct;
          next[q.id] = {
            ...cur,
            submitted: true,
            attempts: (cur.attempts || 0) + 1,
            lastCorrect: ok,
            sm2: cur.sm2 || reviewSM2(null, ok ? 3 : 1),
          };
        }
      });
      persistAnswers(next);
      return next;
    });
  }, [block, persistAnswers]);

  // Timer tick
  useEffect(() => {
    if (!ready || !timerRunning || view !== 'study') return;
    if (mode === 'timed' && timedSubmitted) return;
    const id = setInterval(() => {
      setTimerSeconds((s) => {
        const nxt = s + 1;
        if (mode === 'timed' && nxt >= timedDuration) {
          setTimeout(gradeTimed, 0);
          showToast('Time expired — block graded.');
        }
        return nxt;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [ready, timerRunning, view, mode, timedSubmitted, timedDuration, gradeTimed, showToast]);

  // Save theme + current item preference
  useEffect(() => {
    if (!ready) return;
    idbSet('prefs', { theme, currentId: activeId });
  }, [ready, theme, activeId]);

  const startBlock = useCallback(({ ids, mode: nextMode, label, resetSelected = false }) => {
    if (resetSelected) {
      setAnswers((prev) => {
        const next = { ...prev };
        ids.forEach((id) => {
          const cur = next[id] || defaultAnswer();
          next[id] = { ...cur, selected: null, submitted: false, struck: [] };
        });
        persistAnswers(next);
        return next;
      });
    }
    setBlockIds(ids);
    setBlockLabel(label);
    setMode(nextMode);
    setCurrentId(ids[0]);
    setTimedSubmitted(false);
    setTimerSeconds(0);
    setTimedDuration(Math.max(1, ids.length) * 90);
    setTimerRunning(true);
    setView('study');
  }, [persistAnswers]);

  const saveCustomCase = (newCase) => {
    const next = [...customQuestions, newCase];
    setCustomQuestions(next);
    idbSet('customQuestions', next);
    setBlockIds(null);
    setBlockLabel('All Cases');
    setCurrentId(newCase.id);
    setView('study');
    showToast(`Added "${newCase.title}"`);
  };

  const importCases = (cases) => {
    const next = [...customQuestions, ...cases];
    setCustomQuestions(next);
    idbSet('customQuestions', next);
    showToast(`Imported ${cases.length} case${cases.length === 1 ? '' : 's'}`);
  };

  const exportBackup = () => {
    const payload = {
      app: 'SynapseMD',
      version: 2,
      exportedAt: new Date().toISOString(),
      answers,
      customQuestions,
    };
    downloadTextFile(
      `synapsemd-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    showToast('Backup exported');
  };

  const importBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed?.answers) {
          setAnswers(parsed.answers);
          idbSet('answers', parsed.answers);
        }
        if (Array.isArray(parsed?.customQuestions)) {
          setCustomQuestions(parsed.customQuestions);
          idbSet('customQuestions', parsed.customQuestions);
        }
        showToast('Backup restored');
      } catch {
        showToast('Invalid backup JSON');
      }
    };
    reader.readAsText(file);
  };

  const resetAll = async () => {
    if (!window.confirm('Clear all saved answers, SM-2 schedules, highlights, and notes? (Custom cases are kept.)')) return;
    setAnswers({});
    setTimedSubmitted(false);
    setTimerSeconds(0);
    await idbSet('answers', {});
    if (!customQuestions.length) await idbClearAll();
    showToast('Progress cleared');
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();

      if (key === 'l') {
        setLabsOpen((o) => !o);
        setCalcOpen(false);
        return;
      }
      if (key === 'c') {
        setCalcOpen((o) => !o);
        setLabsOpen(false);
        return;
      }
      if (key === 'escape') {
        setLabsOpen(false); setCalcOpen(false); setLauncherOpen(false); setAddOpen(false); setImportOpen(false);
        return;
      }
      if (view !== 'study' || !activeId) return;
      const idx = block.findIndex((q) => q.id === activeId);
      const q = block[idx];
      if (!q) return;
      const a = getAns(q.id);
      const rev = (mode === 'tutor' && a.submitted) || (mode === 'timed' && timedSubmitted);

      if (['a', 'b', 'c', 'd', 'e'].includes(key) && !rev) {
        const K = key.toUpperCase();
        if (q.choices.some((c) => c.k === K)) {
          updateAns(q.id, { selected: K, struck: a.struck.filter((x) => x !== K) });
        }
      } else if (key === 'enter' && !rev && mode === 'tutor' && a.selected) {
        submitItem(q);
      } else if (key === 'n' && idx < block.length - 1) {
        setCurrentId(block[idx + 1].id);
      } else if (key === 'p' && idx > 0) {
        setCurrentId(block[idx - 1].id);
      } else if (key === 'f') {
        updateAns(q.id, { flagged: !a.flagged });
      } else if (key === 'h') {
        setHighlightMode((m) => !m);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, activeId, block, mode, timedSubmitted, getAns, updateAns, submitItem]);

  const dueCount = useMemo(
    () => allQuestions.filter((q) => isDueNow(getAns(q.id).sm2)).length,
    [allQuestions, getAns]
  );

  const switchView = useCallback((nextView) => {
    setView(nextView);
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">S+</div>
            <div>
              <h1 className="brand-title">SynapseMD</h1>
              <p className="brand-sub">Step 1 ↔ Step 2 CK · Offline PWA</p>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="Workspace views">
            <button className={`nav-tab ${view === 'study' ? 'active' : ''}`} onClick={() => switchView('study')}>
              Study
            </button>
            <button className={`nav-tab ${view === 'review' ? 'active' : ''}`} onClick={() => switchView('review')}>
              Review
              {dueCount > 0 && <span className="badge-count">{dueCount}</span>}
            </button>
            <button className={`nav-tab ${view === 'analytics' ? 'active' : ''}`} onClick={() => switchView('analytics')}>
              Mastery
            </button>
          </nav>

          <div className="top-actions">
            <button className="btn btn-alt btn-sm" title="Lab Values (L)" onClick={() => { setLabsOpen(true); setCalcOpen(false); }}>
              <FlaskIcon size={14} /><span className="hide-sm">Labs</span>
            </button>
            <button className="btn btn-alt btn-sm" title="Calculators (C)" onClick={() => { setCalcOpen(true); setLabsOpen(false); }}>
              <CalcIcon size={14} /><span className="hide-sm">Calc</span>
            </button>
            <button className="btn btn-alt btn-sm" title="Toggle dark/light theme" onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}>
              {theme === 'dark' ? <SunIcon size={14} /> : <MoonIcon size={14} />}
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setAddOpen(true)}>
              +<span className="hide-sm"> New Case</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {!ready ? (
          <div className="card card-pad text-muted" style={{ textAlign: 'center', padding: 40 }}>
            Loading SynapseMD packs…
          </div>
        ) : view === 'study' ? (
          <StudyView
            block={block}
            currentId={activeId}
            onSelectId={setCurrentId}
            mode={mode}
            onChangeMode={(m) => {
              setMode(m);
              setTimedSubmitted(false);
              setTimerSeconds(0);
              setTimedDuration(Math.max(1, block.length) * 90);
              setTimerRunning(true);
            }}
            timedSubmitted={timedSubmitted}
            onGradeTimed={gradeTimed}
            onResetBlock={() => startBlock({ ids: block.map((q) => q.id), mode, label: blockLabel, resetSelected: true })}
            onOpenLauncher={() => setLauncherOpen(true)}
            blockLabel={blockLabel}
            timerSeconds={timerSeconds}
            timedDuration={timedDuration}
            timerRunning={timerRunning}
            onToggleTimer={() => setTimerRunning((r) => !r)}
            getAns={getAns}
            onUpdateAns={updateAns}
            onSubmitItem={submitItem}
            onRateSM2={rateSM2}
            highlightMode={highlightMode}
            onToggleHighlightMode={() => setHighlightMode((m) => !m)}
            onToast={showToast}
          />
        ) : view === 'review' ? (
          <ReviewLog
            questions={allQuestions}
            getAns={getAns}
            onOpenCase={(id) => {
              setBlockIds(null);
              setBlockLabel('All Cases');
              setCurrentId(id);
              setView('study');
            }}
            onLaunchSubset={(ids, label, reset) => startBlock({ ids, mode: 'tutor', label, resetSelected: reset })}
          />
        ) : (
          <MasteryView
            questions={allQuestions}
            packs={packs}
            getAns={getAns}
            onOpenImport={() => setImportOpen(true)}
            onOpenAdd={() => setAddOpen(true)}
            onExportBackup={exportBackup}
            onImportBackup={importBackup}
            onResetAll={resetAll}
            onLaunchPack={(packId, title) => {
              const ids = allQuestions.filter((q) => q.packId === packId).map((q) => q.id);
              if (ids.length) startBlock({ ids, mode: 'tutor', label: title });
            }}
          />
        )}
      </main>

      <LabsDrawer open={labsOpen} onClose={() => setLabsOpen(false)} />
      <CalcDrawer open={calcOpen} onClose={() => setCalcOpen(false)} />
      <BlockLauncher
        open={launcherOpen}
        onClose={() => setLauncherOpen(false)}
        questions={allQuestions}
        packs={packs}
        getAns={getAns}
        onStartBlock={startBlock}
      />
      <AddCaseModal open={addOpen} onClose={() => setAddOpen(false)} onSave={saveCustomCase} />
      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} onImportCases={importCases} />

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
