import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const writeQueues = new Map<string, Promise<void>>();

export async function readJsonFile<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return fallback;
    throw err;
  }
}

/**
 * Serializes the data immediately, then writes it after any pending write to
 * the same file, so concurrent saves can never interleave or land out of order.
 */
export function writeJsonFile(file: string, data: unknown): Promise<void> {
  const json = JSON.stringify(data);
  const previous = writeQueues.get(file) ?? Promise.resolve();
  const next = previous
    .catch(() => undefined)
    .then(async () => {
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, json, 'utf8');
    });
  writeQueues.set(file, next);
  return next;
}
