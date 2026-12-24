"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.barnesHut = barnesHut;
exports.pairsOrOctree = pairsOrOctree;
exports.setOctree = setOctree;
exports.octreeGravity = octreeGravity;
const nbody_1 = require("./nbody");
/**
 * CYCLICAL OMEGA's live gravity beyond the all-pairs cap (SPEC-starfield-3.md, push 6, "the octree (CPU, beyond ~1k)";
 * the GRAVITY lane, 2026-12-06): Barnes-Hut. Space is cut into a tree of cubes; a far cube's bodies pull as one, from
 * their centre of mass, when the cube looks smaller than `theta` from where the pull is felt; near ones are opened, and a
 * leaf's few bodies pull one by one. About n log n instead of n².
 *
 * It is only a `Forces` hook on `nbody.ts`'s world: the same leapfrog, merges, snapshots and aim line, the same `Gravity`
 * shape. theta 0 opens every cube (exact, slow); 0.5 is the usual trade; past 1 it gets rough.
 */
/** Bodies a leaf holds before it splits, and the deepest cut (two bodies in one place stay in one leaf). */
const LEAF = 8;
const DEEPEST = 40;
function newTree(nodes, bodies) {
    return {
        cx: new Float64Array(nodes),
        cy: new Float64Array(nodes),
        cz: new Float64Array(nodes),
        half: new Float64Array(nodes),
        mass: new Float64Array(nodes),
        mx: new Float64Array(nodes),
        my: new Float64Array(nodes),
        mz: new Float64Array(nodes),
        off: new Float64Array(nodes),
        child: new Int32Array(nodes),
        head: new Int32Array(nodes),
        count: new Int32Array(nodes),
        used: 0,
        next: new Int32Array(bodies),
        stack: new Int32Array(8 * DEEPEST + 64),
    };
}
function growNodes(t, need) {
    if (need <= t.cx.length)
        return t;
    let size = t.cx.length;
    while (size < need)
        size *= 2;
    const bigger = newTree(size, t.next.length);
    for (const key of ['cx', 'cy', 'cz', 'half', 'mass', 'mx', 'my', 'mz', 'off', 'child', 'head', 'count'])
        bigger[key].set(t[key]);
    bigger.used = t.used;
    bigger.next = t.next;
    bigger.stack = t.stack;
    return bigger;
}
let tree = newTree(1024, 1024);
function leaf(t, node, cx, cy, cz, half) {
    t.cx[node] = cx;
    t.cy[node] = cy;
    t.cz[node] = cz;
    t.half[node] = half;
    t.child[node] = -1;
    t.head[node] = -1;
    t.count[node] = 0;
    t.mass[node] = 0;
}
function octant(t, node, w, i) {
    return (w.x[i] >= t.cx[node] ? 1 : 0) | (w.y[i] >= t.cy[node] ? 2 : 0) | (w.z[i] >= t.cz[node] ? 4 : 0);
}
function insert(w, node, i, depth) {
    let t = tree;
    while (t.child[node] >= 0) {
        node = t.child[node] + octant(t, node, w, i);
        depth += 1;
    }
    t.next[i] = t.head[node];
    t.head[node] = i;
    t.count[node] += 1;
    if (t.count[node] <= LEAF || depth >= DEEPEST)
        return;
    // Split: eight children, and the leaf's bodies go down into them.
    tree = t = growNodes(t, t.used + 8);
    const first = t.used;
    t.used += 8;
    const h = t.half[node] * 0.5;
    for (let k = 0; k < 8; k += 1)
        leaf(t, first + k, t.cx[node] + (k & 1 ? h : -h), t.cy[node] + (k & 2 ? h : -h), t.cz[node] + (k & 4 ? h : -h), h);
    let b = t.head[node];
    t.child[node] = first;
    t.head[node] = -1;
    t.count[node] = 0;
    while (b >= 0) {
        const after = t.next[b];
        insert(w, node, b, depth);
        t = tree;
        b = after;
    }
}
/** Builds the tree over the world's bodies and works out every cube's mass and centre of mass. */
function build(w) {
    const n = w.n;
    if (tree.next.length < n)
        tree.next = new Int32Array(w.cap);
    let lox = Infinity;
    let loy = Infinity;
    let loz = Infinity;
    let hix = -Infinity;
    let hiy = -Infinity;
    let hiz = -Infinity;
    for (let i = 0; i < n; i += 1) {
        if (w.x[i] < lox)
            lox = w.x[i];
        if (w.x[i] > hix)
            hix = w.x[i];
        if (w.y[i] < loy)
            loy = w.y[i];
        if (w.y[i] > hiy)
            hiy = w.y[i];
        if (w.z[i] < loz)
            loz = w.z[i];
        if (w.z[i] > hiz)
            hiz = w.z[i];
    }
    const half = Math.max(hix - lox, hiy - loy, hiz - loz, 1e-9) * 0.5 * 1.0001;
    tree.used = 1;
    leaf(tree, 0, (lox + hix) * 0.5, (loy + hiy) * 0.5, (loz + hiz) * 0.5, half);
    for (let i = 0; i < n; i += 1)
        insert(w, 0, i, 0);
    const t = tree;
    // Children are always made after their parent, so going backwards sums every cube after its children.
    for (let node = t.used - 1; node >= 0; node -= 1) {
        let m = 0;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        if (t.child[node] < 0) {
            for (let b = t.head[node]; b >= 0; b = t.next[b]) {
                const mb = w.m[b];
                m += mb;
                sx += w.x[b] * mb;
                sy += w.y[b] * mb;
                sz += w.z[b] * mb;
            }
        }
        else {
            for (let k = t.child[node]; k < t.child[node] + 8; k += 1) {
                const mk = t.mass[k];
                if (mk === 0)
                    continue;
                m += mk;
                sx += t.mx[k] * mk;
                sy += t.my[k] * mk;
                sz += t.mz[k] * mk;
            }
        }
        t.mass[node] = m;
        t.mx[node] = m > 0 ? sx / m : t.cx[node];
        t.my[node] = m > 0 ? sy / m : t.cy[node];
        t.mz[node] = m > 0 ? sz / m : t.cz[node];
        t.off[node] = Math.hypot(t.mx[node] - t.cx[node], t.my[node] - t.cy[node], t.mz[node] - t.cz[node]);
    }
}
/**
 * The bodies laid out in tree order (each leaf's bodies side by side, leaves in depth-first order), so a walk reads
 * memory in runs; `start` is each leaf's first place in it. `agg` and `ranges` are one group walk's lists.
 */
let perm = new Int32Array(1024);
let px = new Float64Array(1024);
let py = new Float64Array(1024);
let pz = new Float64Array(1024);
let pm = new Float64Array(1024);
let start = new Int32Array(1024);
let leaves = new Int32Array(1024);
let agg = new Float64Array(4 * 1024);
let ranges = new Int32Array(2 * 1024);
function pack(w) {
    const t = tree;
    if (perm.length < w.n) {
        perm = new Int32Array(w.cap);
        px = new Float64Array(w.cap);
        py = new Float64Array(w.cap);
        pz = new Float64Array(w.cap);
        pm = new Float64Array(w.cap);
    }
    if (start.length < t.used) {
        start = new Int32Array(t.cx.length);
        leaves = new Int32Array(t.cx.length);
        agg = new Float64Array(4 * t.cx.length);
        ranges = new Int32Array(2 * t.cx.length);
    }
    const stack = t.stack;
    let top = 0;
    let cursor = 0;
    let count = 0;
    stack[top++] = 0;
    while (top > 0) {
        const node = stack[--top];
        if (t.child[node] < 0) {
            if (t.count[node] === 0)
                continue;
            start[node] = cursor;
            for (let b = t.head[node]; b >= 0; b = t.next[b]) {
                perm[cursor] = b;
                px[cursor] = w.x[b];
                py[cursor] = w.y[b];
                pz[cursor] = w.z[b];
                pm[cursor] = w.m[b];
                cursor += 1;
            }
            leaves[count++] = node;
        }
        else {
            for (let k = 7; k >= 0; k -= 1)
                stack[top++] = t.child[node] + k;
        }
    }
    return count;
}
/**
 * A `Forces` hook: Barnes-Hut at `theta` (0.5 by default). One walk per leaf, shared by its few bodies (a group walk):
 * a cube far from the whole leaf pulls each of them as one; near cubes are opened; near leaves pull body by body.
 */
function barnesHut(theta = 0.5) {
    return (w) => {
        const n = w.n;
        if (n === 0)
            return;
        build(w);
        const groups = pack(w);
        const t = tree;
        const { ax, ay, az } = w;
        const e2 = w.soft * w.soft;
        const g = w.g;
        const stack = t.stack;
        for (let q = 0; q < groups; q += 1) {
            const leafNode = leaves[q];
            const s = start[leafNode];
            const e = s + t.count[leafNode];
            // The leaf's own box, as tight as its bodies.
            let lox = Infinity;
            let loy = Infinity;
            let loz = Infinity;
            let hix = -Infinity;
            let hiy = -Infinity;
            let hiz = -Infinity;
            for (let k = s; k < e; k += 1) {
                if (px[k] < lox)
                    lox = px[k];
                if (px[k] > hix)
                    hix = px[k];
                if (py[k] < loy)
                    loy = py[k];
                if (py[k] > hiy)
                    hiy = py[k];
                if (pz[k] < loz)
                    loz = pz[k];
                if (pz[k] > hiz)
                    hiz = pz[k];
            }
            const gcx = (lox + hix) * 0.5;
            const gcy = (loy + hiy) * 0.5;
            const gcz = (loz + hiz) * 0.5;
            const ghx = (hix - lox) * 0.5;
            const ghy = (hiy - loy) * 0.5;
            const ghz = (hiz - loz) * 0.5;
            let na = 0;
            let nr = 0;
            let top = 0;
            stack[top++] = 0;
            while (top > 0) {
                const node = stack[--top];
                const mn = t.mass[node];
                if (mn === 0)
                    continue;
                if (t.child[node] < 0) {
                    ranges[nr++] = start[node];
                    ranges[nr++] = start[node] + t.count[node];
                    continue;
                }
                // How near the cube's mass comes to any part of the leaf's box.
                let dx = Math.abs(t.mx[node] - gcx) - ghx;
                let dy = Math.abs(t.my[node] - gcy) - ghy;
                let dz = Math.abs(t.mz[node] - gcz) - ghz;
                if (dx < 0)
                    dx = 0;
                if (dy < 0)
                    dy = 0;
                if (dz < 0)
                    dz = 0;
                const d2 = dx * dx + dy * dy + dz * dz;
                // Far enough when the cube looks smaller than theta, measured past how far its mass sits off its middle.
                const far = (t.half[node] * 2) / theta + t.off[node];
                if (theta > 0 && d2 > far * far) {
                    // Far enough: the cube pulls as one, from its centre of mass.
                    agg[na * 4] = t.mx[node];
                    agg[na * 4 + 1] = t.my[node];
                    agg[na * 4 + 2] = t.mz[node];
                    agg[na * 4 + 3] = mn;
                    na += 1;
                }
                else {
                    const first = t.child[node];
                    for (let k = 0; k < 8; k += 1)
                        stack[top++] = first + k;
                }
            }
            for (let k = s; k < e; k += 1) {
                const xi = px[k];
                const yi = py[k];
                const zi = pz[k];
                let gx = 0;
                let gy = 0;
                let gz = 0;
                for (let a = 0, a4 = 0; a < na; a += 1, a4 += 4) {
                    const dx = agg[a4] - xi;
                    const dy = agg[a4 + 1] - yi;
                    const dz = agg[a4 + 2] - zi;
                    const r2 = dx * dx + dy * dy + dz * dz + e2;
                    const f = agg[a4 + 3] / (r2 * Math.sqrt(r2));
                    gx += dx * f;
                    gy += dy * f;
                    gz += dz * f;
                }
                for (let r = 0; r < nr; r += 2) {
                    for (let j = ranges[r]; j < ranges[r + 1]; j += 1) {
                        if (j === k)
                            continue;
                        const dx = px[j] - xi;
                        const dy = py[j] - yi;
                        const dz = pz[j] - zi;
                        const r2 = dx * dx + dy * dy + dz * dz + e2;
                        const f = pm[j] / (r2 * Math.sqrt(r2));
                        gx += dx * f;
                        gy += dy * f;
                        gz += dz * f;
                    }
                }
                const b = perm[k];
                ax[b] = gx * g;
                ay[b] = gy * g;
                az[b] = gz * g;
            }
        }
    };
}
/** All pairs up to `most` bodies (exact), Barnes-Hut beyond. */
function pairsOrOctree(theta = 0.5, most = nbody_1.ALL_PAIRS_MOST) {
    const octree = barnesHut(theta);
    return (w) => (w.n <= most ? (0, nbody_1.allPairs)(w) : octree(w));
}
/** Sets a world to Barnes-Hut. */
function setOctree(w, theta = 0.5) {
    w.forces = barnesHut(theta);
    w.accValid = false;
}
/** The `Gravity` shape over Barnes-Hut. */
function octreeGravity(world = (0, nbody_1.newWorld)(), theta = 0.5) {
    setOctree(world, theta);
    return (0, nbody_1.cpuGravity)(world, 'octree');
}
