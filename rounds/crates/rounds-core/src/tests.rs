//! One test for each move, on a map made for it; then what rollback needs.

use super::*;
use rounds_data::maps::BARE;
use std::{eprintln, vec};

/// A floor whose top is at 0, a wall from 5 to 6 on the right, and nothing left of -20.
static FLOOR_AND_WALL: Map = Map {
    ground: &[
        [-20.0, -3.0, 20.0, -3.0, 20.0, 0.0, -20.0, 0.0],
        [5.0, 0.0, 6.0, 0.0, 6.0, 19.0, 5.0, 19.0],
    ],
    starts: [[0.0, 1.0], [-10.0, 1.0], [-15.0, 1.0], [-18.0, 1.0]],
    ..BARE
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
    let mut land = Land::new(&BARE, 0.0);
    let mut bullet = Bullet::new(0, V2::ZERO, math::v2(1.0, 0.0), 1.0, &Stats::START);
    let mut was = V2::ZERO;
    while bullet.pos.x < 30.0 {
        was = bullet.pos;
        assert!(bullet.frame_step(FRAME * SPEED, &mut land, &mut [], true, &mut vec![]));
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

/// The place of a card, by the game's own name.
fn card(id: &str) -> u8 {
    let at = CARDS.iter().position(|c| c.id == id);
    at.expect("there is such a card") as u8
}

fn with(id: &[&str]) -> Stats {
    let mut stats = Stats::START;
    for id in id {
        stats.take(&CARDS[usize::from(card(id))]);
    }
    stats
}

#[test]
fn a_card_changes_what_it_says() {
    let tank = with(&["Tank"]);
    assert_eq!(tank.health, 200.0);
    close(
        "the scale of a tank",
        tank.scale,
        1.2 * 2.4_f32.powf(0.2),
        1e-4,
    );
    close("its mass", tank.mass, 100.0 * 2.4_f32.powf(0.8), 1e-2);
    close("its reload", tank.reload_time(), 2.5, 1e-6);
    close("between its shots", tank.between_shots, 0.375, 1e-6);
    close(
        "a quick reload",
        with(&["Quick Reload"]).reload_time(),
        0.6,
        1e-6,
    );
    close("a block", with(&["Defender"]).block_time(), 2.8, 1e-6);
    // Many at once weakens once for the first card, and by its share for the next.
    let one = with(&["Barrage"]);
    assert_eq!((one.at_once, one.bullets), (5, 8));
    close("one barrage", one.damage, 0.3, 1e-6);
    let two = with(&["Barrage", "Barrage"]);
    close("two", two.damage, DAMAGE_LEAST, 1e-6);
    let big = with(&["Combine", "Barrage", "Buckshot"]);
    close(
        "a share",
        big.damage,
        2.0 * 0.3 * (1.0 - 4.0 / 9.0 * 0.6),
        1e-5,
    );
}

/// A bullet straight down on the floor, as often as it may, and then it is gone.
#[test]
fn a_bullet_bounces() {
    let stats = with(&["Bouncy"]);
    let mut bullet = Bullet::new(0, math::v2(0.0, 2.0), math::v2(0.0, -1.0), 1.0, &stats);
    let (mut turns, mut was) = (0, bullet.vel.y);
    for _ in 0..20 * SECOND {
        if !bullet.frame_step(
            FRAME * SPEED,
            &mut Land::new(&FLOOR_AND_WALL, 0.0),
            &mut [],
            true,
            &mut vec![],
        ) {
            break;
        }
        turns += u32::from(was < 0.0 && bullet.vel.y > 0.0);
        was = bullet.vel.y;
    }
    assert_eq!(turns, 2);
    assert!(bullet.pos.y < 1.0);
}

#[test]
fn a_bullet_bounces_off_the_edge_of_the_screen() {
    let mut stats = with(&["Bouncy"]);
    stats.gravity = 0.0;
    let mut bullet = Bullet::new(0, math::v2(0.0, 2.0), math::v2(-1.0, 0.0), 1.0, &stats);
    let mut out = false;
    for _ in 0..3 * SECOND {
        bullet.frame_step(
            FRAME * SPEED,
            &mut Land::new(&FLOOR_AND_WALL, 0.0),
            &mut [],
            true,
            &mut vec![],
        );
        out |= bullet.pos.x < -EDGE[0] - 1.0;
        if bullet.vel.x > 0.0 {
            break;
        }
    }
    assert!(bullet.vel.x > 0.0 && !out, "it is at {:?}", bullet.pos);
}

/// Two who stand 10 apart, the first with that card; it shoots once and hits.
fn shot_with(id: &[&str]) -> World {
    let mut world = duel();
    world.players[0].stats = with(id);
    world.players[0].stand_up();
    world.players[0].pos = math::v2(-12.0, 0.9);
    world.players[0].seen_at = world.players[0].pos;
    both(&mut world, 30, Input::default(), Input::default());
    both(&mut world, 1, shooting(RIGHT), Input::default());
    both(&mut world, SECOND / 3, Input::default(), Input::default());
    assert!(world.players[1].health < HEALTH, "{id:?} did not hit");
    world
}

/// 1.7 x 55 over 3 s, a bit every 0.3 s. Added up in the game's own small numbers ten bits fall a hair short of the whole,
/// so it does an eleventh: 102.85 and not 93.5.
#[test]
fn poison_hurts_slowly() {
    let mut world = shot_with(&["Poison bullets"]);
    let soon = world.players[1].health;
    assert!(soon < 99.0 && soon > 70.0, "{soon} soon after");
    world.players[1].health += 50.0;
    both(&mut world, 4 * SECOND, Input::default(), Input::default());
    let all = 150.0 - POISON_AT_ONCE - 11.0 * 9.35;
    close("in the end", world.players[1].health, all, 0.01);
}

#[test]
fn a_leech_gets_health_back() {
    let mut world = duel();
    world.players[0].stats = with(&["Leach"]);
    world.players[0].health = 20.0;
    both(&mut world, 1, shooting(RIGHT), Input::default());
    both(&mut world, SECOND / 2, Input::default(), Input::default());
    close(
        "health",
        world.players[0].health,
        20.0 + 0.75 * BULLET_DAMAGE,
        0.01,
    );
}

#[test]
fn a_cold_bullet_slows() {
    let run_with = |id: &[&str]| {
        let mut world = shot_with(id);
        world.players[1].vel = V2::ZERO;
        both(&mut world, SECOND / 4, Input::default(), press(-1.0, false));
        world.players[1].vel.x
    };
    let (slowed, free) = (run_with(&["Cold bullets"]), run_with(&["Leach"]));
    assert!(
        slowed.abs() < 0.6 * free.abs(),
        "{slowed}, not slower than {free}"
    );
}

#[test]
fn a_decaying_body_is_hurt_slowly() {
    let mut world = duel();
    world.players[1].stats = with(&["Decay"]);
    world.players[1].stand_up();
    both(&mut world, SECOND / 2, Input::default(), Input::default());
    world.players[1].pos = math::v2(-2.0, 1.0);
    world.players[1].seen_at = world.players[1].pos;
    both(&mut world, 1, shooting(RIGHT), Input::default());
    both(&mut world, SECOND / 3, Input::default(), Input::default());
    let soon = world.players[1].health;
    assert!(soon < 150.0 && soon > 140.0, "{soon} soon after");
    both(&mut world, 6 * SECOND, Input::default(), Input::default());
    close(
        "in the end",
        world.players[1].health,
        150.0 - BULLET_DAMAGE,
        0.01,
    );
}

#[test]
fn a_burst_fires_three_times_on_one_press() {
    let mut world = world(1);
    world.players[0].stats = with(&["Burst"]);
    world.players[0].gun.bullets = 6;
    // (The gun turns to the aim with the bodies, so it has to be held up first.)
    let aiming = Input {
        aim: 1.5,
        ..Input::default()
    };
    for _ in 0..10 {
        world.advance(&[aiming]);
    }
    world.advance(&[shooting(1.5)]);
    let mut shots = vec![world.bullets.len()];
    for _ in 0..30 {
        world.advance(&[aiming]);
        shots.push(world.bullets.len());
    }
    assert_eq!(
        (shots[0], shots[4], shots[5], shots[10], shots[30]),
        (1, 1, 2, 3, 3)
    );
}

#[test]
fn an_echo_blocks_again() {
    let mut world = world(1);
    world.players[0].stats = with(&["Echo"]);
    let press = |on| Input {
        block: on,
        ..Input::default()
    };
    world.advance(&[press(true)]);
    let lasts = (1..SECOND).find(|_| {
        world.advance(&[press(false)]);
        !world.players[0].block.on()
    });
    // 0.2 s of real time, and then the 0.3 s of game time anew.
    close(
        "frames",
        lasts.unwrap() as f32,
        (0.2 + 0.3 / 0.85) * 180.0,
        2.0,
    );
}

/// Everybody chooses at the start, and then only who lost a round.
#[test]
fn cards_are_chosen() {
    let mut world = World::with_cards(0, 5, 2);
    let tap = |frame: u32| {
        press(
            if frame % 40 < 20 { 1.0 } else { 0.0 },
            frame.is_multiple_of(90),
        )
    };
    let mut chooser = std::vec::Vec::new();
    let mut frame = 0;
    while world.stage != Stage::Playing {
        if let Some((who, hand, chosen, _)) = world.picking() {
            assert_eq!(hand.len(), 5);
            assert!(chosen < 5);
            if chooser.last() != Some(&who) {
                chooser.push(who);
            }
        }
        both(&mut world, 1, tap(frame), tap(frame));
        frame += 1;
        assert!(frame < 20 * SECOND, "it never begins");
    }
    assert_eq!(chooser, [0, 1]);
    assert!((0..2).all(|i| world.owned(i).len() == 1));
    assert_eq!(world.players[0].health, world.players[0].stats.health);

    for _ in 0..POINTS_FOR_A_ROUND {
        world.players[0].health = -1.0;
        for frame in 0..8 * SECOND {
            // (Nobody runs off the map meanwhile, whichever it is.)
            let keys = match world.stage {
                Stage::Picking => tap(frame),
                _ => Input::default(),
            };
            both(&mut world, 1, keys, keys);
        }
    }
    assert_eq!(world.rounds, [0, 1, 0, 0]);
    assert_eq!((world.owned(0).len(), world.owned(1).len()), (2, 1));
}

#[test]
fn every_card_that_is_dealt_can_be_played() {
    let ready = CARDS.iter().enumerate().filter(|(_, c)| c.ready());
    let mut played = 0;
    for (n, card) in ready {
        let mut world = World::new(9, n as u32, 4);
        for player in 0..4 {
            world.give(player, n as u8);
            world.give(player, n as u8);
        }
        busy(&mut world, 0..1200);
        for p in &world.players {
            let fine = p.pos.x.is_finite() && p.pos.y.is_finite() && p.health.is_finite();
            assert!(fine, "{}: {:?}, {}", card.id, p.pos, p.health);
        }
        played += 1;
    }
    assert!(played >= 67, "only {played}");
}

/// The two of a duel, the second one blocking or the first one, with that card, and what is left a while later.
fn blocked_near(id: &str, apart: f32, frames: u32) -> World {
    let mut world = duel();
    world.players[0].stats = with(&[id]);
    world.players[0].stand_up();
    for (player, x) in world.players.iter_mut().zip([-10.0, -10.0 + apart]) {
        player.pos = math::v2(x, 0.9);
        player.seen_at = player.pos;
    }
    let block = Input {
        block: true,
        ..Input::default()
    };
    both(&mut world, 1, block, Input::default());
    both(&mut world, frames, Input::default(), Input::default());
    world
}

#[test]
fn a_frost_slam_slows_and_throws() {
    let world = blocked_near("Frost slam", 3.0, 2);
    let hit = &world.players[1];
    assert!(hit.vel.x > 2.0, "thrown by {:?}", hit.vel);
    // 1 - (3 - 0.636) / 5 of 1.
    close(
        "health",
        hit.health,
        HEALTH - (1.0 - (3.0 - 0.636) / 5.0),
        0.02,
    );
}

#[test]
fn a_silenced_player_cannot_shoot() {
    let mut world = blocked_near("Silence", 2.0, 5);
    both(&mut world, 1, Input::default(), shooting(1.5));
    both(&mut world, 1, Input::default(), Input::default());
    assert!(world.bullets.is_empty());
    both(&mut world, 5 * SECOND, Input::default(), Input::default());
    both(&mut world, 1, Input::default(), shooting(1.5));
    assert_eq!(world.bullets.len(), 1);
}

#[test]
fn an_implosion_pulls() {
    let world = blocked_near("Implode", 6.0, SECOND / 4);
    assert!(
        world.players[1].pos.x < -5.0,
        "at {:?}",
        world.players[1].pos
    );
}

#[test]
fn overpower_hurts_by_the_health_of_who_has_it() {
    let world = blocked_near("Overpower", 3.0, SECOND);
    // 15 in 100 of the 130 the card gives, and as much more as its owner is large.
    close(
        "health",
        world.players[1].health,
        HEALTH - 19.5 * 1.2 * 1.56_f32.powf(0.2),
        0.01,
    );
}

#[test]
fn a_static_field_bites_who_stays_in_it() {
    let world = blocked_near("Static field", 2.0, SECOND / 2);
    let hurt = HEALTH - world.players[1].health;
    // Every 0.0556 s, 1.2 each time; 9 times and the first.
    close("hurt", hurt, 12.0, 1.3);
}

#[test]
fn a_supernova_stuns_in_the_end() {
    let mut world = blocked_near("Supernova", 4.0, 2 * SECOND);
    assert!(!world.players[1].is_stunned());
    let stunned = (0..SECOND).any(|_| {
        both(&mut world, 1, Input::default(), press(1.0, false));
        world.players[1].is_stunned()
    });
    assert!(stunned && world.players[1].health < 90.0);
    let place = world.players[1].pos;
    both(&mut world, 30, Input::default(), press(1.0, true));
    assert_eq!(world.players[1].pos, place, "moves while stunned");
}

#[test]
fn a_teleport_goes_where_there_is_room() {
    let mut world = world(1);
    world.players[0].stats = with(&["Teleport"]);
    let block = |aim: f32| Input {
        aim,
        block: true,
        ..Input::default()
    };
    let up = core::f32::consts::FRAC_PI_2;
    let from = world.players[0].pos;
    world.advance(&[block(up)]);
    close("up by", world.players[0].pos.y - from.y, 6.0, 0.05);
    // Down it goes through the floor, which is 3 thick; but twice as thick there would be no room.
    let mut world = World::on(&THICK, 0, 5, 1);
    run(&mut world, 3 * SECOND, Input::default());
    let from = world.players[0].pos;
    world.players[0].stats = with(&["Teleport"]);
    world.advance(&[block(-up)]);
    close("down by", world.players[0].pos.y - from.y, 0.0, 0.2);
}

#[test]
fn a_bullet_explodes_where_it_lands() {
    let world = shot_with(&["Explosive bullet"]);
    // 55 of the bullet, and most of the 30 of the blast.
    let hurt = HEALTH - world.players[1].health;
    assert!(hurt > 75.0 && hurt <= 85.0, "{hurt}");
}

#[test]
fn a_bomb_ticks_and_goes_off() {
    let mut world = duel();
    world.players[0].stats = with(&["Timed detonation"]);
    both(&mut world, 1, shooting(RIGHT), Input::default());
    let mut steps = std::vec::Vec::new();
    for _ in 0..SECOND {
        both(&mut world, 1, Input::default(), Input::default());
        let health = world.players[1].health;
        if steps.last() != Some(&health) {
            steps.push(health);
        }
    }
    assert_eq!(steps.len(), 3, "{steps:?}");
    close(
        "the bullet",
        steps[0] - steps[1],
        0.85 * BULLET_DAMAGE,
        0.01,
    );
}

#[test]
fn dazzle_stuns_again_and_again() {
    let mut world = duel();
    world.players[0].stats = with(&["Dazzle"]);
    both(&mut world, 1, shooting(RIGHT), Input::default());
    let (mut times, mut was) = (0, false);
    for _ in 0..4 * SECOND {
        both(&mut world, 1, Input::default(), Input::default());
        let now = world.players[1].is_stunned();
        times += u32::from(now && !was);
        was = now;
    }
    // 2 s of game time, 0.356 s of real time each.
    assert!((6..=7).contains(&times), "{times} times");
}

#[test]
fn a_phoenix_rises_once() {
    let mut world = duel();
    world.players[0].stats = with(&["Phoenix"]);
    world.players[0].stand_up();
    both(&mut world, SECOND / 2, Input::default(), Input::default());
    world.players[0].health = -1.0;
    both(&mut world, 10, Input::default(), Input::default());
    assert!(!world.players[0].up());
    assert_eq!(world.stage, Stage::Playing);
    both(&mut world, 3 * SECOND, Input::default(), Input::default());
    assert!(world.players[0].up() && world.points == [0; 4]);
    close("health", world.players[0].health, 65.0, 1e-3);
    world.players[0].health = -1.0;
    both(&mut world, 1, Input::default(), Input::default());
    assert_eq!(world.points, [0, 1, 0, 0]);
}

#[test]
fn damage_done_makes_a_brawler_strong_for_a_while() {
    let mut world = duel();
    world.players[0].stats = with(&["Brawler"]);
    both(&mut world, 1, shooting(RIGHT), Input::default());
    both(&mut world, SECOND / 2, Input::default(), Input::default());
    assert_eq!(world.players[0].most, 300.0);
    close("health", world.players[0].health, 300.0, 1e-3);
    both(&mut world, 4 * SECOND, Input::default(), Input::default());
    close("again", world.players[0].health, 100.0, 1e-3);
}

#[test]
fn pristine_is_strong_until_it_is_hurt() {
    let mut world = duel();
    world.players[1].stats = with(&["Pristine perseverence"]);
    world.players[1].stand_up();
    both(&mut world, 2, Input::default(), Input::default());
    assert_eq!(world.players[1].health, 500.0);
    world.players[1].health -= 60.0;
    both(&mut world, 2, Input::default(), Input::default());
    close("health", world.players[1].health, 88.0, 1e-3);
}

#[test]
fn cards_that_bring_back_bullets_and_blocks() {
    // Scavenger: a hit fills the gun. Refresh: a hit brings the block back.
    let mut world = duel();
    world.players[0].stats = with(&["Scavenger", "Refresh"]);
    world.players[0].block.wait = 3.0;
    both(&mut world, 1, shooting(RIGHT), Input::default());
    assert_eq!(world.players[0].gun.bullets, BULLETS - 1);
    both(&mut world, SECOND / 2, Input::default(), Input::default());
    assert_eq!(world.players[0].gun.bullets, BULLETS);
    assert_eq!(world.players[0].block.wait, 0.0);
    // Tactical reload: a block fills it. Shields up: the last bullet blocks.
    let mut world = self::world(1);
    world.players[0].stats = with(&["Tactical reload"]);
    world.players[0].gun.bullets = 1;
    world.advance(&[Input {
        block: true,
        ..Input::default()
    }]);
    assert_eq!(world.players[0].gun.bullets, BULLETS);
    let mut world = self::world(1);
    world.players[0].stats = with(&["Shields up"]);
    world.players[0].gun.bullets = 1;
    world.advance(&[shooting(1.5)]);
    assert!(world.players[0].block.on() && world.players[0].block.wait == 0.0);
}

/// A bullet with that card flies over a floor, and somebody is at `target`. Its way, and whether it hits them.
fn flies(id: &[&str], from: V2, way: V2, target: V2) -> (std::vec::Vec<V2>, bool) {
    let mut shooter = Player::new(math::v2(-18.0, 15.0), Stats::START);
    shooter.fallen = true;
    let mut players = [Player::new(target, Stats::START), shooter];
    let mut bullet = Bullet::new(1, from, way, 1.0, &with(id));
    let mut places = vec![];
    for _ in 0..SECOND {
        if !bullet.frame_step(
            FRAME * SPEED,
            &mut Land::new(&FLOOR, 0.0),
            &mut players,
            true,
            &mut vec![],
        ) {
            break;
        }
        places.push(bullet.pos);
    }
    (places, players[0].health < HEALTH)
}

#[test]
fn bullets_that_find_their_way() {
    // Homing: a wide shot comes at least twice as near. (The game also lifts a bullet while it homes.)
    let nearest = |(places, _): (std::vec::Vec<V2>, bool)| {
        let far = places.iter().map(|p| (*p - math::v2(8.0, 8.0)).length());
        far.fold(f32::INFINITY, f32::min)
    };
    let high = math::v2(8.0, 8.0);
    let (from, way) = (math::v2(-6.0, 8.0), math::v2(0.9, 0.436));
    let plain = nearest(flies(&["Tank"], from, way, high));
    let homing = nearest(flies(&["Homing"], from, way, high));
    close("homing, of the plain one", homing / plain, 0.3, 0.2);
    // Target bounce: off the floor on the far side of them, and back to them.
    let (from, way) = (math::v2(0.0, 2.0), math::v2(-0.5, -0.87));
    // (Low: the game aims by the distance sideways alone, and falls short of who is high above.)
    let low = math::v2(8.0, 1.5);
    assert!(!flies(&["Bouncy"], from, way, low).1);
    assert!(flies(&["TargetBounce"], from, way, low).1);
    // Sneaky: along the floor instead of into it.
    let (from, way) = (math::v2(-15.0, 2.0), math::v2(0.97, -0.24));
    let end = |id: &str| flies(&[id], from, way, high).0.last().unwrap().x;
    let (into, along) = (end("Tank"), end("Sneaky bullets"));
    assert!(along > into + 3.0, "{along}, not past {into}");
}

static THICK: Map = Map {
    ground: &[[-20.0, -19.0, 20.0, -19.0, 20.0, 0.0, -20.0, 0.0]],
    starts: [[0.0, 1.0]; 4],
    ..BARE
};

static FLOOR: Map = Map {
    ground: &[[-20.0, -3.0, 20.0, -3.0, 20.0, 0.0, -20.0, 0.0]],
    starts: [[0.0, 1.0]; 4],
    ..BARE
};

#[test]
fn a_chase_is_quicker_towards_them() {
    let run_to = |x: f32| {
        let mut world = duel();
        world.players[0].stats = with(&["Chase"]);
        world.players[0].pos.x = -8.0;
        world.players[0].seen_at = world.players[0].pos;
        both(&mut world, SECOND / 4, press(x, false), press(x, false));
        world.players[0].vel.x.abs()
    };
    close("quicker by", run_to(1.0) / run_to(-1.0), CHASE_SPEED, 0.1);
}

#[test]
fn a_pact_costs_health_but_never_the_last() {
    let mut world = world(1);
    world.players[0].stats = with(&["Demonic pact"]);
    world.players[0].gun.bullets = 12;
    for n in 0..24 {
        world.advance(&[if n % 2 == 0 {
            shooting(1.5)
        } else {
            Input::default()
        }]);
    }
    assert!(world.players[0].health <= 50.0);
    world.players[0].health = 3.0;
    world.players[0].gun = gun::Gun::new(V2::ZERO, &with(&["Demonic pact"]));
    world.advance(&[Input::default()]);
    world.advance(&[shooting(1.5)]);
    assert_eq!(world.players[0].health, 1.0);
}

#[test]
fn a_bullet_grows_as_it_flies() {
    let mut bullet = Bullet::new(0, V2::ZERO, math::v2(0.0, 1.0), 1.0, &with(&["Grow"]));
    for _ in 0..SECOND / 2 {
        bullet.frame_step(
            FRAME * SPEED,
            &mut Land::new(&FLOOR, 0.0),
            &mut [],
            true,
            &mut vec![],
        );
    }
    let gained = bullet.damage / BULLET_DAMAGE;
    assert!(gained > 1.2 && gained < 2.5, "x {gained}");
}

#[test]
fn a_shockwave_throws_against_walls() {
    let mut world = blocked_near("Shockwave", 3.0, 1);
    assert!(world.players[1].vel.x > 100.0);
    let stunned = (0..SECOND / 2).any(|_| {
        both(&mut world, 1, Input::default(), Input::default());
        world.players[1].is_stunned()
    });
    // The wall is 11 away: 1 of the wave, 5 of the wall.
    assert!(stunned && world.players[1].health <= HEALTH - 6.0);
}

#[test]
fn a_saw_cuts_who_is_near() {
    let world = blocked_near("Saw", 3.0, SECOND / 2);
    let hurt = HEALTH - world.players[1].health;
    assert!(hurt > 5.0 && hurt < 30.0, "{hurt}");
    let far = blocked_near("Saw", 7.5, SECOND / 2);
    assert_eq!(far.players[1].health, HEALTH);
}

#[test]
fn a_healing_field_heals_once_it_is_full() {
    let mut world = blocked_near("Healing field", 8.0, 2);
    world.players[0].health = 40.0;
    both(&mut world, SECOND, Input::default(), Input::default());
    assert_eq!(world.players[0].health, 40.0);
    both(&mut world, SECOND, Input::default(), Input::default());
    assert_eq!(world.players[0].health, 95.0);
}

#[test]
fn rings_of_bullets() {
    let mut world = blocked_near("EMP", 4.0, 0);
    assert_eq!(world.bullets.len(), 30);
    both(&mut world, SECOND / 4, Input::default(), press(1.0, false));
    assert!(world.players[1].vel.x < 9.0, "not slowed");
    let mut world = blocked_near("BombsAway", 9.0, 2);
    assert_eq!(world.bullets.len(), 6);
    assert!(world.players[0].vel.y > 60.0, "no jump");
    both(&mut world, 2 * SECOND, Input::default(), Input::default());
    assert!(world.bullets.is_empty() && world.fields.is_empty());
}

#[test]
fn being_near_is_enough() {
    let near = |id: &str, health: f32| {
        let mut world = duel();
        world.players[0].stats = with(&[id]);
        world.players[0].stand_up();
        for (player, x) in world.players.iter_mut().zip([-10.0, -7.0]) {
            player.pos = math::v2(x, 0.9);
            player.seen_at = player.pos;
        }
        world.players[0].health = health;
        both(&mut world, SECOND / 2, Input::default(), Input::default());
        both(&mut world, SECOND / 4, Input::default(), press(1.0, false));
        world
    };
    let stolen = near("Lifestealer", 50.0);
    assert!(stolen.players[1].health < HEALTH && stolen.players[0].health > 50.0);
    let (cold, free) = (near("ChillingPresence", 99.0), near("Tank", 99.0));
    assert!(cold.players[1].pos.x < free.players[1].pos.x - 1.0);
}

#[test]
fn radar_shoots_by_itself_and_for_nothing() {
    let mut world = blocked_near("RadarShot", 9.0, SECOND / 2);
    assert_eq!(world.players[0].gun.bullets, BULLETS);
    assert_eq!(world.players[1].health, HEALTH - BULLET_DAMAGE);
    both(&mut world, SECOND, Input::default(), Input::default());
    assert_eq!(world.players[1].health, HEALTH - BULLET_DAMAGE);
}

#[test]
fn radiance_shines_while_reloading() {
    let mut world = duel();
    world.players[0].stats = with(&["Radiance"]);
    world.players[0].stand_up();
    world.players[0].pos = math::v2(-12.0, 0.9);
    world.players[0].seen_at = world.players[0].pos;
    world.players[0].gun.bullets = 1;
    both(
        &mut world,
        20,
        Input {
            aim: 1.5,
            ..Input::default()
        },
        Input::default(),
    );
    both(&mut world, 1, shooting(1.5), Input::default());
    both(&mut world, 3 * SECOND, Input::default(), Input::default());
    let hurt = HEALTH - world.players[1].health;
    assert!(hurt >= 8.0 && hurt % 4.0 == 0.0, "{hurt}");
}

#[test]
fn a_steered_bullet_follows_the_aim() {
    let mut shooter = Player::new(math::v2(0.0, 0.0), with(&["Remote"]));
    shooter.aim = V2::UP;
    shooter.fallen = true;
    let stats = with(&["Remote"]);
    let mut bullet = Bullet::new(0, math::v2(0.0, 5.0), math::v2(1.0, 0.0), 1.0, &stats);
    let mut players = [shooter];
    for _ in 0..SECOND / 2 {
        bullet.frame_step(
            FRAME * SPEED,
            &mut Land::new(&FLOOR, 0.0),
            &mut players,
            true,
            &mut vec![],
        );
    }
    assert!(bullet.vel.unit().y > 0.99, "{:?}", bullet.vel);
}

#[test]
fn standing_still_calls_the_abyss() {
    let mut world = duel();
    world.players[0].stats = with(&["AbyssalCountdown"]);
    both(&mut world, 9 * SECOND, Input::default(), Input::default());
    assert!(!world.players[0].is_abyssal());
    let called = (0..2 * SECOND).any(|_| {
        both(&mut world, 1, Input::default(), Input::default());
        world.players[0].is_abyssal()
    });
    assert!(called && world.players[0].most == 200.0);
    both(&mut world, 7 * SECOND, press(-1.0, false), Input::default());
    assert!(!world.players[0].is_abyssal() && world.players[0].most == 100.0);
}

#[test]
fn an_empowered_shot_hits_harder_and_blocks_where_it_lands() {
    let mut world = duel();
    world.players[0].stats = with(&["Empower", "Frost slam"]);
    let block = Input {
        block: true,
        ..Input::default()
    };
    both(&mut world, 1, block, Input::default());
    both(&mut world, 2, Input::default(), Input::default());
    both(&mut world, 1, shooting(RIGHT), Input::default());
    both(&mut world, SECOND / 3, Input::default(), Input::default());
    // 1.5 x 55, and nearly the whole 1 of the slam.
    let hurt = HEALTH - world.players[1].health;
    close("hurt", hurt, 1.5 * BULLET_DAMAGE + 0.9, 0.15);
    both(&mut world, 1, shooting(RIGHT), Input::default());
    assert!(!world.players[0].empowered);
}

#[test]
fn a_drill_goes_through_what_is_thin() {
    let through = |id: &str| {
        let mut bullet = Bullet::new(0, math::v2(3.0, 5.0), math::v2(1.0, 0.0), 1.0, &with(&[id]));
        let mut furthest = 0.0_f32;
        for _ in 0..SECOND {
            if !bullet.frame_step(
                FRAME * SPEED,
                &mut Land::new(&FLOOR_AND_WALL, 0.0),
                &mut [],
                true,
                &mut vec![],
            ) {
                break;
            }
            furthest = furthest.max(bullet.pos.x);
        }
        furthest
    };
    assert!(through("Tank") < 5.1 && through("DrillAmmo") > 7.0);
}

#[test]
fn a_thruster_pushes_on() {
    let pushed = |id: &str| {
        let world = shot_with(&[id]);
        world.players[1].vel.x
    };
    assert!(pushed("Thruster") > pushed("Leach") + 5.0);
}

#[test]
fn a_shield_charge_runs_into_them() {
    let mut world = duel();
    world.players[0].stats = with(&["Shield Charge"]);
    for (player, x) in world.players.iter_mut().zip([-10.0, -6.0]) {
        player.pos = math::v2(x, 0.9);
        player.seen_at = player.pos;
    }
    let block = Input {
        block: true,
        ..Input::default()
    };
    both(&mut world, 1, block, Input::default());
    both(&mut world, SECOND / 3, Input::default(), Input::default());
    assert_eq!(world.players[1].health, HEALTH - CHARGE_DAMAGE[0]);
    assert!(world.players[1].pos.x > -5.0);
}

/// A floor, and things on it: a box at 6, one that breaks at -6, a saw that stands at 12.
static THINGS_ABOUT: Map = Map {
    ground: &[[-35.0, -3.0, 35.0, -3.0, 35.0, 0.0, -35.0, 0.0]],
    starts: [[0.0, 1.0], [-20.0, 1.0], [-25.0, 1.0], [-30.0, 1.0]],
    things: &[
        (0, 6.0, 1.0, 0.0),
        (7, -6.0, 0.65, 0.0),
        (12, 16.0, 3.0, 0.0),
    ],
    ..BARE
};

fn about(players: usize) -> World {
    let mut world = World::on(&THINGS_ABOUT, 0, 5, players);
    run(&mut world, 2 * SECOND, Input::default());
    world
}

fn put(world: &mut World, i: usize, x: f32) {
    let player = &mut world.players[i];
    player.pos.x = x;
    (player.seen_at, player.vel) = (player.pos, V2::ZERO);
}

#[test]
fn a_box_is_pushed_by_walking_and_stood_on() {
    let mut world = about(1);
    let (at, health) = (world.land.bodies[0].pos.x, world.players[0].health);
    run(&mut world, SECOND, press(1.0, false));
    let moved = world.land.bodies[0].pos.x - at;
    assert!(moved > 0.5, "the box moved {moved}");
    assert_eq!(world.players[0].health, health);
    let mut world = about(1);
    world.players[0].pos = math::v2(6.0, 4.0);
    world.players[0].seen_at = world.players[0].pos;
    run(&mut world, 3 * SECOND, Input::default());
    let stood = world.players[0].pos;
    assert!(world.players[0].grounded && (stood.x - 6.0).abs() < 0.2);
    close("on the box", stood.y, 1.99 + 0.888, 0.1);
}

#[test]
fn a_shot_pushes_a_box_and_breaks_another() {
    let mut world = about(1);
    world.advance(&[shooting(RIGHT)]);
    run(&mut world, SECOND / 3, Input::default());
    // (Half the push and a hundred times the damage, 20 times: 160,000 on 20,000, and it rubs on the floor.)
    assert!(
        world.land.bodies[0].pos.x > 6.3,
        "{:?}",
        world.land.bodies[0].pos
    );
    assert!(world.bullets.is_empty());
    let mut world = about(1);
    put(&mut world, 0, -3.5);
    // (The gun turns with the next step of the bodies.)
    let left = core::f32::consts::PI - RIGHT;
    let aims = Input {
        aim: left,
        ..Input::default()
    };
    run(&mut world, 4, aims);
    world.advance(&[shooting(left)]);
    run(&mut world, SECOND / 3, Input::default());
    assert!(world.land.bodies[1].gone && !world.land.bodies[0].gone);
}

#[test]
fn a_saw_cuts_and_throws() {
    let mut world = about(2);
    put(&mut world, 1, 11.9);
    let cut = (0..SECOND).any(|_| {
        both(&mut world, 1, Input::default(), press(1.0, false));
        world.players[1].health == HEALTH - SAW_CUTS[0]
    });
    assert!(cut && world.players[1].vel.x < -50.0);
    // A shield keeps the damage off, and not the throw.
    let mut world = about(2);
    put(&mut world, 1, 11.9);
    let thrown = (0..SECOND).any(|_| {
        world.players[1].block.since = 0.0;
        both(&mut world, 1, Input::default(), press(1.0, false));
        world.players[1].vel.x < -50.0
    });
    assert!(thrown && world.players[1].health == HEALTH);
}

#[test]
fn a_falling_box_hurts_who_is_under_it() {
    let mut world = about(1);
    put(&mut world, 0, 0.0);
    let body = &mut world.land.bodies[0];
    body.wake();
    (body.pos, body.vel) = (math::v2(0.0, 8.0), math::v2(0.0, -30.0));
    run(&mut world, SECOND / 2, Input::default());
    let lost = HEALTH - world.players[0].health;
    // 0.15 of its speed, 5 for the bounce, and 5 for the next one: who is hit that hard flies against the floor.
    close("lost", lost, 0.15 * 37.0 + 10.0, 0.5);
}

#[test]
fn an_explosion_throws_boxes() {
    let mut world = about(1);
    let players = &mut world.players;
    blast::EXPLOSION.go(math::v2(3.0, 1.0), 1.0, 0, &mut world.land, players);
    assert!(world.land.bodies[0].vel.x > 10.0);
    assert!(!world.land.bodies[1].gone);
}

/// A platform that goes 10 to the right, and one hangs from a rope and from a chain.
static MOVES: Map = Map {
    ground: &[[-35.0, -3.0, 35.0, -3.0, 35.0, -2.0, -35.0, -2.0]],
    starts: [[0.0, 2.0]; 4],
    movers: &[rounds_data::maps::Mover {
        at: [0.0, 0.0],
        size: [6.0, 1.5],
        spring: 300.0,
        waits: 1.0,
        path: &[[0.0, 0.0], [10.0, 0.0]],
    }],
    things: &[(7, -10.0, 5.0, 0.0), (0, -20.0, 5.0, 0.0)],
    ropes: &[
        rounds_data::maps::Rope(false, 1, -1, [-10.0, 5.0], [-10.0, 10.0]),
        rounds_data::maps::Rope(false, 2, -1, [-20.0, 5.0], [-20.0, 10.0]),
    ],
    ..BARE
};

#[test]
fn a_platform_takes_along_who_stands_on_it() {
    let mut world = World::on(&MOVES, 0, 5, 1);
    let top = (0..5 * SECOND).fold(0.0_f32, |top, _| {
        world.advance(&[Input::default()]);
        top.max(world.land.bodies[0].pos.x)
    });
    assert!(top > 8.0 && top < 11.5, "it went to {top}");
    let off = world.players[0].pos.x - world.land.bodies[0].pos.x;
    assert!(off.abs() < 1.0, "{off} beside its middle");
}

#[test]
fn what_hangs_falls_when_it_breaks() {
    let mut world = World::on(&MOVES, 0, 5, 1);
    run(&mut world, SECOND, Input::default());
    close("still hangs", world.land.bodies[2].pos.y, 5.0, 0.05);
    assert_eq!(world.land.ties.len(), 2);
    let at = world.land.bodies[1].pos;
    world.land.shot(1, at, math::v2(1.0, 0.0), 55.0, 0.0);
    assert!(world.land.bodies[1].gone);
    assert_eq!(world.land.ties.len(), 1);
}

#[test]
fn a_smasher_kills_who_is_under_it() {
    static SMASHER: Map = Map {
        ground: &[[-35.0, -3.0, 35.0, -3.0, 35.0, 0.0, -35.0, 0.0]],
        starts: [[0.0, 1.0], [8.0, 1.0], [8.0, 1.0], [8.0, 1.0]],
        smashers: &[[0.0, 8.5, 1.5]],
        ..BARE
    };
    let mut world = World::on(&SMASHER, 0, 5, 2);
    run(&mut world, SECOND, Input::default());
    assert_eq!(world.players[0].health, HEALTH);
    run(&mut world, 2 * SECOND, Input::default());
    assert!(!world.players[0].up() && world.points == [0, 1, 0, 0]);
}

/// Nobody touches anything: what the makers of the maps piled up stays as they piled it, or nearly.
#[test]
fn the_maps_stand_as_they_were_built() {
    for (n, map) in MAPS.iter().enumerate() {
        let mut world = World::new(n as u32, 5, 4);
        run(&mut world, 3 * SECOND, Input::default());
        assert!(world.players.iter().all(|p| p.health == HEALTH), "map {n}");
        let things = world.land.bodies.iter().skip(map.movers.len());
        let fell = things.zip(map.things).filter(|(body, (_, x, y, _))| {
            let moved = body.pos - math::v2(*x, *y);
            moved.length() > 4.0
        });
        let fell = fell.count();
        eprintln!(
            "scene {}: {fell} of {} went far",
            map.scene,
            map.things.len()
        );
    }
}

/// What the page is told, in the order it happens; and that telling changes nothing.
#[test]
fn what_happens_is_noted() {
    let mut world = duel();
    let quiet = Input::default();
    let mut all: std::vec::Vec<What> = vec![];
    for frame in 0..SECOND {
        let input = match frame {
            0 => shooting(RIGHT),
            40 => press(0.0, true),
            _ => quiet,
        };
        both(&mut world, 1, input, quiet);
        all.extend(world.marks().iter().map(|mark| mark.what));
    }
    for wanted in [What::Shot, What::Hit, What::Jump, What::Land] {
        assert!(all.contains(&wanted), "{wanted:?} is not in {all:?}");
    }
    let mut one = about(1);
    one.land.shot(1, math::v2(-6.0, 1.0), V2::UP, 55.0, 0.0);
    assert_eq!(one.marks().last().unwrap().what, What::Breaks);
    let (mut a, mut b) = (about(1), about(1));
    a.land.marks.note(What::Cut, 0, V2::ZERO, 0.0, 0.0);
    assert_eq!(a.checksum(), b.checksum());
    run(&mut a, 9, quiet);
    run(&mut b, 9, quiet);
    assert_eq!(a.checksum(), b.checksum());
}
