//! What every other crate reads: what a player presses, what a trace holds, the game's numbers and its maps.
#![no_std]

extern crate alloc;

pub mod cards;
mod curve;
pub mod maps;
pub mod numbers;

pub use curve::{Curve, Key};

use alloc::{collections::BTreeMap, string::String, vec::Vec};
use serde::{Deserialize, Serialize};

/// Goes up whenever the shape of a trace changes; a trace of another version is refused, not guessed at.
pub const TRACE_SCHEMA: u32 = 3;

/// One player's buttons for one drawn frame of the game.
#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Input {
    /// Which way the keys or the stick point, right and up. Only the direction counts: the game turns it into one of 16,
    /// at full strength.
    pub move_x: f32,
    pub move_y: f32,
    /// Radians, 0 = right, counter-clockwise.
    pub aim: f32,
    pub jump: bool,
    pub shoot: bool,
    pub block: bool,
}

/// A recorded run: how it started, then every drawn frame.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Trace {
    pub schema: u32,
    /// Where it came from, in words.
    pub source: String,
    /// Seconds per drawn frame.
    pub frame_time: f32,
    /// Which of the maps.
    pub map: u32,
    /// Whether cards are dealt.
    pub cards: bool,
    pub seed: u32,
    pub frames: Vec<Frame>,
}

/// One tick: what was pressed, and the state after it.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Frame {
    pub tick: u32,
    pub inputs: Vec<Input>,
    /// How many random numbers have been drawn since the start.
    pub rng_draws: u32,
    pub players: Vec<PlayerState>,
    pub projectiles: Vec<ProjectileState>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct PlayerState {
    pub pos: [f32; 2],
    pub vel: [f32; 2],
    pub grounded: bool,
    pub blocking: bool,
    pub hp: f32,
    /// Card ids, in the order they were picked.
    pub cards: Vec<String>,
    /// The resolved stats, by name.
    pub stats: BTreeMap<String, f32>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ProjectileState {
    pub owner: u32,
    pub pos: [f32; 2],
    pub vel: [f32; 2],
}
