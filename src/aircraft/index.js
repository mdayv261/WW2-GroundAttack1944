// All flyable aircraft: Allied, then German.

import { p47d30 } from './p47d30.js';
import { typhoon1b } from './typhoon1b.js';
import { bf109g6 } from './bf109g6.js';
import { fw190a8 } from './fw190a8.js';
import { p38j25 } from './p38j25.js';
import { mosquitofb6 } from './mosquitofb6.js';
import { me262a1a } from './me262a1a.js';

export const AIRCRAFT = { p47d30, typhoon1b, p38j25, mosquitofb6, bf109g6, fw190a8, me262a1a };
export const AIRCRAFT_IDS = Object.keys(AIRCRAFT);
