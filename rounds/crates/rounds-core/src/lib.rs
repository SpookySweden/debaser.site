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
mod land;
mod legs;
mod marks;
mod math;
mod pick;
mod player;
mod rng;
mod shapes;
mod solid;
mod stats;

use alloc::{collections::BTreeMap, vec::Vec};
use blast::{Field, On};
use checksum::Checksum;
use gun::Bullet;
pub use land::SeenThing;
use land::{Land, Mask, Thing};
pub use marks::{Mark, What};
use math::V2;
use pick::Pick;
use player::{Around, Player};
pub use rng::Pcg32;
use solid::Place;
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
    land: Land,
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
            land: Land::new(map, MAP_COMES),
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

    /// Somebody gets a card without choosing it.
    pub fn give(&mut self, player: usize, card: u8) {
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
        self.land.marks.0.clear();
        self.owed += FRAME_TICKS;
        while self.owed >= BODY_TICKS {
            self.owed -= BODY_TICKS;
            let (mut against, mut landed) = (Vec::new(), Vec::new());
            self.each_player(speed, |i, player, around| {
                let (stood, air) = (player.grounded, player.since_ground);
                player.body_step(around, |thing| against.push((i, thing)));
                if !stood && player.grounded && air > LANDS_AFTER {
                    landed.push((i, player.pos, air));
                }
            });
            for (i, at, air) in landed {
                let marks = &mut self.land.marks;
                marks.note(What::Land, i as i32, at, air, 0.0);
            }
            for (i, thing) in against {
                self.land
                    .walked_into(thing as usize, &mut self.players[i], speed);
            }
            let playing = self.stage == Stage::Playing;
            self.land.body_step(&mut self.players, playing);
        }
        for (player, input) in self.players.iter_mut().zip(inputs) {
            player.read(input);
        }
        let playing = self.stage == Stage::Playing;
        if self.stage != Stage::Picking {
            self.land.frame_step(time);
        }
        if playing {
            self.land.smash(&mut self.players);
            for i in 0..self.players.len() {
                self.player_frame(i, time);
            }
            self.hurts(time);
        }
        let (land, players, fields) = (&mut self.land, &mut self.players, &mut self.fields);
        self.bullets
            .retain_mut(|bullet| bullet.frame_step(time, land, players, playing, fields));
        if playing {
            self.empowered_land();
            self.fields
                .retain_mut(|field| field.frame_step(time, &mut self.land, &mut self.players));
        }
        self.each_player(speed, |_, player, around| player.late_step(around));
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
        let marks = &mut self.land.marks;
        if player.since_jump == 0.0 {
            marks.note(What::Jump, i as i32, player.pos, 0.0, 0.0);
        }
        if fires {
            let damage = BULLET_DAMAGE * player.stats.damage;
            let way = marks::angle(player.gun.way);
            marks.note(What::Shot, i as i32, player.gun.pos, way, damage);
        }
        let waited = player.block.held_up.map(|wait| wait - FRAME);
        player.block.held_up = waited.filter(|wait| *wait > 0.0);
        if fires {
            if player.gun.just_pressed() && player.stats.has(Does::Pact) && !player.block.on() {
                let dealt = player.take(PACT_COSTS, Some(i), false);
                player.dealt(dealt, true);
            }
            let (rng, bullets) = (&mut self.rng, &mut self.bullets);
            let stronger = core::mem::take(&mut player.empowered);
            player
                .gun
                .volley((i, player.pos), &player.stats, rng, bullets, None, stronger);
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
        self.auras(i, time);
    }

    /// The nearest other one who can be seen from a player, and how far.
    fn nearest_other(&self, i: usize) -> Option<(usize, f32)> {
        let from = self.players[i].pos;
        let others = self.players.iter().enumerate();
        let seen = others.filter(|(j, p)| *j != i && p.up() && self.land.sees(from, p.pos));
        seen.map(|(j, p)| (j, (p.pos - from).length()))
            .min_by(|a, b| a.1.total_cmp(&b.1))
    }

    /// The cards that do something all the while.
    fn auras(&mut self, i: usize, time: f32) {
        let stats = self.players[i].stats;
        let scale = self.players[i].scale;
        let nearest = self.nearest_other(i);
        let within = |range: f32| nearest.filter(|(_, far)| *far < range).map(|(j, _)| j);
        // PlayerInRangeTrigger: how long it has waited, and whether it goes off now.
        let goes = |wait: &mut f32, every: f32, near: bool| {
            *wait += time;
            let now = near && *wait >= every;
            if now {
                *wait = 0.0;
            }
            now
        };
        if stats.has(Does::Chilling) {
            let other = within(CHILL[0] * scale);
            if goes(&mut self.players[i].chill_wait, CHILL[1], other.is_some()) {
                let level = f32::from(stats.count(Does::Chilling));
                let most = CHILL[3] + (level - 1.0) * CHILL[4];
                if let Some(j) = other {
                    self.players[j].chilled(CHILL[2] * level, most);
                }
            }
        }
        if stats.has(Does::Lifestealer) {
            let other = within(LEECH[0] * scale);
            if goes(&mut self.players[i].leech_wait, LEECH[1], other.is_some()) {
                if let Some(j) = other {
                    if !self.players[j].block.on() {
                        let dealt = self.players[j].take(LEECH[2], Some(i), false);
                        self.players[i].dealt(dealt, false);
                    }
                }
                self.players[i].heal(LEECH[3]);
            }
        }
        if stats.has(Does::Radiance) {
            self.radiance(i);
        }
        if self.players[i].radar_shots > 0 {
            self.radar_shot(i);
        }
        if self.players[i].is_abyssal() {
            let player = &mut self.players[i];
            let (place, scale) = (player.pos, player.scale);
            player.abyss_block += time;
            let blocks = player.abyss_block > ABYSS[5];
            if blocks {
                player.abyss_block = 0.0;
                player.block.free(&player.stats);
                player.block.echoed = false;
            }
            blast::saw(
                place,
                scale,
                ABYSS[4],
                time,
                i,
                &self.land,
                &mut self.players,
            );
            if !self
                .fields
                .iter()
                .any(|f| f.what().0 == Does::Abyssal && f.what().1 == i)
            {
                let on = sticks_to(i, place);
                self.fields
                    .push(Field::new(Does::Abyssal, i, place, 1.0, on));
            }
            if blocks {
                self.block_begins(i);
            }
        }
        self.charge(i);
    }

    /// A_Radiance: waves while the gun reloads, quicker and quicker.
    fn radiance(&mut self, i: usize) {
        let player = &mut self.players[i];
        player.radiance_wait += FRAME;
        if player.gun.reload.is_none() {
            player.radiance_grown = 0.0;
            return;
        }
        let quicker = RADIANCE_QUICKER.at(player.radiance_grown);
        if player.radiance_wait >= RADIANCE_WAIT / quicker {
            player.radiance_wait = 0.0;
            player.radiance_grown += RADIANCE_MORE / quicker;
            let size = player.stats.level(Does::Radiance, 0.7);
            self.fields
                .push(Field::new(Does::Radiance, i, player.pos, size, None));
        }
    }

    /// RadarShot.ShootAttacks
    fn radar_shot(&mut self, i: usize) {
        let target = self.players[self.players[i].radar_at].pos;
        let player = &mut self.players[i];
        player.radar_wait -= FRAME;
        if player.radar_wait > 0.0 {
            return;
        }
        player.radar_wait = RADAR[1];
        player.radar_shots -= 1;
        let to = target - player.pos;
        let higher = to.length() * to.length() * RADAR[2] / player.stats.speed;
        let way = (to + V2::UP * higher).unit();
        let stronger = core::mem::take(&mut player.empowered);
        player.gun.volley(
            (i, player.pos),
            &player.stats,
            &mut self.rng,
            &mut self.bullets,
            Some(way),
            stronger,
        );
    }

    /// ShieldCharge: who is run into, and the block at the end.
    fn charge(&mut self, i: usize) {
        let more = f32::from(self.players[i].stats.count(Does::ShieldCharge)) - 1.0;
        if self.players[i].charge_blocks > 0.0 {
            self.players[i].charge_blocks = 0.0;
            self.players[i].block.since = 0.0;
            self.block_goes_on(i);
        }
        if self.players[i].charge_time <= 0.0 {
            return;
        }
        let (pos, radius, way) = {
            let p = &self.players[i];
            (p.pos, p.radius(), p.charge_way)
        };
        for j in 0..self.players.len() {
            let hit = self.players[i].charge_hit & (1 << j) != 0;
            let other = &mut self.players[j];
            let near = (other.pos - pos).length() <= radius + other.radius();
            if j == i || hit || !other.up() || !near {
                continue;
            }
            let mut dealt = 0.0;
            if !other.block.on() {
                let damage = CHARGE_DAMAGE[0] + more * CHARGE_DAMAGE[1];
                dealt = other.take(damage, Some(i), true);
                let push = CHARGE_PUSH[0] + more * CHARGE_PUSH[1];
                other.pushed(way * (push / other.mass));
            }
            let player = &mut self.players[i];
            player.charge_hit |= 1 << j;
            player.charge_way = V2::ZERO;
            player.pushed(way * (-CHARGE_PUSH[0] / player.mass));
            player.pushed(way * (-CHARGE_PUSH[0] / 100.0));
            player.block.since = 0.0;
            player.dealt(dealt, false);
        }
    }

    /// ProjectileHitEmpower: where such a bullet lands, all that a block of its shooter does happens there.
    fn empowered_land(&mut self) {
        let landed: Vec<(Does, usize, V2)> = self.fields.iter().map(Field::what).collect();
        self.fields.retain(|field| field.what().0 != Does::Empower);
        for (_, by, place) in landed.into_iter().filter(|l| l.0 == Does::Empower) {
            self.players[by].block.since = 0.0;
            self.block_does(by, place, None);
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
            .filter(|(j, p)| *j != i && p.up() && self.land.sees(player.pos, p.pos))
            .map(|(_, p)| p.pos - player.pos);
        seen.min_by(|a, b| a.length().total_cmp(&b.length()))
            .is_some_and(|to| to.unit().dot(way) >= CHASE_ANGLE)
    }

    /// BlockTrigger, the first part: what comes before everything else.
    fn block_begins(&mut self, i: usize) {
        let at = self.players[i].pos;
        let marks = &mut self.land.marks;
        marks.note(What::Block, i as i32, at, 0.0, 0.0);
        self.teleport(i);
        let player = &mut self.players[i];
        if player.stats.has(Does::ShieldCharge) {
            let more = f32::from(player.stats.count(Does::ShieldCharge)) - 1.0;
            player.charge_time = CHARGE_TIME[0] + more * CHARGE_TIME[1];
            player.charged = 0.0;
            player.charge_way = player.aim;
            player.charge_hit = 0;
        }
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
        let place = player.pos;
        if player.stats.has(Does::Empower) && !player.block.echoed {
            player.empowered = true;
        }
        self.block_does(i, place, sticks_to(i, place));
    }

    /// BlockTrigger.DoBlock: all that goes off at a place. `on`: what follows its owner does.
    fn block_does(&mut self, i: usize, place: V2, on: On) {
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
            (Does::Shockwave, 0.5),
            (Does::HealingField, 0.7),
            (Does::Saw, 0.4),
        ] {
            if player.stats.has(what) {
                let size = player.stats.level(what, each);
                let follows = matches!(what, Does::Overpower | Does::Saw);
                // (The saw's size is made larger by its level twice.)
                let size = if what == Does::Saw { size * size } else { size };
                let on = on.filter(|_| follows);
                self.fields.push(Field::new(what, i, place, size, on));
            }
        }
        for what in [Does::Emp, Does::BombsAway] {
            let level = player.stats.count(what);
            if level > 0 {
                Bullet::ring(what, i, place, level, &mut self.bullets);
            }
        }
        if player.stats.has(Does::BombsAway) {
            player.jump_by(BOMBS_JUMP);
        }
        let shots = i32::from(player.stats.count(Does::Radar));
        let near = self.nearest_other(i).filter(|(_, far)| *far < RADAR[0]);
        if let Some((j, _)) = near.filter(|_| shots > 0) {
            let player = &mut self.players[i];
            (player.radar_shots, player.radar_at, player.radar_wait) = (shots, j, RADAR[1]);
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
            let mut players = self.players.iter();
            let land = self.land.touching(place, TELEPORT_ROOM, Mask::ALL);
            land.is_empty() && !players.any(|p| p.up() && near(p.pos, TELEPORT_ROOM + p.radius()))
        };
        let places = (1..=10).rev().map(|n| from + step * n as f32);
        let to = places
            .into_iter()
            .find(|place| free(*place))
            .unwrap_or(from);
        let marks = &mut self.land.marks;
        marks.note(What::Teleport, i as i32, from, to.x, to.y);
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
                for (i, player) in self.players.iter_mut().enumerate() {
                    if player.up() && player.health < 0.0 {
                        let marks = &mut self.land.marks;
                        marks.note(What::Dies, i as i32, player.pos, 0.0, 0.0);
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
            self.land = Land::new(self.land.map, 0.0);
            for (player, start) in self.players.iter_mut().zip(self.land.map.starts) {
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
        self.land = Land::new(&MAPS[self.map_number as usize], 0.0);
    }

    /// Whoever has won the whole game.
    pub fn winner(&self) -> Option<usize> {
        self.rounds.iter().position(|n| *n >= ROUNDS_FOR_A_GAME)
    }

    pub fn map(&self) -> u32 {
        self.map_number
    }

    /// Everybody who is up, and only while a point is played.
    fn each_player(&mut self, speed: f32, mut step: impl FnMut(usize, &mut Player, &Around)) {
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
                land: &self.land,
                speed,
                others: &others,
            };
            step(i, &mut self.players[i], &around);
        }
    }

    /// What lies or hangs there: which `Does`, where, and how far it reaches.
    pub fn seen_fields(&self) -> impl Iterator<Item = (Does, [f32; 2], f32)> + '_ {
        self.fields.iter().map(|field| {
            let (what, place, reach) = field.seen(&self.players, &self.land);
            (what, place.into(), reach)
        })
    }

    /// What has happened in the last frame.
    pub fn marks(&self) -> &[Mark] {
        &self.land.marks.0
    }

    /// The boxes, balls, saws, platforms and smashers of the map, as they are now.
    pub fn seen_things(&self) -> impl Iterator<Item = SeenThing> + '_ {
        self.land.seen(self.owed as f32 / BODY_TICKS as f32)
    }

    /// The two ends of each rope.
    pub fn seen_ropes(&self) -> impl Iterator<Item = [f32; 5]> + '_ {
        self.land.seen_ropes(self.owed as f32 / BODY_TICKS as f32)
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
            land,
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
        land.checksum(&mut sum);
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

/// What a field that follows a player sticks to.
fn sticks_to(i: usize, place: V2) -> On {
    Some((Thing::Player(i as u32), Place::still(place)))
}

#[cfg(test)]
mod tests;
