//! What has just happened, for the eye and the ear: a shot, a hit, a box that breaks. Written down in each frame anew. The
//! game never reads it, and it isn't part of its state: two games that are the same may have noted different things.

use crate::math::V2;
use alloc::vec::Vec;

/// What it was. The numbers go to the page (`public/rounds/effects.js`).
#[derive(Clone, Copy, Debug, PartialEq)]
#[repr(u8)]
pub enum What {
    /// `who` fired; `a` which way, `b` the damage of a bullet.
    Shot = 0,
    /// A bullet hit `who`; `a` which way it flew, `b` its damage.
    Hit = 1,
    /// A bullet ended on the map; `a` which way the ground faces, `b` its damage.
    Ends = 2,
    /// A card's blast; `who` is its `Does::number`, `a` how far it reaches, `b` whose it is.
    Blast = 3,
    Jump = 4,
    /// `a`: how long they had been in the air.
    Land = 5,
    Block = 6,
    /// A bullet on `who`'s shield.
    Shielded = 7,
    Dies = 8,
    /// A box; `a` its size, `b` how it is turned.
    Breaks = 9,
    /// A bullet off a wall.
    Bounces = 10,
    /// A saw; `who` is -1 when it cut a box.
    Cut = 11,
    /// Two things knock together; `a` how hard.
    Thud = 12,
    Smash = 13,
    /// `who` left here, and is at `a`, `b` now.
    Teleport = 14,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Mark {
    pub what: What,
    pub who: i32,
    pub at: [f32; 2],
    pub a: f32,
    pub b: f32,
}

#[derive(Clone, Debug, Default)]
pub(crate) struct Marks(pub Vec<Mark>);

impl Marks {
    pub fn note(&mut self, what: What, who: i32, at: V2, a: f32, b: f32) {
        self.0.push(Mark {
            what,
            who,
            at: at.into(),
            a,
            b,
        });
    }
}

/// Which way something points, for the page.
pub(crate) fn angle(way: V2) -> f32 {
    libm::atan2f(way.y, way.x)
}
