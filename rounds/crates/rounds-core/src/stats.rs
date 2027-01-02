//! A player's numbers, and what a card does to them (ApplyCardStats, in the game's own order of sums).

use crate::checksum::Checksum;
use rounds_data::{
    cards::{Card, Does, DOES},
    numbers::*,
};

#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Stats {
    // The gun and its bullets.
    pub damage: f32,
    reload: f32,
    reload_add: f32,
    pub knockback: f32,
    pub between_shots: f32,
    pub speed: f32,
    pub time: f32,
    pub gravity: f32,
    pub bullets: i32,
    pub size: f32,
    pub at_once: i32,
    pub bursts: i32,
    pub burst_gap: f32,
    pub bounces: i32,
    pub bounce_speed: f32,
    pub bounce_damage: f32,
    pub drag: f32,
    pub drag_ends: f32,
    pub spread: f32,
    pub slows: f32,
    pub lives: f32,
    pub one_by_one: bool,
    /// How many cards there are of each `Does`.
    has: [u8; DOES],
    // The body.
    pub health: f32,
    pub scale: f32,
    pub mass: f32,
    pub hurt_over: f32,
    pub life_steal: f32,
    pub rests_full: bool,
    // The block.
    block_wait: f32,
    block_wait_add: f32,
    pub more_blocks: i32,
    pub respawns: i32,
}

impl Stats {
    pub const START: Stats = Stats {
        damage: 1.0,
        reload: 1.0,
        reload_add: 0.0,
        knockback: 1.0,
        between_shots: BETWEEN_SHOTS,
        speed: 1.0,
        time: 1.0,
        gravity: 1.0,
        bullets: BULLETS,
        size: 0.0,
        at_once: 1,
        bursts: 0,
        burst_gap: 0.0,
        bounces: 0,
        bounce_speed: 1.0,
        bounce_damage: 1.0,
        drag: 0.0,
        drag_ends: 1.0,
        spread: 0.0,
        slows: 0.0,
        lives: BULLET_LIVES,
        one_by_one: false,
        has: [0; DOES],
        health: HEALTH,
        scale: SCALE,
        mass: MASS,
        hurt_over: 0.0,
        life_steal: 0.0,
        rests_full: true,
        block_wait: 1.0,
        block_wait_add: 0.0,
        more_blocks: 0,
        respawns: 0,
    };

    pub fn take(&mut self, card: &Card) {
        let c = &card.change;
        if c.gun {
            // GunAmmo
            self.bullets = (self.bullets + c.bullets).clamp(1, BULLETS_MOST);
            self.reload *= c.reload;
            self.reload_add += c.reload_add;
            // ApplyCardStats.CopyGunStats. A second card with many bullets at once weakens each of them less.
            let part = if c.at_once != 0 && self.at_once != 1 {
                c.at_once as f32 / (c.at_once as f32 + self.at_once as f32)
            } else {
                1.0
            };
            self.damage = (self.damage * (1.0 - part * (1.0 - c.damage))).max(DAMAGE_LEAST);
            self.knockback *= 1.0 - part * (1.0 - c.knockback);
            self.size += c.size;
            self.speed *= c.speed;
            self.time *= c.time;
            self.gravity *= c.gravity;
            self.between_shots *= c.between_shots;
            self.bounce_speed *= c.bounce_speed;
            self.bounce_damage *= c.bounce_damage;
            self.spread += c.spread;
            self.drag += c.drag;
            self.drag_ends += 1.0;
            self.burst_gap += c.burst_gap;
            self.at_once += c.at_once;
            self.bounces += c.bounces;
            self.bursts += c.bursts;
            self.slows += c.slows;
            self.one_by_one |= c.one_by_one;
            if c.lives != 0.0 {
                self.lives = c.lives;
            }
        }
        self.health *= c.health;
        // CharacterStatModifiers.ConfigureMassAndSize: only from the first card on, which the start's numbers are not.
        (self.scale, self.mass) = Stats::body(self.health, 1.0);
        self.hurt_over += c.hurt_over;
        self.life_steal += c.life_steal;
        self.rests_full &= c.rests_full;
        self.block_wait *= c.block_wait;
        self.block_wait_add += c.block_wait_add;
        self.more_blocks += c.more_blocks;
        for does in card.does {
            if let Some(has) = self.has.get_mut(does.number()) {
                *has += 1;
            }
        }
        self.respawns += c.respawns;
    }

    /// How many cards do that.
    pub fn count(&self, does: Does) -> u8 {
        self.has.get(does.number()).copied().unwrap_or(0)
    }

    pub fn has(&self, does: Does) -> bool {
        self.count(does) > 0
    }

    /// How strong the cards that do that are together, when each after the first adds `each`.
    pub fn level(&self, does: Does, each: f32) -> f32 {
        1.0 + (f32::from(self.count(does)) - 1.0) * each
    }

    /// The scale and the mass of a body with so much health.
    pub fn body(health: f32, size: f32) -> (f32, f32) {
        let grown = health / 100.0 * 1.2;
        (
            SCALE * libm::powf(grown, 0.2) * size,
            MASS * libm::powf(grown, 0.8) * size,
        )
    }

    pub fn reload_time(&self) -> f32 {
        (RELOAD + self.reload_add) * self.reload
    }

    pub fn block_time(&self) -> f32 {
        (BLOCK_AGAIN + self.block_wait_add) * self.block_wait
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Stats {
            damage,
            reload,
            reload_add,
            knockback,
            between_shots,
            speed,
            time,
            gravity,
            bullets,
            size,
            at_once,
            bursts,
            burst_gap,
            bounces,
            bounce_speed,
            bounce_damage,
            drag,
            drag_ends,
            spread,
            slows,
            lives,
            one_by_one,
            has,
            health,
            scale,
            mass,
            hurt_over,
            life_steal,
            rests_full,
            block_wait,
            block_wait_add,
            more_blocks,
            respawns,
        } = self;
        for n in [
            damage,
            reload,
            reload_add,
            knockback,
            between_shots,
            speed,
            time,
            gravity,
            size,
            burst_gap,
            bounce_speed,
            bounce_damage,
            drag,
            drag_ends,
            spread,
            slows,
            lives,
            health,
            scale,
            mass,
            hurt_over,
            life_steal,
            block_wait,
            block_wait_add,
        ] {
            sum.f32(*n);
        }
        for n in [bullets, at_once, bursts, bounces, more_blocks, respawns] {
            sum.u32(*n as u32);
        }
        for count in has {
            sum.u32(u32::from(*count));
        }
        for yes in [one_by_one, rests_full] {
            sum.u32(u32::from(*yes));
        }
    }
}
