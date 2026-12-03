import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDirectory = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const destinationDirectory = path.join(projectDirectory, 'public', 'data');

await mkdir(destinationDirectory, { recursive: true });
await copyFile(
  path.join(projectDirectory, 'data', 'aircraft_master.json'),
  path.join(destinationDirectory, 'aircraft_master.json'),
);
await copyFile(
  path.join(projectDirectory, 'WORKBOOK_AUDIT.md'),
  path.join(projectDirectory, 'public', 'WORKBOOK_AUDIT.md'),
);
