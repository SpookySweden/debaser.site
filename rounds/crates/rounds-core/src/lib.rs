//! The simulation: state and inputs in, next state out. No drawing, no sound, no browser, no network, no clock.
//!
//! `no_std` is the rule that keeps two runs the same, held by the compiler: without std there is no `f32::sin` (each
//! target has its own), no `mul_add`, no `HashMap` and no clock. Sines and roots come from `libm`. The guard holds in
//! the build of rounds-web; beside rounds-cli, serde brings std in and the compiler lets such a call through.
//!
//! One `advance` is one drawn frame of the game, 1/180 s. As in Unity, the steps of the bodies that are due come first
//! (they run on a clock of their own, every 0.014 s), then the frame itself, then what comes late in it.
#![no_std]

extern crate alloc;
#[cfg(test)]
extern crate std;

mod checksum;
mod gun;
mod legs;
mod math;
mod player;
mod rng;
mod shapes;

use alloc::{collections::BTreeMap, vec::Vec};
use checksum::Checksum;
use gun::Bullet;
use math::V2;
use player::{Around, Player};
pub use rng::Pcg32;
use rounds_data::{
    maps::{Map, MAPS},
    numbers::*,
    Frame, Input, PlayerState, ProjectileState,
};

/// How long the winner of a whole game is shown, real time, before the score starts again. Ours: the game asks first.
const GAME_OVER_FOR: f32 = 4.0;

/// Where a point stands. The times in it are real.
#[derive(Clone, Copy, Debug, PartialEq)]
enum Stage {
    Playing,
    /// Somebody won it, or a player alone fell. Nobody moves any more, and the world slows down.
    Decided {
        since: f32,
    },
    /// On the next map, everybody on their way to their place.
    Gliding {
        since: f32,
    },
}

/// Everything there is. Plain data: a clone is a full snapshot.
#[derive(Clone, Debug)]
pub struct World {
    map: &'static Map,
    map_number: u32,
    tick: u32,
    /// Of the 4500 parts of a second, how many the bodies are behind.
    owed: u32,
    rng: Pcg32,
    players: Vec<Player>,
    bullets: Vec<Bullet>,
    stage: Stage,
    /// Where each player glides from.
    from: Vec<V2>,
    points: [u32; 4],
    rounds: [u32; 4],
}

/// What a picture needs of a player.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Seen {
    pub up: bool,
    pub body: [f32; 2],
    pub radius: f32,
    pub hips: [[f32; 2]; 2],
    pub feet: [[f32; 2]; 2],
    pub health: f32,
    pub gun: [f32; 2],
    pub gun_way: [f32; 2],
    pub bullets: u32,
    /// 0 to 1: how far the reload is. 1 when there is none.
    pub reloaded: f32,
    pub blocking: bool,
    /// 0 to 1: how far the block is back.
    pub block_back: f32,
    pub points: u32,
    pub rounds: u32,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SeenBullet {
    pub owner: u32,
    pub pos: [f32; 2],
    pub vel: [f32; 2],
    pub radius: f32,
}

impl World {
    /// At most four players, on one of `MAPS`.
    pub fn new(map: u32, seed: u32, players: usize) -> World {
        World::on(&MAPS[map as usize], map, seed, players)
    }

    fn on(map: &'static Map, map_number: u32, seed: u32, players: usize) -> World {
        World {
            map,
            map_number,
            tick: 0,
            owed: 0,
            rng: Pcg32::new(u64::from(seed), 1),
            players: map.starts[..players]
                .iter()
                .map(|start| Player::new((*start).into()))
                .collect(),
            bullets: Vec::new(),
            stage: Stage::Playing,
            from: Vec::new(),
            points: [0; 4],
            rounds: [0; 4],
        }
    }

    pub fn advance(&mut self, inputs: &[Input]) {
        assert_eq!(inputs.len(), self.players.len(), "one input per player");
        // TimeHandler
        let speed = match self.stage {
            Stage::Decided { since } => SPEED * SLOW_DOWN_CURVE.at(since),
            _ => SPEED,
        };
        let time = FRAME * speed;
        self.owed += FRAME_TICKS;
        while self.owed >= BODY_TICKS {
            self.owed -= BODY_TICKS;
            self.each_player(speed, |player, around| player.body_step(around));
        }
        for (player, input) in self.players.iter_mut().zip(inputs) {
            player.read(input);
        }
        if self.stage == Stage::Playing {
            for (i, player) in self.players.iter_mut().enumerate() {
                if player.up() && player.frame_step(time) {
                    self.bullets
                        .push(Bullet::new(i, player.pos, player.gun.way));
                }
            }
        }
        let playing = self.stage == Stage::Playing;
        let (map, players) = (self.map, &mut self.players);
        self.bullets
            .retain_mut(|bullet| bullet.frame_step(time, map, players, playing));
        self.each_player(speed, |player, around| player.late_step(around));
        self.keep_score();
        self.tick += 1;
    }

    /// GM_ArmsRace: a point to the last one up, two points a round, five rounds a game; a new map after every point.
    fn keep_score(&mut self) {
        match self.stage {
            Stage::Playing => {
                for player in &mut self.players {
                    player.fallen = player.health < 0.0;
                }
                let alone = self.players.len() == 1;
                let mut up = (0..self.players.len()).filter(|i| self.players[*i].up());
                let (first, second) = (up.next(), up.next());
                if second.is_some() || (alone && first.is_some()) {
                    return;
                }
                if let Some(winner) = first {
                    self.points[winner] += 1;
                    if self.points[winner] >= POINTS_FOR_A_ROUND {
                        self.points = [0; 4];
                        self.rounds[winner] += 1;
                    }
                }
                for player in &mut self.players {
                    player.was = player.pos;
                }
                self.stage = Stage::Decided { since: 0.0 };
            }
            Stage::Decided { since } => {
                let since = since + FRAME;
                self.stage = Stage::Decided { since };
                let over = self.winner().is_some();
                if since < if over { GAME_OVER_FOR } else { NEXT_MAP_AFTER } {
                    return;
                }
                if over {
                    self.rounds = [0; 4];
                }
                if self.players.len() > 1 {
                    self.next_map();
                }
                self.bullets.clear();
                self.from = self.players.iter().map(|p| p.pos).collect();
                for (player, start) in self.players.iter_mut().zip(self.map.starts) {
                    player.start = start.into();
                    player.stand_up();
                }
                self.stage = Stage::Gliding { since: 0.0 };
            }
            Stage::Gliding { since } => {
                let since = since + FRAME;
                let part = GLIDE_CURVE.at(since);
                let done = since >= GLIDE;
                for (player, from) in self.players.iter_mut().zip(&self.from) {
                    player.glide(*from + (player.start - *from) * part);
                    if done {
                        player.stand_up();
                    }
                }
                self.stage = if done {
                    Stage::Playing
                } else {
                    Stage::Gliding { since }
                };
            }
        }
    }

    /// MapManager.GetRandomMap: any but this one.
    fn next_map(&mut self) {
        let before = self.map_number;
        while self.map_number == before {
            self.map_number = self.rng.next_u32() % MAPS.len() as u32;
        }
        self.map = &MAPS[self.map_number as usize];
    }

    /// Whoever has won the whole game.
    pub fn winner(&self) -> Option<usize> {
        self.rounds.iter().position(|n| *n >= ROUNDS_FOR_A_GAME)
    }

    pub fn map(&self) -> u32 {
        self.map_number
    }

    /// Everybody who is up, and only while a point is played.
    fn each_player(&mut self, speed: f32, step: impl Fn(&mut Player, &Around)) {
        if self.stage != Stage::Playing {
            return;
        }
        for i in 0..self.players.len() {
            if !self.players[i].up() {
                continue;
            }
            let others: Vec<(u32, V2, f32)> = self
                .players
                .iter()
                .enumerate()
                .filter(|(j, p)| *j != i && p.up())
                .map(|(j, p)| (j as u32, p.pos, p.radius()))
                .collect();
            let around = Around {
                map: self.map,
                speed,
                others: &others,
            };
            step(&mut self.players[i], &around);
        }
    }

    pub fn seen_bullets(&self) -> impl Iterator<Item = SeenBullet> + '_ {
        self.bullets.iter().map(|b| SeenBullet {
            owner: b.owner as u32,
            pos: b.pos.into(),
            vel: b.vel.into(),
            radius: gun::radius(BULLET_DAMAGE),
        })
    }

    /// Between the last two steps of the bodies, as far as the clock is, so that it is smooth on any screen.
    pub fn seen(&self, player: usize) -> Seen {
        let p = &self.players[player];
        let back = (p.was - p.pos) * (1.0 - self.owed as f32 / BODY_TICKS as f32);
        Seen {
            up: p.up(),
            body: (p.pos + back).into(),
            radius: p.radius(),
            hips: [0, 1].map(|i| (p.legs[i].hip + back).into()),
            feet: [0, 1].map(|i| {
                let foot = p.legs[i].foot;
                // A foot on the ground stands still; in the air it hangs on the body.
                if p.grounded { foot } else { foot + back }.into()
            }),
            health: p.health,
            gun: (p.gun.pos + back).into(),
            gun_way: p.aim.into(),
            bullets: p.gun.bullets,
            reloaded: 1.0 - p.gun.reload.unwrap_or(0.0) / RELOAD,
            blocking: p.block.on(),
            block_back: 1.0 - p.block.wait / BLOCK_AGAIN,
            points: self.points[player],
            rounds: self.rounds[player],
        }
    }

    /// The state as a trace writes it down, after the tick these inputs made.
    pub fn frame(&self, inputs: &[Input]) -> Frame {
        Frame {
            tick: self.tick,
            inputs: inputs.to_vec(),
            rng_draws: self.rng.draws(),
            players: self
                .players
                .iter()
                .map(|p| PlayerState {
                    pos: p.pos.into(),
                    vel: p.vel.into(),
                    grounded: p.grounded,
                    blocking: p.block.on(),
                    hp: p.health,
                    cards: Vec::new(),
                    stats: BTreeMap::new(),
                })
                .collect(),
            projectiles: self
                .bullets
                .iter()
                .map(|b| ProjectileState {
                    owner: b.owner as u32,
                    pos: b.pos.into(),
                    vel: b.vel.into(),
                })
                .collect(),
        }
    }

    /// One number for the whole state, hidden parts too. Taken apart by name: a new field that is left out of it
    /// doesn't compile.
    pub fn checksum(&self) -> u64 {
        let World {
            map: _,
            map_number,
            tick,
            owed,
            rng,
            players,
            bullets,
            stage,
            from,
            points,
            rounds,
        } = self;
        let mut sum = Checksum::new();
        sum.u32(*map_number);
        sum.u32(*tick);
        sum.u32(*owed);
        sum.u64(rng.state());
        sum.u32(rng.draws());
        sum.u32(players.len() as u32);
        for player in players {
            player.checksum(&mut sum);
        }
        sum.u32(bullets.len() as u32);
        for bullet in bullets {
            bullet.checksum(&mut sum);
        }
        let (stage, since) = match stage {
            Stage::Playing => (0, 0.0),
            Stage::Decided { since } => (1, *since),
            Stage::Gliding { since } => (2, *since),
        };
        sum.u32(stage);
        sum.f32(since);
        for place in from {
            sum.vec2(&(*place).into());
        }
        for n in points.iter().chain(rounds) {
            sum.u32(*n);
        }
        sum.finish()
    }
}

#[cfg(test)]
mod tests;
