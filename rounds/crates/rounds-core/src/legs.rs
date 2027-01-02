//! IkLeg: where a foot stands, and when it takes a step. Not only for show: a leg's hip is where the spring that holds
//! the body looks down from, and its steps make the body bob.

use crate::{
    checksum::Checksum,
    math::{v2, V2},
    player::{Around, Thing},
};
use rounds_data::numbers::*;

/// A place on something that may move, kept from its middle.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Hold {
    on: Thing,
    from_middle: V2,
}

impl Hold {
    fn new(on: Thing, place: V2, around: &Around) -> Hold {
        let middle = middle(on, around).unwrap_or(V2::ZERO);
        Hold {
            on,
            from_middle: place - middle,
        }
    }
}

/// None: a player who is gone.
fn middle(on: Thing, around: &Around) -> Option<V2> {
    match on {
        Thing::Ground => Some(V2::ZERO),
        Thing::Player(i) => around.others.iter().find(|o| o.0 == i).map(|o| o.1),
    }
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Leg {
    /// 1 for the left one, -1 for its mirror image.
    side: f32,
    pub hip: V2,
    pub foot: V2,
    /// The foot stands; otherwise it is in a step.
    pub down: bool,
    down_time: f32,
    step_time: f32,
    /// The foothold ahead, and the one the foot is on, in the world too.
    ahead: Option<Hold>,
    ahead_at: V2,
    held: Option<Hold>,
    held_at: V2,
    /// How far the body moves in a step of it, smoothed: the foot looks that far ahead.
    drift: V2,
    body_was: V2,
}

fn mirrored(side: f32, [x, y]: [f32; 2]) -> V2 {
    v2(x * side, y)
}

impl Leg {
    pub fn new(body: V2, side: f32) -> Leg {
        Leg {
            side,
            hip: body + mirrored(side, HIP) * SCALE,
            foot: body + mirrored(side, FOOT) * FOOT_HANGS,
            down: true,
            down_time: 0.0,
            step_time: 0.0,
            ahead: None,
            ahead_at: V2::ZERO,
            held: None,
            held_at: V2::ZERO,
            drift: V2::ZERO,
            body_was: body,
        }
    }

    /// How far its step is; nothing when it stands.
    pub fn stepping(&self) -> f32 {
        if self.down {
            0.0
        } else {
            self.step_time
        }
    }

    /// FixedUpdate. (The time in it is the drawn frame's, in the game too.)
    pub fn body_step(&mut self, body: V2, speed: f32) {
        let moved = body - self.body_was;
        self.drift = self.drift.towards(moved, FRAME * speed * STEP_SMOOTH);
        self.drift.y = 0.0;
        self.body_was = body;
    }

    /// LateUpdate
    pub fn late_step(
        &mut self,
        around: &Around,
        body: V2,
        vel: V2,
        scale: f32,
        grounded: bool,
        other_down: bool,
    ) {
        // DoRayCast
        let ahead = self.drift * STEP_AHEAD;
        let from = body + mirrored(self.side, [STEP_RAY_X, 0.0]);
        let longest = LEG_LENGTH * STEP_RAY * scale + ahead.length();
        if let Some((on, hit)) = around.ray(from, ahead - V2::UP, longest, |_| true) {
            let landed = self.ahead.is_none();
            self.ahead = Some(Hold::new(on, hit.point, around));
            if landed {
                self.end_step(around);
            }
        }
        let place = |hold: Option<Hold>| {
            let hold = hold?;
            Some(middle(hold.on, around)? + hold.from_middle)
        };
        self.ahead_at = place(self.ahead).unwrap_or(self.ahead_at);
        self.take_step(vel, scale, other_down, around);
        self.held_at = place(self.held).unwrap_or(self.held_at);

        // SetFootPos
        if !grounded {
            let hangs = body + mirrored(self.side, FOOT) * (FOOT_HANGS * scale);
            let to = hangs + vel * FOOT_TRAILS;
            self.foot = self.foot.towards(to, FRAME * around.speed * STEP_SMOOTH);
            self.ahead = None;
        } else if self.ahead.is_some() {
            self.foot = if self.down {
                self.held_at
            } else {
                self.held_at
                    .towards(self.ahead_at, STEP_FORWARD.at(self.step_time))
                    + V2::UP * STEP_UP.at(self.step_time)
            };
        }
        // Apply
        self.hip = body + mirrored(self.side, HIP) * scale;
    }

    fn end_step(&mut self, around: &Around) {
        if let Some(hold) = self.ahead {
            self.held = Some(hold);
            if let Some(middle) = middle(hold.on, around) {
                self.held_at = middle + hold.from_middle;
            }
        }
    }

    /// DoStep
    fn take_step(&mut self, vel: V2, scale: f32, other_down: bool, around: &Around) {
        let time = FRAME * around.speed * STEP_SPEED / scale;
        if self.down {
            self.down_time += time;
            let lost = (self.foot - self.hip).length() > LEG_LENGTH * STEP_LOST;
            if self.down_time > 1.0 && other_down && (vel.x.abs() > STEP_WALKING || lost) {
                self.down_time = 0.0;
                self.down = false;
            }
        } else {
            self.step_time += time;
            if self.step_time > 1.0 {
                self.end_step(around);
                self.step_time = 0.0;
                self.down = true;
            }
        }
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Leg {
            side,
            hip,
            foot,
            down,
            down_time,
            step_time,
            ahead,
            ahead_at,
            held,
            held_at,
            drift,
            body_was,
        } = self;
        for v in [hip, foot, ahead_at, held_at, drift, body_was] {
            sum.vec2(&(*v).into());
        }
        for n in [side, down_time, step_time] {
            sum.f32(*n);
        }
        sum.u32(u32::from(*down));
        for hold in [ahead, held] {
            let (on, from_middle) = match hold {
                None => (0, V2::ZERO),
                Some(Hold { on, from_middle }) => match on {
                    Thing::Ground => (1, *from_middle),
                    Thing::Player(i) => (i + 2, *from_middle),
                },
            };
            sum.u32(on);
            sum.vec2(&from_middle.into());
        }
    }
}
