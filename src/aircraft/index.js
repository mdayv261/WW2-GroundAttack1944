// All flyable aircraft. Phase 3 adds the P-38J, Mosquito and Me 262.

import { p47d30 } from './p47d30.js';
import { typhoon1b } from './typhoon1b.js';
import { bf109g6 } from './bf109g6.js';
import { fw190a8 } from './fw190a8.js';

export const AIRCRAFT = { p47d30, typhoon1b, bf109g6, fw190a8 };
export const AIRCRAFT_IDS = Object.keys(AIRCRAFT);
