//! Explosion: everything a card does to whoever is near a place. One set of sums, and the game's numbers for each card.
//! And `Field`: a blast that comes later, or again and again, from a place or from somebody it sticks to.

use crate::{checksum::Checksum, math::V2, player::Player, shapes};
use rounds_data::{cards::Does, maps::Map, numbers::*};

/// Explosion's own fields.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Blast {
    range: f32,
    damage: f32,
    /// Away from the place; below 0 towards it.
    force: f32,
    slow: f32,
    /// A slow that is gone soon.
    fast: bool,
    silence: f32,
    stun: f32,
    /// The mass of who is hit doesn't count (forceIgnoreMass).
    every_mass: bool,
    /// As strong at the rim as in the middle (staticRangeMultiplier).
    even: bool,
    /// Whoever made it isn't hit (ignoreTeam).
    spares_own: bool,
    /// Walls are no shelter (ignoreWalls).
    through_walls: bool,
    /// What doesn't grow with the size of it.
    fixed_slow: bool,
    fixed_force: bool,
    /// Of the most health its maker can have, in hundredths (Explosion_Overpower).
    part_of_health: f32,
}

const NOTHING: Blast = Blast {
    range: 0.0,
    damage: 0.0,
    force: 0.0,
    slow: 0.0,
    fast: false,
    silence: 0.0,
    stun: 0.0,
    every_mass: false,
    even: false,
    spares_own: true,
    through_walls: false,
    fixed_slow: false,
    fixed_force: false,
    part_of_health: 0.0,
};

/// A_Explosion, A_Explosion_Timed_Detonation
pub(crate) const EXPLOSION: Blast = Blast {
    range: 4.0,
    damage: 30.0,
    force: 9000.0,
    spares_own: false,
    ..NOTHING
};
/// A_DemonicExplosion
pub(crate) const PACT: Blast = Blast {
    range: 4.0,
    damage: 2.0,
    force: 2000.0,
    even: true,
    ..NOTHING
};
/// E_FrostSlam
const FROST: Blast = Blast {
    range: 5.0,
    damage: 1.0,
    force: 5000.0,
    slow: 2.2,
    ..NOTHING
};
/// E_Silence
const SILENCE: Blast = Blast {
    range: 5.0,
    damage: 10.0,
    force: 5000.0,
    slow: 0.6,
    silence: 3.2,
    ..NOTHING
};
/// E_Implode
const IMPLODE: Blast = Blast {
    range: 9.0,
    force: -5000.0,
    slow: 0.5,
    fixed_slow: true,
    every_mass: true,
    even: true,
    ..NOTHING
};
/// E_Overpower
const OVERPOWER: Blast = Blast {
    range: 4.0,
    force: 5000.0,
    every_mass: true,
    even: true,
    part_of_health: 15.0,
    ..NOTHING
};
/// E_Static_Field
const STATIC: Blast = Blast {
    range: 3.0,
    damage: 1.0,
    slow: 0.85,
    fast: true,
    fixed_slow: true,
    even: true,
    through_walls: true,
    ..NOTHING
};
/// E_ToxicCloud
const TOXIC: Blast = Blast {
    range: 2.4,
    damage: 8.0,
    slow: 0.7,
    fast: true,
    fixed_slow: true,
    even: true,
    through_walls: true,
    spares_own: false,
    ..NOTHING
};
/// E_SupernovaFirst pulls, and the two of E_SupernovaSecond stun and throw.
const NOVA_PULLS: Blast = Blast {
    range: 7.0,
    force: -300.0,
    fixed_force: true,
    ..NOTHING
};
const NOVA_STUNS: Blast = Blast {
    range: 3.5,
    stun: 1.5,
    through_walls: true,
    ..NOTHING
};
const NOVA_THROWS: Blast = Blast {
    range: 12.0,
    damage: 30.0,
    force: 20000.0,
    slow: 0.5,
    fast: true,
    ..NOTHING
};

/// Whether nothing of the ground is between the two (PlayerManager.CanSeePlayer).
pub(crate) fn sees(map: &Map, from: V2, to: V2) -> bool {
    let (way, far) = ((to - from).unit(), (to - from).length());
    let mut ground = map.ground.iter();
    !ground.any(|b| shapes::ray_box(b, from, way, far).is_some())
}

impl Blast {
    /// Explosion.Explode
    pub fn go(&self, place: V2, size: f32, by: usize, map: &Map, players: &mut [Player]) {
        let most = players[by].most;
        for i in 0..players.len() {
            let player = &mut players[i];
            if !player.up() || (self.spares_own && i == by) {
                continue;
            }
            let (radius, range) = (player.radius(), self.range * size);
            if (player.pos - place).length() > range + radius {
                continue;
            }
            // (Unity's bounds of a circle are a square around it.)
            let near = V2 {
                x: place.x.clamp(player.pos.x - radius, player.pos.x + radius),
                y: place.y.clamp(player.pos.y - radius, player.pos.y + radius),
            };
            let strength = if self.even {
                1.0
            } else {
                (1.0 - (near - place).length() / range).clamp(0.0, 1.0)
            };
            if !self.through_walls && !sees(map, place, player.pos) {
                continue;
            }
            // A block keeps all of it off.
            if player.block.on() {
                continue;
            }
            let way = (near - place).unit();
            if self.slow != 0.0 {
                let size = if self.fixed_slow { 1.0 } else { size };
                player.slowed(self.slow * strength * size, self.fast);
            }
            player.silence = player.silence.max(self.silence * strength * size);
            let damage = self.damage * strength + most * self.part_of_health / 100.0;
            let force = self.force * strength * if self.fixed_force { 1.0 } else { size };
            let mut dealt = 0.0;
            if damage > 0.0 {
                dealt = player.take(damage * size, Some(by), true);
            }
            if force != 0.0 {
                let (mass, counts) = if self.every_mass {
                    (LIFT_COUNTS, player.mass)
                } else {
                    (player.mass, LIFT_COUNTS)
                };
                player.pushed_as(way * (force / mass), counts);
            }
            if self.stun > 0.0 {
                player.stunned(self.stun * (1.0 + size) * 0.5);
            }
            if dealt > 0.0 {
                players[by].dealt(dealt, i == by);
            }
        }
    }
}

/// What still has something to do.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Field {
    what: Does,
    by: usize,
    place: V2,
    size: f32,
    /// Who it sticks to, `place` then being from the middle of them.
    on: Option<usize>,
    /// Real time since it is there, and when it does something next.
    age: f32,
    next: f32,
}

/// What a field does: its first time, how often (0: once), until when, and what.
fn plan(what: Does) -> (f32, f32, f32, Blast) {
    // (The game's DelayEvent waits a frame, and then the time.)
    match what {
        Does::TimedBomb => (FRAME + 0.35, 0.0, 0.0, EXPLOSION),
        Does::ToxicCloud => (FRAME + 0.1 + 0.15, FRAME + 0.15, FRAME + 0.1 + 5.4, TOXIC),
        Does::StaticField => (0.0, FRAME + 0.05, FRAME + 4.5, STATIC),
        Does::Implode => (FRAME + 0.1, 0.0, 0.0, IMPLODE),
        Does::Overpower => (FRAME + 0.5, 0.0, 0.0, OVERPOWER),
        Does::Supernova => (FRAME + 0.1, FRAME + 0.1, FRAME + 2.1, NOVA_PULLS),
        Does::FrostSlam => (0.0, 0.0, 0.0, FROST),
        Does::Silence => (0.0, 0.0, 0.0, SILENCE),
        Does::Explodes => (0.0, 0.0, 0.0, EXPLOSION),
        _ => (0.0, 0.0, 0.0, PACT),
    }
}

/// How large the thing itself is made (the scale of E_ToxicCloud and E_Static_Field).
fn own_size(what: Does) -> f32 {
    match what {
        Does::ToxicCloud => 0.7,
        Does::StaticField => 1.2,
        _ => 1.0,
    }
}

impl Field {
    pub fn new(what: Does, by: usize, place: V2, size: f32, on: Option<(usize, V2)>) -> Field {
        Field {
            what,
            by,
            place: on.map_or(place, |(_, middle)| place - middle),
            size: size * own_size(what),
            on: on.map(|(who, _)| who),
            age: 0.0,
            next: plan(what).0,
        }
    }

    fn at(&self, players: &[Player]) -> V2 {
        match self.on {
            Some(who) => players[who].pos + self.place,
            None => self.place,
        }
    }

    /// One frame. False: it is done.
    pub fn frame_step(&mut self, map: &Map, players: &mut [Player]) -> bool {
        let (_, every, until, blast) = plan(self.what);
        let place = self.at(players);
        if until > 0.0 && self.age >= until {
            if self.what == Does::Supernova {
                NOVA_STUNS.go(place, self.size, self.by, map, players);
                NOVA_THROWS.go(place, self.size, self.by, map, players);
            }
            return false;
        }
        if self.age >= self.next {
            blast.go(place, self.size, self.by, map, players);
            if every == 0.0 {
                return false;
            }
            self.next = self.age + every;
        }
        self.age += FRAME;
        true
    }

    /// For the picture: what it is, where, and how far it reaches.
    pub fn seen(&self, players: &[Player]) -> (Does, V2, f32) {
        let reach = match self.what {
            Does::TimedBomb => BOMB_SEEN,
            _ => plan(self.what).3.range * self.size,
        };
        (self.what, self.at(players), reach)
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Field {
            what,
            by,
            place,
            size,
            on,
            age,
            next,
        } = self;
        sum.u32(what.number() as u32);
        sum.u32(*by as u32);
        sum.vec2(&(*place).into());
        sum.u32(on.map_or(0, |on| on as u32 + 1));
        for n in [size, age, next] {
            sum.f32(*n);
        }
    }
}
