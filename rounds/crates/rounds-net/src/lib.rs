//! Playing with somebody far away, without waiting for them (rollback). Each side runs the whole game. What the other one
//! pressed is not known yet, so it is guessed: the same as before. When the truth comes and the guess was wrong, the game
//! goes back to that frame and plays it again up to now. Only what is pressed travels, never the state.
//!
//! No socket in here: packets out, packets in, as bytes. They may get lost, come twice or in the wrong order.

mod packet;

use packet::{Packed, Packet};
use rounds_core::World;
use rounds_data::Input;
use std::collections::VecDeque;

/// Further ahead of what is known of the others nobody runs: a quarter of a second. Then it waits for them.
pub const MOST_AHEAD: u32 = 45;
/// How often the two compare their worlds, in frames.
const COMPARE_EVERY: u32 = 90;

/// What one player has pressed, as far as it is known, and who knows it.
#[derive(Clone, Debug, Default)]
struct Pressed {
    /// The frame the first of `list` belongs to.
    from: u32,
    list: VecDeque<Packed>,
    /// For another player: how many frames of mine they have.
    has_mine: u32,
    /// For another player: the frame they were at, and how far they thought they were ahead of me.
    their_frame: u32,
    their_lead: i32,
}

impl Pressed {
    /// The first frame for which it is not known.
    fn known(&self) -> u32 {
        self.from + self.list.len() as u32
    }

    fn at(&self, frame: u32) -> Option<Packed> {
        let n = frame.checked_sub(self.from)?;
        self.list.get(n as usize).copied()
    }

    /// Known or guessed: the last that is known.
    fn guess(&self, frame: u32) -> Packed {
        self.at(frame)
            .or_else(|| self.list.back().copied())
            .unwrap_or_default()
    }
}

/// The two worlds are not the same any more. It must never happen; if it does, nothing after it can be trusted.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Parted {
    pub frame: u32,
}

pub struct Session {
    me: usize,
    world: World,
    /// The world before each frame from `saved_from` up to now.
    saved: VecDeque<World>,
    saved_from: u32,
    frame: u32,
    pressed: Vec<Pressed>,
    /// Checksums of frames that are certain: mine, until the other one's come.
    mine: VecDeque<(u32, u64)>,
    theirs: VecDeque<(u32, u64)>,
    parted: Option<Parted>,
    replayed: u32,
}

impl Session {
    /// `delay`: own keys count this many frames after they are pressed. That many fewer guesses for the other side.
    pub fn new(world: World, players: usize, me: usize, delay: u32) -> Session {
        let mut pressed = vec![Pressed::default(); players];
        // Nothing is pressed in the first frames of anybody: all have the same delay.
        for one in &mut pressed {
            one.list.extend(vec![Packed::default(); delay as usize]);
            one.has_mine = delay;
        }
        Session {
            me,
            world,
            saved: VecDeque::new(),
            saved_from: 0,
            frame: 0,
            pressed,
            mine: VecDeque::new(),
            theirs: VecDeque::new(),
            parted: None,
            replayed: 0,
        }
    }

    pub fn world(&self) -> &World {
        &self.world
    }

    pub fn frame(&self) -> u32 {
        self.frame
    }

    pub fn parted(&self) -> Option<Parted> {
        self.parted
    }

    /// How many frames were played again because of a wrong guess, since the start.
    pub fn replayed(&self) -> u32 {
        self.replayed
    }

    /// Before this frame everything is certain.
    fn certain(&self) -> u32 {
        let known = self.pressed.iter().map(Pressed::known).min();
        known.unwrap_or(0).min(self.frame)
    }

    fn others(&self) -> impl Iterator<Item = &Pressed> {
        let me = self.me;
        let others = self.pressed.iter().enumerate();
        others.filter(move |(i, _)| *i != me).map(|(_, p)| p)
    }

    /// One frame on. False: too far ahead of the others, nothing was played and the keys were not taken.
    pub fn advance(&mut self, input: &Input) -> bool {
        if self.frame >= self.certain() + MOST_AHEAD {
            return false;
        }
        self.pressed[self.me].list.push_back(Packed::new(input));
        self.play_one();
        true
    }

    fn play_one(&mut self) {
        let inputs: Vec<Input> = self
            .pressed
            .iter()
            .map(|p| p.guess(self.frame).input())
            .collect();
        self.saved.push_back(self.world.clone());
        self.world.advance(&inputs);
        self.frame += 1;
    }

    /// What to send to player `to` now. Everything they may not have yet, so a lost packet costs nothing.
    pub fn packet_for(&self, to: usize) -> Vec<u8> {
        let (mine, other) = (&self.pressed[self.me], &self.pressed[to]);
        let from = other.has_mine.max(mine.from);
        Packet {
            player: self.me as u8,
            frame: self.frame,
            lead: self.frame as i32 - other.their_frame as i32,
            has_yours: other.known(),
            from,
            pressed: (from..mine.known()).filter_map(|f| mine.at(f)).collect(),
            sum: self.mine.back().copied(),
        }
        .write()
    }

    /// A packet of another player. What can't be read is left alone.
    pub fn receive(&mut self, bytes: &[u8]) {
        let Some(packet) = Packet::read(bytes) else {
            return;
        };
        let who = packet.player as usize;
        if who >= self.pressed.len() || who == self.me {
            return;
        }
        // Nobody can know more of me than I have pressed, or be further than they may run.
        if packet.has_yours > self.pressed[self.me].known()
            || packet.from > self.pressed[who].known()
            || packet.pressed.len() > 4 * MOST_AHEAD as usize
        {
            return;
        }
        let frame = self.frame;
        let other = &mut self.pressed[who];
        other.has_mine = other.has_mine.max(packet.has_yours);
        if packet.frame >= other.their_frame {
            other.their_frame = packet.frame;
            other.their_lead = packet.lead;
        }
        let mut wrong_from = None;
        for (at, now) in (packet.from..).zip(packet.pressed) {
            if at < other.known() {
                continue;
            }
            let guessed = other.guess(at);
            other.list.push_back(now);
            if at < frame && guessed != now && wrong_from.is_none() {
                wrong_from = Some(at);
            }
        }
        if let Some(sum) = packet.sum {
            if self.theirs.back().is_none_or(|last| last.0 < sum.0) {
                self.theirs.push_back(sum);
            }
        }
        if let Some(at) = wrong_from {
            self.again_from(at);
        }
        self.settle();
    }

    fn again_from(&mut self, at: u32) {
        let now = self.frame;
        self.world = self.saved[(at - self.saved_from) as usize].clone();
        self.saved.truncate((at - self.saved_from) as usize);
        self.frame = at;
        while self.frame < now {
            self.play_one();
        }
        self.replayed += now - at;
    }

    /// What is certain is compared, and then forgotten.
    fn settle(&mut self) {
        let certain = self.certain();
        while self.saved_from < certain {
            if self.saved_from.is_multiple_of(COMPARE_EVERY) {
                if let Some(world) = self.saved.front() {
                    self.mine.push_back((self.saved_from, world.checksum()));
                }
            }
            self.saved.pop_front();
            self.saved_from += 1;
        }
        let me = self.me;
        let sent = self.others().map(|p| p.has_mine).min().unwrap_or(certain);
        for (i, p) in self.pressed.iter_mut().enumerate() {
            // (The last one known stays: guesses are made from it.)
            let until = if i == me { certain.min(sent) } else { certain };
            while p.from < until && p.list.len() > 1 {
                p.list.pop_front();
                p.from += 1;
            }
        }
        while let (Some(a), Some(b)) = (self.mine.front(), self.theirs.front()) {
            if a.0 < b.0 && self.mine.len() > 1 {
                self.mine.pop_front();
            } else if b.0 < a.0 {
                self.theirs.pop_front();
            } else if a.0 == b.0 {
                if a.1 != b.1 && self.parted.is_none() {
                    self.parted = Some(Parted { frame: a.0 });
                }
                self.theirs.pop_front();
            } else {
                break;
            }
        }
    }

    /// How many frames this side runs ahead of the others, half the way there counted for each. Above 0: run a little
    /// slower, so that both guess equally much.
    pub fn lead(&self) -> f32 {
        let lead = self
            .others()
            .map(|p| self.frame as i32 - p.their_frame as i32 - p.their_lead);
        lead.max().unwrap_or(0) as f32 / 2.0
    }

    pub fn me(&self) -> usize {
        self.me
    }
}

#[cfg(test)]
mod tests;
