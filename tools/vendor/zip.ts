import { readFileSync } from 'node:fs';
import { unzipSync } from 'fflate';

export type ZipEntries = Readonly<Record<string, Buffer>>;

export const readZip = (path: string, accept: (name: string) => boolean): ZipEntries => {
  const entries = unzipSync(readFileSync(path), { filter: (file) => accept(file.name) });
  return Object.fromEntries(
    Object.entries(entries).map(([name, bytes]) => [name, Buffer.from(bytes)]),
  );
};

export const framesIn = (entries: ZipEntries, folder: string): Buffer[] =>
  Object.keys(entries)
    .filter(
      (name) =>
        name.startsWith(`${folder}/`) &&
        name.endsWith('.png') &&
        !name.slice(folder.length + 1).includes('/'),
    )
    .sort()
    .map((name) => entries[name])
    .filter((bytes): bytes is Buffer => bytes !== undefined);
