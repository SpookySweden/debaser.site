/* The hook-up laid over a copy, loaded: does every line stand where it should? And a list of the film's possible stars. */
const { load } = require('../SPARKLE/kit.cjs'); const { HOOK } = require('./hook.cjs'); const { galaxy } = require('../SPARKLE/sky.cjs');
const K = load(undefined, 'lives', null, HOOK); const of = galaxy(K); console.log(JSON.stringify(of));
