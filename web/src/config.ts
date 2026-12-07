// Where the data lives. Override with VITE_DATA_BASE_URL (for example a local static server while developing).
export const DATA_BASE_URL: string =
  import.meta.env.VITE_DATA_BASE_URL ?? 'https://huggingface.co/datasets/Igor-Moreira/f1-lab-data/resolve/main';

export const HF_DATASET_URL = 'https://huggingface.co/datasets/Igor-Moreira/f1-lab-data';
export const REPO_URL = 'https://github.com/IgorMoriera/f1-telemetry';
export const SITE_NAME = 'F1 Telemetry Analytics';

/** Absolute URL of a file in the dataset, e.g. dataUrl('hot/current.json'). */
export const dataUrl = (path: string): string => `${DATA_BASE_URL}/${path}`;
