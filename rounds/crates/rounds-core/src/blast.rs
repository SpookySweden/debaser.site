//! Explosion: everything a card does to whoever is near a place. One set of sums, and the game's numbers for each card.
//! And `Field`: a blast that comes later, or again and again, from a place or from somebody it sticks to.

use crate::{
    checksum::Checksum,
    land::{Land, Thing},
    marks::What,
    math::V2,
    player::Player,
    solid::Place,
};
use rounds_data::{cards::Does, numbers::*};

/// What something sticks to, and where that is now.
pub(crate) type On = Option<(Thing, Place)>;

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
    /// Who is hit flies, and is thrown back by walls, for so long.
    flying: f32,
    /// And is pulled to the middle for a while (Implosion).
    pulls: bool,
    /// How much more it pushes the things of a map (objectForceMultiplier).
    things: f32,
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
    flying: 0.0,
    pulls: false,
    things: 1.0,
};

/// A_Explosion, A_Explosion_Timed_Detonation
pub(crate) const EXPLOSION: Blast = Blast {
    range: 4.0,
    damage: 30.0,
    force: 9000.0,
    things: 3.0,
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
    pulls: true,
    ..NOTHING
};
/// E_Explode
const SHOCKWAVE: Blast = Blast {
    range: 6.5,
    damage: 1.0,
    force: 30000.0,
    slow: 0.5,
    fixed_slow: true,
    every_mass: true,
    even: true,
    flying: 0.7,
    ..NOTHING
};
/// E_SupernovaFirst on A_AbyssalCountdown
const ABYSS_PULLS: Blast = Blast {
    range: 7.0,
    force: -400.0,
    fixed_force: true,
    through_walls: true,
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

impl Blast {
    /// Explosion.Explode
    pub fn go(&self, place: V2, size: f32, by: usize, land: &mut Land, players: &mut [Player]) {
        let strong = |far: f32| {
            let strength = if self.even {
                1.0
            } else {
                (1.0 - far / (self.range * size)).clamp(0.0, 1.0)
            };
            let force = self.force * if self.fixed_force { 1.0 } else { size };
            (force * strength, self.damage * size * strength)
        };
        land.blast(place, self.range * size, self.things, strong);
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
            if !self.through_walls && !land.sees(place, player.pos) {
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
            if self.flying > 0.0 {
                player.flying = player.flying.max(self.flying * strength);
            }
            if self.pulls {
                player.pulled = Some((place, size, PULL[2]));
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
    /// What it sticks to, `place` then being its own place there.
    on: Option<Thing>,
    /// Real time since it is there, and when it does something next.
    age: f32,
    next: f32,
    /// The same in game time.
    lived: f32,
}

/// Saw.Update: one of the others within reach, whom it sees.
pub(crate) fn saw(
    place: V2,
    size: f32,
    damage: f32,
    time: f32,
    by: usize,
    land: &Land,
    players: &mut [Player],
) {
    let reach = SAW[0] * size;
    let near = |p: &Player| p.up() && (p.pos - place).length() < reach;
    let Some(i) = (0..players.len())
        .rev()
        .find(|i| *i != by && near(&players[*i]))
    else {
        return;
    };
    let player = &mut players[i];
    if !land.sees(place, player.pos) {
        return;
    }
    let to = player.pos - place;
    let blocked = player.block.on();
    let part = (1.0 - to.length() / SAW[0]).clamp(0.0, 1.0) / player.force_counts();
    let way = V2 {
        x: to.unit().x,
        y: to.unit().y * 0.5,
    };
    player.vel += way * (size * part * time * SAW[2] * LASTING / player.mass);
    if !blocked {
        player.pushed(way * (part * SAW_PUSH * time * SAW[2] / player.mass));
        let dealt = player.take(damage * time, Some(by), true);
        players[by].dealt(dealt, false);
    }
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
        Does::Shockwave => (0.0, 0.0, 0.0, SHOCKWAVE),
        Does::Abyssal => (FRAME + 0.1, FRAME + 0.1, FRAME + ABYSS[2], ABYSS_PULLS),
        Does::Saw => (f32::INFINITY, 1.0, FRAME + SAW[3], NOTHING),
        Does::Radiance | Does::HealingField => (f32::INFINITY, 1.0, 9.0, NOTHING),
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
    pub fn new(what: Does, by: usize, place: V2, size: f32, on: On) -> Field {
        Field {
            what,
            by,
            place: on.map_or(place, |(_, at)| at.own(place)),
            size: size * own_size(what),
            on: on.map(|(what, _)| what),
            age: 0.0,
            next: plan(what).0,
            lived: 0.0,
        }
    }

    fn at(&self, players: &[Player], land: &Land) -> V2 {
        match self.on {
            Some(Thing::Player(who)) => players[who as usize].pos + self.place,
            Some(Thing::Body(i)) => land.place_of(i).out(self.place),
            _ => self.place,
        }
    }

    /// One frame. False: it is done.
    /// `time`: the game's.
    pub fn frame_step(&mut self, time: f32, land: &mut Land, players: &mut [Player]) -> bool {
        if matches!(self.on, Some(Thing::Body(i)) if land.is_gone(i)) {
            return false;
        }
        self.lived += time;
        let (_, every, until, blast) = plan(self.what);
        let place = self.at(players, land);
        match self.what {
            Does::Saw => {
                let size = self.size * players[self.by].scale;
                saw(place, size, SAW[1], time, self.by, land, players);
            }
            Does::Radiance => return self.shines(place, land, players),
            Does::HealingField if self.lived >= HEALING[0] => {
                for player in players.iter_mut().filter(|p| p.up()) {
                    let gap = (player.pos - place).length() - player.radius();
                    if gap <= HEALING[1] * self.size {
                        player.heal(HEALING[2]);
                    }
                }
                return false;
            }
            _ => {}
        }
        if until > 0.0 && self.age >= until {
            if self.what == Does::Supernova {
                let (what, reach) = (self.what.number() as i32, NOVA_THROWS.range * self.size);
                land.marks
                    .note(What::Blast, what, place, reach, self.by as f32);
                NOVA_STUNS.go(place, self.size, self.by, land, players);
                NOVA_THROWS.go(place, self.size, self.by, land, players);
            }
            return false;
        }
        if self.age >= self.next {
            // What follows a player is as large as they are, too.
            let follows = matches!(self.what, Does::Overpower | Does::Abyssal) && self.on.is_some();
            let size = if follows {
                self.size * players[self.by].scale
            } else {
                self.size
            };
            blast.go(place, size, self.by, land, players);
            if every == 0.0 {
                let (what, reach) = (self.what.number() as i32, blast.range * size);
                land.marks
                    .note(What::Blast, what, place, reach, self.by as f32);
            }
            if every == 0.0 {
                return false;
            }
            self.next = self.age + every;
        }
        self.age += FRAME;
        true
    }

    /// LineRangeEffect: a ring that grows, and hits the nearest other one it passes, once.
    fn shines(&mut self, place: V2, land: &Land, players: &mut [Player]) -> bool {
        let ring = RADIANCE[0] * RADIANCE_RING.at(self.lived);
        let near = |p: &Player| (p.pos - place).length();
        let others = (0..players.len()).filter(|i| *i != self.by && players[*i].up());
        let seen = others.filter(|i| land.sees(place, players[*i].pos));
        let first = seen.min_by(|a, b| near(&players[*a]).total_cmp(&near(&players[*b])));
        if let Some(i) = first {
            let player = &mut players[i];
            if ((player.pos - place).length() - ring).abs() < RADIANCE[1] {
                if !player.block.on() {
                    let way = (player.pos - place).unit();
                    player.pushed(way * (RADIANCE[4] * self.size / player.mass));
                    let dealt = player.take(RADIANCE[3] * self.size, Some(self.by), true);
                    players[self.by].dealt(dealt, false);
                }
                return false;
            }
        }
        self.lived < RADIANCE[2]
    }

    /// What it is, and from whom.
    pub fn what(&self) -> (Does, usize, V2) {
        (self.what, self.by, self.place)
    }

    /// For the picture: what it is, where, and how far it reaches.
    pub fn seen(&self, players: &[Player], land: &Land) -> (Does, V2, f32) {
        let reach = match self.what {
            Does::TimedBomb => BOMB_SEEN,
            Does::Saw => SAW[0] * self.size * players[self.by].scale,
            Does::Radiance => RADIANCE[0] * RADIANCE_RING.at(self.lived),
            Does::HealingField => HEALING[1] * self.size,
            _ => plan(self.what).3.range * self.size,
        };
        (self.what, self.at(players, land), reach)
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
            lived,
        } = self;
        sum.u32(what.number() as u32);
        sum.u32(*by as u32);
        sum.vec2(&(*place).into());
        sum.u32(match on {
            None | Some(Thing::Ground) => 0,
            Some(Thing::Player(i)) => i + 1,
            Some(Thing::Body(i)) => i + 10,
        });
        for n in [size, age, next, lived] {
            sum.f32(*n);
        }
    }
}
