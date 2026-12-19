// Wipes the mock database and all uploads. Dev only.
import { reset } from './db.js';

reset();
console.log('[mock-api] data and uploads wiped. The database is empty.');
