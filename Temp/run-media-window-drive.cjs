/*
 * Temp/run-mock-drive.cjs with the mock stream in pages of 12 (NEXT_PUBLIC_WEB_MOCK_PAGE, read by the mock repository), so
 * the MEDIA window's LOAD MORE and auto-load have something more to read. Set here, not on the command line: heavy-step's
 * worker does not carry the caller's environment.
 *   node Temp/run-media-window-drive.cjs scripts/drive-media-window.cjs [--only 8]
 */
const { join } = require('node:path');

process.env.NEXT_PUBLIC_WEB_MOCK_PAGE = '12';
// YOUR YOUTUBE on, as on the live site (.env.production), so stage 4's YOURS has it to show (the mock reads a kept copy).
process.env.NEXT_PUBLIC_GOOGLE_VIDEOS_LINK = 'on';
process.argv = [process.argv[0], join(__dirname, 'run-mock-drive.cjs'), ...process.argv.slice(2)];
require('./run-mock-drive.cjs');
