//! One test for each move, on a map made for it; then what rollback needs.

use super::*;
use std::{eprintln, vec};

/// A floor whose top is at 0, a wall from 5 to 6 on the right, and nothing left of -20.
static FLOOR_AND_WALL: Map = Map {
    scene: 0,
    ground: &[
        [-20.0, -3.0, 20.0, -3.0, 20.0, 0.0, -20.0, 0.0],
        [5.0, 0.0, 6.0, 0.0, 6.0, 19.0, 5.0, 19.0],
    ],
    starts: [[0.0, 1.0], [-10.0, 1.0], [-15.0, 1.0], [-18.0, 1.0]],
};
const SECOND: u32 = 180;

fn world(players: usize) -> World {
    let mut world = World::on(&FLOOR_AND_WALL, 0, 5, players);
    // (A landing takes two seconds to die out.)
    run(&mut world, 3 * SECOND, Input::default());
    world
}

/// Everybody presses the same; gives the first player's highest place on the way.
fn run(world: &mut World, frames: u32, input: Input) -> f32 {
    let inputs = vec![input; world.players.len()];
    (0..frames).fold(f32::NEG_INFINITY, |top, _| {
        world.advance(&inputs);
        top.max(world.players[0].pos.y)
    })
}

fn press(x: f32, jump: bool) -> Input {
    Input {
        move_x: x,
        jump,
        ..Input::default()
    }
}

fn close(what: &str, got: f32, wanted: f32, by: f32) {
    eprintln!("{what}: {got}, wanted {wanted} +- {by}");
    assert!((got - wanted).abs() <= by, "{what}: {got}, not {wanted}");
}

#[test]
fn the_bodies_keep_their_own_clock() {
    let mut world = world(1);
    let mut steps = 0;
    for _ in 0..7 * SECOND {
        let before = world.owed;
        world.advance(&[Input::default()]);
        steps += u32::from(world.owed < before + FRAME_TICKS);
    }
    assert_eq!(steps, 500, "0.014 s each, so 500 in 7 s");
}

/// At rest the body comes out of each step as fast as the next one's drag and steady gravity take away. Each of the two
/// legs gives the spring x 1000 x 0.02, and then takes the speed it finds x the spring x 100 x 0.02.
#[test]
fn stands_on_its_legs() {
    let mut world = world(1);
    let stood = world.players[0].pos;
    let leaves = GRAVITY * BODY * SPEED / (1.0 - SPEED * DRAG);
    let leg = |spring: f32, speed: f32| {
        let speed = speed + spring * LASTING * LEG_SPRING;
        speed - spring * LASTING * LEG_DAMPING * speed
    };
    let spring = (0..1000)
        .map(|n| n as f32 * 1e-5)
        .find(|spring| leg(*spring, leg(*spring, 0.0)) >= leaves)
        .unwrap();
    let hip = world.players[0].pos.y + HIP[1] * SCALE;
    close("the spring", LEG_BY_HEIGHT.at(hip / SCALE), spring, 1e-4);
    close("the height", stood.y, 0.888, 0.01);
    run(&mut world, SECOND, Input::default());
    close("a second later", world.players[0].pos.y, stood.y, 1e-4);
    assert!(world.players[0].grounded);
}

/// Speed where the drag takes what the move gives: on the ground (v + 2.89) x 0.83 = v, so 14.11. The body bobs as it runs
/// and grazes the floor, which costs a little of it.
#[test]
fn runs() {
    let mut world = world(1);
    run(&mut world, SECOND, press(-1.0, false));
    close("running", world.players[0].vel.x, -14.0, 0.15);
    run(&mut world, SECOND / 2, Input::default());
    close("let go", world.players[0].vel.x, 0.0, 0.03);
}

/// The heights were worked out apart from this code (the same steps in a few lines of JavaScript, with no legs).
#[test]
fn jumps_higher_when_held() {
    let mut tapped = world(1);
    let from = tapped.players[0].pos.y;
    let tap =
        run(&mut tapped, 1, press(0.0, true)).max(run(&mut tapped, SECOND, press(0.0, false)));
    close("a tap", tap - from, 3.31, 0.1);
    let mut held = world(1);
    let top = run(&mut held, SECOND, press(0.0, true));
    close("held", top - from, 5.55, 0.1);
}

#[test]
fn jumps_once_in_the_air_and_again_from_the_ground() {
    let mut world = world(1);
    run(&mut world, 1, press(0.0, true));
    run(&mut world, SECOND / 5, press(0.0, false));
    let before = world.players[0].vel.y;
    run(&mut world, 1, press(0.0, true));
    // (Pressed again this soon it still lifts, as a held one does; a jump would be 55.)
    close("no second jump", world.players[0].vel.y, before, 2.0);
    run(&mut world, SECOND, press(0.0, false));
    run(&mut world, 1, press(0.0, true));
    assert!(world.players[0].vel.y > 50.0);
}

#[test]
fn a_held_key_jumps_once() {
    let mut world = world(1);
    run(&mut world, 2 * SECOND, press(0.0, true));
    assert!(world.players[0].grounded);
}

/// To the wall, up along it, then down it: slower than beside it. Off it: up and away.
#[test]
fn slides_down_a_wall_and_jumps_off_it() {
    let mut on_wall = world(1);
    on_wall.players[0].pos = math::v2(4.4, 12.0);
    on_wall.players[0].seen_at = on_wall.players[0].pos;
    let mut beside = on_wall.clone();
    beside.players[0].pos.x = 0.0;
    beside.players[0].seen_at.x = 0.0;
    run(&mut on_wall, SECOND / 3, press(1.0, false));
    run(&mut beside, SECOND / 3, press(0.0, false));
    let (slid, fell) = (on_wall.players[0].pos.y, beside.players[0].pos.y);
    eprintln!("after a third of a second: on the wall {slid}, beside it {fell}");
    assert!(on_wall.players[0].on_wall);
    assert!(slid > fell + 1.0, "the wall doesn't hold: {slid}, {fell}");

    run(&mut on_wall, 1, press(1.0, true));
    let vel = on_wall.players[0].vel;
    assert!(vel.y >= JUMP * JUMP_PUSH * WALL_JUMP_UP);
    let out = JUMP * JUMP_PUSH * WALL_JUMP_AWAY;
    close("away from the wall", vel.x, -out, 6.0);
    run(&mut on_wall, 30, press(0.0, false));
    assert!(on_wall.players[0].pos.x < 4.0);
}

#[test]
fn the_edge_hits_back() {
    let mut world = world(1);
    world.players[0].pos = math::v2(-30.0, -19.0);
    world.players[0].seen_at = world.players[0].pos;
    let top = run(&mut world, SECOND / 2, Input::default());
    assert_eq!(world.players[0].health, HEALTH - EDGE_DAMAGE);
    assert!(top > -10.0, "thrown back up, to {top}");
    run(&mut world, 6 * SECOND, Input::default());
    assert!(world.players[0].up() && world.players[0].health == HEALTH);
}

fn shooting(aim: f32) -> Input {
    Input {
        aim,
        shoot: true,
        ..Input::default()
    }
}

const RIGHT: f32 = 0.0;
const LEFT: f32 = core::f32::consts::PI;

/// Two players who stand 10 apart: the first one left, the second one right of it.
fn duel() -> World {
    let mut world = world(2);
    for (player, x) in world.players.iter_mut().zip([-12.0, -2.0]) {
        player.pos.x = x;
        player.seen_at = player.pos;
    }
    world
}

/// (As the first player presses; the second one does as told.)
fn both(world: &mut World, frames: u32, first: Input, second: Input) {
    for _ in 0..frames {
        world.advance(&[first, second]);
    }
}

#[test]
fn three_shots_and_a_reload() {
    let mut world = world(1);
    let mut fired = std::vec::Vec::new();
    // A press every 36 frames, straight up, and nothing between: 0.17 s of game time, so every second one is ready.
    for frame in 0..SECOND * 4 {
        let before = world.players[0].gun.bullets;
        let input = if frame % 36 == 0 {
            shooting(1.5)
        } else {
            Input {
                aim: 1.5,
                ..Input::default()
            }
        };
        world.advance(&[input]);
        if world.players[0].gun.bullets == before.wrapping_sub(1) {
            fired.push(frame);
        }
    }
    eprintln!("fired at {fired:?}");
    assert_eq!(fired[..3], [0, 72, 144]);
    // 2 s of game time, 423.5 frames, are over at frame 568; the next press is at 576.
    assert_eq!(fired[3], 576);
}

#[test]
fn a_held_trigger_fires_once() {
    let mut world = world(1);
    for _ in 0..SECOND {
        world.advance(&[shooting(1.5)]);
    }
    assert_eq!(world.players[0].gun.bullets, BULLETS - 1);
}

/// Worked out apart from this code (rounds-ref, rate.mjs), at 180 frames a second.
#[test]
fn a_level_shot_falls() {
    let map = Map {
        scene: 0,
        ground: &[],
        starts: [[0.0; 2]; 4],
    };
    let mut bullet = Bullet::new(0, V2::ZERO, math::v2(1.0, 0.0));
    let mut was = V2::ZERO;
    while bullet.pos.x < 30.0 {
        was = bullet.pos;
        assert!(bullet.frame_step(FRAME * SPEED, &map, &mut [], true));
    }
    let part = (30.0 - was.x) / (bullet.pos.x - was.x);
    close(
        "after 30",
        was.y + (bullet.pos.y - was.y) * part,
        -15.14,
        0.05,
    );
}

#[test]
fn two_hits_win_a_point_and_the_next_map_comes() {
    let mut world = duel();
    let quiet = Input::default();
    both(&mut world, 1, shooting(RIGHT), quiet);
    both(&mut world, SECOND / 2, quiet, quiet);
    let hit = &world.players[1];
    assert_eq!(hit.health, HEALTH - BULLET_DAMAGE);
    assert!(hit.pos.x > -1.0, "pushed away, to {:?}", hit.pos);
    // Back to where they were, for the second shot.
    for (player, x) in world.players.iter_mut().zip([-12.0, -2.0]) {
        player.pos.x = x;
        player.seen_at = player.pos;
        player.vel = V2::ZERO;
    }
    both(&mut world, 1, shooting(RIGHT), quiet);
    both(&mut world, SECOND / 2, quiet, quiet);
    assert!(!world.players[1].up());
    assert_eq!(world.points, [1, 0, 0, 0]);
    both(&mut world, 3 * SECOND, quiet, quiet);
    assert!(world.map_number != 0 && world.players.iter().all(|p| p.health == HEALTH));
    assert_eq!(world.stage, Stage::Playing);
}

#[test]
fn a_game_is_won_and_starts_again() {
    let mut world = duel();
    for _ in 0..2 * ROUNDS_FOR_A_GAME {
        assert_eq!(world.winner(), None);
        world.players[0].health = -1.0;
        both(&mut world, 1, Input::default(), Input::default());
        assert_eq!(world.stage, Stage::Decided { since: 0.0 });
        if world.winner().is_none() {
            both(&mut world, 3 * SECOND, Input::default(), Input::default());
        }
    }
    assert_eq!(world.winner(), Some(1));
    both(&mut world, 6 * SECOND, Input::default(), Input::default());
    assert_eq!((world.winner(), world.rounds), (None, [0; 4]));
}

#[test]
fn a_block_turns_the_bullet_back_on_its_shooter() {
    let mut world = duel();
    let (quiet, block) = (
        Input::default(),
        Input {
            block: true,
            ..Input::default()
        },
    );
    both(&mut world, 1, shooting(RIGHT), quiet);
    both(&mut world, 20, quiet, quiet);
    both(&mut world, 1, quiet, block);
    both(&mut world, SECOND / 2, quiet, quiet);
    assert_eq!(world.players[1].health, HEALTH, "the block did not hold");
    assert_eq!(world.players[0].health, HEALTH - BULLET_DAMAGE);
}

/// 0.3 s, and again after 4 s, of game time: 0.85 of the real one.
#[test]
fn a_block_lasts_and_comes_back() {
    let mut world = world(1);
    let block = |on: bool| Input {
        block: on,
        aim: LEFT,
        ..Input::default()
    };
    let blocking = |world: &World| world.players[0].block.on();
    world.advance(&[block(true)]);
    assert!(blocking(&world));
    let lasts = (1..SECOND)
        .find(|_| {
            world.advance(&[block(false)]);
            !blocking(&world)
        })
        .unwrap();
    close("frames it lasts", lasts as f32, 0.3 / 0.85 * 180.0, 1.5);
    let back = (lasts..9 * SECOND)
        .find(|n| {
            world.advance(&[block(n % 2 == 0)]);
            blocking(&world)
        })
        .unwrap();
    close("frames till the next", back as f32, 4.0 / 0.85 * 180.0, 3.0);
}

#[test]
fn nobody_goes_through_the_floor() {
    let mut world = world(1);
    world.players[0].pos.y = 18.0;
    world.players[0].vel.y = -900.0;
    run(&mut world, SECOND, Input::default());
    close("back on its legs", world.players[0].pos.y, 0.888, 0.02);
}

#[test]
fn two_bodies_push_each_other_apart() {
    let mut world = world(2);
    let place = world.players[0].pos;
    world.players[1].pos = math::v2(place.x + 0.3, place.y);
    world.players[1].seen_at = world.players[1].pos;
    run(&mut world, SECOND, Input::default());
    let (a, b) = (world.players[0].pos, world.players[1].pos);
    assert!((a - b).length() > world.players[0].radius());
}

#[test]
fn every_map_can_be_stood_on() {
    for (n, map) in MAPS.iter().enumerate() {
        let mut world = World::new(n as u32, 5, 4);
        run(&mut world, 2 * SECOND, Input::default());
        for (i, p) in world.players.iter().enumerate() {
            assert!(
                p.grounded && p.health == HEALTH,
                "map {n} (scene {}), player {i}: {:?}",
                map.scene,
                p.pos
            );
        }
    }
}

fn busy(world: &mut World, frames: core::ops::Range<u32>) {
    for n in frames {
        let input = |i: u32| Input {
            move_x: [1.0, 0.0, -1.0][((n / 50 + i) % 3) as usize],
            jump: n % 70 < 20 + i,
            shoot: n % 60 == i,
            block: n % 400 == 50 * i,
            aim: n as f32 / 99.0 + i as f32,
            ..Input::default()
        };
        world.advance(&[input(0), input(1), input(2), input(3)]);
    }
}

#[test]
fn going_back_to_a_snapshot_gives_the_same_run() {
    let mut world = World::new(0, 5, 4);
    busy(&mut world, 0..500);
    let snapshot = world.clone();
    busy(&mut world, 500..1500);
    let mut again = snapshot.clone();
    assert_ne!(again.checksum(), world.checksum());
    busy(&mut again, 500..1500);
    assert_eq!(again.checksum(), world.checksum());
    assert_eq!(again.players, world.players);
    assert_eq!(again.bullets, world.bullets);
}

#[test]
fn the_checksum_sees_the_smallest_change() {
    let world = World::new(0, 5, 2);
    let mut other = world.clone();
    other.players[1].vel.x = f32::from_bits(1);
    assert_ne!(world.checksum(), other.checksum());
    let mut other = world.clone();
    other.players[0].legs[1].down = false;
    assert_ne!(world.checksum(), other.checksum());
}
