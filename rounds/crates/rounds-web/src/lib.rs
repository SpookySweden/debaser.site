//! The WASM side, as plain as it can be: numbers in, numbers out, and the picture as a row of numbers in the memory. So it
//! needs no glue code. What the page does with it: `public/rounds/play.js`.

use rounds_core::World;
use rounds_data::{maps::MAPS, Input};
use std::cell::RefCell;

struct Run {
    world: World,
    inputs: Vec<Input>,
    picture: Vec<f32>,
}

thread_local! {
    static RUN: RefCell<Option<Run>> = const { RefCell::new(None) };
}

fn with_run<T>(f: impl FnOnce(&mut Run) -> T) -> T {
    RUN.with_borrow_mut(|run| f(run.as_mut().expect("start() comes first")))
}

#[no_mangle]
pub extern "C" fn maps() -> u32 {
    MAPS.len() as u32
}

/// The ground of a map, 8 numbers a box: its corners.
#[no_mangle]
pub extern "C" fn ground(map: u32) -> *const f32 {
    MAPS[map as usize].ground.as_ptr().cast()
}

#[no_mangle]
pub extern "C" fn ground_boxes(map: u32) -> u32 {
    MAPS[map as usize].ground.len() as u32
}

#[no_mangle]
pub extern "C" fn start(map: u32, seed: u32, players: u32) {
    let players = players as usize;
    RUN.set(Some(Run {
        world: World::new(map, seed, players),
        inputs: vec![Input::default(); players],
        picture: Vec::new(),
    }));
}

/// `buttons`: 1 jump, 2 shoot, 4 block.
#[no_mangle]
pub extern "C" fn set_input(player: u32, move_x: f32, move_y: f32, aim: f32, buttons: u32) {
    let input = Input {
        move_x,
        move_y,
        aim,
        jump: buttons & 1 != 0,
        shoot: buttons & 2 != 0,
        block: buttons & 4 != 0,
    };
    with_run(|run| run.inputs[player as usize] = input);
}

/// One drawn frame of the game, 1/180 s.
#[no_mangle]
pub extern "C" fn advance() {
    with_run(|run| run.world.advance(&run.inputs));
}

#[no_mangle]
pub extern "C" fn checksum() -> u64 {
    with_run(|run| run.world.checksum())
}

/// What is to be drawn now. First 4 numbers: the map, who has won the game (-1: nobody yet), how many players, how many
/// bullets. Then 23 for each player: up (1 or 0), body x y, its radius, health, the left hip, the right hip, the left foot,
/// the right foot, the gun x y, where it points x y, bullets in it, how far it is reloaded (0 to 1), blocking (1 or 0), how
/// far the block is back (0 to 1), points, rounds. Then 6 for each bullet: whose, x y, its speed x y, its radius.
#[no_mangle]
pub extern "C" fn picture() -> *const f32 {
    with_run(|run| {
        let bullets: Vec<_> = run.world.seen_bullets().collect();
        run.picture.clear();
        run.picture.extend([
            run.world.map() as f32,
            run.world.winner().map_or(-1.0, |n| n as f32),
            run.inputs.len() as f32,
            bullets.len() as f32,
        ]);
        for player in 0..run.inputs.len() {
            let seen = run.world.seen(player);
            let [x, y] = seen.body;
            let up = if seen.up { 1.0 } else { 0.0 };
            run.picture.extend([up, x, y, seen.radius, seen.health]);
            for place in seen.hips.iter().chain(&seen.feet) {
                run.picture.extend(place);
            }
            run.picture.extend(seen.gun);
            run.picture.extend(seen.gun_way);
            run.picture.extend([
                seen.bullets as f32,
                seen.reloaded,
                f32::from(u8::from(seen.blocking)),
                seen.block_back,
                seen.points as f32,
                seen.rounds as f32,
            ]);
        }
        for bullet in bullets {
            run.picture.push(bullet.owner as f32);
            run.picture.extend(bullet.pos);
            run.picture.extend(bullet.vel);
            run.picture.push(bullet.radius);
        }
        run.picture.as_ptr()
    })
}
