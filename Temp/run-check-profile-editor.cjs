// Compiles what Temp/check-profile-editor.cjs needs, then runs it (one command for heavy-step; no shell quoting).
const { execFileSync } = require('node:child_process');
const { join } = require('node:path');
const root = join(__dirname, '..');
const tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc');
execFileSync(process.execPath, [tsc, 'app/lib/profile/layout.ts', 'app/lib/profile/supabase-profile-repository.ts', 'app/lib/profile/mock-profile-repository.ts', 'app/lib/profile/frame-picture.ts', '--outDir', 'Temp/profile-editor-out', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, [join(__dirname, 'check-profile-editor.cjs')], { cwd: root, stdio: 'inherit' });
