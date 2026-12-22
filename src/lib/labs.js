export const LAB_REFERENCE = [
  {
    cat: 'Serum / BMP',
    items: [
      ['Sodium (Na+)', '136–145 mEq/L'],
      ['Potassium (K+)', '3.5–5.0 mEq/L'],
      ['Chloride (Cl−)', '95–105 mEq/L'],
      ['Bicarbonate (HCO3−)', '22–28 mEq/L'],
      ['Anion Gap', '8–12 mEq/L'],
      ['BUN', '7–20 mg/dL'],
      ['Creatinine', '0.6–1.2 mg/dL'],
      ['Glucose (fasting)', '70–100 mg/dL'],
      ['Calcium (total)', '8.4–10.2 mg/dL'],
      ['Osmolality (serum)', '275–295 mOsm/kg'],
      ['Osmolar Gap', '< 10 mOsm/kg'],
      ['Magnesium', '1.5–2.0 mEq/L'],
      ['Phosphate', '3.0–4.5 mg/dL'],
    ],
  },
  {
    cat: 'ABG',
    items: [
      ['pH (arterial)', '7.35–7.45'],
      ['PaCO2', '35–45 mm Hg'],
      ['PaO2 (room air)', '80–100 mm Hg'],
      ['HCO3−', '22–28 mEq/L'],
      ['O2 Saturation', '95–100%'],
      ['A-a Gradient (young)', '< 15 mm Hg (Age/4 + 4)'],
    ],
  },
  {
    cat: 'CBC / Heme',
    items: [
      ['Hemoglobin (M / F)', '13.5–17.5 / 12.0–16.0 g/dL'],
      ['Hematocrit (M / F)', '41–53% / 36–46%'],
      ['WBC count', '4,500–11,000/mm³'],
      ['Platelets', '150,000–400,000/mm³'],
      ['MCV', '80–100 fL'],
      ['PT / INR', '11–13.5 s / 0.8–1.1'],
      ['aPTT', '25–35 s'],
      ['Haptoglobin', '30–200 mg/dL'],
      ['LDH', '110–210 U/L'],
      ['Fibrinogen', '200–400 mg/dL'],
    ],
  },
  {
    cat: 'LFTs / GI',
    items: [
      ['AST / ALT', '12–38 / 10–40 U/L'],
      ['Alkaline Phosphatase', '25–100 U/L'],
      ['Total Bilirubin', '0.1–1.0 mg/dL'],
      ['Direct Bilirubin', '0.0–0.3 mg/dL'],
      ['Albumin', '3.5–5.5 g/dL'],
      ['Lipase', '13–60 U/L'],
    ],
  },
  {
    cat: 'CSF',
    items: [
      ['Opening Pressure', '7–18 cm H2O'],
      ['WBC', '0–5/mm³ (lymphocytes)'],
      ['Glucose', '40–70 mg/dL (~2/3 serum)'],
      ['Protein', '< 40–45 mg/dL'],
    ],
  },
  {
    cat: 'Endo / Cardiac',
    items: [
      ['TSH', '0.5–5.0 µU/mL'],
      ['Free T4', '0.8–1.8 ng/dL'],
      ['HbA1c', '< 5.7% normal (≥ 6.5% DM)'],
      ['β-hydroxybutyrate', '< 0.5 mmol/L'],
      ['Troponin I', '< 0.04 ng/mL'],
      ['BNP', '< 100 pg/mL'],
    ],
  },
];

export const ERROR_LABELS = {
  gap: 'Knowledge gap',
  misread: 'Misread / anchor bias',
  bridge: 'Step 1→2 bridge',
  math: 'Rushed / calc error',
  mastered: 'Solid recall',
};

export const CONF_LABELS = {
  sure: 'Sure',
  '5050': '50/50',
  guess: 'Guess',
};

export const SYSTEMS_LIST = [
  'Cardiology',
  'Pulmonology',
  'Renal',
  'Endocrinology',
  'GI',
  'Hematology',
  'Infectious Disease',
  'Neurology',
  'OB/GYN',
  'Psychiatry',
  'Pharmacology',
  'Biostatistics',
  'Ethics',
];
