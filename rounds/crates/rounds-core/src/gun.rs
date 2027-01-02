//! The gun in a player's hand, the block, and the bullets.

use crate::{
    blast::{Field, On},
    checksum::Checksum,
    land::{Land, Mask, Thing},
    marks::{angle, What},
    math::{v2, V2},
    player::Player,
    rng::Pcg32,
    shapes::{self, Hit},
    solid::Place,
    stats::Stats,
};
use alloc::vec::Vec;
use rounds_data::{cards::Does, numbers::*};

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Gun {
    /// Where it hangs: on a spring from the hand. Only the eye sees it; bullets start in the middle of the body.
    pub pos: V2,
    vel: V2,
    /// Which way it points: turned to the aim on the clock of the bodies, as in the game.
    pub way: V2,
    since_shot: f32,
    /// Below 0 when a burst went on after the last one.
    pub bullets: i32,
    /// What is left of the reload, when it is empty.
    pub reload: Option<f32>,
    /// How long an unemptied gun has rested.
    rested: f32,
    /// Shots of a burst still to come, and the real time till the next.
    burst_left: i32,
    burst_wait: f32,
}

impl Gun {
    pub fn new(body: V2, stats: &Stats) -> Gun {
        Gun {
            pos: body,
            vel: V2::ZERO,
            way: v2(1.0, 0.0),
            since_shot: 10.0,
            bullets: stats.bullets,
            reload: None,
            rested: 0.0,
            burst_left: 0,
            burst_wait: 0.0,
        }
    }

    /// Holding.FixedUpdate, and then Unity's own step for the gun, in real time.
    pub fn body_step(&mut self, body: V2, vel: V2, scale: f32, aim: V2) {
        let hand = body + aim * (HAND * scale);
        let pull = (hand + vel * GUN_AHEAD - self.pos) * GUN_SPRING - self.vel * GUN_DAMPING;
        self.way = aim;
        self.vel += pull * BODY;
        self.pos += self.vel * BODY;
    }

    /// Gun.Update, GunAmmo.Update and WeaponHandler.Attack. True: it fires now.
    pub fn frame_step(&mut self, time: f32, stats: &Stats, pressed: bool, held: bool) -> bool {
        self.since_shot += time;
        if let Some(left) = self.reload {
            self.reload = Some(left - time).filter(|left| *left >= 0.0);
            if self.reload.is_none() {
                self.bullets = stats.bullets;
            }
        } else if self.bullets != stats.bullets {
            self.rested += time;
            if self.rested > stats.reload_time() && stats.rests_full {
                self.bullets = stats.bullets;
            }
        }
        if self.burst_left > 0 {
            self.burst_wait -= FRAME;
            if self.burst_wait <= 0.0 {
                self.burst_left -= 1;
                self.burst_wait = stats.burst_gap;
                return true;
            }
        }
        // One press, one shot; a quick enough gun goes on while it is held.
        let by_itself = held && stats.between_shots < BY_ITSELF && !stats.one_by_one;
        let ready = self.since_shot > stats.between_shots && self.reload.is_none();
        if !ready || !(pressed || by_itself) {
            return false;
        }
        self.since_shot = 0.0;
        self.vel -= self.way * (GUN_KICK * stats.between_shots.clamp(0.0, 1.0));
        self.burst_left = stats.bursts.clamp(1, 100) - 1;
        self.burst_wait = stats.burst_gap;
        true
    }

    /// GunAmmo.ReloadAmmo
    pub fn refill(&mut self, stats: &Stats) {
        self.reload = None;
        self.bullets = stats.bullets;
    }

    /// A press of the trigger, not a later shot of its burst.
    pub fn just_pressed(&self) -> bool {
        self.since_shot == 0.0
    }

    /// Gun.FireBurst, once through: every bullet of it costs one, also below none. `forced`: a card fires it that way, for
    /// nothing. `stronger`: what Empower makes of the first bullet.
    pub fn volley(
        &mut self,
        (owner, body): (usize, V2),
        stats: &Stats,
        dice: &mut Pcg32,
        out: &mut Vec<Bullet>,
        forced: Option<V2>,
        mut stronger: bool,
    ) {
        if forced.is_some() {
            self.since_shot = 0.0;
        }
        for _ in 0..stats.at_once {
            let (mut way, mut speed) = (forced.unwrap_or(self.way), 1.0);
            if stats.spread > 0.0 {
                let aside = (dice.next_f32() * 2.0 - 1.0) * stats.spread;
                let aside = aside / ((1.0 + stats.speed * SPREAD_HALVES) * SPREAD_HALVES);
                way = (way + v2(way.y, -way.x) * aside).unit();
                let uneven = (stats.spread * SPREAD_SPEED).clamp(0.0, SPREAD_SPEED) * 0.01;
                speed = 1.0 - uneven + 2.0 * uneven * dice.next_f32();
            }
            let mut bullet = Bullet::new(owner, body, way, speed, stats);
            if core::mem::take(&mut stronger) {
                bullet = Bullet::empowered(owner, body, way, speed, stats);
            }
            out.push(bullet);
            if forced.is_some() {
                continue;
            }
            self.bullets -= 1;
            self.rested = 0.0;
            if self.bullets <= 0 {
                self.reload = Some(stats.reload_time());
            }
        }
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Gun {
            pos,
            vel,
            way,
            since_shot,
            bullets,
            reload,
            rested,
            burst_left,
            burst_wait,
        } = self;
        for v in [pos, vel, way] {
            sum.vec2(&(*v).into());
        }
        sum.f32(*since_shot);
        sum.u32(*bullets as u32);
        sum.f32(reload.unwrap_or(-1.0));
        sum.f32(*rested);
        sum.u32(*burst_left as u32);
        sum.f32(*burst_wait);
    }
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Block {
    pub since: f32,
    pub wait: f32,
    /// Blocks that follow by themselves, and the real time till the next.
    echoes: i32,
    echo_wait: f32,
    /// An implosion makes the rest of the block wait: the real time till then.
    pub held_up: Option<f32>,
    /// The last one to begin was an echo.
    pub echoed: bool,
}

impl Block {
    pub fn new() -> Block {
        Block {
            since: 100.0,
            wait: 0.0,
            echoes: 0,
            echo_wait: 0.0,
            held_up: None,
            echoed: false,
        }
    }

    pub fn on(&self) -> bool {
        self.since < BLOCK
    }

    /// A block that costs no wait, from a card.
    pub fn free(&mut self, stats: &Stats) {
        self.since = 0.0;
        self.echoes = stats.more_blocks;
        self.echo_wait = BLOCK_ECHO;
    }

    /// Block.Update. True: one begins.
    pub fn frame_step(&mut self, time: f32, pressed: bool, stats: &Stats) -> bool {
        let mut begins = false;
        self.since += time;
        self.wait = (self.wait - time).max(0.0);
        if self.echoes > 0 {
            self.echo_wait -= FRAME;
            if self.echo_wait <= 0.0 {
                self.echoes -= 1;
                self.echo_wait = BLOCK_ECHO;
                self.since = 0.0;
                self.echoed = true;
                begins = true;
            }
        }
        if pressed && self.wait == 0.0 {
            self.free(stats);
            self.echoed = false;
            self.wait = stats.block_time();
            begins = true;
        }
        begins
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Block {
            since,
            wait,
            echoes,
            echo_wait,
            held_up,
            echoed,
        } = self;
        sum.f32(*since);
        sum.f32(*wait);
        sum.u32(*echoes as u32);
        sum.f32(*echo_wait);
        sum.f32(held_up.unwrap_or(-1.0));
        sum.u32(u32::from(*echoed));
    }
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Bullet {
    pub owner: usize,
    pub pos: V2,
    pub vel: V2,
    pub damage: f32,
    /// How thick it is for a player. The ground is met by its middle.
    pub radius: f32,
    /// The shooter's numbers when it was fired: a card changes no bullet under way.
    stats: Stats,
    push: f32,
    bounces: i32,
    bounce_damage: f32,
    /// The edge of the screen it bounced off last; and whether it is through with that.
    last_edge: V2,
    past_edges: bool,
    left: f32,
    /// Real time for which it still passes its shooter.
    passes_shooter: f32,
    /// Real time for which each player isn't met again.
    met: [f32; 4],
    /// Made in this frame: it starts to fly in the next.
    fresh: bool,
    /// How far it has flown.
    flown: f32,
    /// It turns to somebody, and falls no more.
    homes: bool,
    /// After a bounce it stands still so long, real time, and then goes for that player.
    stands: f32,
    target: Option<usize>,
    /// Where it lands its shooter's blocks go off.
    empowers: bool,
    /// Real time for which whoever it met isn't met again.
    passes_met: f32,
    /// A bomb of Bombs away: how long it has sunk; its bomb has one size.
    sinks: Option<f32>,
    /// Drilling through the ground: what is left of the way, and how many frames since it was in there.
    drills: f32,
    drilling: Option<u8>,
    /// Steered: how fast it was fired, and how long since it was blocked.
    fired_at: f32,
    since_block: f32,
}

/// What a bullet met.
enum Met {
    /// The ground, or a thing on the map.
    Land(Thing),
    Player(usize),
}

impl Bullet {
    /// Gun.ApplyProjectileStats, and the Start of everything on a bullet.
    pub fn new(owner: usize, pos: V2, way: V2, speed: f32, stats: &Stats) -> Bullet {
        let mut met = [0.0; 4];
        met[owner] = PASSES_MET;
        let damage = BULLET_DAMAGE * stats.damage;
        let harder = damage / BULLET_DAMAGE;
        Bullet {
            owner,
            pos,
            vel: way * (BULLET_SPEED * stats.speed * speed)
                + V2::UP * (BULLET_LIFT * stats.gravity),
            damage,
            radius: libm::powf(damage, BULLET_RADIUS_POWER) * BULLET_RADIUS_PART
                + BULLET_RADIUS
                + stats.size,
            stats: *stats,
            push: BULLET_PUSH * stats.knockback * harder * harder,
            bounces: stats.bounces,
            bounce_damage: stats.bounce_damage,
            last_edge: V2::ZERO,
            past_edges: !stats.has(Does::ScreenEdge),
            left: stats.lives,
            passes_shooter: PASSES_SHOOTER,
            met,
            fresh: true,
            flown: 0.0,
            homes: false,
            stands: 0.0,
            target: None,
            empowers: false,
            passes_met: PASSES_MET,
            sinks: None,
            drills: DRILL[0] * f32::from(stats.count(Does::Drill)),
            drilling: None,
            fired_at: 0.0,
            since_block: 10.0,
        }
    }

    /// Empower.Attack
    fn empowered(owner: usize, pos: V2, way: V2, speed: f32, stats: &Stats) -> Bullet {
        let mut stronger = *stats;
        stronger.damage *= EMPOWER;
        let mut bullet = Bullet::new(owner, pos, way, speed * EMPOWER, &stronger);
        bullet.stats = *stats;
        bullet.empowers = true;
        bullet
    }

    /// RotatingShooter: a ring of bullets, as the guns on A_EMP and A_BombsAway fire them.
    pub fn ring(what: Does, owner: usize, pos: V2, level: u8, out: &mut Vec<Bullet>) {
        let bombs = what == Does::BombsAway;
        let mut stats = Stats::START;
        stats.gravity = 0.0;
        stats.lives = RING_LIVES;
        // (Their bullets fly at 60 and not at 50.)
        let (damage, speed, drag, ends, slows, more_damage, more_speed, more_slow) = if bombs {
            (0.2, 0.3 * 1.2, 2.0, 0.0, 0.0, 1.25, 1.25, 0.0)
        } else {
            (0.1, 1.5 * 1.2, 10.0, 5.0, 0.7, 1.3, 1.5, 0.15)
        };
        (stats.damage, stats.speed, stats.knockback) = (damage, speed, 0.3);
        (stats.drag, stats.drag_ends, stats.slows) = (drag, ends, slows);
        for _ in 1..level {
            stats.damage = (stats.damage * more_damage).max(DAMAGE_LEAST);
            stats.speed *= more_speed;
            stats.knockback *= 2.0;
            stats.drag_ends += 1.0;
            stats.slows += more_slow;
        }
        let count = u32::from(level) * if bombs { BOMBS_RING } else { EMP_RING };
        for n in 0..count {
            let angle = n as f32 / count as f32 * core::f32::consts::TAU;
            let way = v2(libm::cosf(angle), libm::sinf(angle));
            let mut bullet = Bullet::new(owner, pos, way, 1.0, &stats);
            bullet.passes_met = RING_PASSES_MET;
            bullet.met[owner] = RING_PASSES_MET;
            bullet.sinks = bombs.then_some(0.0);
            out.push(bullet);
        }
    }

    /// Every Update of a bullet. False: it is gone. `time` is the game's, the two waits above are real. `hurts`: not any
    /// more once the point is decided.
    pub fn frame_step(
        &mut self,
        time: f32,
        land: &mut Land,
        players: &mut [Player],
        hurts: bool,
        left: &mut Vec<Field>,
    ) -> bool {
        if self.fresh {
            self.fresh = false;
            return true;
        }
        self.passes_shooter -= FRAME;
        for wait in &mut self.met {
            *wait -= FRAME;
        }
        // MoveTransform
        let from = self.pos;
        if self.stands > 0.0 {
            self.stands -= FRAME;
            if self.stands <= 0.0 {
                self.go_for(players);
            }
        } else {
            let drilled = DRILL[1] / (BULLET_SPEED * self.stats.speed * DRILL[2]);
            let slower = if self.drilling.is_some() {
                drilled
            } else {
                1.0
            };
            let own_time = time * self.stats.time * slower;
            if !self.homes && self.drilling.is_none() {
                self.vel.y -= BULLET_GRAVITY * self.stats.gravity * own_time;
            }
            if self.vel.length() > self.stats.drag_ends.max(2.0) {
                let drag = self.stats.drag.clamp(0.0, DRAG_MOST);
                self.vel -= self.vel * (drag * own_time).clamp(0.0, 1.0);
            }
            self.pos += self.vel * own_time;
            self.flown += self.vel.length() * own_time;
        }
        let bounces = self.bounces;
        self.since_block += time;
        self.drilling = self
            .drilling
            .map(|since| since.saturating_add(1))
            .filter(|since| {
                // RayHitDrill.RPCA_Deactivate: out of it again; what is left is too little for another wall.
                let out = *since > 3;
                if out && self.drills < 2.0 {
                    self.drills = -1.0;
                }
                !out
            });
        // RayCastTrail
        self.left -= time;
        let stays = match self.first_met(from, land, players) {
            None => true,
            Some((Met::Land(on), hit)) => {
                if self.drilling.is_none() {
                    self.hits(land, on, hit, if hurts { Some(left) } else { None });
                }
                let (met, was) = (self.drilling.is_none(), self.bounces);
                let goes_on = self.drill(hit, time) || self.bounce(hit.point, hit.normal);
                let (who, damage) = (self.owner as i32, self.damage);
                if !goes_on || (met && self.bounces == was) {
                    let faces = angle(hit.normal);
                    land.marks.note(What::Ends, who, hit.point, faces, damage);
                } else if self.bounces < was {
                    land.marks
                        .note(What::Bounces, who, hit.point, angle(hit.normal), damage);
                }
                goes_on
            }
            Some((Met::Player(i), hit)) => {
                let (way, damage) = (angle(self.vel), self.damage);
                let (free, blocks) = (self.met[i] <= 0.0, players[i].block.on());
                let goes_on = self.meet(players, i, hit, hurts, left);
                if free && (blocks || hurts) {
                    let what = if blocks { What::Shielded } else { What::Hit };
                    land.marks.note(what, i as i32, hit.point, way, damage);
                }
                goes_on
            }
        };
        if stays {
            self.edge();
            if self.bounces < bounces && self.stats.has(Does::TargetBounce) {
                self.target = self.nearest_seen(land, players);
                self.stands = RETARGET_WAIT;
            }
            self.steer(time, land, players);
        }
        stays && self.left >= 0.0
    }

    /// ProjectileHit on what is no player: a thing is pushed and may break, and something may be left there.
    fn hits(&self, land: &mut Land, on: Thing, hit: Hit, left: Option<&mut Vec<Field>>) {
        let Thing::Body(i) = on else {
            if let Some(left) = left {
                self.leaves(hit, None, left);
            }
            return;
        };
        if let Some(left) = left {
            self.leaves(hit, Some((on, land.place_of(i))), left);
        }
        let (i, way) = (i as usize, self.vel.unit());
        // (A drill pushes nothing.)
        let pushes = if self.stats.has(Does::Drill) {
            0.0
        } else {
            1.0
        };
        land.shot(i, hit.point, way * pushes, self.damage, self.push);
        if self.stats.has(Does::Thruster) {
            let force = way * (self.thrust() * THRUSTER_ON_THING[0]);
            land.thruster(i, force, hit.point, THRUSTER[2] * THRUSTER_ON_THING[1]);
        }
    }

    /// Thruster.Start: how hard it pushes.
    fn thrust(&self) -> f32 {
        let size = 1.0 - THRUSTER[3] + self.damage / BULLET_DAMAGE * THRUSTER[3];
        let size = size * self.stats.level(Does::Thruster, LEFT_EACH);
        THRUSTER[0] * libm::powf(size, THRUSTER[1])
    }

    /// RayHitDrill: through the ground as long as there is way left. False: it stops here.
    fn drill(&mut self, hit: Hit, time: f32) -> bool {
        if self.drills <= 0.0 {
            return false;
        }
        if self.drilling.is_none() {
            self.pos = hit.point;
        }
        self.drilling = Some(0);
        let slower = DRILL[1] / (BULLET_SPEED * self.stats.speed * DRILL[2]);
        self.drills -= self.vel.length() * time * self.stats.time * slower;
        self.drills > 0.0
    }

    /// ObjectsToSpawn: what stays where it lands.
    fn leaves(&self, hit: Hit, on: On, left: &mut Vec<Field>) {
        let size = 1.0 - LEFT_FROM_DAMAGE + self.damage / BULLET_DAMAGE * LEFT_FROM_DAMAGE;
        let place = hit.point + hit.normal * LEFT_OFF;
        if self.empowers {
            left.push(Field::new(Does::Empower, self.owner, place, 1.0, None));
        }
        if self.sinks.is_some() {
            left.push(Field::new(Does::TimedBomb, self.owner, place, 1.0, None));
        }
        for what in [
            Does::Explodes,
            Does::TimedBomb,
            Does::ToxicCloud,
            Does::Pact,
        ] {
            if self.stats.has(what) {
                let size = size * self.stats.level(what, LEFT_EACH);
                let on = on.filter(|_| what == Does::TimedBomb);
                left.push(Field::new(what, self.owner, place, size, on));
            }
        }
    }

    /// PlayerManager.GetClosestPlayer, whoever it is, and only if nothing is between.
    fn nearest_seen(&self, land: &Land, players: &[Player]) -> Option<usize> {
        let mut best = (f32::INFINITY, None);
        for (i, player) in players.iter().enumerate() {
            let far = (player.pos - self.pos).length();
            if player.up() && far < best.0 && land.sees(self.pos, player.pos) {
                best = (far, Some(i));
            }
        }
        best.1
    }

    /// BounceEffectRetarget: as fast as before, and aimed high enough to come down on them.
    fn go_for(&mut self, players: &[Player]) {
        let Some(player) = self.target.and_then(|i| players.get(i)) else {
            return;
        };
        let speed = self.vel.length();
        let aside = (player.pos.x - self.pos.x).abs();
        let gravity = BULLET_GRAVITY * self.stats.gravity;
        let higher = libm::powf(aside, AIM_UP_POWER) * gravity / speed.max(1.0) * AIM_UP;
        self.vel = (player.pos + V2::UP * higher - self.pos).unit() * speed;
    }

    /// RemoteControl. (By the aim's direction, as with a gamepad; the original's mouse steers to where it points.)
    fn steered(&mut self, time: f32, aim: V2) {
        if self.fired_at == 0.0 {
            self.fired_at = self.vel.length();
        }
        self.homes = self.since_block > REMOTE_AFTER_BLOCK;
        if !self.homes {
            return;
        }
        let (way, speed) = (self.vel.unit(), self.vel.length());
        let most = REMOTE * time;
        let side = way.x * aim.y - way.y * aim.x;
        let angle = libm::atan2f(side, way.dot(aim)).clamp(-most, most);
        let (sin, cos) = (libm::sinf(angle), libm::cosf(angle));
        let speed = speed + (self.fired_at - speed).clamp(-10.0 * most, 10.0 * most);
        self.vel = v2(way.x * cos - way.y * sin, way.x * sin + way.y * cos) * speed;
    }

    /// TrickShot, Homing and DodgeGround.
    fn steer(&mut self, time: f32, land: &Land, players: &[Player]) {
        if let Some(since) = &mut self.sinks {
            *since += time;
            self.vel.y -= libm::powf(*since, BOMBS_SINK);
        }
        if self.stats.has(Does::Remote) {
            self.steered(time, players[self.owner].aim);
        }
        if self.stats.has(Does::Grow) && self.flown <= GROW_UNTIL && self.stands <= 0.0 {
            let now = self.vel.length() * time * self.stats.time;
            self.damage *= 1.0 + now * time * self.stats.level(Does::Grow, 1.0) * GROW;
        }
        for _ in 0..self.stats.count(Does::Homing) {
            self.homes = false;
            let Some(to) = self.nearest_seen(land, players).map(|i| players[i].pos) else {
                continue;
            };
            let to = to - self.pos;
            let along = self.vel.unit().dot(to.unit()).clamp(-1.0, 1.0);
            let angle = libm::acosf(along).to_degrees();
            if angle < HOMING_ANGLE {
                self.vel -= self.vel * (angle * time * HOMING_TURN_DRAG);
                self.vel -= self.vel * (time * HOMING_DRAG);
                let to = if to.length() > 1.0 { to.unit() } else { to };
                self.vel += to * (time * BULLET_SPEED * self.stats.speed * HOMING);
                self.vel.y += time * BULLET_GRAVITY * self.stats.gravity;
                self.homes = true;
            }
        }
        for _ in 0..self.stats.count(Does::Sneaky) {
            let speed = self.vel.length();
            let way = self.vel.unit();
            let aside = v2(-way.y, way.x) * SNEAK_ASIDE;
            let look = |to: V2| {
                let mut best: Option<(u32, Hit)> = None;
                let floor = Mask::FLOOR;
                land.ray(self.pos, to.unit(), SNEAK_RAY, floor, |n, _, hit| {
                    if best.is_none_or(|b| hit.far < b.1.far) {
                        best = Some((n, hit));
                    }
                });
                best
            };
            let (mut one, mut other) = (look(way + aside), look(way - aside));
            if let (Some(a), Some(b)) = (one, other) {
                // The same wall twice: only where it is nearer.
                if a.0 == b.0 && a.1.far < b.1.far {
                    other = None;
                } else if a.0 == b.0 {
                    one = None;
                }
            }
            for (_, hit) in one.into_iter().chain(other) {
                self.vel += hit.normal * (SNEAK * speed * time);
            }
            self.vel = self.vel.unit() * speed;
        }
    }

    /// RayHitReflect. False: it can't any more.
    fn bounce(&mut self, place: V2, normal: V2) -> bool {
        if self.bounces <= 0 {
            return false;
        }
        self.bounces -= 1;
        self.vel -= normal * (2.0 * self.vel.dot(normal));
        self.vel = self.vel * self.stats.bounce_speed;
        self.damage *= self.bounce_damage;
        if self.bounce_damage > 1.0 {
            self.bounce_damage = (self.bounce_damage - 1.0) * BOUNCE_GAIN_LEFT + 1.0;
        }
        self.pos = place + self.vel.unit() * BOUNCE_AWAY;
        true
    }

    /// ScreenEdgeBounce
    fn edge(&mut self) {
        if self.past_edges {
            return;
        }
        let (x, y) = (self.pos.x, self.pos.y);
        // (Above and below count before left and right.)
        let normal = if y <= -EDGE[1] {
            V2::UP
        } else if y >= EDGE[1] {
            -V2::UP
        } else if x <= -EDGE[0] {
            v2(1.0, 0.0)
        } else if x >= EDGE[0] {
            v2(-1.0, 0.0)
        } else {
            return;
        };
        if self.last_edge == normal && normal.dot(self.vel) > 0.0 {
            return;
        }
        self.last_edge = normal;
        let place = v2(x.clamp(-EDGE[0], EDGE[0]), y.clamp(-EDGE[1], EDGE[1]));
        self.bounce(place, normal);
        self.past_edges = self.bounces <= 0;
    }

    fn first_met(&self, from: V2, land: &Land, players: &[Player]) -> Option<(Met, Hit)> {
        let moved = self.pos - from;
        let (way, far) = (moved.unit(), moved.length());
        let mut best: Option<(Met, Hit)> = None;
        let mut take = |met: Met, hit: Option<Hit>| {
            if let Some(hit) = hit {
                if best.as_ref().is_none_or(|(_, b)| hit.far < b.far) {
                    best = Some((met, hit));
                }
            }
        };
        land.ray(from, way, far, Mask::SOLID, |_, thing, hit| {
            take(Met::Land(thing), Some(hit));
        });
        for (i, p) in players.iter().enumerate() {
            if !p.up() || (i == self.owner && self.passes_shooter >= 0.0) {
                continue;
            }
            // A thick bullet and a body: the same as a thin one and a body thicker by as much.
            let both = p.radius() + self.radius;
            let hit = shapes::ray_circle(p.pos, both, from, way, far).map(|hit| Hit {
                point: if hit.far > 0.0 {
                    p.pos + hit.normal * p.radius()
                } else {
                    hit.point
                },
                ..hit
            });
            take(Met::Player(i), hit);
        }
        best
    }

    /// ProjectileHit. False: it is gone.
    fn meet(
        &mut self,
        players: &mut [Player],
        number: usize,
        hit: Hit,
        hurts: bool,
        left: &mut Vec<Field>,
    ) -> bool {
        if self.met[number] > 0.0 {
            return true;
        }
        let player = &mut players[number];
        if player.block.on() {
            // Block.blocked: it flies back, can hit whoever shot it, and the block lasts on.
            player.block.since = 0.0;
            self.pos = hit.point;
            self.vel = -self.vel;
            self.since_block = 0.0;
            self.met[self.owner] = 0.0;
            self.met[number] = self.passes_met;
            self.passes_shooter = -1.0;
            return true;
        }
        if !hurts {
            return false;
        }
        if self.stats.slows != 0.0 {
            player.slowed(self.stats.slows, false);
        }
        let over: Vec<f32> = [(Does::Poison, POISON_TIME), (Does::Parasite, PARASITE_TIME)]
            .into_iter()
            .filter(|(does, _)| self.stats.has(*does))
            .map(|(_, time)| time)
            .collect();
        let at_once = if over.is_empty() {
            self.damage
        } else {
            POISON_AT_ONCE
        };
        let mut dealt = player.take(at_once, Some(self.owner), true);
        player.vel -= player.vel * HIT_SLOWS;
        let lightly = (player.mass / BULLET_PUSH_MASS).min(1.0);
        player.pushed(self.vel.unit() * (self.push * lightly / player.mass));
        for time in &over {
            let part = self.damage / over.len() as f32;
            dealt += player.take_over(part, *time, POISON_EVERY, Some(self.owner));
        }
        if self.stats.has(Does::Dazzle) {
            let size = 1.0 - LEFT_FROM_DAMAGE + self.damage / BULLET_DAMAGE * LEFT_FROM_DAMAGE;
            player.dazzled(size * self.stats.level(Does::Dazzle, 1.0));
        }
        if self.stats.has(Does::Thruster) {
            let force = self.vel.unit() * self.thrust();
            player.thrusters.push((force, THRUSTER[2]));
        }
        let on = (Thing::Player(number as u32), Place::still(player.pos));
        self.leaves(hit, Some(on), left);
        players[self.owner].dealt(dealt, number == self.owner);
        false
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Bullet {
            owner,
            pos,
            vel,
            damage,
            radius,
            stats,
            push,
            bounces,
            bounce_damage,
            last_edge,
            past_edges,
            left,
            passes_shooter,
            met,
            fresh,
            flown,
            homes,
            stands,
            target,
            empowers,
            passes_met,
            sinks,
            drills,
            drilling,
            fired_at,
            since_block,
        } = self;
        sum.u32(*owner as u32);
        for v in [pos, vel, last_edge] {
            sum.vec2(&(*v).into());
        }
        for n in [damage, radius, push, bounce_damage, left, passes_shooter] {
            sum.f32(*n);
        }
        stats.checksum(sum);
        sum.u32(*bounces as u32);
        for wait in met {
            sum.f32(*wait);
        }
        sum.u32(u32::from(*past_edges));
        sum.u32(u32::from(*fresh));
        sum.u32(u32::from(*homes));
        sum.f32(*flown);
        sum.f32(*stands);
        sum.u32(target.map_or(0, |who| who as u32 + 1));
        sum.u32(u32::from(*empowers));
        sum.u32(drilling.map_or(0, |since| u32::from(since) + 1));
        for n in [passes_met, drills, fired_at, since_block] {
            sum.f32(*n);
        }
        sum.f32(sinks.unwrap_or(-1.0));
    }
}
