// Archive portraits of drivers the official feed has no photo for: free-licensed pictures from Wikimedia Commons, linked
// (never copied) and credited. The list is a plain file, built by scripts/archive_photos.py and loaded only when an
// avatar needs it. See docs/driver-photos.md.
import { useEffect, useState } from 'react';

/** `[path under base, file name on Commons, author, licence]` */
type Entry = [string, string, string, string];
interface Archive { base: string; photos: Record<string, Entry> }

export interface ArchivePhoto { src: string; file: string; author: string; licence: string; page: string }

let loaded: Archive | null = null;
let loading: Promise<Archive> | null = null;

/** The whole list, read once (it is a separate chunk of the build). */
export function loadArchive(): Promise<Archive> {
  loading ??= import('./driverPhotos.json').then((m) => (loaded = m.default as unknown as Archive));
  return loading;
}

const describe = (a: Archive, e: Entry): ArchivePhoto => ({
  src: a.base + e[0],
  file: e[1],
  author: e[2],
  licence: e[3],
  page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(e[1].replace(/ /g, '_'))}`,
});

/** Every archive portrait with its driver id, for the credits list. */
export async function archiveCredits(): Promise<{ driverId: string; photo: ArchivePhoto }[]> {
  const a = await loadArchive();
  return Object.entries(a.photos).map(([driverId, e]) => ({ driverId, photo: describe(a, e) }));
}

/** The archive portrait of a driver, once the list is in; `wanted` is false when an official photo is shown instead. */
export function useArchivePhoto(driverId: string, wanted: boolean): ArchivePhoto | null {
  const [archive, setArchive] = useState<Archive | null>(loaded);
  useEffect(() => {
    if (wanted && !archive) void loadArchive().then(setArchive);
  }, [wanted, archive]);
  const entry = wanted && archive ? archive.photos[driverId] : undefined;
  return archive && entry ? describe(archive, entry) : null;
}
