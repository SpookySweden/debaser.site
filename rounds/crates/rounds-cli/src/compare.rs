//! The judge: two traces side by side, and the first place where they part.

use rounds_data::{Frame, PlayerState, ProjectileState, Trace};
use std::fmt::{self, Debug, Display};

#[derive(Debug, PartialEq)]
pub struct Difference {
    /// None: in what comes before the first frame.
    pub tick: Option<u32>,
    pub field: String,
    pub expected: String,
    pub got: String,
}

impl Display for Difference {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self.tick {
            Some(tick) => write!(f, "frame {tick}")?,
            None => write!(f, "before the first frame")?,
        }
        write!(
            f,
            ", {}: expected {}, got {}",
            self.field, self.expected, self.got
        )
    }
}

/// A field and its two values, as soon as they differ.
type Found = Result<(), (String, String, String)>;

fn same<T: PartialEq + Debug>(field: impl Display, expected: &T, got: &T) -> Found {
    if expected == got {
        return Ok(());
    }
    Err((
        field.to_string(),
        format!("{expected:?}"),
        format!("{got:?}"),
    ))
}

/// Within epsilon. Asked this way round, "not a number" is never near anything.
fn near(field: impl Display, expected: f32, got: f32, epsilon: f32) -> Found {
    if (expected - got).abs() <= epsilon {
        return Ok(());
    }
    same(&field, &expected, &got)?;
    Ok(())
}

fn near2(field: impl Display, expected: &[f32; 2], got: &[f32; 2], epsilon: f32) -> Found {
    near(format_args!("{field}.x"), expected[0], got[0], epsilon)?;
    near(format_args!("{field}.y"), expected[1], got[1], epsilon)
}

fn player(at: &str, expected: &PlayerState, got: &PlayerState, epsilon: f32) -> Found {
    let PlayerState {
        pos,
        vel,
        grounded,
        blocking,
        hp,
        cards,
        stats,
    } = expected;
    near2(format_args!("{at}.pos"), pos, &got.pos, epsilon)?;
    near2(format_args!("{at}.vel"), vel, &got.vel, epsilon)?;
    same(format_args!("{at}.grounded"), grounded, &got.grounded)?;
    same(format_args!("{at}.blocking"), blocking, &got.blocking)?;
    near(format_args!("{at}.hp"), *hp, got.hp, epsilon)?;
    same(format_args!("{at}.cards"), cards, &got.cards)?;
    let names = |p: &PlayerState| p.stats.keys().cloned().collect::<Vec<_>>();
    same(format_args!("{at}.stats"), &names(expected), &names(got))?;
    for (name, value) in stats {
        near(
            format_args!("{at}.stats.{name}"),
            *value,
            got.stats[name],
            epsilon,
        )?;
    }
    Ok(())
}

fn projectile(at: &str, expected: &ProjectileState, got: &ProjectileState, epsilon: f32) -> Found {
    let ProjectileState { owner, pos, vel } = expected;
    same(format_args!("{at}.owner"), owner, &got.owner)?;
    near2(format_args!("{at}.pos"), pos, &got.pos, epsilon)?;
    near2(format_args!("{at}.vel"), vel, &got.vel, epsilon)
}

/// Every field taken apart by name, so that a new one can't be left out of the judging unseen.
fn frame(expected: &Frame, got: &Frame, epsilon: f32) -> Found {
    let Frame {
        tick,
        inputs,
        rng_draws,
        players,
        projectiles,
    } = expected;
    same("tick", tick, &got.tick)?;
    same("inputs", inputs, &got.inputs)?;
    same("rng_draws", rng_draws, &got.rng_draws)?;
    same("players.length", &players.len(), &got.players.len())?;
    for (i, (a, b)) in players.iter().zip(&got.players).enumerate() {
        player(&format!("players[{i}]"), a, b, epsilon)?;
    }
    same(
        "projectiles.length",
        &projectiles.len(),
        &got.projectiles.len(),
    )?;
    for (i, (a, b)) in projectiles.iter().zip(&got.projectiles).enumerate() {
        projectile(&format!("projectiles[{i}]"), a, b, epsilon)?;
    }
    Ok(())
}

pub fn first_difference(expected: &Trace, got: &Trace, epsilon: f32) -> Option<Difference> {
    let at = |tick, (field, expected, got)| Difference {
        tick,
        field,
        expected,
        got,
    };
    let Trace {
        schema,
        source: _,
        frame_time,
        map,
        cards,
        seed,
        frames,
    } = expected;
    let start = same("schema", schema, &got.schema)
        .and_then(|()| same("frame_time", frame_time, &got.frame_time))
        .and_then(|()| same("map", map, &got.map))
        .and_then(|()| same("cards", cards, &got.cards))
        .and_then(|()| same("seed", seed, &got.seed));
    if let Err(found) = start {
        return Some(at(None, found));
    }
    for (a, b) in frames.iter().zip(&got.frames) {
        if let Err(found) = frame(a, b, epsilon) {
            return Some(at(Some(a.tick), found));
        }
    }
    // One of them stops early: the first frame only the other has.
    let (ours, theirs) = (frames.len(), got.frames.len());
    let extra = frames.get(theirs).or_else(|| got.frames.get(ours))?;
    Some(at(
        Some(extra.tick),
        ("frames.length".into(), ours.to_string(), theirs.to_string()),
    ))
}
