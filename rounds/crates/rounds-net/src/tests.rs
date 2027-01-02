//! Two sides of one game over a made-up line: slow, uneven, losing packets.

#![allow(clippy::needless_range_loop)] // `me` is a player here, not only a place in a list.

use super::*;
use rounds_core::Pcg32;

const MAP: u32 = 9;
const DELAY: u32 = 4;

/// What a player presses in a frame, the same whenever it is asked.
fn keys(player: u32, frame: u32) -> Input {
    let mut dice = Pcg32::new(u64::from(frame / 20), u64::from(player) + 1);
    Input {
        move_x: (dice.next_u32() % 3) as f32 - 1.0,
        move_y: 0.0,
        aim: (dice.next_u32() % 100) as f32 / 16.0,
        jump: dice.next_u32().is_multiple_of(3),
        shoot: dice.next_u32().is_multiple_of(2),
        block: dice.next_u32().is_multiple_of(5),
    }
}

struct Line {
    dice: Pcg32,
    /// When it arrives, at whom, and what.
    under_way: Vec<(u32, usize, Vec<u8>)>,
    slow: (u32, u32),
    lost_in_100: u32,
}

impl Line {
    fn send(&mut self, now: u32, to: usize, bytes: Vec<u8>) {
        if self.dice.next_u32() % 100 >= self.lost_in_100 {
            let at = now + self.slow.0 + self.dice.next_u32() % (self.slow.1 + 1);
            self.under_way.push((at, to, bytes));
        }
    }

    fn arrived(&mut self, now: u32) -> Vec<(usize, Vec<u8>)> {
        let (here, later) = self.under_way.drain(..).partition(|p| p.0 <= now);
        self.under_way = later;
        let here: Vec<(u32, usize, Vec<u8>)> = here;
        here.into_iter().map(|(_, to, bytes)| (to, bytes)).collect()
    }
}

/// Plays until both are at `frames` and know everything. Gives both sides.
fn play(frames: u32, slow: (u32, u32), lost_in_100: u32, seed: u64) -> [Session; 2] {
    let side = |me| Session::new(World::new(MAP, 5, 2), 2, me, DELAY);
    let mut sides = [side(0), side(1)];
    let mut line = Line {
        dice: Pcg32::new(seed, 9),
        under_way: Vec::new(),
        slow,
        lost_in_100,
    };
    for now in 0..40 * frames {
        for (to, bytes) in line.arrived(now) {
            sides[to].receive(&bytes);
        }
        for me in 0..2 {
            let frame = sides[me].frame();
            if frame < frames {
                sides[me].advance(&keys(me as u32, frame));
            }
            // Packets go 60 times a second, every third frame.
            if now % 3 == me as u32 {
                let bytes = sides[me].packet_for(1 - me);
                line.send(now, 1 - me, bytes);
            }
        }
        if sides.iter().all(|s| s.certain() >= frames) {
            return sides;
        }
    }
    panic!(
        "they never got there: {} {}",
        sides[0].frame, sides[1].frame
    );
}

/// What it has to come to: the same keys, played by one world that knows them all.
fn alone(frames: u32) -> u64 {
    let mut world = World::new(MAP, 5, 2);
    for frame in 0..frames {
        let input = |player| match frame.checked_sub(DELAY) {
            None => Packed::default().input(),
            Some(pressed) => Packed::new(&keys(player, pressed)).input(),
        };
        world.advance(&[input(0), input(1)]);
    }
    world.checksum()
}

#[test]
fn both_sides_come_to_the_same_world() {
    let wanted = alone(1500);
    // (A frame is 5.6 ms: 9 of them one way is a line of 100 ms there and back.)
    for (slow, lost) in [((0, 0), 0), ((9, 0), 0), ((9, 9), 5), ((20, 15), 20)] {
        let sides = play(1500, slow, lost, 3);
        for (i, side) in sides.iter().enumerate() {
            assert_eq!(side.world().checksum(), wanted, "side {i}, line {slow:?}");
            assert_eq!(side.parted(), None);
            assert!(side.mine.len() < 20 && side.saved.len() <= MOST_AHEAD as usize);
        }
        let again = sides[0].replayed();
        println!("line {slow:?}, {lost} in 100 lost: {again} of 1500 frames played again");
        assert_eq!(again > 0, slow.0 > DELAY);
    }
}

#[test]
fn a_world_that_parts_is_noticed() {
    let mut sides = [0, 1].map(|me| {
        // The second one's dice fall differently, which shows at the latest when the next map is drawn.
        Session::new(World::new(MAP, 5 + me as u32, 2), 2, me, DELAY)
    });
    for frame in 0..400 {
        for me in 0..2 {
            sides[me].advance(&keys(me as u32, frame));
            let bytes = sides[me].packet_for(1 - me);
            sides[1 - me].receive(&bytes);
        }
    }
    assert!(sides.iter().any(|s| s.parted().is_some()));
}

#[test]
fn nobody_runs_away_from_a_silent_line() {
    let mut side = Session::new(World::new(MAP, 5, 2), 2, 0, DELAY);
    let ran = (0..500).filter(|n| side.advance(&keys(0, *n))).count() as u32;
    assert_eq!(ran, MOST_AHEAD + DELAY);
}

#[test]
fn rubbish_from_the_line_changes_nothing() {
    let mut sides = play(200, (9, 0), 0, 3);
    let before = sides[0].world().checksum();
    let mut dice = Pcg32::new(8, 8);
    for n in 0..2000_usize {
        let mut bytes: Vec<u8> = (0..n % 90).map(|_| dice.next_u32() as u8).collect();
        if let Some(first) = bytes.first_mut() {
            *first = 0xA1;
        }
        sides[0].receive(&bytes);
    }
    assert_eq!(sides[0].world().checksum(), before);
}
