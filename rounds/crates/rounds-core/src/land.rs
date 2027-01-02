//! The map as it is now: the ground that stands, and all that moves on it. Boxes, balls, saws and ropes are bodies of
//! `solid`; this is what the game's scripts on them do (NetworkPhysicsObject, DamageBox, DamagableEvent, MoveSequence,
//! KillBox), and what rays and circles find.

use crate::{
    checksum::Checksum,
    marks::{Marks, What},
    math::{v2, V2},
    player::Player,
    shapes::{self, Hit},
    solid::{self, Ball, Body, Form, Layer, Place, Still, Tie, Touch, WORLD},
};
use alloc::vec::Vec;
use rounds_data::{
    maps::{Corners, Map, Mover},
    numbers::*,
};

/// What a ray met, or a foot stands on.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) enum Thing {
    Ground,
    Body(u32),
    Player(u32),
}

/// What a question asks about: a LayerMask.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Mask(u8);

impl Mask {
    const GROUND: u8 = 1;
    const BOX: u8 = 2;
    const BACK: u8 = 4;
    const SAW: u8 = 8;
    /// PlayerCollision, RayCastTrail on Bullet_Base and PlayerManager.canSeePlayerMask.
    pub const SOLID: Mask = Mask(Mask::GROUND | Mask::BOX | Mask::SAW);
    /// LegRaycasters, IkLeg and DodgeGround: a saw that stands still is no floor.
    pub const FLOOR: Mask = Mask(Mask::GROUND | Mask::BOX);
    /// Physics2D without a mask.
    pub const ALL: Mask = Mask(Mask::SOLID.0 | Mask::BACK);

    fn has(self, layer: Layer) -> bool {
        let bit = match layer {
            Layer::Ground => Mask::GROUND,
            Layer::Box => Mask::BOX,
            Layer::Back => Mask::BACK,
            Layer::Saw => Mask::SAW,
            Layer::Player | Layer::Heart => 0,
        };
        self.0 & bit != 0
    }
}

/// What a thing is besides a body.
#[derive(Clone, Debug, PartialEq)]
struct Piece {
    /// Its number in `THINGS`, or `MOVERS` + its number among the map's movers.
    kind: u32,
    health: f32,
    /// NetworkPhysicsObject.sinceDealDMG, real time.
    since_hit: f32,
    /// Who walks against it: how hard until now, where (its own place), and since when it was told so.
    walked: V2,
    walked_at: V2,
    since_walked: f32,
    /// DamageBox: since it cut somebody.
    since_cut: f32,
    /// MoveSequence: where it is going, and how long it has been there.
    target: usize,
    waited: f32,
    /// Thruster: what pushes it, where (its own place), and how long yet.
    thrusters: Vec<(V2, V2, f32)>,
}

const MOVERS: u32 = 100;

#[derive(Clone, Copy, Debug, PartialEq)]
struct Smasher {
    at: V2,
    /// Real time until it begins; then since this round of it began, and how far along its curve it is.
    wait: f32,
    since: f32,
    along: f32,
}

impl Smasher {
    fn long(&self) -> f32 {
        SMASHER_CURVE.at(self.along)
    }

    fn corners(&self) -> Corners {
        let (x, y, low) = (self.at.x, self.at.y, self.at.y - self.long());
        let w = SMASHER_WIDE;
        [x - w, low, x + w, low, x + w, y, x - w, y]
    }

    fn frame_step(&mut self, time: f32) {
        if self.wait > 0.0 {
            self.wait -= FRAME;
            return;
        }
        if self.along >= 1.0 {
            (self.since, self.along) = (0.0, 0.0);
        }
        self.since += FRAME;
        self.along = (self.along + time * SMASHER_SPEED).min(1.0);
    }

    fn kills(&self, place: V2) -> bool {
        let [from, long] = SMASHER_KILLS;
        let [down, wide, high] = SMASHER_KILLS_AT;
        let size = self.long();
        self.wait <= 0.0
            && self.since >= from
            && self.since < from + long
            && (place.x - self.at.x).abs() <= wide
            && (place.y - (self.at.y - down * size)).abs() <= high * size
    }
}

#[derive(Clone, Debug)]
pub(crate) struct Land {
    pub map: &'static Map,
    pub bodies: Vec<Body>,
    pieces: Vec<Piece>,
    pub ties: Vec<Tie>,
    touches: Vec<Touch>,
    smashers: Vec<Smasher>,
    /// Real time since it came in.
    age: f32,
    /// Where the players were in the last step of the bodies.
    players_were: [V2; 4],
    /// What has happened in this frame. (Here, because everything that happens has the land at hand.)
    pub marks: Marks,
}

/// What a picture needs of a thing that moves.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SeenThing {
    /// Its number in `numbers::THINGS`; 100 a platform, 101 a smasher.
    pub kind: u32,
    pub pos: [f32; 2],
    pub turn: f32,
    /// Wide and high; high 0: a ball, and its radius.
    pub size: [f32; 2],
}

impl Land {
    /// `age`: 0 when it comes in now, `MAP_COMES` when it is there.
    pub fn new(map: &'static Map, age: f32) -> Land {
        let movers = map.movers.iter().enumerate().map(|(n, mover)| {
            let [w, h] = mover.size;
            let form = Form::Box(v2(w * 0.5, h * 0.5));
            let body = Body::new(form, Layer::Box, mover.at.into(), 0.0, MOVER_MASS, true);
            (body.floating(MOVER_DRAG), MOVERS + n as u32, f32::INFINITY)
        });
        let things = map.things.iter().map(|(kind, x, y, turn)| {
            let thing = &THINGS[usize::from(*kind)];
            let [w, h] = thing.size;
            let form = if h > 0.0 {
                Form::Box(v2(w * 0.5, h * 0.5))
            } else {
                Form::Ball(w)
            };
            let layer = match (thing.saw, thing.fixed, thing.back) {
                (true, true, _) => Layer::Saw,
                (true, false, _) => Layer::Ground,
                (false, _, true) => Layer::Back,
                (false, _, false) => Layer::Box,
            };
            let mass = if thing.fixed { 0.0 } else { thing.mass };
            let mut body = Body::new(form, layer, v2(*x, *y), *turn, mass, thing.turns);
            if h > 0.0 {
                body = body.of(BOX_MATERIAL[0], BOX_MATERIAL[1]);
            }
            (body, u32::from(*kind), thing.health)
        });
        let (mut bodies, mut pieces) = (Vec::new(), Vec::new());
        for (body, kind, health) in movers.chain(things) {
            bodies.push(body);
            pieces.push(Piece {
                kind,
                health,
                since_hit: 0.0,
                walked: V2::ZERO,
                walked_at: V2::ZERO,
                since_walked: 0.0,
                since_cut: SAW_CUTS[3],
                target: 0,
                waited: 0.0,
                thrusters: Vec::new(),
            });
        }
        let ropes = map.ropes.iter();
        let ties = ropes.map(|rope| {
            let ends = [rope.1, rope.2].map(|end| usize::try_from(end).unwrap_or(WORLD));
            Tie::new(rope.0, ends, [rope.3.into(), rope.4.into()], &bodies)
        });
        let ties = ties.collect();
        let smashers = map.smashers.iter().map(|[x, y, after]| Smasher {
            at: v2(*x, *y),
            wait: after - MAP_LOADED - age,
            since: 0.0,
            along: 0.0,
        });
        Land {
            map,
            bodies,
            pieces,
            ties,
            touches: Vec::new(),
            smashers: smashers.collect(),
            age,
            players_were: [V2::ZERO; 4],
            marks: Marks::default(),
        }
    }

    fn goes(&self) -> bool {
        self.age >= MAP_COMES + THINGS_WAIT
    }

    fn mover(&self, i: usize) -> Option<&'static Mover> {
        let n = self.pieces[i].kind.checked_sub(MOVERS)?;
        self.map.movers.get(n as usize)
    }

    fn saws(&self, i: usize) -> bool {
        THINGS
            .get(self.pieces[i].kind as usize)
            .is_some_and(|thing| thing.saw)
    }

    /// Every Update. `time`: the game's.
    pub fn frame_step(&mut self, time: f32) {
        self.age += FRAME;
        for smasher in &mut self.smashers {
            let above = smasher.along < SMASHER_LANDS;
            smasher.frame_step(time);
            if above && smasher.along >= SMASHER_LANDS {
                let foot = smasher.at - V2::UP * smasher.long();
                self.marks.note(What::Smash, -1, foot, 0.0, 0.0);
            }
        }
        if !self.goes() {
            return;
        }
        let since = self.age - MAP_COMES - THINGS_WAIT;
        for i in 0..self.bodies.len() {
            if self.bodies[i].gone {
                continue;
            }
            if let Some(mover) = self.mover(i) {
                self.follow_path(i, mover, time);
                continue;
            }
            let (body, piece) = (&mut self.bodies[i], &mut self.pieces[i]);
            if since < 1.0 {
                body.vel -= body.vel * (since * THINGS_BRAKED);
            }
            piece.since_hit += FRAME;
            piece.since_cut += FRAME;
            piece.since_walked += FRAME;
            if piece.since_walked > PUSH_THING_EVERY && piece.walked != V2::ZERO {
                let at = body.place().out(piece.walked_at);
                body.force_at(piece.walked, at);
                (piece.since_walked, piece.walked) = (0.0, V2::ZERO);
            }
        }
    }

    /// MoveSequence.Update
    fn follow_path(&mut self, i: usize, mover: &Mover, time: f32) {
        let (body, piece) = (&mut self.bodies[i], &mut self.pieces[i]);
        let to = V2::from(mover.at) + mover.path[piece.target].into() - body.pos;
        let pull = if to.length() > MOVER_FAR {
            to.unit() * MOVER_FAR
        } else {
            to
        };
        let force = pull * (mover.spring * time.min(MOVER_FRAME) * MOVER_MASS);
        body.force_at(force, body.pos);
        if to.length() < MOVER_NEAR {
            piece.waited += time;
            if piece.waited > mover.waits {
                piece.target = (piece.target + 1) % mover.path.len();
                piece.waited = 0.0;
            }
        }
    }

    /// Every step of the bodies. `playing`: whether anybody can be hurt now.
    pub fn body_step(&mut self, players: &mut [Player], playing: bool) {
        if !self.goes() || self.bodies.is_empty() {
            return;
        }
        for (body, piece) in self.bodies.iter_mut().zip(&mut self.pieces) {
            if piece.kind >= MOVERS {
                // RigLookUp: the angle to upright, by the torque's sign. (Unity measures it in degrees, at most 180.)
                let (c, s) = (libm::cosf(body.turn), libm::sinf(body.turn));
                let angle = libm::atan2f(s, c).to_degrees();
                body.torque(-angle * MOVER_UPRIGHT * MOVER_MASS);
            }
            piece.thrusters.retain_mut(|(force, at, left)| {
                let place = body.place().out(*at);
                body.force_at(*force, place);
                *left -= BODY;
                *left > 0.0
            });
        }
        let mut balls = Vec::new();
        for (n, player) in players.iter().enumerate() {
            if player.up() {
                let moved = player.pos != self.players_were[n];
                let radii = [
                    (Layer::Player, player.radius()),
                    (Layer::Heart, HEART_RADIUS * player.scale),
                ];
                for (k, (layer, radius)) in radii.into_iter().enumerate() {
                    balls.push(Ball {
                        number: (2 * n + k) as u32,
                        layer,
                        middle: player.pos,
                        radius,
                        moved,
                    });
                }
                self.players_were[n] = player.pos;
            }
        }
        let still = Still {
            ground: self.map.ground,
            rounds: self.map.rounds,
            balls: &balls,
        };
        solid::step(
            &mut self.bodies,
            &mut self.ties,
            &mut self.touches,
            &still,
            BODY,
        );
        for touch in self.touches.iter().filter(|touch| touch.fresh) {
            let hard = touch.push();
            if hard > THUD_FROM && self.pieces[touch.pair.0 as usize].kind < MOVERS {
                let at = self.bodies[touch.pair.0 as usize].pos;
                self.marks.note(What::Thud, -1, at, hard, 0.0);
            }
        }
        if playing {
            self.cut(players);
        }
    }

    /// DamageBox.Collide: what a saw touches, a player or a box that breaks.
    fn cut(&mut self, players: &mut [Player]) {
        let [damage, push, flies, again] = SAW_CUTS;
        for i in 0..self.bodies.len() {
            if !self.saws(i) || self.bodies[i].gone {
                continue;
            }
            let middle = self.bodies[i].pos;
            let Form::Ball(radius) = self.bodies[i].form else {
                continue;
            };
            for (who, player) in players.iter_mut().enumerate() {
                let to = player.pos - middle;
                let touches = player.up() && to.length() <= radius + player.radius();
                if touches && self.pieces[i].since_cut >= again {
                    self.pieces[i].since_cut = 0.0;
                    if !player.block.on() {
                        player.flying = player.flying.max(flies);
                    }
                    player.pushed(to.unit() * (push / player.mass));
                    if !player.block.on() {
                        player.take(damage, None, true);
                    }
                    let edge = middle + to.unit() * radius;
                    self.marks.note(What::Cut, who as i32, edge, 0.0, 0.0);
                }
            }
            for n in 0..self.touches.len() {
                let (a, b) = self.touches[n].pair;
                let other = match (a as usize == i, b as usize == i) {
                    (true, false) => b as usize,
                    (false, true) => a as usize,
                    _ => continue,
                };
                let breaks = other < self.bodies.len() && self.pieces[other].health < f32::INFINITY;
                if breaks && self.pieces[i].since_cut >= again {
                    self.pieces[i].since_cut = 0.0;
                    let edge = middle + (self.bodies[other].pos - middle).unit() * radius;
                    self.marks.note(What::Cut, -1, edge, 0.0, 0.0);
                    self.damage(other, damage);
                }
            }
        }
    }

    /// Who stands under a smasher while it comes down.
    pub fn smash(&self, players: &mut [Player]) {
        for smasher in &self.smashers {
            for player in players.iter_mut() {
                if player.up() && !player.block.on() && smasher.kills(player.pos) {
                    player.take(SMASHER_DAMAGE, None, true);
                }
            }
        }
    }

    /// DamagableEvent: some boxes break, and their ropes with them.
    fn damage(&mut self, i: usize, damage: f32) {
        self.pieces[i].health -= damage;
        if self.pieces[i].health > 0.0 || self.bodies[i].gone {
            return;
        }
        self.bodies[i].gone = true;
        let (at, turn) = (self.bodies[i].pos, self.bodies[i].turn);
        let size = match self.bodies[i].form {
            Form::Box(half) => 2.0 * half.x,
            Form::Ball(radius) => 2.0 * radius,
        };
        self.marks.note(What::Breaks, -1, at, size, turn);
        for tie in &self.ties {
            if tie.ends.contains(&i) {
                for end in tie.ends {
                    if let Some(body) = self.bodies.get_mut(end) {
                        body.wake();
                    }
                }
            }
        }
        self.ties.retain(|tie| !tie.ends.contains(&i));
        for touch in &self.touches {
            let (a, b) = (touch.pair.0 as usize, touch.pair.1 as usize);
            if a == i || b == i {
                for end in [a, b] {
                    if let Some(body) = self.bodies.get_mut(end) {
                        body.wake();
                    }
                }
            }
        }
    }

    /// NetworkPhysicsObject.Push, for a player whose body touches it: they push it, and it may hit them.
    pub fn walked_into(&mut self, i: usize, player: &mut Player, speed: f32) {
        if self.mover(i).is_some() {
            return;
        }
        let (body, piece) = (&mut self.bodies[i], &mut self.pieces[i]);
        let reach = body.reach();
        let near = v2(
            player
                .pos
                .x
                .clamp(body.pos.x - reach.x, body.pos.x + reach.x),
            player
                .pos
                .y
                .clamp(body.pos.y - reach.y, body.pos.y + reach.y),
        );
        let way = player.keys.direction;
        // From 1 straight at it to -1 straight away.
        let straight = 1.0 - angle(way, near - player.pos) / 90.0;
        piece.walked += way * (BODY * speed * straight * PUSH_THING);
        piece.walked_at = body.place().own(near);

        let [hurts, from, again, part, push, weighs, flies, heavy] = THING_HITS;
        let towards = (angle(body.vel, body.pos - player.pos) / 90.0 - 1.0).clamp(0.0, 1.0);
        let hit = body.vel * towards;
        let size = hit.length() * hurts;
        if piece.since_hit < again || size < from {
            return;
        }
        piece.since_hit = 0.0;
        let weight = body.mass() / weighs;
        let blocks = player.block.on();
        if !blocks {
            player.take(size * part * weight * weight, None, true);
            let flying = size * flies;
            if flying > FLIES_FROM {
                player.flying = player.flying.max(flying);
            }
            player.pushed(hit * (push * libm::sqrtf(weight) / player.mass));
        }
        let back = if blocks {
            THING_COMES_OFF[1]
        } else if body.mass() < heavy {
            THING_COMES_OFF[0] / weight
        } else {
            1.0
        };
        body.vel = body.vel * back;
        body.spin *= back;
        player.bounce_off(player.vel);
    }

    /// ProjectileHit on a box: it breaks a little, and is pushed.
    pub fn shot(&mut self, i: usize, at: V2, way: V2, damage: f32, push: f32) {
        self.damage(i, damage);
        let push = push * SHOT_PUSHES[1] + damage * SHOT_PUSHES[2];
        self.bodies[i].push_at(way * (push * SHOT_PUSHES[0]), at);
    }

    /// Thruster on a box.
    pub fn thruster(&mut self, i: usize, force: V2, at: V2, lasts: f32) {
        let at = self.bodies[i].place().own(at);
        self.pieces[i].thrusters.push((force, at, lasts));
    }

    /// Explosion.Explode, on all that isn't a player. `strong` gives for how far away it is the push and the damage;
    /// `times`: how much more a push counts for them.
    pub fn blast(&mut self, place: V2, range: f32, times: f32, strong: impl Fn(f32) -> (f32, f32)) {
        for i in 0..self.bodies.len() {
            let body = &self.bodies[i];
            let middle = body.pos;
            if body.gone || (self.nearest(i, place) - place).length() > range {
                continue;
            }
            let reach = body.reach();
            let near = v2(
                place.x.clamp(middle.x - reach.x, middle.x + reach.x),
                place.y.clamp(middle.y - reach.y, middle.y + reach.y),
            );
            let (push, damage) = strong((near - place).length());
            let breaks = self.pieces[i].health < f32::INFINITY;
            let body = &mut self.bodies[i];
            if self.pieces[i].kind < MOVERS {
                let way = (middle - place).unit();
                body.push_at(way * (push * times * SHOT_PUSHES[0]), middle);
            }
            if breaks && damage > 0.0 {
                self.damage(i, damage);
            } else if !breaks {
                body.push_at((near - place).unit() * push, middle);
            }
        }
    }

    /// The place of a thing that is nearest to another; that one itself when it is inside.
    fn nearest(&self, i: usize, from: V2) -> V2 {
        let body = &self.bodies[i];
        match body.form {
            Form::Box(half) => {
                let own = body.place().own(from);
                let inside = own.x.abs() <= half.x && own.y.abs() <= half.y;
                if inside {
                    from
                } else {
                    shapes::nearest_of_box(&body.corners(half), from)
                }
            }
            Form::Ball(radius) => nearest_of_ball(body.pos, radius, from),
        }
    }

    /// Each thing of the mask that the ray meets. `way` has length 1. The number tells two boxes apart.
    pub fn ray(
        &self,
        from: V2,
        way: V2,
        longest: f32,
        mask: Mask,
        mut met: impl FnMut(u32, Thing, Hit),
    ) {
        let to = from + way * longest;
        let low = v2(from.x.min(to.x), from.y.min(to.y));
        let high = v2(from.x.max(to.x), from.y.max(to.y));
        let passes = |c: &Corners| {
            let xs = [c[0], c[2], c[4], c[6]];
            let ys = [c[1], c[3], c[5], c[7]];
            xs.iter().all(|x| *x < low.x)
                || xs.iter().all(|x| *x > high.x)
                || ys.iter().all(|y| *y < low.y)
                || ys.iter().all(|y| *y > high.y)
        };
        let mut boxes = |corners: &Corners, thing: Thing, number: u32| {
            if !passes(corners) {
                if let Some(hit) = shapes::ray_box(corners, from, way, longest) {
                    met(number, thing, hit);
                }
            }
        };
        for (n, corners) in self.map.ground.iter().enumerate() {
            boxes(corners, Thing::Ground, n as u32);
        }
        for (n, smasher) in self.smashers.iter().enumerate() {
            boxes(&smasher.corners(), Thing::Ground, 5_000 + n as u32);
        }
        for (i, body) in self.seen_by(mask) {
            if let Form::Box(half) = body.form {
                // (Too far away to work out its corners.)
                let wide = half.x + half.y;
                let (at, off) = (body.pos, v2(wide, wide));
                let (a, b) = (at - off, at + off);
                if b.x >= low.x && a.x <= high.x && b.y >= low.y && a.y <= high.y {
                    boxes(&body.corners(half), Thing::Body(i), 20_000 + i);
                }
            }
        }
        let mut balls = |middle: V2, radius: f32, thing: Thing, number: u32| {
            if let Some(hit) = shapes::ray_circle(middle, radius, from, way, longest) {
                met(number, thing, hit);
            }
        };
        for (n, [x, y, radius]) in self.map.rounds.iter().enumerate() {
            balls(v2(*x, *y), *radius, Thing::Ground, 10_000 + n as u32);
        }
        for (i, body) in self.seen_by(mask) {
            if let Form::Ball(radius) = body.form {
                balls(body.pos, radius, Thing::Body(i), 20_000 + i);
            }
        }
    }

    fn seen_by(&self, mask: Mask) -> impl Iterator<Item = (u32, &Body)> {
        let bodies = self.bodies.iter().enumerate();
        bodies
            .filter(move |(_, body)| !body.gone && mask.has(body.layer))
            .map(|(i, body)| (i as u32, body))
    }

    /// Of everything of the mask a circle touches, the nearest place.
    pub fn touching(&self, middle: V2, radius: f32, mask: Mask) -> Vec<(Thing, V2)> {
        let ground = self.map.ground.iter().copied();
        let ground = ground
            .chain(self.smashers.iter().map(Smasher::corners))
            .map(|corners| (Thing::Ground, shapes::nearest_of_box(&corners, middle)));
        let rounds = self.map.rounds.iter().map(|[x, y, r]| {
            let place = nearest_of_ball(v2(*x, *y), *r, middle);
            (Thing::Ground, place)
        });
        let bodies = self.seen_by(mask).filter(|(_, body)| {
            let (gap, reach) = (body.pos - middle, body.reach());
            gap.x.abs() <= reach.x + radius && gap.y.abs() <= reach.y + radius
        });
        let bodies = bodies.map(|(i, _)| (Thing::Body(i), self.nearest(i as usize, middle)));
        ground
            .chain(rounds)
            .chain(bodies)
            .filter(|(_, place)| (*place - middle).dot(*place - middle) <= radius * radius)
            .collect()
    }

    /// Whether nothing solid is between the two (PlayerManager.CanSeePlayer).
    pub fn sees(&self, from: V2, to: V2) -> bool {
        let (way, far) = ((to - from).unit(), (to - from).length());
        let mut free = true;
        self.ray(from, way, far, Mask::SOLID, |_, _, _| free = false);
        free
    }

    pub fn place_of(&self, i: u32) -> Place {
        self.bodies[i as usize].place()
    }

    /// The platform that moves by itself, if it is one: who stands on it goes with it.
    pub fn carries(&self, i: u32) -> bool {
        self.mover(i as usize).is_some()
    }

    pub fn is_gone(&self, i: u32) -> bool {
        self.bodies[i as usize].gone
    }

    /// All that moves, `part` of the way from the last step of the bodies to this one.
    pub fn seen(&self, part: f32) -> impl Iterator<Item = SeenThing> + '_ {
        let bodies = self.bodies.iter().zip(&self.pieces);
        let bodies = bodies
            .filter(|(body, _)| !body.gone)
            .map(move |(body, piece)| {
                let pos = body.was + (body.pos - body.was) * part;
                SeenThing {
                    kind: piece.kind.min(MOVERS),
                    pos: pos.into(),
                    turn: body.was_turn + (body.turn - body.was_turn) * part,
                    size: match body.form {
                        Form::Box(half) => (half * 2.0).into(),
                        Form::Ball(radius) => [radius, 0.0],
                    },
                }
            });
        bodies.chain(self.smashers.iter().map(|smasher| SeenThing {
            kind: MOVERS + 1,
            pos: [smasher.at.x, smasher.at.y - smasher.long() * 0.5],
            turn: 0.0,
            size: [2.0 * SMASHER_WIDE, smasher.long()],
        }))
    }

    /// The two ends of each rope, and 1 for a chain.
    pub fn seen_ropes(&self, part: f32) -> impl Iterator<Item = [f32; 5]> + '_ {
        self.ties.iter().map(move |tie| {
            let end = |n: usize| match self.bodies.get(tie.ends[n]) {
                None => tie.at[n],
                Some(body) => {
                    let pos = body.was + (body.pos - body.was) * part;
                    pos + (body.place().out(tie.at[n]) - body.pos)
                }
            };
            let (a, b) = (end(0), end(1));
            [a.x, a.y, b.x, b.y, f32::from(u8::from(!tie.spring))]
        })
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Land {
            map: _,
            bodies,
            pieces,
            ties,
            touches,
            smashers,
            age,
            players_were,
            marks: _,
        } = self;
        for body in bodies {
            body.checksum(sum);
        }
        for piece in pieces {
            let Piece {
                kind: _,
                health,
                since_hit,
                walked,
                walked_at,
                since_walked,
                since_cut,
                target,
                waited,
                thrusters,
            } = piece;
            for n in [health, since_hit, since_walked, since_cut, waited] {
                sum.f32(*n);
            }
            sum.vec2(&(*walked).into());
            sum.vec2(&(*walked_at).into());
            sum.u32(*target as u32);
            for (force, at, left) in thrusters {
                sum.vec2(&(*force).into());
                sum.vec2(&(*at).into());
                sum.f32(*left);
            }
        }
        for tie in ties {
            tie.checksum(sum);
        }
        for touch in touches {
            touch.checksum(sum);
        }
        for Smasher {
            at: _,
            wait,
            since,
            along,
        } in smashers
        {
            for n in [wait, since, along] {
                sum.f32(*n);
            }
        }
        sum.f32(*age);
        for place in players_were {
            sum.vec2(&(*place).into());
        }
    }
}

fn nearest_of_ball(middle: V2, radius: f32, from: V2) -> V2 {
    let to = from - middle;
    if to.dot(to) <= radius * radius {
        from
    } else {
        middle + to.unit() * radius
    }
}

/// Unity's Vector2.Angle, in degrees: 0 when one of the two is nothing.
fn angle(a: V2, b: V2) -> f32 {
    let size = a.length() * b.length();
    if size < 1e-15 {
        return 0.0;
    }
    libm::acosf((a.dot(b) / size).clamp(-1.0, 1.0)).to_degrees()
}
