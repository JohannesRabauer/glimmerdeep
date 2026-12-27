import { boot, G } from './game.js';
import { startLook, lookTest } from './look.js';
import { loadModels } from './models.js';
import { forgetPictures, makeTiles } from './sprites.js';

boot();
startLook();
loadModels().then((ok) => { if (!ok) return; forgetPictures(); if (G.map && G.map.wild) G.tiles = makeTiles(G.pal, G.map.nature); });
if (window.FT) window.FT.look = lookTest;
