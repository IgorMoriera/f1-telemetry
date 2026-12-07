// Registry of the official documents cited by Learn articles. Each entry links to the publisher's
// own PDF (fia.com). The text of a document is never copied here: articles paraphrase and cite.
import type { DocSource } from './types';

const FIA = 'https://www.fia.com/system/files/documents/';

export const SOURCES: Record<string, DocSource> = {
  'sec-a': {
    id: 'sec-a',
    title: '2026 Formula 1 Regulations, Section A: General Regulatory Provisions',
    label: 'FIA 2026 F1 Regulations, Section A',
    short: 'Sec. A',
    edition: 'Issue 03',
    published: '2026-06-25',
    url: `${FIA}fia_2026_f1_regulations_-_section_a_general_provisions_-_iss_03_-_2026-06-25.pdf`,
  },
  'sec-b': {
    id: 'sec-b',
    title: '2026 Formula 1 Regulations, Section B: Sporting',
    label: 'FIA 2026 F1 Regulations, Section B',
    short: 'Sec. B',
    edition: 'Issue 09',
    published: '2026-10-01',
    url: `${FIA}fia_2026_f1_regulations_-_section_b_sporting_-_iss_09_-_2026-10-01.pdf`,
  },
  'sec-c': {
    id: 'sec-c',
    title: '2026 Formula 1 Regulations, Section C: Technical',
    label: 'FIA 2026 F1 Regulations, Section C',
    short: 'Sec. C',
    edition: 'Issue 21',
    published: '2026-10-19',
    url: `${FIA}fia_2026_f1_regulations_-_section_c_technical_-_iss_21_-_2026-10-19.pdf`,
  },
  'sec-d': {
    id: 'sec-d',
    title: '2026 Formula 1 Regulations, Section D: Financial (F1 Teams)',
    label: 'FIA 2026 F1 Regulations, Section D',
    short: 'Sec. D',
    edition: 'Issue 08',
    published: '2026-10-01',
    url: `${FIA}fia_2026_f1_regulations_-_section_d_financial_-_f1_teams_-_iss_08_-_2026-10-01.pdf`,
  },
  'sec-f': {
    id: 'sec-f',
    title: '2026 Formula 1 Regulations, Section F: Operational',
    label: 'FIA 2026 F1 Regulations, Section F',
    short: 'Sec. F',
    edition: 'Issue 11',
    published: '2026-10-01',
    url: `${FIA}fia_2026_f1_regulations_-_section_f_operational_-_iss_11_-_2026-10-01.pdf`,
  },
  isc: {
    id: 'isc',
    title: 'FIA International Sporting Code',
    label: 'FIA International Sporting Code',
    short: 'ISC',
    edition: 'Applies from 26 June 2026',
    published: '2026-06-25',
    url: `${FIA}2026_international_sporting_code_fr-en_clean_version_25.06.2026.pdf`,
  },
  'isc-h': {
    id: 'isc-h',
    title: 'International Sporting Code, Appendix H: Safety and Flag Signals',
    label: 'FIA International Sporting Code, Appendix H',
    short: 'ISC App. H',
    edition: '2026',
    published: '2026-10-19',
    url: `${FIA}appendix_h_2026_published_19102026.pdf`,
  },
  'isc-b': {
    id: 'isc-b',
    title: 'International Sporting Code, Appendix B: Stewards Penalty Guidelines',
    label: 'FIA International Sporting Code, Appendix B',
    short: 'ISC App. B',
    edition: '14 May 2025',
    published: '2025-05-14',
    url: `${FIA}appendix_b_to_the_international_sporting_code-_stewards_penalty_guidelines_14.05.2025.pdf`,
  },
};

/** The page where the FIA publishes the current regulations; used as a fallback "where to look". */
export const FIA_REGULATIONS_PAGE = 'https://www.fia.com/regulation/category/110';
