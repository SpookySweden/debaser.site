/* The block's film (`film-b3.cjs`), encoded: on GitHub's computers, after `sudo apt-get install -y ffmpeg`.
 *   node Temp/BLOCK/film-encode.cjs --mp4 Temp/shots/block-b3.mp4 */
'use strict';
const { draw, w, h, FPS, opt } = require('./film-b3.cjs');
const { encoder } = require('./encode.cjs');
draw(encoder(opt('mp4', 'Temp/shots/block-b3.mp4'), w, h, FPS));
