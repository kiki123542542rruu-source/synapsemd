// Flexible JSON / CSV / TSV bulk importer & backup utilities.

function parseDelimitedLine(line, delimiter) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseImportText(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return { cases: [], error: 'Empty input.' };

  // 1. Try JSON first (array of cases, or object with customQuestions/cases/questions)
  if (text.startsWith('[') || text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed)
        ? parsed
        : parsed.questions || parsed.cases || parsed.customQuestions || [];
      if (!Array.isArray(list) || !list.length) {
        return { cases: [], error: 'JSON parsed, but no question array was found.' };
      }
      const normalized = list
        .map((q, idx) => normalizeCase(q, idx))
        .filter(Boolean);
      return normalized.length
        ? { cases: normalized, error: null }
        : { cases: [], error: 'No valid questions found (each needs stem, choices, and correct answer).' };
    } catch (e) {
      return { cases: [], error: `Invalid JSON: ${e.message}` };
    }
  }

  // 2. CSV / TSV parser (supports quoted fields & Anki-style tab exports)
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { cases: [], error: 'Need a header row plus at least one data row for CSV/TSV import.' };
  }
  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const headers = parseDelimitedLine(lines[0], delimiter).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));

  const getCol = (row, aliases) => {
    for (const a of aliases) {
      const idx = headers.indexOf(a);
      if (idx !== -1 && row[idx] !== undefined) return row[idx];
    }
    return '';
  };

  const cases = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseDelimitedLine(lines[i], delimiter);
    const stem = getCol(cols, ['stem', 'vignette', 'question', 'prompt']);
    if (!stem) continue;
    const choices = ['A', 'B', 'C', 'D', 'E']
      .map((k) => {
        const lower = k.toLowerCase();
        const t = getCol(cols, [lower, `choice${lower}`, `option${lower}`, `opt${lower}`]);
        const why = getCol(cols, [`why${lower}`, `explanation${lower}`, `exp${lower}`]);
        return t ? { k, text: t, why: why || '' } : null;
      })
      .filter(Boolean);

    if (choices.length < 2) continue;
    const rawCorrect = getCol(cols, ['correct', 'answer', 'ans', 'key']).toUpperCase().slice(0, 1);
    const correct = choices.some((c) => c.k === rawCorrect) ? rawCorrect : choices[0].k;

    cases.push(
      normalizeCase(
        {
          title: getCol(cols, ['title', 'topic', 'dx', 'diagnosis']) || `Imported Case ${i}`,
          system: getCol(cols, ['system', 'organ', 'category', 'subject']) || 'General',
          focus: getCol(cols, ['focus', 'exam', 'step']) || 'Step 1 + 2 CK',
          difficulty: getCol(cols, ['difficulty', 'yield']) || 'Imported',
          stem,
          leadIn: getCol(cols, ['leadin', 'lead', 'ask']) || 'Which of the following is the best answer?',
          choices,
          correct,
          objective: getCol(cols, ['objective', 'pearl', 'takeaway', 'explanation', 'summary']) || '',
          step1: getCol(cols, ['step1', 'mechanism', 'pathophys']) || '',
          step2: getCol(cols, ['step2', 'management', 'nextstep', 'clinical']) || '',
          trap: getCol(cols, ['trap', 'pitfall']) || '',
        },
        i
      )
    );
  }

  return cases.filter(Boolean).length
    ? { cases: cases.filter(Boolean), error: null }
    : {
        cases: [],
        error: 'Could not map CSV/TSV columns. Use headers like: title,system,stem,leadIn,A,B,C,D,E,correct,objective,step1,step2,trap',
      };
}

export function normalizeCase(raw, idx = 0) {
  if (!raw || !raw.stem) return null;
  const choices = Array.isArray(raw.choices)
    ? raw.choices
        .map((c, i) => {
          if (typeof c === 'string') {
            const k = 'ABCDE'[i] || String(i + 1);
            return { k, text: c, why: '' };
          }
          if (c && c.text) {
            return { k: String(c.k || 'ABCDE'[i]).toUpperCase(), text: String(c.text), why: String(c.why || '') };
          }
          return null;
        })
        .filter(Boolean)
    : [];
  if (choices.length < 2) return null;

  const correct = String(raw.correct || choices[0].k).toUpperCase();
  const validCorrect = choices.some((c) => c.k === correct) ? correct : choices[0].k;

  return {
    id: raw.id || `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    packId: raw.packId || 'custom',
    title: String(raw.title || `Custom Case ${idx + 1}`).trim(),
    system: String(raw.system || 'General').trim(),
    focus: String(raw.focus || 'Step 1 + 2 CK').trim(),
    difficulty: String(raw.difficulty || 'Custom').trim(),
    stem: String(raw.stem).trim(),
    labs: Array.isArray(raw.labs) ? raw.labs : null,
    image: raw.image || null,
    imageCaption: raw.imageCaption || '',
    leadIn: String(raw.leadIn || 'Which of the following is most appropriate?').trim(),
    choices: choices.map((c) => ({
      ...c,
      why: c.why || (c.k === validCorrect ? 'Correct answer.' : 'Distractor.'),
    })),
    correct: validCorrect,
    objective: String(raw.objective || '').trim(),
    chain: raw.chain || {
      clues: raw.title || 'Key vignette findings',
      step1: raw.step1 || 'Underlying mechanism',
      dx: raw.title || 'Diagnosis / concept',
      step2: raw.step2 || 'Next best step',
    },
    step1: String(raw.step1 || '').trim(),
    step2: String(raw.step2 || '').trim(),
    trap: String(raw.trap || '').trim(),
  };
}

export const CSV_TEMPLATE =
  'title,system,focus,stem,leadIn,A,B,C,D,E,correct,objective,step1,step2,trap\n' +
  '"Subacute Thyroiditis","Endocrinology","Step 1 + 2 CK","A 37-year-old woman presents 2 weeks after an upper respiratory infection with severe anterior neck pain, palpitations, and ESR 82 mm/hr. Radioiodine uptake scan shows diffuse low uptake.","Which is the best initial symptomatic therapy?","NSAIDs and propranolol","Methimazole","Radioactive iodine ablation","Levothyroxine","Emergency thyroidectomy","A","Post-viral painful thyroiditis with low RAIU is self-limited; treat with NSAIDs ± beta-blocker.","Granulomatous follicle destruction releases preformed T4/T3.","Supportive care; steroids if severe pain.","Never start methimazole or PTU when RAIU is low!"\n';

export function downloadTextFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
