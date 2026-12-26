import { boot } from './game.js';

boot();
if (/debug.*look=/.test(location.search)) import('../tools/look.js'); // previews of other graphics
