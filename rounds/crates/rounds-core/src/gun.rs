//! The gun in a player's hand, the block, and the bullets.

use crate::{
    checksum::Checksum,
    math::{v2, V2},
    player::Player,
    shapes::{self, Hit},
};
use rounds_data::{maps::Map, numbers::*};

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Gun {
    /// Where it hangs: on a spring from the hand. Only the eye sees it; bullets start in the middle of the body.
    pub pos: V2,
    vel: V2,
    /// Which way it points: turned to the aim on the clock of the bodies, as in the game.
    pub way: V2,
    since_shot: f32,
    pub bullets: u32,
    /// What is left of the reload, when it is empty.
    pub reload: Option<f32>,
    /// How long an unemptied gun has rested.
    rested: f32,
}

impl Gun {
    pub fn new(body: V2) -> Gun {
        Gun {
            pos: body,
            vel: V2::ZERO,
            way: v2(1.0, 0.0),
            since_shot: 10.0,
            bullets: BULLETS,
            reload: None,
            rested: 0.0,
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

    /// Gun.Update and GunAmmo.Update
    pub fn frame_step(&mut self, time: f32) {
        self.since_shot += time;
        if let Some(left) = self.reload {
            self.reload = Some(left - time).filter(|left| *left >= 0.0);
            if self.reload.is_none() {
                self.bullets = BULLETS;
            }
        } else if self.bullets != BULLETS {
            self.rested += time;
            if self.rested > RELOAD {
                self.bullets = BULLETS;
            }
        }
    }

    /// WeaponHandler.Attack: one press, one shot, and only when the gun is ready. True: it fires.
    pub fn pull_trigger(&mut self) -> bool {
        if self.since_shot <= BETWEEN_SHOTS || self.reload.is_some() {
            return false;
        }
        self.since_shot = 0.0;
        self.vel -= self.way * GUN_KICK;
        self.bullets -= 1;
        self.rested = 0.0;
        if self.bullets == 0 {
            self.reload = Some(RELOAD);
        }
        true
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
        } = self;
        for v in [pos, vel, way] {
            sum.vec2(&(*v).into());
        }
        sum.f32(*since_shot);
        sum.u32(*bullets);
        sum.f32(reload.unwrap_or(-1.0));
        sum.f32(*rested);
    }
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Block {
    pub since: f32,
    pub wait: f32,
}

impl Block {
    pub fn new() -> Block {
        Block {
            since: 100.0,
            wait: 0.0,
        }
    }

    pub fn on(&self) -> bool {
        self.since < BLOCK
    }

    /// Block.Update
    pub fn frame_step(&mut self, time: f32, pressed: bool) {
        self.since += time;
        self.wait = (self.wait - time).max(0.0);
        if pressed && self.wait == 0.0 {
            self.since = 0.0;
            self.wait = BLOCK_AGAIN;
        }
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Block { since, wait } = self;
        sum.f32(*since);
        sum.f32(*wait);
    }
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Bullet {
    pub owner: usize,
    pub pos: V2,
    pub vel: V2,
    left: f32,
    /// Real time for which it still passes its shooter.
    passes_shooter: f32,
    /// Real time for which each player isn't met again.
    met: [f32; 4],
    /// Made in this frame: it starts to fly in the next.
    fresh: bool,
}

/// What becomes of a bullet.
enum Met {
    Ground,
    Player(usize),
}

pub(crate) fn radius(damage: f32) -> f32 {
    libm::powf(damage, BULLET_RADIUS_POWER) * BULLET_RADIUS_PART + BULLET_RADIUS
}

impl Bullet {
    pub fn new(owner: usize, pos: V2, way: V2) -> Bullet {
        let mut met = [0.0; 4];
        met[owner] = PASSES_MET;
        Bullet {
            owner,
            pos,
            vel: way * BULLET_SPEED + V2::UP * BULLET_LIFT,
            left: BULLET_LIVES,
            passes_shooter: PASSES_SHOOTER,
            met,
            fresh: true,
        }
    }

    /// Every Update of a bullet. False: it is gone. `time` is the game's, the two waits above are real. `hurts`: not any
    /// more once the point is decided.
    pub fn frame_step(
        &mut self,
        time: f32,
        map: &Map,
        players: &mut [Player],
        hurts: bool,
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
        self.vel.y -= BULLET_GRAVITY * time;
        let from = self.pos;
        self.pos += self.vel * time;
        // RayCastTrail
        let met = self.first_met(from, map, players);
        self.left -= time;
        match met {
            None => self.left >= 0.0,
            Some((Met::Ground, _)) => false,
            Some((Met::Player(i), hit)) => self.meet(&mut players[i], i, hit, hurts),
        }
    }

    fn first_met(&self, from: V2, map: &Map, players: &[Player]) -> Option<(Met, Hit)> {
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
        for ground in map.ground {
            take(Met::Ground, shapes::ray_box(ground, from, way, far));
        }
        for (i, p) in players.iter().enumerate() {
            if !p.up() || (i == self.owner && self.passes_shooter >= 0.0) {
                continue;
            }
            // A thick bullet and a body: the same as a thin one and a body thicker by as much.
            let both = p.radius() + radius(BULLET_DAMAGE);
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
    fn meet(&mut self, player: &mut Player, number: usize, hit: Hit, hurts: bool) -> bool {
        if self.met[number] > 0.0 {
            return true;
        }
        if player.block.on() {
            // Block.blocked: it flies back, can hit whoever shot it, and the block lasts on.
            player.block.since = 0.0;
            self.pos = hit.point;
            self.vel = -self.vel;
            self.met[self.owner] = 0.0;
            self.met[number] = PASSES_MET;
            self.passes_shooter = -1.0;
            return true;
        }
        if hurts {
            player.health -= BULLET_DAMAGE;
            player.vel -= player.vel * HIT_SLOWS;
            player.pushed(self.vel.unit() * BULLET_PUSH);
        }
        false
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Bullet {
            owner,
            pos,
            vel,
            left,
            passes_shooter,
            met,
            fresh,
        } = self;
        sum.u32(*owner as u32);
        sum.vec2(&(*pos).into());
        sum.vec2(&(*vel).into());
        sum.f32(*left);
        sum.f32(*passes_shooter);
        for wait in met {
            sum.f32(*wait);
        }
        sum.u32(u32::from(*fresh));
    }
}
