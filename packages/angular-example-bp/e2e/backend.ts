import { copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const backendDirectory = join(import.meta.dirname, '../../dummy-backend');

/**
 * Brings the dummy backend's data back to its seed. The backend reads its files on every request,
 * so the running server answers with the seed from the next request on.
 */
export const restoreBackendData = async () => {
  const dataDirectory = join(backendDirectory, '.data');
  await mkdir(dataDirectory, { recursive: true });
  for (const file of ['orders.json', 'users.json'])
    await copyFile(join(backendDirectory, 'data', file), join(dataDirectory, file));
};
