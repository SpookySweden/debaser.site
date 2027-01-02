//! Boxes and balls that fall, lean on each other and hang on ropes. In the game they are Unity's Rigidbody2D, and inside
//! that is Box2D (Erin Catto, MIT licence): this is its solver after the published source, as small as the game needs it
//! (four-cornered boxes, balls, one kind of joint), with the numbers of the game's Physics2DSettings. Like Unity's discrete
//! bodies it has no "time of impact": what is fast enough passes through what is thin enough.
//!
//! Lists and never maps, one fixed order, sines from `libm`: the same everywhere, and a clone is a snapshot.

use crate::{
    checksum::Checksum,
    math::{v2, V2},
};
use alloc::{vec, vec::Vec};
use rounds_data::{maps::Corners, numbers::*};

// Box2D's own (b2Settings), where Unity has no setting for it.
const SLOP: f32 = 0.005;
const REST: f32 = 0.2;
const MOST_CORRECTED: f32 = 0.2;
/// Above this two points of a contact are as good as one (k_maxConditionNumber).
const TOO_ALIKE: f32 = 1000.0;
/// Two boxes as near as both their skins touch.
const SKINS: f32 = 2.0 * SOLID_SKIN;
/// The other side of a joint: the world itself.
pub(crate) const WORLD: usize = usize::MAX;

fn cross(a: V2, b: V2) -> f32 {
    a.x * b.y - a.y * b.x
}

/// The speed of a place at `r` from the middle of what turns at `spin`.
fn swing(spin: f32, r: V2) -> V2 {
    v2(-spin * r.y, spin * r.x)
}

/// Where something is and how it is turned (`way`: cosine and sine).
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Place {
    pub at: V2,
    way: V2,
}

impl Place {
    pub const WORLD: Place = Place::still(V2::ZERO);

    pub const fn still(at: V2) -> Place {
        Place {
            at,
            way: v2(1.0, 0.0),
        }
    }

    fn new(at: V2, turn: f32) -> Place {
        Place {
            at,
            way: v2(libm::cosf(turn), libm::sinf(turn)),
        }
    }

    fn turned(self, v: V2) -> V2 {
        let (c, s) = (self.way.x, self.way.y);
        v2(c * v.x - s * v.y, s * v.x + c * v.y)
    }

    fn turned_back(self, v: V2) -> V2 {
        let (c, s) = (self.way.x, self.way.y);
        v2(c * v.x + s * v.y, c * v.y - s * v.x)
    }

    /// From its own places to the world's.
    pub fn out(self, p: V2) -> V2 {
        self.at + self.turned(p)
    }

    /// From the world's places to its own.
    pub fn own(self, p: V2) -> V2 {
        self.turned_back(p - self.at)
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) enum Form {
    /// Half as wide, half as high.
    Box(V2),
    Ball(f32),
}

/// The game's layers, as far as they matter here (TagManager, and the matrix in Physics2DSettings).
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) enum Layer {
    /// Default: the ground, and the saws that hang.
    Ground,
    /// IgnorePlayer: every box one can stand on.
    Box,
    /// BackgroundObject: boxes that players and bullets pass.
    Back,
    /// IgnoreMap: the saws that stand still.
    Saw,
    /// A player's own circle, and the small one in it (PlayerObjectCollider) that boxes fall on.
    Player,
    Heart,
}

fn meets(a: Layer, b: Layer) -> bool {
    use Layer::{Back, Box, Ground, Heart, Player, Saw};
    !matches!(
        (a, b),
        (Ground, Saw)
            | (Saw, Ground)
            | (Back, Heart | Player)
            | (Heart | Player, Back)
            | (Box, Player)
            | (Player, Box)
    )
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Body {
    pub form: Form,
    pub layer: Layer,
    pub pos: V2,
    /// How far it is turned, in radians, never brought back to one round.
    pub turn: f32,
    /// Where it was before its last step, for a picture between two steps.
    pub was: V2,
    pub was_turn: f32,
    pub vel: V2,
    pub spin: f32,
    /// 1 over the mass, and over what it takes to turn it; 0 for what doesn't move.
    light: f32,
    turns: f32,
    pub falls: f32,
    drag: f32,
    /// Friction and bounce (PhysicsMaterial2D).
    grip: f32,
    bounce: f32,
    force: V2,
    torque: f32,
    still_for: f32,
    asleep: bool,
    /// Broken: it is no longer there.
    pub gone: bool,
}

impl Body {
    /// `mass` 0: it never moves. `turns`: false for a body whose turning is locked.
    pub fn new(form: Form, layer: Layer, pos: V2, turn: f32, mass: f32, turns: bool) -> Body {
        let round = match form {
            Form::Box(half) => half.dot(half) / 3.0,
            Form::Ball(radius) => radius * radius / 2.0,
        };
        let part = |n: f32| if n > 0.0 { 1.0 / n } else { 0.0 };
        Body {
            form,
            layer,
            pos,
            turn,
            was: pos,
            was_turn: turn,
            vel: V2::ZERO,
            spin: 0.0,
            light: part(mass),
            turns: if turns { part(mass * round) } else { 0.0 },
            falls: 1.0,
            drag: SOLID_DRAG,
            grip: GROUND_GRIP,
            bounce: 0.0,
            force: V2::ZERO,
            torque: 0.0,
            still_for: 0.0,
            asleep: false,
            gone: false,
        }
    }

    pub fn of(mut self, grip: f32, bounce: f32) -> Body {
        (self.grip, self.bounce) = (grip, bounce);
        self
    }

    /// MoveSequence's bodies: no weight, and another drag.
    pub fn floating(mut self, drag: f32) -> Body {
        (self.falls, self.drag) = (0.0, drag);
        self
    }

    pub fn place(&self) -> Place {
        Place::new(self.pos, self.turn)
    }

    pub fn mass(&self) -> f32 {
        if self.light > 0.0 {
            1.0 / self.light
        } else {
            f32::INFINITY
        }
    }

    pub fn moves(&self) -> bool {
        self.light > 0.0 && !self.gone
    }

    /// Its corners, as the ground has them.
    pub fn corners(&self, half: V2) -> Corners {
        let place = self.place();
        let [a, b, c, d] = corners_of(half).map(|p| place.out(p));
        [a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y]
    }

    /// Half as wide and as high as the upright box around it (Collider2D.bounds).
    pub fn reach(&self) -> V2 {
        match self.form {
            Form::Ball(radius) => v2(radius, radius),
            Form::Box(half) => {
                let (c, s) = (libm::cosf(self.turn).abs(), libm::sinf(self.turn).abs());
                v2(c * half.x + s * half.y, s * half.x + c * half.y)
            }
        }
    }

    pub fn wake(&mut self) {
        if self.asleep {
            (self.asleep, self.still_for) = (false, 0.0);
        }
    }

    /// AddForceAtPosition, lasting: it works in the next step.
    pub fn force_at(&mut self, force: V2, at: V2) {
        if self.moves() {
            self.wake();
            self.force += force;
            self.torque += cross(at - self.pos, force);
        }
    }

    pub fn torque(&mut self, torque: f32) {
        if self.moves() {
            self.wake();
            self.torque += torque;
        }
    }

    /// AddForceAtPosition, at once (an impulse).
    pub fn push_at(&mut self, push: V2, at: V2) {
        if self.moves() {
            self.wake();
            self.vel += push * self.light;
            self.spin += self.turns * cross(at - self.pos, push);
        }
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Body {
            form: _,
            layer: _,
            pos,
            turn,
            was,
            was_turn,
            vel,
            spin,
            light: _,
            turns: _,
            falls,
            drag: _,
            grip: _,
            bounce: _,
            force,
            torque,
            still_for,
            asleep,
            gone,
        } = self;
        for v in [pos, was, vel, force] {
            sum.vec2(&(*v).into());
        }
        for n in [turn, was_turn, spin, falls, torque, still_for] {
            sum.f32(*n);
        }
        sum.u32(u32::from(*asleep) + 2 * u32::from(*gone));
    }
}

fn corners_of(half: V2) -> [V2; 4] {
    let V2 { x, y } = half;
    [v2(-x, -y), v2(x, -y), v2(x, y), v2(-x, y)]
}

/// A rope or a chain: SpringJoint2D or DistanceJoint2D, b2DistanceJoint in both. A chain keeps its length like a rod.
#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Tie {
    pub spring: bool,
    /// Two bodies, or one and `WORLD`; and the place on each, its own.
    pub ends: [usize; 2],
    pub at: [V2; 2],
    length: f32,
    pull: f32,
}

impl Tie {
    pub fn new(spring: bool, ends: [usize; 2], places: [V2; 2], bodies: &[Body]) -> Tie {
        let own = |i: usize| match bodies.get(ends[i]) {
            Some(body) => body.place().own(places[i]),
            None => places[i],
        };
        Tie {
            spring,
            ends,
            at: [own(0), own(1)],
            length: (places[1] - places[0]).length(),
            pull: 0.0,
        }
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Tie {
            spring: _,
            ends,
            at: _,
            length: _,
            pull,
        } = self;
        for end in ends {
            sum.u32(*end as u32);
        }
        sum.f32(*pull);
    }
}

/// Two that touched in the last step, and how hard: the next one begins with it.
#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Touch {
    /// A body, and another body or what stands still, by the numbers from `GROUND_FROM` on.
    pub pair: (u32, u32),
    /// It began in this step.
    pub fresh: bool,
    points: [Point; 2],
    count: usize,
}

#[derive(Clone, Copy, Debug, Default, PartialEq)]
struct Point {
    id: u32,
    push: f32,
    rub: f32,
}

impl Touch {
    /// How hard the two press on each other.
    pub fn push(&self) -> f32 {
        self.points[..self.count].iter().map(|p| p.push).sum()
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Touch {
            pair,
            fresh: _,
            points,
            count,
        } = self;
        sum.u32(pair.0);
        sum.u32(pair.1);
        sum.u32(*count as u32);
        for Point { id, push, rub } in &points[..*count] {
            sum.u32(*id);
            sum.f32(*push);
            sum.f32(*rub);
        }
    }
}

/// A circle of a player, which stands still for the bodies wherever it goes.
#[derive(Clone, Copy, Debug)]
pub(crate) struct Ball {
    pub number: u32,
    pub layer: Layer,
    pub middle: V2,
    pub radius: f32,
    /// Since the last step.
    pub moved: bool,
}

/// What the bodies meet besides each other.
pub(crate) struct Still<'a> {
    pub ground: &'a [Corners],
    pub rounds: &'a [[f32; 3]],
    pub balls: &'a [Ball],
}

const GROUND_FROM: u32 = 1_000;
const ROUNDS_FROM: u32 = 5_000;
/// From here on the second of a pair is a player's circle, by its number.
pub(crate) const BALLS_FROM: u32 = 9_000;

#[derive(Clone, Copy)]
enum Shape {
    Box {
        corners: [V2; 4],
        outs: [V2; 4],
    },
    /// Its middle, in its own places.
    Ball(V2, f32),
}

/// One side of a contact. `state`: where its speed is kept.
#[derive(Clone, Copy)]
struct Side {
    shape: Shape,
    place: Place,
    state: usize,
    grip: f32,
}

fn box_side(corners: [V2; 4], place: Place, state: usize, grip: f32) -> Side {
    let outs = [0, 1, 2, 3].map(|i: usize| {
        let edge = corners[(i + 1) % 4] - corners[i];
        v2(edge.y, -edge.x).unit()
    });
    Side {
        shape: Shape::Box { corners, outs },
        place,
        state,
        grip,
    }
}

impl Side {
    fn skin(&self) -> f32 {
        match self.shape {
            Shape::Box { .. } => SOLID_SKIN,
            Shape::Ball(_, radius) => radius,
        }
    }
}

#[derive(Clone, Copy, PartialEq)]
enum Kind {
    Balls,
    FaceA,
    FaceB,
}

/// b2Manifold: where two touch, in their own places, so that it can be measured again when they are moved.
#[derive(Clone, Copy)]
struct Meet {
    kind: Kind,
    normal: V2,
    point: V2,
    points: [(V2, u32); 2],
    count: usize,
}

/// b2FindMaxSeparation: the side of `a` that `b` is furthest away from.
fn furthest_side(a: (&[V2; 4], &[V2; 4], Place), b: (&[V2; 4], Place)) -> (f32, usize) {
    let mut best = (f32::NEG_INFINITY, 0);
    let places = b.0.map(|p| b.1.out(p));
    for i in 0..4 {
        let (out, corner) = (a.2.turned(a.1[i]), a.2.out(a.0[i]));
        let gap = places
            .iter()
            .map(|p| out.dot(*p - corner))
            .fold(f32::INFINITY, f32::min);
        if gap > best.0 {
            best = (gap, i);
        }
    }
    best
}

/// b2ClipSegmentToLine
fn clip(ends: [(V2, u32); 2], out: V2, most: f32, corner: usize) -> Option<[(V2, u32); 2]> {
    let (d0, d1) = (out.dot(ends[0].0) - most, out.dot(ends[1].0) - most);
    let between = || {
        let part = d0 / (d0 - d1);
        let place = ends[0].0 + (ends[1].0 - ends[0].0) * part;
        // (The id of a cut end: the corner that cuts, and the edge that is cut.)
        (place, 0x100 | corner as u32 | (ends[0].1 & 0xf0))
    };
    match (d0 <= 0.0, d1 <= 0.0) {
        (true, true) => Some(ends),
        (true, false) if d0 * d1 < 0.0 => Some([ends[0], between()]),
        (false, true) if d0 * d1 < 0.0 => Some([ends[1], between()]),
        _ => None,
    }
}

/// b2CollidePolygons
fn box_on_box(a: &Side, b: &Side) -> Option<Meet> {
    let (
        Shape::Box {
            corners: ca,
            outs: oa,
        },
        Shape::Box {
            corners: cb,
            outs: ob,
        },
    ) = (&a.shape, &b.shape)
    else {
        return None;
    };
    let (gap_a, edge_a) = furthest_side((ca, oa, a.place), (cb, b.place));
    if gap_a > SKINS {
        return None;
    }
    let (gap_b, edge_b) = furthest_side((cb, ob, b.place), (ca, a.place));
    if gap_b > SKINS {
        return None;
    }
    let flip = gap_b > gap_a + 0.1 * SLOP;
    let (kind, edge, one, other) = if flip {
        (Kind::FaceB, edge_b, (cb, ob, b.place), (ca, oa, a.place))
    } else {
        (Kind::FaceA, edge_a, (ca, oa, a.place), (cb, ob, b.place))
    };
    // b2FindIncidentEdge: the side of the other one that faces it most.
    let out = one.2.turned(one.1[edge]);
    let facing = (0..4).fold((f32::INFINITY, 0), |best, i| {
        let along = out.dot(other.2.turned(other.1[i]));
        if along < best.0 {
            (along, i)
        } else {
            best
        }
    });
    let (i1, i2) = (facing.1, (facing.1 + 1) % 4);
    let end = |i: usize| (other.2.out(other.0[i]), edge as u32 | (i as u32) << 4);
    let next = (edge + 1) % 4;
    let (v1, v2_) = (one.2.out(one.0[edge]), one.2.out(one.0[next]));
    let along = (v2_ - v1).unit();
    let ends = clip([end(i1), end(i2)], -along, -along.dot(v1) + SKINS, edge)?;
    let ends = clip(ends, along, along.dot(v2_) + SKINS, next)?;
    let mut meet = Meet {
        kind,
        normal: one.1[edge],
        point: (one.0[edge] + one.0[next]) * 0.5,
        points: [(V2::ZERO, 0); 2],
        count: 0,
    };
    for (place, id) in ends {
        if out.dot(place - v1) <= SKINS {
            meet.points[meet.count] = (other.2.own(place), id | u32::from(flip) << 12);
            meet.count += 1;
        }
    }
    (meet.count > 0).then_some(meet)
}

/// b2CollidePolygonAndCircle
fn ball_on_box(a: &Side, b: &Side) -> Option<Meet> {
    let (Shape::Box { corners, outs }, Shape::Ball(middle, radius)) = (&a.shape, &b.shape) else {
        return None;
    };
    let near = SOLID_SKIN + radius;
    let c = a.place.own(b.place.out(*middle));
    let (gap, edge) = (0..4).fold((f32::NEG_INFINITY, 0), |best, i| {
        let gap = outs[i].dot(c - corners[i]);
        if gap > best.0 {
            (gap, i)
        } else {
            best
        }
    });
    if gap > near {
        return None;
    }
    let (v1, v2_) = (corners[edge], corners[(edge + 1) % 4]);
    let at_corner = |corner: V2| {
        let to = c - corner;
        (to.length() <= near).then(|| (to.unit(), corner))
    };
    let (normal, point) = if gap < f32::EPSILON {
        (outs[edge], (v1 + v2_) * 0.5)
    } else if (c - v1).dot(v2_ - v1) <= 0.0 {
        at_corner(v1)?
    } else if (c - v2_).dot(v1 - v2_) <= 0.0 {
        at_corner(v2_)?
    } else {
        (outs[edge], (v1 + v2_) * 0.5)
    };
    Some(Meet {
        kind: Kind::FaceA,
        normal,
        point,
        points: [(*middle, 0); 2],
        count: 1,
    })
}

/// b2CollideCircles
fn ball_on_ball(a: &Side, b: &Side) -> Option<Meet> {
    let (Shape::Ball(ma, ra), Shape::Ball(mb, rb)) = (&a.shape, &b.shape) else {
        return None;
    };
    let to = b.place.out(*mb) - a.place.out(*ma);
    (to.length() <= ra + rb).then_some(Meet {
        kind: Kind::Balls,
        normal: V2::ZERO,
        point: *ma,
        points: [(*mb, 0); 2],
        count: 1,
    })
}

/// How fast a body is and where, while a step is worked out. The last one is the world: it stays.
#[derive(Clone, Copy)]
struct State {
    c: V2,
    a: f32,
    v: V2,
    w: f32,
    m: f32,
    i: f32,
}

impl State {
    fn push(&mut self, push: V2, r: V2, sign: f32) {
        self.v += push * (self.m * sign);
        self.w += self.i * cross(r, push) * sign;
    }

    fn speed_at(&self, r: V2) -> V2 {
        self.v + swing(self.w, r)
    }

    fn shift(&mut self, push: V2, r: V2, sign: f32) {
        self.c += push * (self.m * sign);
        self.a += self.i * cross(r, push) * sign;
    }

    fn place(&self) -> Place {
        Place::new(self.c, self.a)
    }
}

/// How hard it is to move the two along `way` at those places.
fn stiff(a: &State, b: &State, ra: V2, rb: V2, way: V2) -> f32 {
    let (ca, cb) = (cross(ra, way), cross(rb, way));
    a.m + b.m + a.i * ca * ca + b.i * cb * cb
}

#[derive(Clone, Copy, Default)]
struct Press {
    ra: V2,
    rb: V2,
    push: f32,
    rub: f32,
    normal_mass: f32,
    rub_mass: f32,
    bias: f32,
}

/// A contact while it is solved (b2ContactVelocityConstraint and b2ContactPositionConstraint).
struct Contact {
    a: usize,
    b: usize,
    skins: (f32, f32),
    meet: Meet,
    normal: V2,
    grip: f32,
    points: [Press; 2],
    count: usize,
    /// Both points at once: the matrix between them. None when they are too alike, or there is one.
    both: Option<[f32; 3]>,
    /// Where it is kept until the next step.
    touch: usize,
    group: usize,
}

impl Contact {
    /// b2WorldManifold and b2PositionSolverManifold: the normal from `a` to `b`, the place, and the gap of point `i`.
    fn measure(meet: &Meet, skins: (f32, f32), a: Place, b: Place, i: usize) -> (V2, V2, f32) {
        match meet.kind {
            Kind::Balls => {
                let (pa, pb) = (a.out(meet.point), b.out(meet.points[0].0));
                let normal = (pb - pa).unit();
                let normal = if normal == V2::ZERO {
                    v2(1.0, 0.0)
                } else {
                    normal
                };
                let (ca, cb) = (pa + normal * skins.0, pb - normal * skins.1);
                let gap = (pb - pa).dot(normal) - skins.0 - skins.1;
                (normal, (ca + cb) * 0.5, gap)
            }
            Kind::FaceA => {
                let (normal, plane) = (a.turned(meet.normal), a.out(meet.point));
                let p = b.out(meet.points[i].0);
                let far = (p - plane).dot(normal);
                let (ca, cb) = (p + normal * (skins.0 - far), p - normal * skins.1);
                (normal, (ca + cb) * 0.5, far - skins.0 - skins.1)
            }
            Kind::FaceB => {
                let (normal, plane) = (b.turned(meet.normal), b.out(meet.point));
                let p = a.out(meet.points[i].0);
                let far = (p - plane).dot(normal);
                let (cb, ca) = (p + normal * (skins.1 - far), p - normal * skins.0);
                (-normal, (ca + cb) * 0.5, far - skins.0 - skins.1)
            }
        }
    }

    /// InitializeVelocityConstraints: of all of them before the first is warmed, or what one does looks like a blow to the next.
    fn begin(&mut self, states: &[State], bounce: f32) {
        let (a, b) = (states[self.a], states[self.b]);
        let (pa, pb) = (a.place(), b.place());
        for i in 0..self.count {
            let (normal, place, _) = Contact::measure(&self.meet, self.skins, pa, pb, i);
            self.normal = normal;
            let p = &mut self.points[i];
            (p.ra, p.rb) = (place - a.c, place - b.c);
            p.normal_mass = 1.0 / stiff(&a, &b, p.ra, p.rb, normal);
            p.rub_mass = 1.0 / stiff(&a, &b, p.ra, p.rb, v2(normal.y, -normal.x));
            let speed = (b.speed_at(p.rb) - a.speed_at(p.ra)).dot(normal);
            p.bias = if speed < -SOLID_BOUNCES_FROM {
                -bounce * speed
            } else {
                0.0
            };
        }
        if self.count == 2 {
            let [p, q] = &self.points;
            let (n, across) = (self.normal, |r: V2| cross(r, self.normal));
            let k11 = stiff(&a, &b, p.ra, p.rb, n);
            let k22 = stiff(&a, &b, q.ra, q.rb, n);
            let k12 =
                a.m + b.m + a.i * across(p.ra) * across(q.ra) + b.i * across(p.rb) * across(q.rb);
            if k11 * k11 < TOO_ALIKE * (k11 * k22 - k12 * k12) {
                self.both = Some([k11, k12, k22]);
            } else {
                self.count = 1;
            }
        }
    }

    /// WarmStart: with what the last step ended.
    fn warm(&self, states: &mut [State]) {
        let (mut a, mut b) = (states[self.a], states[self.b]);
        let (n, t) = (self.normal, v2(self.normal.y, -self.normal.x));
        for p in &self.points[..self.count] {
            let push = n * p.push + t * p.rub;
            a.push(push, p.ra, -1.0);
            b.push(push, p.rb, 1.0);
        }
        (states[self.a], states[self.b]) = put(self.a, self.b, a, b);
    }

    /// SolveVelocityConstraints
    fn press(&mut self, states: &mut [State]) {
        let (mut a, mut b) = (states[self.a], states[self.b]);
        let (n, t) = (self.normal, v2(self.normal.y, -self.normal.x));
        for p in &mut self.points[..self.count] {
            let speed = (b.speed_at(p.rb) - a.speed_at(p.ra)).dot(t);
            let most = self.grip * p.push;
            let rub = (p.rub - p.rub_mass * speed).clamp(-most, most);
            let more = t * (rub - p.rub);
            p.rub = rub;
            a.push(more, p.ra, -1.0);
            b.push(more, p.rb, 1.0);
        }
        if let Some(k) = self.both {
            self.press_both(k, &mut a, &mut b);
        } else {
            for p in &mut self.points[..self.count] {
                let speed = (b.speed_at(p.rb) - a.speed_at(p.ra)).dot(n);
                let push = (p.push - p.normal_mass * (speed - p.bias)).max(0.0);
                let more = n * (push - p.push);
                p.push = push;
                a.push(more, p.ra, -1.0);
                b.push(more, p.rb, 1.0);
            }
        }
        (states[self.a], states[self.b]) = put(self.a, self.b, a, b);
    }

    /// The block solver: of the four ways two points can press, the one that holds.
    fn press_both(&mut self, [k11, k12, k22]: [f32; 3], a: &mut State, b: &mut State) {
        let (n, [p, q]) = (self.normal, &mut self.points);
        let speed = |r: &Press| (b.speed_at(r.rb) - a.speed_at(r.ra)).dot(n) - r.bias;
        let b1 = speed(p) - (k11 * p.push + k12 * q.push);
        let b2 = speed(q) - (k12 * p.push + k22 * q.push);
        let part = 1.0 / (k11 * k22 - k12 * k12);
        let (x1, x2) = (-part * (k22 * b1 - k12 * b2), -part * (k11 * b2 - k12 * b1));
        let first = -p.normal_mass * b1;
        let second = -q.normal_mass * b2;
        let (x1, x2) = if x1 >= 0.0 && x2 >= 0.0 {
            (x1, x2)
        } else if first >= 0.0 && k12 * first + b2 >= 0.0 {
            (first, 0.0)
        } else if second >= 0.0 && k12 * second + b1 >= 0.0 {
            (0.0, second)
        } else if b1 >= 0.0 && b2 >= 0.0 {
            (0.0, 0.0)
        } else {
            return;
        };
        for (point, x) in [(p, x1), (q, x2)] {
            let more = n * (x - point.push);
            point.push = x;
            a.push(more, point.ra, -1.0);
            b.push(more, point.rb, 1.0);
        }
    }

    /// SolvePositionConstraints. Gives the deepest gap it found.
    fn part(&self, states: &mut [State]) -> f32 {
        let (mut a, mut b) = (states[self.a], states[self.b]);
        let mut deepest = 0.0_f32;
        for i in 0..self.meet.count {
            let (normal, place, gap) =
                Contact::measure(&self.meet, self.skins, a.place(), b.place(), i);
            let (ra, rb) = (place - a.c, place - b.c);
            deepest = deepest.min(gap);
            let wrong = (REST * (gap + SLOP)).clamp(-MOST_CORRECTED, 0.0);
            let push = normal * (-wrong / stiff(&a, &b, ra, rb, normal));
            a.shift(push, ra, -1.0);
            b.shift(push, rb, 1.0);
        }
        (states[self.a], states[self.b]) = put(self.a, self.b, a, b);
        deepest
    }
}

/// (Both may be the world: then the second one written is the same.)
fn put(ia: usize, ib: usize, a: State, b: State) -> (State, State) {
    if ia == ib {
        (b, b)
    } else {
        (a, b)
    }
}

/// A joint while it is solved (b2DistanceJoint).
struct Pull {
    tie: usize,
    a: usize,
    b: usize,
    ra: V2,
    rb: V2,
    way: V2,
    mass: f32,
    /// Of a spring: how soft, and where it wants to be.
    gamma: f32,
    bias: f32,
    group: usize,
}

impl Pull {
    fn begin(&mut self, tie: &Tie, states: &mut [State], time: f32) {
        let (mut a, mut b) = (states[self.a], states[self.b]);
        self.ra = a.place().turned(tie.at[0]);
        self.rb = b.place().turned(tie.at[1]);
        let to = b.c + self.rb - a.c - self.ra;
        let length = to.length();
        self.way = if length > SLOP {
            to * (1.0 / length)
        } else {
            V2::ZERO
        };
        let inverse = stiff(&a, &b, self.ra, self.rb, self.way);
        self.mass = if inverse > 0.0 { 1.0 / inverse } else { 0.0 };
        if tie.spring {
            let omega = core::f32::consts::TAU * ROPE_SPRING[0];
            let damping = 2.0 * self.mass * ROPE_SPRING[1] * omega;
            let stiffness = self.mass * omega * omega;
            let gamma = time * (damping + time * stiffness);
            self.gamma = if gamma > 0.0 { 1.0 / gamma } else { 0.0 };
            self.bias = (length - tie.length) * time * stiffness * self.gamma;
            let inverse = inverse + self.gamma;
            self.mass = if inverse > 0.0 { 1.0 / inverse } else { 0.0 };
        }
        let push = self.way * tie.pull;
        a.push(push, self.ra, -1.0);
        b.push(push, self.rb, 1.0);
        (states[self.a], states[self.b]) = put(self.a, self.b, a, b);
    }

    fn press(&self, tie: &mut Tie, states: &mut [State]) {
        let (mut a, mut b) = (states[self.a], states[self.b]);
        let speed = self.way.dot(b.speed_at(self.rb) - a.speed_at(self.ra));
        let more = -self.mass * (speed + self.bias + self.gamma * tie.pull);
        tie.pull += more;
        a.push(self.way * more, self.ra, -1.0);
        b.push(self.way * more, self.rb, 1.0);
        (states[self.a], states[self.b]) = put(self.a, self.b, a, b);
    }

    /// Whether it is as long as it should be.
    fn part(&self, tie: &Tie, states: &mut [State]) -> bool {
        if tie.spring {
            return true;
        }
        let (mut a, mut b) = (states[self.a], states[self.b]);
        let ra = a.place().turned(tie.at[0]);
        let rb = b.place().turned(tie.at[1]);
        let to = b.c + rb - a.c - ra;
        let wrong = (to.length() - tie.length).clamp(-MOST_CORRECTED, MOST_CORRECTED);
        let push = to.unit() * (-self.mass * wrong);
        a.shift(push, ra, -1.0);
        b.shift(push, rb, 1.0);
        (states[self.a], states[self.b]) = put(self.a, self.b, a, b);
        wrong.abs() < SLOP
    }
}

/// Who hangs together, over whatever touches or ties them: union-find.
fn root(of: &mut [usize], mut i: usize) -> usize {
    while of[i] != i {
        of[i] = of[of[i]];
        i = of[i];
    }
    i
}

fn near(a: (V2, V2), b: (V2, V2)) -> bool {
    (a.0.x - b.0.x).abs() <= a.1.x + b.1.x && (a.0.y - b.0.y).abs() <= a.1.y + b.1.y
}

/// One step of b2World: who touches whom, then islands solved, then who has come to rest sleeps.
pub(crate) fn step(
    bodies: &mut [Body],
    ties: &mut [Tie],
    touches: &mut Vec<Touch>,
    still: &Still,
    time: f32,
) {
    let count = bodies.len();
    let sides: Vec<Side> = bodies
        .iter()
        .enumerate()
        .map(|(i, body)| match body.form {
            Form::Box(half) => box_side(corners_of(half), body.place(), i, body.grip),
            Form::Ball(radius) => Side {
                shape: Shape::Ball(V2::ZERO, radius),
                place: body.place(),
                state: i,
                grip: body.grip,
            },
        })
        .collect();
    let skin = v2(SOLID_SKIN, SOLID_SKIN);
    let reach: Vec<(V2, V2)> = bodies.iter().map(|b| (b.pos, b.reach() + skin)).collect();
    let ground: Vec<(V2, V2)> = still.ground.iter().map(|c| bounds(c, skin)).collect();
    let round = |middle: V2, radius: f32| Side {
        shape: Shape::Ball(middle, radius),
        place: Place::WORLD,
        state: count,
        grip: GROUND_GRIP,
    };

    // Collide
    let before = core::mem::take(touches);
    let mut known = before.iter().peekable();
    let mut contacts: Vec<Contact> = Vec::new();
    let mut add = |one: usize, code: u32, other: &Side, fresh: bool| {
        // A box comes before a ball, as in Box2D.
        let (a, b) = match (&sides[one].shape, &other.shape) {
            (Shape::Ball(..), Shape::Box { .. }) => (other, &sides[one]),
            _ => (&sides[one], other),
        };
        let meet = match (&a.shape, &b.shape) {
            (Shape::Box { .. }, Shape::Box { .. }) => box_on_box(a, b),
            (Shape::Box { .. }, _) => ball_on_box(a, b),
            _ => ball_on_ball(a, b),
        };
        let Some(meet) = meet else { return };
        let pair = (one as u32, code);
        while known.next_if(|t| t.pair < pair).is_some() {}
        let old = known.peek().filter(|t| t.pair == pair && !fresh);
        let mut points = [Press::default(); 2];
        for (press, (_, id)) in points.iter_mut().zip(&meet.points[..meet.count]) {
            let was = old.and_then(|t| t.points[..t.count].iter().find(|p| p.id == *id));
            if let Some(was) = was {
                (press.push, press.rub) = (was.push, was.rub);
            }
        }
        contacts.push(Contact {
            a: a.state,
            b: b.state,
            skins: (a.skin(), b.skin()),
            meet,
            normal: V2::ZERO,
            grip: libm::sqrtf(a.grip * b.grip),
            points,
            count: meet.count,
            both: None,
            touch: touches.len(),
            group: count,
        });
        touches.push(Touch {
            pair,
            fresh: old.is_none(),
            points: [0, 1].map(|i| Point {
                id: meet.points[i].1,
                ..Point::default()
            }),
            count: meet.count,
        });
    };
    let mut woken: Vec<usize> = Vec::new();
    for i in 0..count {
        let body = &bodies[i];
        if body.gone {
            continue;
        }
        for j in i + 1..count {
            let other = &bodies[j];
            let moves = body.light + other.light > 0.0;
            if !other.gone && moves && meets(body.layer, other.layer) && near(reach[i], reach[j]) {
                add(i, j as u32, &sides[j], false);
            }
        }
        if body.light == 0.0 {
            continue;
        }
        if meets(body.layer, Layer::Ground) {
            for (n, corners) in still.ground.iter().enumerate() {
                if near(reach[i], ground[n]) {
                    let corners = [0, 1, 2, 3].map(|k| v2(corners[2 * k], corners[2 * k + 1]));
                    let side = box_side(corners, Place::WORLD, count, GROUND_GRIP);
                    add(i, GROUND_FROM + n as u32, &side, false);
                }
            }
            for (n, [x, y, radius]) in still.rounds.iter().enumerate() {
                if near(reach[i], (v2(*x, *y), v2(*radius, *radius))) {
                    add(
                        i,
                        ROUNDS_FROM + n as u32,
                        &round(v2(*x, *y), *radius),
                        false,
                    );
                }
            }
        }
        for ball in still.balls {
            let wide = v2(ball.radius, ball.radius);
            if meets(body.layer, ball.layer) && near(reach[i], (ball.middle, wide)) {
                add(
                    i,
                    BALLS_FROM + ball.number,
                    &round(ball.middle, ball.radius),
                    ball.moved,
                );
                if ball.moved {
                    woken.push(i);
                }
            }
        }
    }
    for i in woken {
        bodies[i].wake();
    }

    // Islands: one awake in it, and all of it is.
    let mut of: Vec<usize> = (0..=count).collect();
    let light: Vec<bool> = bodies.iter().map(|body| body.light > 0.0).collect();
    let moving = |i: usize| i < count && light[i];
    let join = |of: &mut Vec<usize>, a: usize, b: usize| {
        if moving(a) && moving(b) {
            let (a, b) = (root(of, a), root(of, b));
            of[a.max(b)] = a.min(b);
        }
    };
    for contact in &contacts {
        join(&mut of, contact.a, contact.b);
    }
    for tie in ties.iter() {
        join(&mut of, tie.ends[0].min(count), tie.ends[1].min(count));
    }
    let mut awake = vec![false; count + 1];
    for (i, body) in bodies.iter().enumerate() {
        if body.moves() && !body.asleep {
            awake[root(&mut of, i)] = true;
        }
    }

    let mut states: Vec<State> = Vec::with_capacity(count + 1);
    for (i, body) in bodies.iter_mut().enumerate() {
        let group = root(&mut of, i);
        (body.was, body.was_turn) = (body.pos, body.turn);
        let solved = body.moves() && awake[group];
        if solved {
            body.wake();
            body.vel += (v2(0.0, SOLID_GRAVITY * body.falls) + body.force * body.light) * time;
            body.spin += time * body.turns * body.torque;
            let slower = 1.0 / (1.0 + time * body.drag);
            body.vel = body.vel * slower;
            body.spin *= slower;
        }
        (body.force, body.torque) = (V2::ZERO, 0.0);
        states.push(State {
            c: body.pos,
            a: body.turn,
            v: body.vel,
            w: body.spin,
            m: if solved { body.light } else { 0.0 },
            i: if solved { body.turns } else { 0.0 },
        });
    }
    states.push(State {
        c: V2::ZERO,
        a: 0.0,
        v: V2::ZERO,
        w: 0.0,
        m: 0.0,
        i: 0.0,
    });

    // The island of a contact or a joint, and whether it is solved now.
    let mut group_of = |a: usize, b: usize| {
        let i = if moving(a) { a } else { b };
        let group = root(&mut of, i);
        (moving(i) && awake[group]).then_some(group)
    };
    contacts.retain_mut(|contact| match group_of(contact.a, contact.b) {
        Some(group) => {
            contact.group = group;
            true
        }
        None => {
            // Asleep: how hard they press is kept for when they wake.
            for (point, press) in touches[contact.touch]
                .points
                .iter_mut()
                .zip(&contact.points)
            {
                (point.push, point.rub) = (press.push, press.rub);
            }
            false
        }
    });
    let mut pulls: Vec<Pull> = Vec::new();
    for (n, tie) in ties.iter().enumerate() {
        let (a, b) = (tie.ends[0].min(count), tie.ends[1].min(count));
        if let Some(group) = group_of(a, b) {
            pulls.push(Pull {
                tie: n,
                a,
                b,
                ra: V2::ZERO,
                rb: V2::ZERO,
                way: V2::ZERO,
                mass: 0.0,
                gamma: 0.0,
                bias: 0.0,
                group,
            });
        }
    }

    // Solve: speeds, then places.
    let bounce_of = |i: usize| if i < count { bodies[i].bounce } else { 0.0 };
    for contact in &mut contacts {
        let bounce = bounce_of(contact.a).max(bounce_of(contact.b));
        contact.begin(&states, bounce);
    }
    for contact in &contacts {
        contact.warm(&mut states);
    }
    for pull in &mut pulls {
        pull.begin(&ties[pull.tie], &mut states, time);
    }
    for _ in 0..SOLID_ROUNDS[0] {
        for pull in &pulls {
            pull.press(&mut ties[pull.tie], &mut states);
        }
        for contact in &mut contacts {
            contact.press(&mut states);
        }
    }
    for contact in &contacts {
        let touch = &mut touches[contact.touch];
        for (point, press) in touch.points.iter_mut().zip(&contact.points) {
            (point.push, point.rub) = (press.push, press.rub);
        }
    }
    for state in &mut states {
        let far = (state.v * time).length();
        if far > SOLID_MOST[0] {
            state.v = state.v * (SOLID_MOST[0] / far);
        }
        let turned = (state.w * time).abs();
        if turned > SOLID_MOST[1] {
            state.w *= SOLID_MOST[1] / turned;
        }
        state.c += state.v * time;
        state.a += state.w * time;
    }
    let mut settled = vec![false; count + 1];
    for _ in 0..SOLID_ROUNDS[1] {
        let mut good = vec![true; count + 1];
        for contact in contacts.iter().filter(|c| !settled[c.group]) {
            let deepest = contact.part(&mut states);
            good[contact.group] &= deepest >= -3.0 * SLOP;
        }
        for pull in pulls.iter().filter(|p| !settled[p.group]) {
            good[pull.group] &= pull.part(&ties[pull.tie], &mut states);
        }
        settled = good;
    }

    // Who has been still for long enough sleeps, with all that hangs together with it.
    let mut stillest = vec![f32::INFINITY; count + 1];
    for (i, body) in bodies.iter_mut().enumerate() {
        if states[i].m == 0.0 {
            continue;
        }
        let state = &states[i];
        (body.pos, body.turn, body.vel, body.spin) = (state.c, state.a, state.v, state.w);
        let moves = body.vel.length() > SOLID_SLEEP[1] || body.spin.abs() > SOLID_SLEEP[2];
        body.still_for = if moves { 0.0 } else { body.still_for + time };
        let group = root(&mut of, i);
        stillest[group] = stillest[group].min(body.still_for);
    }
    for (i, body) in bodies.iter_mut().enumerate() {
        let group = root(&mut of, i);
        if states[i].m > 0.0 && settled[group] && stillest[group] >= SOLID_SLEEP[0] {
            body.asleep = true;
            (body.vel, body.spin) = (V2::ZERO, 0.0);
        }
    }
}

fn bounds(corners: &Corners, skin: V2) -> (V2, V2) {
    let (mut low, mut high) = (v2(corners[0], corners[1]), v2(corners[0], corners[1]));
    for i in 1..4 {
        low = v2(low.x.min(corners[2 * i]), low.y.min(corners[2 * i + 1]));
        high = v2(high.x.max(corners[2 * i]), high.y.max(corners[2 * i + 1]));
    }
    ((low + high) * 0.5, (high - low) * 0.5 + skin)
}

#[cfg(test)]
mod tests {
    use super::*;

    const FLOOR: [Corners; 1] = [[-50.0, -3.0, 50.0, -3.0, 50.0, 0.0, -50.0, 0.0]];

    fn run(bodies: &mut [Body], ties: &mut [Tie], ground: &[Corners], seconds: f32) -> Vec<Touch> {
        let still = Still {
            ground,
            rounds: &[],
            balls: &[],
        };
        let mut touches = Vec::new();
        for _ in 0..(seconds / BODY) as u32 {
            step(bodies, ties, &mut touches, &still, BODY);
        }
        touches
    }

    fn a_box(x: f32, y: f32, turn: f32) -> Body {
        let half = Form::Box(v2(1.0, 1.0));
        Body::new(half, Layer::Box, v2(x, y), turn, 20_000.0, true).of(0.5, 0.4)
    }

    #[test]
    fn falls_as_fast_as_the_sum_says() {
        // v' = -50 - 0.2 v, in Box2D's own steps.
        let mut bodies = [a_box(0.0, 0.0, 0.3)];
        run(&mut bodies, &mut [], &[], 1.0);
        let (mut v, mut y) = (0.0_f32, 0.0_f32);
        for _ in 0..(1.0 / BODY) as u32 {
            v = (v - 50.0 * BODY) / (1.0 + 0.2 * BODY);
            y += v * BODY;
        }
        assert!((bodies[0].pos.y - y).abs() < 1e-3 && bodies[0].turn == 0.3);
    }

    #[test]
    fn a_stack_stands_and_sleeps() {
        let mut bodies = [0, 1, 2, 3, 4].map(|n| a_box(0.0, 1.0 + 2.01 * n as f32, 0.0));
        run(&mut bodies, &mut [], &FLOOR, 4.0);
        for (n, body) in bodies.iter().enumerate() {
            let wanted = 1.0 + 2.0 * n as f32;
            assert!(body.asleep, "box {n} at {:?}, {}", body.pos, body.vel.y);
            assert!((body.pos.y - wanted).abs() < 0.1 && body.pos.x.abs() < 0.05);
        }
    }

    #[test]
    fn a_tilted_box_falls_on_a_side() {
        let mut bodies = [a_box(0.0, 4.0, 0.5)];
        run(&mut bodies, &mut [], &FLOOR, 4.0);
        let quarters = bodies[0].turn / core::f32::consts::FRAC_PI_2;
        assert!(
            (quarters - libm::roundf(quarters)).abs() < 0.01,
            "{quarters}"
        );
        assert!((bodies[0].pos.y - 1.0).abs() < 0.03);
    }

    #[test]
    fn a_ball_rolls_down_a_slope_and_a_box_holds_on_to_it() {
        // 20 degrees: its tangent is 0.364, the grip between box and ground 0.447.
        let slope: [Corners; 1] = [[-50.0, -18.2, 50.0, 18.2, 48.0, 23.7, -52.0, -12.7]];
        let up = v2(-0.342, 0.94);
        let at = v2(0.0, 0.0) + up * 6.6;
        let mut bodies = [
            Body::new(Form::Ball(1.0), Layer::Box, at, 0.0, 500.0, true),
            a_box(at.x + 9.0, at.y + 3.4, 0.349),
        ];
        run(&mut bodies, &mut [], &slope, 1.0);
        assert!(bodies[0].pos.x < at.x - 2.0 && bodies[0].spin > 1.0);
        let moved = (bodies[1].pos - v2(at.x + 9.0, at.y + 3.4)).length();
        assert!(moved < 0.8, "the box slid {moved}");
    }

    #[test]
    fn what_hangs_on_a_chain_swings_at_its_length() {
        let mut bodies = [a_box(4.0, 0.0, 0.0)];
        let ends = [v2(4.0, 0.0), v2(0.0, 0.0)];
        let mut ties = [Tie::new(false, [0, WORLD], ends, &bodies)];
        let (mut left, still) = (0.0_f32, [].as_slice());
        for _ in 0..100 {
            run(&mut bodies, &mut ties, still, 2.5 * BODY);
            let far = bodies[0].pos.length();
            assert!((far - 4.0).abs() < 0.05, "{far} from its nail");
            left = left.min(bodies[0].pos.x);
        }
        assert!(left < -3.0, "only swung to {left}");
    }

    #[test]
    fn a_rope_gives() {
        // 1 a second: it hangs g / (2 pi)^2 lower.
        let mut bodies = [a_box(0.0, 0.0, 0.0)];
        let mut ties = [Tie::new(
            true,
            [0, WORLD],
            [v2(0.0, 0.0), v2(0.0, 5.0)],
            &bodies,
        )];
        run(&mut bodies, &mut ties, &[], 60.0);
        let wanted = SOLID_GRAVITY / (core::f32::consts::TAU * core::f32::consts::TAU);
        assert!(
            (bodies[0].pos.y - wanted).abs() < 0.05,
            "{}",
            bodies[0].pos.y
        );
    }

    #[test]
    fn what_is_hit_wakes_and_flies() {
        let mut bodies = [a_box(0.0, 1.0, 0.0)];
        run(&mut bodies, &mut [], &FLOOR, 2.0);
        assert!(bodies[0].asleep);
        bodies[0].push_at(v2(200_000.0, 0.0), v2(-1.0, 1.9));
        assert!(!bodies[0].asleep && bodies[0].vel.x == 10.0 && bodies[0].spin < 0.0);
    }
}
