// Official documents behind every figure on the car blueprint page. Links only: nothing is re-hosted.

const FIA = 'https://www.fia.com';

export const DOCS = {
  t2020: { label: '2020 Technical Regulations, issue 5', url: `${FIA}/sites/default/files/2020_formula_1_technical_regulations_-_iss_5_-_2020-06-19_1.pdf` },
  t2021: { label: '2021 Technical Regulations, issue 10', url: `${FIA}/sites/default/files/2021_formula_1_technical_regulations_-_iss_10_-_2021-06-28.pdf` },
  t2022: { label: '2022 Technical Regulations, issue 13', url: `${FIA}/sites/default/files/fia_2022_formula_1_technical_regulations_-_issue_13_-_2022-08-16.pdf` },
  t2023: { label: '2023 Technical Regulations, issue 7', url: `${FIA}/sites/default/files/fia_2023_formula_1_technical_regulations_-_issue_7_-_2023-08-31.pdf` },
  t2024: { label: '2024 Technical Regulations, issue 8', url: `${FIA}/sites/default/files/fia_2024_formula_1_technical_regulations_-_issue_8_-_2024-10-17.pdf` },
  t2025: { label: '2025 Technical Regulations, issue 3', url: `${FIA}/sites/default/files/documents/fia_2025_formula_1_technical_regulations_-_issue_03_-_2025-04-07.pdf` },
  t2026: { label: '2026 Section C (Technical), issue 21', url: `${FIA}/system/files/documents/fia_2026_f1_regulations_-_section_c_technical_-_iss_21_-_2026-10-19.pdf` },
  t2027: { label: '2027 Section C (Technical), issue 4', url: `${FIA}/system/files/documents/fia_2027_f1_regulations_-_section_c_technical_-_iss_04_-_2026-10-19.pdf` },
  news2019: { label: 'FIA, 17 July 2019: the shape of the new rules', url: `${FIA}/news/f1-shape-things-come-2021-rules-status-update` },
  news2022: { label: 'FIA, 16 August 2022: changes for 2023', url: `${FIA}/news/world-motor-sport-council-approves-f1-2026-power-unit-regulations-and-updated-2022-2023` },
  news2024: { label: 'FIA, 6 June 2024: the 2026 rules', url: `${FIA}/news/new-era-competition-fia-showcases-future-focused-formula-1-regulations-2026-and-beyond` },
  news2026: { label: 'FIA, 20 November 2026: the 2030 power unit', url: `${FIA}/news/v8-future-unanimous-agreement-reached-fias-2030-formula-1-power-unit-framework` },
} as const;

export type DocId = keyof typeof DOCS;

/** The date the figures were last checked against the documents. */
export const CHECKED_ON = '8 December 2026';
