import { boot } from './game.js';
import { startLook, lookTest } from './look.js';

boot();
startLook();
if (window.FT) window.FT.look = lookTest;
