// An `import type` loads nothing, but a module name that does not exist is still wrong (#272).
import type { Record } from 'N/recrod';

export type Held = Record;
