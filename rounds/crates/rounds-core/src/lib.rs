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

mod blast;
mod checksum;
mod gun;
mod legs;
mod math;
mod pick;
mod player;
mod rng;
mod shapes;
mod stats;

use alloc::{collections::BTreeMap, vec::Vec};
use blast::{sees, Field};
use checksum::Checksum;
use gun::Bullet;
use math::V2;
use pick::Pick;
use player::{Around, Player};
pub use rng::Pcg32;
use stats::Stats;

use rounds_data::{
    cards::{Does, CARDS},
    maps::{Map, MAPS},
    numbers::*,
    Frame, Input, PlayerState, ProjectileState,
};

/// How long the winner of a whole game is shown, real time, before the score starts again. Ours: the game asks first.
const GAME_OVER_FOR: f32 = 4.0;

/// Where a point stands. The times in it are real.
#[derive(Clone, Copy, Debug, PartialEq)]
enum Stage {
    /// Somebody chooses a card, the rest wait.
    Picking,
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
    /// Bombs that tick, clouds, fields.
    fields: Vec<Field>,
    stage: Stage,
    /// Where each player glides from.
    from: Vec<V2>,
    points: [u32; 4],
    rounds: [u32; 4],
    /// Whether cards are dealt: to all at the start, then to who lost a round.
    cards: bool,
    /// What each player has, in the order they were taken: places in `CARDS`.
    owned: Vec<Vec<u8>>,
    /// Who still has to choose, the next one last.
    to_pick: Vec<usize>,
    pick: Option<Pick>,
}

/// What a picture needs of a player.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Seen {
    pub up: bool,
    pub body: [f32; 2],
    pub radius: f32,
    pub hips: [[f32; 2]; 2],
    pub feet: [[f32; 2]; 2],
    /// 0 to 1, of the most there can be.
    pub health: f32,
    pub gun: [f32; 2],
    pub gun_way: [f32; 2],
    /// How many are left, and how many there can be.
    pub bullets: u32,
    pub bullets_most: u32,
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
    /// The whole game, with cards: everybody chooses one, then it begins.
    pub fn with_cards(map: u32, seed: u32, players: usize) -> World {
        let mut world = World::new(map, seed, players);
        world.cards = true;
        world.deal();
        world
    }

    /// At most four players, on one of `MAPS`, and no cards.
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
                .map(|start| Player::new((*start).into(), Stats::START))
                .collect(),
            bullets: Vec::new(),
            fields: Vec::new(),
            stage: Stage::Playing,
            from: Vec::new(),
            points: [0; 4],
            rounds: [0; 4],
            cards: false,
            owned: alloc::vec![Vec::new(); players],
            to_pick: Vec::new(),
            pick: None,
        }
    }

    /// Everybody chooses a card now.
    pub fn deal(&mut self) {
        self.to_pick = (0..self.players.len()).rev().collect();
        self.stage = Stage::Picking;
        self.bullets.clear();
        self.fields.clear();
    }

    fn give(&mut self, player: usize, card: u8) {
        self.owned[player].push(card);
        self.players[player].stats.take(&CARDS[usize::from(card)]);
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
        let playing = self.stage == Stage::Playing;
        if playing {
            for i in 0..self.players.len() {
                self.player_frame(i, time);
            }
            self.hurts(time);
        }
        let (map, players, fields) = (self.map, &mut self.players, &mut self.fields);
        self.bullets
            .retain_mut(|bullet| bullet.frame_step(time, map, players, playing, fields));
        if playing {
            self.fields
                .retain_mut(|field| field.frame_step(map, &mut self.players));
        }
        self.each_player(speed, |player, around| player.late_step(around));
        self.keep_score();
        self.tick += 1;
    }

    /// One player's Update, and what the cards make of it.
    fn player_frame(&mut self, i: usize, time: f32) {
        if self.players[i].ashes > 0.0 {
            self.players[i].ashes -= FRAME;
            if self.players[i].ashes <= 0.0 {
                let player = &mut self.players[i];
                player.rise();
                player.block.free(&player.stats);
                self.block_begins(i);
            }
            return;
        }
        if !self.players[i].up() {
            return;
        }
        self.players[i].chasing = self.chases(i);
        let player = &mut self.players[i];
        let (fires, blocks) = player.frame_step(time);
        let waited = player.block.held_up.map(|wait| wait - FRAME);
        player.block.held_up = waited.filter(|wait| *wait > 0.0);
        if fires {
            if player.gun.just_pressed() && player.stats.has(Does::Pact) && !player.block.on() {
                let dealt = player.take(PACT_COSTS, Some(i), false);
                player.dealt(dealt, true);
            }
            let (rng, bullets) = (&mut self.rng, &mut self.bullets);
            player
                .gun
                .volley(i, player.pos, &player.stats, rng, bullets);
        }
        let empty = fires && player.gun.bullets <= 0 && player.stats.has(Does::ShieldsUp);
        if empty {
            player.block.free(&player.stats);
        }
        if blocks || empty {
            self.block_begins(i);
        }
        if waited.is_some_and(|wait| wait <= 0.0) {
            self.players[i].block.since = 0.0;
            self.block_goes_on(i);
        }
    }

    /// Chase: pressing towards the nearest other one, who can be seen.
    fn chases(&self, i: usize) -> bool {
        let player = &self.players[i];
        let way = player.keys.direction;
        if !player.stats.has(Does::Chase) || way == V2::ZERO {
            return false;
        }
        let others = self.players.iter().enumerate();
        let seen = others
            .filter(|(j, p)| *j != i && p.up() && sees(self.map, player.pos, p.pos))
            .map(|(_, p)| p.pos - player.pos);
        seen.min_by(|a, b| a.length().total_cmp(&b.length()))
            .is_some_and(|to| to.unit().dot(way) >= CHASE_ANGLE)
    }

    /// BlockTrigger, the first part: what comes before everything else.
    fn block_begins(&mut self, i: usize) {
        self.teleport(i);
        let player = &mut self.players[i];
        if player.stats.has(Does::Implode) {
            player.block.held_up = Some(IMPLODE_DELAYS);
            let size = player.stats.level(Does::Implode, 0.8);
            self.fields
                .push(Field::new(Does::Implode, i, player.pos, size, None));
        } else {
            self.block_goes_on(i);
        }
    }

    fn block_goes_on(&mut self, i: usize) {
        let player = &mut self.players[i];
        if player.stats.has(Does::TacticalReload) {
            player.gun.refill(&player.stats);
        }
        for (what, each) in [
            (Does::FrostSlam, 0.7),
            (Does::Silence, 0.7),
            (Does::Overpower, 0.7),
            (Does::StaticField, 0.6),
            (Does::Supernova, 0.7),
        ] {
            if player.stats.has(what) {
                let size = player.stats.level(what, each);
                self.fields
                    .push(Field::new(what, i, player.pos, size, None));
            }
        }
    }

    /// Teleport.DelayMove: forward along the aim, to the furthest place of ten where there is room.
    fn teleport(&mut self, i: usize) {
        let level = self.players[i].stats.count(Does::Teleport);
        if level == 0 {
            return;
        }
        let (from, aim) = (self.players[i].pos, self.players[i].aim);
        let step = aim * (TELEPORT * f32::from(level) / 10.0);
        let free = |place: V2| {
            let near = |p: V2, room: f32| (p - place).length() <= room;
            let mut ground = self.map.ground.iter();
            let mut players = self.players.iter();
            !ground.any(|b| near(shapes::nearest_of_box(b, place), TELEPORT_ROOM))
                && !players.any(|p| p.up() && near(p.pos, TELEPORT_ROOM + p.radius()))
        };
        let places = (1..=10).rev().map(|n| from + step * n as f32);
        let to = places
            .into_iter()
            .find(|place| free(*place))
            .unwrap_or(from);
        let player = &mut self.players[i];
        player.pos = to;
        player.was = to;
        player.seen_at = to;
        player.through_walls = 2;
        player.vel = V2::ZERO;
        player.since_ground = 0.0;
    }

    /// What hurts bit by bit, and what whoever did it gets of it.
    fn hurts(&mut self, time: f32) {
        for i in 0..self.players.len() {
            if !self.players[i].up() {
                continue;
            }
            let mut stolen = [0.0; 4];
            self.players[i].hurt_step(time, |damage, by| stolen[by] += damage);
            for (by, damage) in stolen.into_iter().enumerate() {
                if damage > 0.0 {
                    self.players[by].dealt(damage, by == i);
                }
            }
        }
    }

    /// GM_ArmsRace: a point to the last one up, two points a round, five rounds a game; a new map after every point.
    fn keep_score(&mut self) {
        match self.stage {
            Stage::Picking => self.choose(),
            Stage::Playing => {
                for player in &mut self.players {
                    if player.up() && player.health < 0.0 {
                        // HealthHandler.RPCA_Die_Phoenix, or the end.
                        if player.lives_left > 0 {
                            player.lives_left -= 1;
                            player.ashes = ASHES;
                        } else {
                            player.fallen = true;
                        }
                    }
                }
                let alone = self.players.len() == 1;
                let mut up = (0..self.players.len()).filter(|i| !self.players[*i].fallen);
                let (first, second) = (up.next(), up.next());
                if second.is_some() || (alone && first.is_some()) {
                    return;
                }
                if let Some(winner) = first {
                    self.points[winner] += 1;
                    if self.points[winner] >= POINTS_FOR_A_ROUND {
                        self.points = [0; 4];
                        self.rounds[winner] += 1;
                        if self.cards {
                            // Who lost the round chooses.
                            let losers = (0..self.players.len()).rev();
                            self.to_pick = losers.filter(|i| *i != winner).collect();
                        }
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
                    self.owned.iter_mut().for_each(Vec::clear);
                    for player in &mut self.players {
                        player.stats = Stats::START;
                    }
                    if self.cards {
                        self.deal();
                    }
                }
                if self.players.len() > 1 {
                    self.next_map();
                }
                self.bullets.clear();
                self.fields.clear();
                self.stage = Stage::Picking;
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

    /// One after the other they choose; then everybody goes to their places.
    fn choose(&mut self) {
        let Some(who) = self.to_pick.last().copied() else {
            self.from = self.players.iter().map(|p| p.pos).collect();
            for (player, start) in self.players.iter_mut().zip(self.map.starts) {
                player.start = start.into();
                player.stand_up();
            }
            self.stage = Stage::Gliding { since: 0.0 };
            return;
        };
        let (has, rng) = (&self.owned[who], &mut self.rng);
        let pick = self.pick.get_or_insert_with(|| Pick::deal(has, rng));
        if let Some(card) = pick.frame_step(&self.players[who].keys) {
            self.pick = None;
            self.to_pick.pop();
            self.give(who, card);
        }
    }

    /// Who chooses now, from which cards, which one is before them, and whether it is taken.
    pub fn picking(&self) -> Option<(usize, &[u8], usize, bool)> {
        let who = *self.to_pick.last()?;
        let pick = self.pick.as_ref()?;
        Some((who, &pick.hand, pick.chosen, pick.taken()))
    }

    /// The cards a player has: places in `CARDS`.
    pub fn owned(&self, player: usize) -> &[u8] {
        &self.owned[player]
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

    /// What lies or hangs there: which `Does`, where, and how far it reaches.
    pub fn seen_fields(&self) -> impl Iterator<Item = (Does, [f32; 2], f32)> + '_ {
        self.fields.iter().map(|field| {
            let (what, place, reach) = field.seen(&self.players);
            (what, place.into(), reach)
        })
    }

    pub fn seen_bullets(&self) -> impl Iterator<Item = SeenBullet> + '_ {
        self.bullets.iter().map(|b| SeenBullet {
            owner: b.owner as u32,
            pos: b.pos.into(),
            vel: b.vel.into(),
            radius: b.radius,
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
            health: p.health / p.most,
            gun: (p.gun.pos + back).into(),
            gun_way: p.aim.into(),
            bullets: p.gun.bullets.max(0) as u32,
            bullets_most: p.stats.bullets as u32,
            reloaded: 1.0 - p.gun.reload.unwrap_or(0.0) / p.stats.reload_time(),
            blocking: p.block.on(),
            block_back: 1.0 - p.block.wait / p.stats.block_time(),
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
                .enumerate()
                .map(|(i, p)| PlayerState {
                    pos: p.pos.into(),
                    vel: p.vel.into(),
                    grounded: p.grounded,
                    blocking: p.block.on(),
                    hp: p.health,
                    cards: self.owned[i]
                        .iter()
                        .map(|c| CARDS[usize::from(*c)].id.into())
                        .collect(),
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
            fields,
            stage,
            from,
            points,
            rounds,
            cards,
            owned,
            to_pick,
            pick,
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
        for field in fields {
            field.checksum(&mut sum);
        }
        let (stage, since) = match stage {
            Stage::Picking => (3, 0.0),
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
        sum.u32(u32::from(*cards));
        for has in owned {
            sum.u32(has.len() as u32);
            for card in has {
                sum.u32(u32::from(*card));
            }
        }
        for who in to_pick {
            sum.u32(*who as u32);
        }
        if let Some(pick) = pick {
            pick.checksum(&mut sum);
        }
        sum.finish()
    }
}

#[cfg(test)]
mod tests;
