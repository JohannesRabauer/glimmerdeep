import { boot, G } from './game.js';
import { startLook, lookTest, heartbeat } from './look.js';
import { loadModels } from './models.js';
import { forgetPictures, makeTiles } from './sprites.js';

boot();
startLook(); G.beat = heartbeat;
loadModels().then((ok) => { if (!ok) return; forgetPictures(); if (G.map && G.map.wild) G.tiles = makeTiles(G.pal, G.map.nature); });
if (window.FT) window.FT.look = lookTest;
