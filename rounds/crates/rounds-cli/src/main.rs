//! The bench without a browser.
//!
//!   rounds-cli make <trace>                      writes a made-up trace
//!   rounds-cli diff <trace> [--epsilon <n>]      plays its inputs again and names the first frame and field that differ
//!   rounds-cli checksum <trace>                  plays its inputs again and prints the checksum after every tick
//!   rounds-cli maps <trace>                      plays its last inputs on every map, and prints the checksum of each
//!   rounds-cli blasts <seeds> <part> <parts>     what each card, every two and stacks of them make of a fight, a line each
//!
//! Ends with 0 (the same), 1 (a difference) or 2 (it could not judge).

mod bench;
mod compare;

use rounds_core::{Pcg32, World};
use rounds_data::{numbers, Frame, Input, Trace, TRACE_SCHEMA};
use std::{fs, process::ExitCode};

const PLAYERS: usize = 4;
/// Two and two start side by side on it, so that they meet.
const MAP: u32 = 9;
/// Half a minute: the cards are chosen first.
const TICKS: u32 = 5400;
/// On every map, 3 1/3 seconds: what moves there has begun to, and been shot at.
const ON_EACH_MAP: usize = 600;

/// Plays the inputs through the core: each frame, and the checksum after it.
fn play<'a>(map: u32, seed: u32, inputs: impl Iterator<Item = &'a [Input]>) -> Vec<(Frame, u64)> {
    let mut world: Option<World> = None;
    inputs
        .map(|inputs| {
            let world = world.get_or_insert_with(|| World::with_cards(map, seed, inputs.len()));
            world.advance(inputs);
            (world.frame(inputs), world.checksum())
        })
        .collect()
}

fn trace(source: &str, map: u32, seed: u32, played: Vec<(Frame, u64)>) -> Trace {
    Trace {
        schema: TRACE_SCHEMA,
        source: source.into(),
        frame_time: numbers::FRAME,
        map,
        cards: true,
        seed,
        frames: played.into_iter().map(|(frame, _)| frame).collect(),
    }
}

fn replay(reference: &Trace) -> Vec<(Frame, u64)> {
    play(
        reference.map,
        reference.seed,
        reference.frames.iter().map(|f| f.inputs.as_slice()),
    )
}

/// Players pressing things at random, each choice held for a while.
fn made_up() -> Trace {
    let seed = 7;
    let mut dice = Pcg32::new(99, 2);
    let mut held = [Input::default(); PLAYERS];
    let mut script = Vec::new();
    for tick in 0..TICKS {
        for (i, input) in held.iter_mut().enumerate() {
            if tick % 40 == i as u32 * 10 {
                let mut one_in = |n: u32| dice.next_u32().is_multiple_of(n);
                let (jump, shoot, block) = (one_in(3), !one_in(4), one_in(3));
                // (Aim in sixteenths: numbers every language reads alike.)
                let move_x = (dice.next_u32() % 3) as f32 - 1.0;
                let move_y = -((dice.next_u32() % 4 / 3) as f32);
                let aim = (dice.next_u32() % 101) as f32 / 16.0;
                *input = Input {
                    move_x,
                    move_y,
                    aim,
                    jump,
                    shoot,
                    block,
                };
            }
        }
        script.push(held);
    }
    trace(
        "made up",
        MAP,
        seed,
        play(MAP, seed, script.iter().map(|inputs| inputs.as_slice())),
    )
}

/// A trace that can't be judged is refused: an empty one would pass by having nothing in it.
fn read(path: &str) -> Result<Trace, String> {
    let text = fs::read_to_string(path).map_err(|e| format!("{path}: {e}"))?;
    let trace: Trace = serde_json::from_str(&text).map_err(|e| format!("{path}: {e}"))?;
    if trace.schema != TRACE_SCHEMA {
        return Err(format!(
            "{path}: trace version {}, this reads {TRACE_SCHEMA}",
            trace.schema
        ));
    }
    if trace.map as usize >= rounds_data::maps::MAPS.len() {
        return Err(format!("{path}: there is no map {}", trace.map));
    }
    if !trace.cards {
        return Err(format!(
            "{path}: a trace without cards, which this does not play"
        ));
    }
    let players = trace.frames.first().map_or(0, |f| f.inputs.len());
    if players == 0 {
        return Err(format!("{path}: no frames, or nobody in them"));
    }
    match trace.frames.iter().find(|f| f.inputs.len() != players) {
        Some(f) => Err(format!(
            "{path}: frame {} has inputs for {} players, not {players}",
            f.tick,
            f.inputs.len()
        )),
        None => Ok(trace),
    }
}

fn run(args: &[&str]) -> Result<ExitCode, String> {
    match args {
        ["make", path] => {
            let text = serde_json::to_string(&made_up()).map_err(|e| e.to_string())?;
            fs::write(path, text).map_err(|e| format!("{path}: {e}"))?;
            Ok(ExitCode::SUCCESS)
        }
        ["checksum", path] => {
            for (frame, sum) in replay(&read(path)?) {
                println!("{} {sum:016x}", frame.tick);
            }
            Ok(ExitCode::SUCCESS)
        }
        ["maps", path] => {
            let trace = read(path)?;
            let last = &trace.frames[trace.frames.len().saturating_sub(ON_EACH_MAP)..];
            for map in 0..rounds_data::maps::MAPS.len() as u32 {
                let mut world = World::new(map, trace.seed, last[0].inputs.len());
                last.iter().for_each(|f| world.advance(&f.inputs));
                println!("{map} {:016x}", world.checksum());
            }
            Ok(ExitCode::SUCCESS)
        }
        ["diff", path, rest @ ..] => {
            let epsilon = match rest {
                [] => 0.0,
                ["--epsilon", n] => n
                    .parse::<f32>()
                    .ok()
                    .filter(|n| n.is_finite() && *n >= 0.0)
                    .ok_or(format!("{n}: not an epsilon"))?,
                _ => return Err(format!("don't know {rest:?}")),
            };
            let reference = read(path)?;
            let ours = trace(
                "replayed",
                reference.map,
                reference.seed,
                replay(&reference),
            );
            match compare::first_difference(&reference, &ours, epsilon) {
                None => {
                    println!("SAME: {} frames, epsilon {epsilon}", reference.frames.len());
                    Ok(ExitCode::SUCCESS)
                }
                Some(difference) => {
                    println!("DIFFERENT: {difference}");
                    Ok(ExitCode::from(1))
                }
            }
        }
        ["blasts", numbers @ ..] => {
            let numbers: Result<Vec<usize>, _> = numbers.iter().map(|n| n.parse()).collect();
            match numbers.as_deref() {
                Ok([seeds, part, parts]) if part < parts => {
                    bench::run(*seeds as u32, *part, *parts);
                    Ok(ExitCode::SUCCESS)
                }
                _ => Err("blasts <seeds> <part> <parts>, the first part is 0".into()),
            }
        }
        _ => Err(
            "make <trace> | diff <trace> [--epsilon <n>] | checksum <trace> | maps <trace> | blasts <seeds> <part> <parts>".into(),
        ),
    }
}

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    run(&args.iter().map(String::as_str).collect::<Vec<_>>()).unwrap_or_else(|why| {
        eprintln!("rounds-cli: NOT JUDGED: {why}");
        ExitCode::from(2)
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use compare::first_difference;
    use rounds_data::ProjectileState;

    /// Two runs being the same says little if nothing happens in them.
    #[test]
    fn the_made_up_trace_is_busy() {
        let trace = made_up();
        let some = |f: fn(&Frame) -> bool| trace.frames.iter().any(f);
        assert!(some(|f| f.players.iter().any(|p| !p.grounded)), "no jump");
        assert!(some(|f| f.players[0].vel[0] > 10.0), "no run right");
        assert!(some(|f| f.players[0].vel[0] < -10.0), "no run left");
        assert!(some(|f| f.projectiles.len() > 1), "hardly a shot");
        assert!(some(|f| f.players.iter().any(|p| p.blocking)), "no block");
        assert!(some(|f| f.players.iter().any(|p| p.hp < 50.0)), "no hit");
        assert!(
            some(|f| f.players.iter().all(|p| !p.cards.is_empty())),
            "no card"
        );
    }

    #[test]
    fn a_trace_survives_being_written_and_read() {
        let trace = made_up();
        let text = serde_json::to_string(&trace).unwrap();
        assert_eq!(serde_json::from_str::<Trace>(&text).unwrap(), trace);
    }

    /// Every field there is, changed by itself, is found and called by its name.
    #[test]
    fn each_field_is_judged() {
        let mut good = made_up();
        let n = 200;
        good.frames[n].projectiles.push(ProjectileState {
            owner: 0,
            pos: [1.0, 2.0],
            vel: [3.0, 4.0],
        });
        good.frames[n].players[1].stats.insert("size".into(), 1.5);
        let tick = good.frames[n].tick;
        type Change = fn(&mut Frame);
        let changes: [(&str, Change); 19] = [
            ("tick", |f| f.tick += 1),
            ("inputs", |f| f.inputs[0].aim += 1.0),
            ("rng_draws", |f| f.rng_draws += 1),
            ("players.length", |f| drop(f.players.pop())),
            ("players[1].pos.x", |f| f.players[1].pos[0] += 0.01),
            ("players[1].pos.y", |f| f.players[1].pos[1] += 0.01),
            ("players[1].vel.x", |f| f.players[1].vel[0] += 0.01),
            ("players[1].vel.y", |f| f.players[1].vel[1] = f32::NAN),
            ("players[0].grounded", |f| f.players[0].grounded ^= true),
            ("players[0].blocking", |f| f.players[0].blocking ^= true),
            ("players[0].hp", |f| f.players[0].hp -= 1.0),
            ("players[0].cards", |f| {
                f.players[0].cards.push("any".into())
            }),
            ("players[0].stats", |f| {
                f.players[0].stats.extend([("any".into(), 1.0)])
            }),
            ("players[1].stats.size", |f| {
                f.players[1].stats.extend([("size".into(), 1.6)])
            }),
            ("projectiles.length", |f| f.projectiles.clear()),
            ("projectiles[0].owner", |f| f.projectiles[0].owner += 1),
            ("projectiles[0].pos.x", |f| f.projectiles[0].pos[0] += 0.01),
            ("projectiles[0].vel.x", |f| f.projectiles[0].vel[0] += 0.01),
            ("projectiles[0].vel.y", |f| f.projectiles[0].vel[1] += 0.01),
        ];
        assert_eq!(first_difference(&good, &good, 0.0), None);
        for (field, change) in changes {
            let mut bad = good.clone();
            change(&mut bad.frames[n]);
            let found = first_difference(&good, &bad, 0.001).expect(field);
            assert_eq!((found.tick, found.field.as_str()), (Some(tick), field));
        }
    }

    #[test]
    fn a_shorter_trace_is_a_different_one() {
        let good = made_up();
        let mut short = good.clone();
        let gone = short.frames.pop().unwrap().tick;
        for (a, b) in [(&good, &short), (&short, &good)] {
            let found = first_difference(a, b, 0.0).unwrap();
            assert_eq!(
                (found.tick, found.field.as_str()),
                (Some(gone), "frames.length")
            );
        }
    }
}
