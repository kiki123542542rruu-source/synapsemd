import { useState } from 'react';
import { compressImageFile } from '../lib/db';
import { SYSTEMS_LIST } from '../lib/labs';

export default function AddCaseModal({ open, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [system, setSystem] = useState('Cardiology');
  const [focus, setFocus] = useState('Step 1 + 2 CK');
  const [stem, setStem] = useState('');
  const [leadIn, setLeadIn] = useState('');
  const [choices, setChoices] = useState({ A: '', B: '', C: '', D: '', E: '' });
  const [why, setWhy] = useState({ A: '', B: '', C: '', D: '', E: '' });
  const [correct, setCorrect] = useState('A');
  const [objective, setObjective] = useState('');
  const [step1, setStep1] = useState('');
  const [step2, setStep2] = useState('');
  const [trap, setTrap] = useState('');
  const [image, setImage] = useState(null);
  const [imageCaption, setImageCaption] = useState('');
  const [err, setErr] = useState('');

  if (!open) return null;

  const handleImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setImage(compressed);
      setErr('');
    } catch {
      setErr('Could not process that image. Try JPG, PNG, or WebP.');
    }
  };

  const reset = () => {
    setTitle(''); setStem(''); setLeadIn('');
    setChoices({ A: '', B: '', C: '', D: '', E: '' });
    setWhy({ A: '', B: '', C: '', D: '', E: '' });
    setCorrect('A'); setObjective(''); setStep1(''); setStep2(''); setTrap('');
    setImage(null); setImageCaption(''); setErr('');
  };

  const submit = (e) => {
    e.preventDefault();
    const list = ['A', 'B', 'C', 'D', 'E']
      .map((k) => {
        const text = choices[k].trim();
        if (!text) return null;
        return {
          k,
          text,
          why: why[k].trim() || (k === correct ? 'Correct answer (user-authored).' : 'Distractor.'),
        };
      })
      .filter(Boolean);

    if (list.length < 2) {
      setErr('Provide at least two answer choices.');
      return;
    }
    if (!list.some((c) => c.k === correct)) {
      setErr('Mark a non-empty option as the correct answer.');
      return;
    }

    onSave({
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      packId: 'custom',
      title: title.trim(),
      system,
      focus,
      difficulty: 'Custom',
      stem: stem.trim(),
      labs: null,
      image,
      imageCaption: imageCaption.trim(),
      leadIn: leadIn.trim(),
      choices: list,
      correct,
      objective: objective.trim(),
      step1: step1.trim(),
      step2: step2.trim(),
      trap: trap.trim(),
      chain: {
        clues: title.trim() || 'Key vignette findings',
        step1: step1.trim() || 'Underlying mechanism',
        dx: title.trim(),
        step2: step2.trim() || 'Next best step',
      },
    });
    reset();
    onClose();
  };

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Add custom USMLE case">
      <div className="modal-center" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <h2 style={{ margin: 0, fontSize: 15 }}>Add Custom Vignette (with Image)</h2>
            <p className="text-muted" style={{ margin: 0, fontSize: 12 }}>Stored locally in IndexedDB — attach ECGs, CXRs, smears, or histology</p>
          </div>
          <button className="btn btn-sm" onClick={onClose}>Close</button>
        </div>
        <form onSubmit={submit} className="drawer-body stack-md">
          {err && <div className="status-banner" style={{ borderColor: 'var(--danger)', background: 'var(--danger-tint)', margin: 0 }}>{err}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
            <label className="field-label">Topic / Diagnosis
              <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Subacute Thyroiditis" />
            </label>
            <label className="field-label">System
              <select className="select" value={system} onChange={(e) => setSystem(e.target.value)}>
                {SYSTEMS_LIST.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label className="field-label">Focus
              <select className="select" value={focus} onChange={(e) => setFocus(e.target.value)}>
                <option>Step 1 + 2 CK</option>
                <option>Step 1 Focus</option>
                <option>Step 2 CK Focus</option>
              </select>
            </label>
          </div>

          <label className="field-label">Clinical Vignette Stem
            <textarea className="textarea" required rows={3} value={stem} onChange={(e) => setStem(e.target.value)} placeholder="A 37-year-old woman presents 2 weeks after a URI with tender neck pain..." />
          </label>

          {/* Optional Image Attachment */}
          <div className="calc-card">
            <div className="row-between">
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>Attach Medical Image (optional)</div>
                <div className="text-muted" style={{ fontSize: 12 }}>Auto-compressed in browser for offline IndexedDB storage</div>
              </div>
              <label className="btn btn-sm">
                {image ? 'Change Image' : 'Upload Image'}
                <input type="file" accept="image/*" onChange={handleImage} style={{ display: 'none' }} />
              </label>
            </div>
            {image && (
              <div className="stack-sm">
                <img src={image} alt="Attached preview" style={{ maxHeight: 160, objectFit: 'contain', borderRadius: 6, border: '1px solid var(--border)' }} />
                <div className="row-wrap">
                  <input className="input" style={{ flex: 1 }} placeholder="Image caption (e.g., ECG showing ST elevation II, III, aVF)" value={imageCaption} onChange={(e) => setImageCaption(e.target.value)} />
                  <button type="button" className="btn btn-sm btn-danger" onClick={() => setImage(null)}>Remove</button>
                </div>
              </div>
            )}
          </div>

          <label className="field-label">Lead-in Question
            <input className="input" required value={leadIn} onChange={(e) => setLeadIn(e.target.value)} placeholder="Which of the following is the most appropriate next step?" />
          </label>

          <div className="stack-sm">
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>Answer Choices (check the correct radio button)</div>
            {['A', 'B', 'C', 'D', 'E'].map((k, idx) => (
              <div key={k} style={{ display: 'grid', gridTemplateColumns: 'auto 18px 1fr 1fr', gap: 6, alignItems: 'center' }}>
                <input type="radio" name="correctKey" checked={correct === k} onChange={() => setCorrect(k)} aria-label={`Correct ${k}`} />
                <strong style={{ fontSize: 12 }}>{k}</strong>
                <input
                  className="input"
                  required={idx < 2}
                  placeholder={`Option ${k}${idx >= 2 ? ' (optional)' : ''}`}
                  value={choices[k]}
                  onChange={(e) => setChoices((s) => ({ ...s, [k]: e.target.value }))}
                />
                <input
                  className="input"
                  placeholder="Why right/wrong (optional)"
                  value={why[k]}
                  onChange={(e) => setWhy((s) => ({ ...s, [k]: e.target.value }))}
                />
              </div>
            ))}
          </div>

          <div className="two-col">
            <label className="field-label">Educational Objective
              <textarea className="textarea" required rows={2} value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="One-sentence board takeaway..." />
            </label>
            <label className="field-label">Classic Exam Trap
              <textarea className="textarea" rows={2} value={trap} onChange={(e) => setTrap(e.target.value)} placeholder="Common distractor trap..." />
            </label>
            <label className="field-label">Step 1 Mechanism
              <textarea className="textarea" rows={2} value={step1} onChange={(e) => setStep1(e.target.value)} placeholder="Pathophysiology / MOA / micro..." />
            </label>
            <label className="field-label">Step 2 CK Next Step
              <textarea className="textarea" rows={2} value={step2} onChange={(e) => setStep2(e.target.value)} placeholder="Workup / first-line treatment..." />
            </label>
          </div>

          <div className="row-between" style={{ paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Case</button>
          </div>
        </form>
      </div>
    </div>
  );
}
