//! One player's body: what the game's scripts on a player do to it, in the order the game runs them. Each part says which
//! class it is. Mass falls out of every sum here: what pushes the body is always multiplied by it first.

use crate::{
    checksum::Checksum,
    gun::{Block, Gun},
    land::{Land, Mask, Thing},
    legs::Leg,
    math::{snap, v2, V2},
    shapes::{self, Hit},
    stats::Stats,
};
use alloc::vec::Vec;
use rounds_data::{cards::Does, numbers::*, Input};

/// What the scripts read from GeneralInput. Bodies move on what was pressed in the frame before.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub(crate) struct Keys {
    pub direction: V2,
    pub jump: bool,
    pub jump_now: bool,
    pub shoot: bool,
    pub shoot_now: bool,
    pub block: bool,
    pub block_now: bool,
    /// What is really held down, also while a stun or a silence keeps it off: jump, shoot, block.
    held: [bool; 3],
}

/// Damage that is done bit by bit (DamageOverTime).
#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Hurt {
    /// All of it, and what is done so far: added up as the game does, rounding and all.
    all: f32,
    done: f32,
    each: f32,
    every: f32,
    /// Game time till the next bit.
    wait: f32,
    by: Option<usize>,
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Player {
    pub start: V2,
    pub keys: Keys,
    pub pos: V2,
    /// Where the body was before its last step, so that a picture between two steps can be drawn.
    pub was: V2,
    pub vel: V2,
    pub stats: Stats,
    /// The most health there can be now, and the size and mass that go with it: cards change them for a while.
    pub most: f32,
    pub scale: f32,
    pub mass: f32,
    pub health: f32,
    hurts: Vec<Hurt>,
    /// How much of moving and jumping is taken away now, and what wears off.
    slow: f32,
    slow_left: f32,
    fast_left: f32,
    pub silence: f32,
    stun: f32,
    /// Stunned again and again: for how long yet, and the real time till the next.
    dazzle_left: f32,
    dazzle_wait: f32,
    /// Since damage was done to somebody else.
    since_dealt: f32,
    brawling: bool,
    tasting: bool,
    pristine: bool,
    pub chasing: bool,
    /// Damage done since the block last came back for it, and the real time till it can again.
    refresh_damage: f32,
    refresh_wait: f32,
    /// Above 0: burnt, and up again from the ashes after that, real time.
    pub ashes: f32,
    pub lives_left: i32,
    // What the last cards need to remember. Times run down to 0, or up where a name says so.
    pub flying: f32,
    pub thrown_wait: f32,
    pub charge_time: f32,
    pub charged: f32,
    pub charge_blocks: f32,
    pub chill_wait: f32,
    pub leech_wait: f32,
    pub radar_wait: f32,
    pub radiance_wait: f32,
    pub radiance_grown: f32,
    pub abyss_start: f32,
    pub abyss: f32,
    pub abyss_left: f32,
    pub abyss_block: f32,
    thrown_on: V2,
    pub charge_way: V2,
    /// Who was hit by this charge already, one bit each.
    pub charge_hit: u32,
    pub radar_shots: i32,
    pub radar_at: usize,
    pub empowered: bool,
    abyssal: bool,
    /// Pulled to a place: where, how strongly, and for how long, game time.
    pub pulled: Option<(V2, f32, f32)>,
    /// What pushes on it: which way and how hard, and the real time left.
    pub thrusters: Vec<(V2, f32)>,
    pub fallen: bool,

    pub grounded: bool,
    pub touched_ground: bool,
    pub since_ground: f32,
    pub since_jump: f32,
    pub jumps: i32,

    pub on_wall: bool,
    pub touched_wall: bool,
    pub since_wall: f32,
    pub wall_gap: f32,
    pub wall_normal: V2,

    pub seen_at: V2,
    pub through_walls: i32,
    /// The platform one stands on, or stood on last; and where it was in the last step (PlayerFollowGround).
    stands_on: Option<u32>,
    stood_on: Option<(u32, V2)>,
    pub since_edge: f32,
    pub legs: [Leg; 2],
    /// Where the player aims, lifted a little, of length 1.
    pub aim: V2,
    pub gun: Gun,
    pub block: Block,
}

/// Everything else a body can meet: the ground, and the other players who are up.
pub(crate) struct Around<'a> {
    pub land: &'a Land,
    /// How fast the game's time goes now (TimeHandler.timeScale).
    pub speed: f32,
    pub others: &'a [(u32, V2, f32)],
}

impl Around<'_> {
    /// The nearest thing along the ray that passes `keep`.
    pub fn ray(
        &self,
        from: V2,
        way: V2,
        longest: f32,
        mask: Mask,
        keep: impl Fn(&Hit) -> bool,
    ) -> Option<(Thing, Hit)> {
        let way = way.unit();
        if way == V2::ZERO {
            return None;
        }
        let mut best: Option<(Thing, Hit)> = None;
        let mut take = |thing: Thing, hit: Hit| {
            if keep(&hit) && best.is_none_or(|(_, b)| hit.far < b.far) {
                best = Some((thing, hit));
            }
        };
        self.land
            .ray(from, way, longest, mask, |_, thing, hit| take(thing, hit));
        for (i, middle, radius) in self.others {
            if let Some(hit) = shapes::ray_circle(*middle, *radius, from, way, longest) {
                take(Thing::Player(*i), hit);
            }
        }
        best
    }

    /// Of everything a circle touches, the nearest place.
    fn touching(&self, middle: V2, radius: f32) -> Vec<(Thing, V2)> {
        let mut all = self.land.touching(middle, radius, Mask::SOLID);
        let players = self.others.iter().map(|(i, other, r)| {
            let away = middle - *other;
            let place = if away.dot(away) <= r * r {
                // So deep in each other that the edge is behind it: still away from the other one. A guess, unmeasured.
                middle - away.unit() * 0.001
            } else {
                *other + away.unit() * *r
            };
            (Thing::Player(*i), place)
        });
        let near = |place: V2| (place - middle).dot(place - middle) <= radius * radius;
        all.extend(players.filter(|(_, place)| near(*place)));
        all
    }
}

impl Player {
    pub fn new(start: V2, stats: Stats) -> Player {
        Player {
            start,
            keys: Keys::default(),
            pos: start,
            was: start,
            vel: V2::ZERO,
            most: stats.health,
            scale: stats.scale,
            mass: stats.mass,
            health: stats.health,
            hurts: Vec::new(),
            slow: 0.0,
            slow_left: 0.0,
            fast_left: 0.0,
            silence: 0.0,
            stun: 0.0,
            dazzle_left: 0.0,
            dazzle_wait: 0.0,
            since_dealt: 100.0,
            brawling: false,
            tasting: false,
            pristine: false,
            chasing: false,
            refresh_damage: 0.0,
            refresh_wait: 0.0,
            ashes: 0.0,
            lives_left: stats.respawns,
            flying: 0.0,
            thrown_wait: 0.0,
            charge_time: 0.0,
            charged: 0.0,
            charge_blocks: 0.0,
            chill_wait: 0.0,
            leech_wait: 0.0,
            radar_wait: 0.0,
            radiance_wait: 0.0,
            radiance_grown: 0.0,
            abyss_start: 0.0,
            abyss: 0.0,
            abyss_left: 0.0,
            abyss_block: 0.0,
            thrown_on: V2::ZERO,
            charge_way: V2::ZERO,
            charge_hit: 0,
            radar_shots: 0,
            radar_at: 0,
            empowered: false,
            abyssal: false,
            pulled: None,
            thrusters: Vec::new(),
            fallen: false,
            grounded: true,
            touched_ground: true,
            since_ground: 0.0,
            since_jump: 1.0,
            jumps: JUMPS,
            on_wall: false,
            touched_wall: false,
            since_wall: f32::INFINITY,
            wall_gap: 1.0,
            wall_normal: V2::ZERO,
            seen_at: start,
            through_walls: 0,
            stands_on: None,
            stood_on: None,
            since_edge: 0.0,
            legs: [Leg::new(start, 1.0), Leg::new(start, -1.0)],
            aim: v2(1.0, 0.0),
            gun: Gun::new(start, &stats),
            block: Block::new(),
            stats,
        }
    }

    /// HealthHandler.Revive, at their start: as new, but for what is held down.
    pub fn stand_up(&mut self) {
        let (keys, aim) = (self.keys, self.aim);
        *self = Player::new(self.start, self.stats);
        (self.keys, self.aim) = (keys, aim);
    }

    /// HealthHandler.Revive out of the ashes: where one fell, one life less.
    pub fn rise(&mut self) {
        *self = Player {
            start: self.start,
            keys: self.keys,
            aim: self.aim,
            lives_left: self.lives_left,
            through_walls: 5,
            ..Player::new(self.pos, self.stats)
        };
    }

    /// PlayerManager.Move: carried to a place, legs and gun and all.
    pub fn glide(&mut self, to: V2) {
        let start = self.start;
        *self = Player {
            start,
            keys: self.keys,
            aim: self.aim,
            ..Player::new(to, self.stats)
        };
    }

    pub fn up(&self) -> bool {
        !self.fallen && self.ashes <= 0.0
    }

    pub fn radius(&self) -> f32 {
        BODY_RADIUS * self.scale
    }

    /// GeneralInput.Update
    pub fn read(&mut self, input: &Input) {
        let held = [input.jump, input.shoot, input.block];
        let now = |i: usize| held[i] && !self.keys.held[i];
        let (free, loud) = (!self.is_stunned(), self.silence <= 0.0);
        self.keys = Keys {
            direction: if free {
                snap(v2(input.move_x, input.move_y))
            } else {
                V2::ZERO
            },
            jump: free && held[0],
            jump_now: free && now(0),
            shoot: free && loud && held[1],
            shoot_now: free && loud && now(1),
            block: free && loud && held[2],
            block_now: free && loud && now(2),
            held,
        };
        // (Its end is the last of Aim.Update and Holding, where only the direction is left.)
        let way = v2(libm::cosf(input.aim), libm::sinf(input.aim));
        self.aim = (way + V2::UP * (AIM_LIFT / self.stats.speed.clamp(1.0, 100.0))).unit();
    }

    /// Every FixedUpdate of a player, in the order they stand on it. `against`: each thing that moves and is touched.
    pub fn body_step(&mut self, around: &Around, against: impl FnMut(u32)) {
        let speed = around.speed;
        self.was = self.pos;
        self.gun.body_step(self.pos, self.vel, self.scale, self.aim);
        self.forces(speed);
        self.ground(speed);
        self.growing_gravity(speed);
        self.walk(speed);
        self.follow(around.land);
        // PlayerVelocity: who is stunned hangs where they are.
        if self.is_stunned() {
            self.vel = V2::ZERO;
        } else {
            self.vel.y -= BODY * speed * GRAVITY;
            self.pos += self.vel * (BODY * speed);
        }
        self.collide(around, against);
        self.stand(around);
        for leg in &mut self.legs {
            leg.body_step(self.pos, speed);
        }
    }

    /// What cards push a body with, each step of it.
    fn forces(&mut self, speed: f32) {
        // Thruster.FixedUpdate: TakeForce, which a block keeps off.
        let mut push = V2::ZERO;
        self.thrusters.retain_mut(|(force, left)| {
            *left -= BODY;
            push += *force;
            *left > 0.0
        });
        if !self.block.on() && push != V2::ZERO {
            self.vel += push * (LASTING / self.mass);
            if push.y > 0.0 {
                self.since_ground -= push.y * LIFT_COUNTS / self.mass * PUSH_LIFTS * PUSH_LIFTS;
            }
        }
        // HealthHandler.IForceTowardsPointOverTime
        if let Some((place, size, left)) = self.pulled {
            let to = place - self.pos;
            let most = PULL[3] * size;
            let to = if to.length() > most {
                to.unit() * most
            } else {
                to
            };
            if !self.block.on() {
                let drag = self.vel * (-PULL[1] * BODY * speed) * (PULL[1] * speed);
                self.vel += (to * (PULL[0] * size) + drag) * (LASTING / self.mass);
            }
            let left = left - BODY * speed;
            self.pulled = (left > 0.0).then_some((place, size, left));
        }
        // ShieldCharge.DoCharge
        if self.charge_time > 0.0 {
            let more = f32::from(self.stats.count(Does::ShieldCharge)) - 1.0;
            self.charged += BODY / self.charge_time;
            if self.charge_way != V2::ZERO {
                let force = CHARGE_FORCE[0] + more * CHARGE_FORCE[1];
                let push = self.charge_way * (CHARGE_CURVE.at(self.charged) * force);
                self.vel += push * (LASTING / 100.0);
                self.vel -= self.vel * (CHARGE_DRAG * BODY * LASTING / 100.0);
            }
            self.since_ground = 0.0;
            if self.charged >= 1.0 {
                self.charge_time = 0.0;
                self.charge_blocks = FRAME;
            }
        }
    }

    /// PlayerFollowGround: a platform that moves takes along who stands on it.
    fn follow(&mut self, land: &Land) {
        let Some(on) = self.stands_on.filter(|_| self.grounded) else {
            self.stood_on = None;
            return;
        };
        let now = land.place_of(on).at;
        if let Some((_, before)) = self.stood_on.filter(|(was, _)| *was == on) {
            self.pos += now - before;
        }
        self.stood_on = Some((on, now));
    }

    /// ForceMultiplier: what some forces are divided by.
    pub fn force_counts(&self) -> f32 {
        if self.scale == SCALE {
            1.0
        } else {
            self.scale
        }
    }

    /// PlayerCollision.DoBounce: who was thrown by a shockwave comes off a wall.
    fn thrown_back(&mut self, normal: V2) {
        let into = self.vel.dot(normal);
        if self.flying <= 0.0 || self.thrown_wait > 0.0 || into > 0.0 || self.vel.length() <= 1.0 {
            return;
        }
        self.bounce_off(self.vel - normal * (2.0 * into));
    }

    /// PlayerCollision.IDoBounce: a stun, a little damage, and then on with that speed.
    pub fn bounce_off(&mut self, with: V2) {
        self.thrown_on = with;
        self.thrown_wait = THROWN[2];
        if !self.block.on() {
            self.stunned(THROWN[0]);
            self.take(THROWN[1], None, true);
        }
    }

    pub fn heal(&mut self, health: f32) {
        self.health = (self.health + health).min(self.most);
    }

    /// CharacterStatModifiers.AddSlowAddative
    pub fn chilled(&mut self, slow: f32, most: f32) {
        if self.block.on() {
            return;
        }
        let before = self.slow_left;
        self.slowed(slow, false);
        self.slow_left = if before < most {
            (before + slow).min(most)
        } else {
            before
        };
    }

    /// CharacterData.Ground
    fn ground(&mut self, speed: f32) {
        if !self.grounded {
            let near_wall = self.on_wall && self.wall_gap < WALL_NEAR;
            self.since_ground += BODY * speed * if near_wall { WALL_AIR_TIME } else { 1.0 };
            if self.since_ground < 0.0 {
                self.since_ground -= self.since_ground * (BODY * speed * LIFT_WEARS_OFF);
            }
        }
        if !self.touched_ground {
            self.grounded = false;
        }
        self.touched_ground = false;
    }

    /// Gravity. A negative time in the air, after a push upwards, lifts.
    fn growing_gravity(&mut self, speed: f32) {
        let time = self.since_ground.min(self.since_wall);
        let pull = if time > 0.0 {
            libm::powf(time, AIR_GRAVITY_POWER)
        } else {
            time
        };
        self.vel.y -= speed * pull * AIR_GRAVITY * LASTING;
    }

    /// PlayerMovement
    fn walk(&mut self, speed: f32) {
        let control = if self.grounded { 1.0 } else { AIR_CONTROL };
        let mut way = self.keys.direction;
        way.y = way.y.clamp(-1.0, 0.0) * MOVE_DOWN;
        let quick = if self.chasing { CHASE_SPEED } else { 1.0 }
            * if self.tasting { TASTE_SPEED } else { 1.0 };
        if !self.is_stunned() {
            self.vel += way * (speed * (1.0 - self.slow) * quick * MOVE * control * LASTING);
        }
        self.vel -= self.vel * (speed * DRAG * control);
    }

    /// PlayerCollision
    fn collide(&mut self, around: &Around, mut against: impl FnMut(u32)) {
        if self.through_walls <= 0 {
            let moved = self.pos - self.seen_at;
            // What the middle of the body went into from outside throws it back.
            let into = |hit: &Hit| hit.normal.dot(moved) <= 0.0;
            if let Some((_, hit)) =
                around.ray(self.seen_at, moved, moved.length(), Mask::SOLID, into)
            {
                self.pos = hit.point + hit.normal * THROWN_BACK;
                self.thrown_back(hit.normal);
            }
        }
        self.through_walls -= 1;
        let radius = self.radius();
        // All it touches from here; it is moved meanwhile, and measured anew for each.
        for (thing, place) in around.touching(self.pos, radius) {
            if let Thing::Body(i) = thing {
                against(i);
            }
            let away = self.pos - place;
            let far = away.length();
            let normal = away.unit();
            let soft = (radius - far).clamp(0.0, 10.0);
            let hard = (radius * CORE - far).clamp(0.0, 10.0);
            self.pos += normal * hard;
            let pressed = self.keys.direction;
            if normal.y.abs() < WALL_LEAN
                && pressed.x.abs() > WALL_PRESS
                && pressed.dot(normal) < 0.0
            {
                self.touch_wall(normal, place);
            }
            self.vel += normal * (soft * PUSH_OUT * around.speed);
            self.vel -= self.vel * (soft * SLOW_DOWN * around.speed);
            self.thrown_back(normal);
        }
        self.seen_at = self.pos;
    }

    /// CharacterData.TouchWall
    fn touch_wall(&mut self, normal: V2, place: V2) {
        if self.grounded {
            return;
        }
        self.wall_normal = normal;
        self.wall_gap = (self.pos - place).length();
        if self.since_jump >= WALL_AFTER_JUMP {
            self.jumps = JUMPS;
            self.since_wall = 0.0;
            self.touched_wall = true;
            self.on_wall = true;
        }
    }

    /// LegRaycasters: each leg looks down, and is a spring that holds the body over the ground.
    fn stand(&mut self, around: &Around) {
        let stepping: f32 = self.legs.iter().map(Leg::stepping).sum();
        for i in 0..self.legs.len() {
            let hip = self.legs[i].hip;
            let down = -V2::UP;
            let from = hip + V2::UP * LEG_RAY_ABOVE;
            let long = LEG_RAY * self.scale;
            let Some((on, hit)) = around.ray(from, down, long, Mask::FLOOR, |_| true) else {
                continue;
            };
            if self.since_jump < LEG_AFTER_JUMP || hit.normal.y < LEG_LEAN {
                continue;
            }
            // CharacterData.TouchGround
            if self.since_jump > JUMPS_BACK {
                self.jumps = JUMPS;
            }
            match on {
                // (On a box one keeps the platform one stood on before it. So does the game.)
                Thing::Body(i) if !around.land.carries(i) => {}
                Thing::Body(i) => self.stands_on = Some(i),
                _ => self.stands_on = None,
            }
            self.touched_ground = true;
            self.grounded = true;
            self.since_ground = 0.0;

            if self.keys.direction.x != 0.0 {
                self.vel.y += LEG_BOB.at(stepping) * LASTING;
            }
            let spring = LEG_BY_HEIGHT.at(((hit.point.y - hip.y) / self.scale).abs()) * LASTING;
            self.vel.y += spring * LEG_SPRING;
            self.vel.y -= spring * self.vel.y * LEG_DAMPING;
        }
    }

    /// Every Update of a player. Whether the gun fires, and whether a block begins.
    pub fn frame_step(&mut self, time: f32) -> (bool, bool) {
        // CharacterData.Update
        self.since_jump += time;
        if !self.on_wall {
            self.since_wall += time;
        }
        if !self.touched_wall {
            self.on_wall = false;
        }
        self.touched_wall = false;
        self.cards_step(time);
        let blocks = self
            .block
            .frame_step(time, self.keys.block_now, &self.stats);
        let keys = self.keys;
        let fires = self
            .gun
            .frame_step(time, &self.stats, keys.shoot_now, keys.shoot);
        // CharacterStatModifiers.Update
        self.slow = self.slow_left.max(self.fast_left).clamp(0.0, SLOW_MOST);
        self.slow_left = (self.slow_left - time * SLOW_WEARS_OFF).max(0.0);
        self.fast_left = (self.fast_left - time * FAST_SLOW_WEARS_OFF).clamp(0.0, 1.0);
        // PlayerJump.Update
        if self.keys.jump_now {
            self.jump();
        }
        if self.keys.jump && self.since_jump < JUMP_HOLD {
            self.vel.y += time * JUMP_HOLD_COUNTS * self.jumps_by() * JUMP * LASTING;
        }
        (fires, blocks)
    }

    /// What of a jump is left when slowed, and what a card adds.
    fn jumps_by(&self) -> f32 {
        (1.0 - self.slow) * if self.tasting { TASTE_JUMP } else { 1.0 }
    }

    /// What wears off, and the cards that change a player for a while.
    fn cards_step(&mut self, time: f32) {
        self.since_dealt += time;
        self.refresh_wait -= FRAME;
        self.silence = (self.silence - time).max(0.0);
        if self.dazzle_left > 0.0 {
            self.dazzle_left -= time;
            self.dazzle_wait -= FRAME;
            if self.dazzle_wait <= 0.0 {
                self.dazzle_wait = FRAME + DAZZLE_EVERY;
                if !self.block.on() {
                    self.stunned(DAZZLE_STUN);
                }
            }
        }
        if self.stun > 0.0 {
            self.stun -= time;
            self.since_ground = 0.0;
        }
        self.flying = (self.flying - time).max(0.0);
        if self.thrown_wait > 0.0 {
            self.thrown_wait -= FRAME;
            if self.thrown_wait <= 0.0 {
                self.vel = self.thrown_on;
            }
        }
        if self.stats.has(Does::Abyssal) {
            self.abyss_step(time);
        }
        let soon = self.since_dealt < AFTER_DAMAGE;
        self.tasting = soon && self.stats.has(Does::TasteOfBlood);
        let brawls = soon && self.stats.has(Does::Brawler);
        if brawls != self.brawling {
            self.brawling = brawls;
            self.grow(brawls, BRAWLER_HEALTH);
        }
        let pristine = self.stats.has(Does::Pristine) && self.health / self.most >= PRISTINE_ABOVE;
        if pristine != self.pristine {
            self.pristine = pristine;
            self.grow(pristine, PRISTINE_HEALTH);
        }
    }

    /// AbyssalCountdown
    fn abyss_step(&mut self, time: f32) {
        self.abyss_start += time;
        if self.abyss_start < 1.0 {
            return;
        }
        let on = self.abyss_left > 0.0;
        if on != self.abyssal {
            self.abyssal = on;
            self.grow(on, ABYSS[3]);
        }
        if on {
            self.abyss_left -= time;
            self.abyss = (self.abyss_left / ABYSS[2]).max(0.0);
            return;
        }
        let way = self.keys.direction;
        let still = way == V2::ZERO || (way.x == 0.0 && way.y < 0.0);
        let by = if still {
            1.0 / ABYSS[0]
        } else {
            -1.0 / ABYSS[1]
        };
        self.abyss = (self.abyss + time * by).clamp(0.0, 1.0);
        if self.abyss >= 1.0 {
            self.abyss_left = ABYSS[2];
        }
    }

    pub fn is_abyssal(&self) -> bool {
        self.abyssal
    }

    /// PlayerJump.Jump as a card does it: whatever the jumps are.
    pub fn jump_by(&mut self, times: f32) {
        self.since_jump = 10.0;
        self.jumps = self.jumps.max(1);
        let before = self.vel.y.max(0.0);
        self.jump();
        self.vel.y += (self.vel.y - before) * (times - 1.0);
    }

    /// Health and the most of it go up by that much, or down again; the body with it.
    fn grow(&mut self, up: bool, by: f32) {
        let by = if up { by } else { 1.0 / by };
        self.health *= by;
        self.most *= by;
        let size = if self.pristine { PRISTINE_SIZE } else { 1.0 };
        (self.scale, self.mass) = Stats::body(self.most, size);
    }

    pub fn is_stunned(&self) -> bool {
        self.stun > 0.0
    }

    /// StunHandler.AddStun
    pub fn stunned(&mut self, time: f32) {
        if !self.is_stunned() {
            self.vel = V2::ZERO;
        }
        self.stun = self.stun.max(time);
    }

    /// E_StunOverTime sticks to them.
    pub fn dazzled(&mut self, size: f32) {
        self.dazzle_left = DAZZLE_LASTS * size;
        self.dazzle_wait = FRAME + DAZZLE_EVERY;
    }

    /// PlayerJump.Jump
    fn jump(&mut self) {
        if self.since_jump < JUMP_AGAIN || (self.jumps <= 0 && self.since_wall > WALL_JUMP_LATE) {
            return;
        }
        let off_wall = self.since_wall < WALL_JUMP_LATE && !self.grounded;
        let way = if off_wall {
            V2::UP * WALL_JUMP_UP + self.wall_normal * WALL_JUMP_AWAY
        } else {
            V2::UP
        };
        self.vel.y = self.vel.y.max(0.0);
        self.since_ground = 0.0;
        self.since_jump = 0.0;
        self.grounded = false;
        self.on_wall = false;
        self.jumps = JUMPS - 1;
        self.vel += way * (self.jumps_by() * JUMP * JUMP_PUSH);
        if !off_wall {
            self.vel.x += self.jumps_by() * JUMP_ALONG * self.vel.x;
        }
    }

    /// Every LateUpdate: the legs take their steps, then the edge of the screen.
    pub fn late_step(&mut self, around: &Around) {
        for i in 0..self.legs.len() {
            let other_down = self.legs[1 - i].down;
            self.legs[i].late_step(
                around,
                self.pos,
                self.vel,
                self.scale,
                self.grounded,
                other_down,
            );
        }
        self.edge(around.speed);
    }

    /// OutOfBoundsHandler
    fn edge(&mut self, speed: f32) {
        self.since_edge += FRAME * speed;
        let inside = v2(
            self.pos.x.clamp(-EDGE[0], EDGE[0]),
            self.pos.y.clamp(-EDGE[1], EDGE[1]),
        );
        if self.pos.x.abs() < EDGE[0] && self.pos.y.abs() < EDGE[1] {
            return;
        }
        self.since_ground = 0.0;
        if self.since_edge > EDGE_AGAIN {
            self.since_edge = 0.0;
            let back = (inside - self.pos).unit();
            let back = if back == V2::ZERO { V2::UP } else { back };
            if self.block.on() {
                // The shield takes it, and throws twice as hard.
                self.vel = V2::ZERO;
                self.pushed(back * EDGE_PUSH * 2.0);
                self.pos = inside;
            } else {
                self.pushed(back * EDGE_PUSH);
                self.take(EDGE_DAMAGE, None, true);
            }
        }
    }

    /// CharacterStatModifiers.RPCA_AddSlow
    pub fn slowed(&mut self, slow: f32, fast: bool) {
        let more = (slow - self.slow).clamp(0.0, 1.0);
        self.vel = self.vel * (1.0 - more);
        self.since_ground *= 1.0 - more;
        if fast {
            self.fast_left = self.fast_left.max(slow).min(1.0);
        } else {
            self.slow_left = self.slow_left.max(slow).min(10.0);
        }
    }

    /// HealthHandler.TakeDamage. Gives what it does at once. Not `lethal`: the last of the health stays.
    pub fn take(&mut self, damage: f32, by: Option<usize>, lethal: bool) -> f32 {
        if self.stats.hurt_over > 0.0 {
            return self.take_over(damage, self.stats.hurt_over, SLOW_HURT_EVERY, by);
        }
        self.health -= damage;
        if !lethal {
            self.health = self.health.clamp(1.0, self.most);
        }
        damage
    }

    /// DamageOverTime: the first bit at once, whose size it gives.
    pub fn take_over(&mut self, damage: f32, time: f32, every: f32, by: Option<usize>) -> f32 {
        let each = damage / time * every;
        self.hurts.push(Hurt {
            all: damage,
            done: each,
            each,
            every,
            wait: every,
            by,
        });
        self.health -= each;
        each
    }

    /// The bits of damage that are due now: how much, and by whom. A block keeps them off, and they are lost.
    pub fn hurt_step(&mut self, time: f32, mut done: impl FnMut(f32, usize)) {
        let blocked = self.block.on();
        let health = &mut self.health;
        self.hurts.retain_mut(|hurt| {
            hurt.wait -= time;
            if hurt.wait > 0.0 {
                return true;
            }
            if hurt.done >= hurt.all {
                return false;
            }
            hurt.wait = hurt.every;
            hurt.done += hurt.each;
            if !blocked {
                *health -= hurt.each;
                if let Some(by) = hurt.by {
                    done(hurt.each, by);
                }
            }
            true
        });
    }

    /// CharacterStatModifiers.DealtDamage: what doing damage gives back. `own`: it was done to oneself.
    pub fn dealt(&mut self, damage: f32, own: bool) {
        if !self.up() {
            return;
        }
        if self.stats.has(Does::Scavenger) {
            self.gun.refill(&self.stats);
        }
        if own {
            return;
        }
        self.health = (self.health + damage * self.stats.life_steal).min(self.most);
        self.since_dealt = 0.0;
        self.refresh_damage += damage;
        if self.stats.has(Does::Refresh)
            && self.refresh_damage > REFRESH_DAMAGE
            && self.refresh_wait <= 0.0
        {
            self.refresh_damage = 0.0;
            self.refresh_wait = REFRESH_WAIT;
            self.block.wait = 0.0;
        }
    }

    /// HealthHandler.TakeForce, in speed rather than force.
    pub fn pushed(&mut self, speed: V2) {
        self.pushed_as(speed, LIFT_COUNTS);
    }

    /// `counts`: how much of it holds off the gravity.
    pub fn pushed_as(&mut self, speed: V2, counts: f32) {
        self.vel += speed;
        if speed.y > 0.0 {
            self.since_ground -= speed.y * counts * PUSH_LIFTS;
        }
        self.since_ground = self.since_ground.clamp(PUSH_LIFTS_MOST, 100.0);
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        // Taken apart by name: a new field that is left out of it doesn't compile.
        let Player {
            start,
            keys:
                Keys {
                    direction,
                    jump,
                    jump_now,
                    shoot,
                    shoot_now,
                    block: block_key,
                    block_now,
                    held: [held_jump, held_shoot, held_block],
                },
            pos,
            was,
            vel,
            stats,
            most,
            scale,
            mass,
            health,
            hurts,
            slow,
            slow_left,
            fast_left,
            silence,
            stun,
            dazzle_left,
            dazzle_wait,
            since_dealt,
            brawling,
            tasting,
            pristine,
            chasing,
            refresh_damage,
            refresh_wait,
            ashes,
            lives_left,
            flying,
            thrown_wait,
            charge_time,
            charged,
            charge_blocks,
            chill_wait,
            leech_wait,
            radar_wait,
            radiance_wait,
            radiance_grown,
            abyss_start,
            abyss,
            abyss_left,
            abyss_block,
            thrown_on,
            charge_way,
            charge_hit,
            radar_shots,
            radar_at,
            empowered,
            abyssal,
            pulled,
            thrusters,
            fallen,
            grounded,
            touched_ground,
            since_ground,
            since_jump,
            jumps,
            on_wall,
            touched_wall,
            since_wall,
            wall_gap,
            wall_normal,
            seen_at,
            through_walls,
            stands_on,
            stood_on,
            since_edge,
            legs,
            aim,
            gun,
            block,
        } = self;
        for v in [
            start,
            direction,
            pos,
            was,
            vel,
            wall_normal,
            seen_at,
            aim,
            thrown_on,
            charge_way,
        ] {
            sum.vec2(&(*v).into());
        }
        for n in [
            most,
            scale,
            mass,
            health,
            slow,
            slow_left,
            fast_left,
            silence,
            stun,
            dazzle_left,
            dazzle_wait,
            since_dealt,
            refresh_damage,
            refresh_wait,
            ashes,
            flying,
            thrown_wait,
            charge_time,
            charged,
            charge_blocks,
            chill_wait,
            leech_wait,
            radar_wait,
            radiance_wait,
            radiance_grown,
            abyss_start,
            abyss,
            abyss_left,
            abyss_block,
            since_ground,
            since_jump,
            since_wall,
            wall_gap,
            since_edge,
        ] {
            sum.f32(*n);
        }
        for yes in [
            brawling,
            tasting,
            pristine,
            chasing,
            held_jump,
            held_shoot,
            held_block,
            fallen,
            jump,
            jump_now,
            shoot,
            shoot_now,
            block_key,
            block_now,
            grounded,
            touched_ground,
            on_wall,
            touched_wall,
        ] {
            sum.u32(u32::from(*yes));
        }
        sum.u32(*jumps as u32);
        sum.u32(*lives_left as u32);
        sum.u32(*charge_hit);
        sum.u32(*radar_shots as u32);
        sum.u32(*radar_at as u32);
        sum.u32(u32::from(*empowered));
        sum.u32(u32::from(*abyssal));
        let (place, size, left) = pulled.unwrap_or((V2::ZERO, 0.0, 0.0));
        sum.vec2(&place.into());
        sum.f32(size);
        sum.f32(left);
        for (force, left) in thrusters {
            sum.vec2(&(*force).into());
            sum.f32(*left);
        }
        sum.u32(*through_walls as u32);
        sum.u32(stands_on.map_or(0, |i| i + 1));
        let (on, place) = stood_on.unwrap_or((u32::MAX, V2::ZERO));
        sum.u32(on);
        sum.vec2(&place.into());
        for leg in legs {
            leg.checksum(sum);
        }
        gun.checksum(sum);
        stats.checksum(sum);
        for Hurt {
            all,
            done,
            each,
            every,
            wait,
            by,
        } in hurts
        {
            for n in [all, done, each, every, wait] {
                sum.f32(*n);
            }
            sum.u32(by.map_or(0, |by| by as u32 + 1));
        }
        block.checksum(sum);
    }
}
