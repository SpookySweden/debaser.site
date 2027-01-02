//! What a build makes of the game: each card alone, every two together, stacks of two to five. One player has them and
//! fires all the time, the other runs and jumps without any. Counted: blasts, hits, how much flies about, and how long the
//! longest step of the game takes.

use rounds_core::{Pcg32, What, World};
use rounds_data::{cards::CARDS, Input};
use std::{thread, time::Instant};

/// 20 seconds of 180 frames.
const FRAMES: u32 = 3600;
/// On this one they stand far apart with walls between.
const MAP: u32 = 0;
/// About as long as what a blast throws stays in the air, frames.
const IN_THE_AIR: usize = 160;

#[derive(Clone, Default)]
struct Found {
    blasts: u32,
    reach_all: f32,
    reach_most: f32,
    hits: u32,
    damage_all: f32,
    damage_most: f32,
    bullets_most: usize,
    fields_most: usize,
    speed_most: f32,
    pieces_most: u32,
    micros_all: f64,
    micros_most: f64,
}

/// How many pieces the page lets fly for it (public/rounds/effects.js).
fn pieces(what: What, a: f32, b: f32) -> u32 {
    match what {
        What::Blast if a > 16.0 => 200,
        What::Blast if a > 8.0 => 155,
        What::Blast => 50,
        What::Hit | What::Ends => match b {
            b if b >= 700.0 => 205,
            b if b >= 244.0 => 90,
            b if b >= 144.0 => 65,
            b if b >= 85.0 => 20,
            b if b >= 50.0 => 5,
            _ => 3,
        },
        What::Dies => 64,
        _ => 5,
    }
}

fn one(build: &[u8], seed: u32, found: &mut Found) {
    let mut world = World::new(MAP, seed, 2);
    for card in build {
        world.give(0, *card);
    }
    let mut dice = Pcg32::new(u64::from(seed), 5);
    let mut press = [Input::default(); 2];
    let mut flying = vec![0_u32; IN_THE_AIR];
    for tick in 0..FRAMES {
        let (me, other) = (world.seen(0), world.seen(1));
        let (dx, dy) = (other.body[0] - me.body[0], other.body[1] - me.body[1]);
        if tick.is_multiple_of(45) {
            for (i, input) in press.iter_mut().enumerate() {
                let roll = dice.next_u32();
                input.move_x = (roll % 3) as f32 - 1.0;
                input.jump = (roll / 3).is_multiple_of(3);
                input.block = i == 0 && tick.is_multiple_of(180);
            }
        } else {
            press[0].block = false;
        }
        // (A little up, for what a bullet falls on its way.)
        press[0].aim = (dy + dx.abs() * 0.19).atan2(dx);
        press[0].shoot = tick % 30 < 20;
        let began = Instant::now();
        world.advance(&press);
        let micros = began.elapsed().as_secs_f64() * 1e6;
        found.micros_all += micros;
        found.micros_most = found.micros_most.max(micros);
        let now = tick as usize % IN_THE_AIR;
        flying[now] = 0;
        for mark in world.marks() {
            flying[now] += pieces(mark.what, mark.a, mark.b);
            match mark.what {
                What::Blast => {
                    found.blasts += 1;
                    found.reach_all += mark.a;
                    found.reach_most = found.reach_most.max(mark.a);
                }
                What::Hit | What::Ends => {
                    found.hits += 1;
                    found.damage_all += mark.b;
                    found.damage_most = found.damage_most.max(mark.b);
                }
                _ => {}
            }
        }
        found.pieces_most = found.pieces_most.max(flying.iter().sum());
        found.bullets_most = found.bullets_most.max(world.seen_bullets().count());
        found.fields_most = found.fields_most.max(world.seen_fields().count());
        let vel = world.frame(&press).players[1].vel;
        found.speed_most = found.speed_most.max(vel[0].hypot(vel[1]));
    }
}

/// The bare gun, every card, stacks of two to five, and every two that differ.
fn builds() -> Vec<Vec<u8>> {
    let all = 0..CARDS.len() as u8;
    let mut builds = vec![Vec::new()];
    for many in 1..=5 {
        builds.extend(all.clone().map(|card| vec![card; many]));
    }
    for one in all.clone() {
        builds.extend((one + 1..all.end).map(|other| vec![one, other]));
    }
    builds
}

/// The builds of one part out of `parts`, a line of JSON each.
pub fn run(seeds: u32, part: usize, parts: usize) {
    let mine: Vec<_> = builds().into_iter().skip(part).step_by(parts).collect();
    let workers = thread::available_parallelism().map_or(1, |n| n.get());
    thread::scope(|scope| {
        let found: Vec<_> = (0..workers)
            .map(|worker| {
                let mine = &mine;
                scope.spawn(move || {
                    let builds = mine.iter().skip(worker).step_by(workers);
                    builds.map(|build| line(build, seeds)).collect::<Vec<_>>()
                })
            })
            .collect();
        for lines in found {
            lines.join().unwrap().iter().for_each(|l| println!("{l}"));
        }
    });
}

fn line(build: &[u8], seeds: u32) -> String {
    let mut found = Found::default();
    (1..=seeds).for_each(|seed| one(build, seed, &mut found));
    let seconds = f64::from(seeds * FRAMES) / 180.0;
    let each = |sum: f32, many: u32| f64::from(sum) / f64::from(many.max(1));
    let ids: Vec<_> = build.iter().map(|c| CARDS[usize::from(*c)].id).collect();
    format!(
        "{{\"cards\":{ids:?},\"blasts\":{:.3},\"reach\":{:.2},\"reach_most\":{:.2},\"hits\":{:.3},\"damage\":{:.1},\"damage_most\":{:.1},\"bullets_most\":{},\"fields_most\":{},\"speed_most\":{:.1},\"pieces_most\":{},\"micros\":{:.2},\"micros_most\":{:.0}}}",
        f64::from(found.blasts) / seconds,
        each(found.reach_all, found.blasts),
        found.reach_most,
        f64::from(found.hits) / seconds,
        each(found.damage_all, found.hits),
        found.damage_most,
        found.bullets_most,
        found.fields_most,
        found.speed_most,
        found.pieces_most,
        found.micros_all / f64::from(seeds * FRAMES),
        found.micros_most,
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn more_of_the_same_card_makes_a_larger_blast() {
        let explosive = CARDS.iter().position(|c| c.id == "Explosive bullet");
        let card = explosive.unwrap() as u8;
        let [one_card, three] = [1, 3].map(|many| {
            let mut found = Found::default();
            one(&vec![card; many], 1, &mut found);
            found
        });
        assert!(one_card.blasts > 5, "{} blasts", one_card.blasts);
        assert!(three.reach_most > one_card.reach_most * 1.5);
    }
}
