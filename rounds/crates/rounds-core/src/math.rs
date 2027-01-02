use core::ops::{Add, AddAssign, Mul, Neg, Sub, SubAssign};

#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct V2 {
    pub x: f32,
    pub y: f32,
}

pub const fn v2(x: f32, y: f32) -> V2 {
    V2 { x, y }
}

impl V2 {
    pub const ZERO: V2 = v2(0.0, 0.0);
    pub const UP: V2 = v2(0.0, 1.0);

    pub fn dot(self, o: V2) -> f32 {
        self.x * o.x + self.y * o.y
    }

    pub fn length(self) -> f32 {
        libm::sqrtf(self.dot(self))
    }

    /// Unity's: what is nearly nothing has no direction.
    pub fn unit(self) -> V2 {
        let length = self.length();
        if length > 1e-5 {
            self * (1.0 / length)
        } else {
            V2::ZERO
        }
    }

    /// Part of the way to `o`; never past it, as Unity's Lerp.
    pub fn towards(self, o: V2, part: f32) -> V2 {
        self + (o - self) * part.clamp(0.0, 1.0)
    }
}

impl From<[f32; 2]> for V2 {
    fn from([x, y]: [f32; 2]) -> V2 {
        v2(x, y)
    }
}

impl From<V2> for [f32; 2] {
    fn from(v: V2) -> [f32; 2] {
        [v.x, v.y]
    }
}

impl Add for V2 {
    type Output = V2;
    fn add(self, o: V2) -> V2 {
        v2(self.x + o.x, self.y + o.y)
    }
}

impl Sub for V2 {
    type Output = V2;
    fn sub(self, o: V2) -> V2 {
        v2(self.x - o.x, self.y - o.y)
    }
}

impl Mul<f32> for V2 {
    type Output = V2;
    fn mul(self, n: f32) -> V2 {
        v2(self.x * n, self.y * n)
    }
}

impl Neg for V2 {
    type Output = V2;
    fn neg(self) -> V2 {
        v2(-self.x, -self.y)
    }
}

impl AddAssign for V2 {
    fn add_assign(&mut self, o: V2) {
        *self = *self + o;
    }
}

impl SubAssign for V2 {
    fn sub_assign(&mut self, o: V2) {
        *self = *self - o;
    }
}

/// GeneralInput.MakeEightDirections: the nearest of 16 directions, whole strength. Nothing pressed stays nothing.
pub fn snap(direction: V2) -> V2 {
    const PARTS: [f32; 5] = [0.0, 0.382_683_43, 0.707_106_77, 0.923_879_5, 1.0];
    if direction == V2::ZERO {
        return V2::ZERO;
    }
    let mut best = (f32::NEG_INFINITY, V2::ZERO);
    for quarter in 0..4 {
        for step in 0..4 {
            // Counted from straight up, turning left, as the game counts.
            let (along, aside) = (PARTS[4 - step], PARTS[step]);
            let way = match quarter {
                0 => v2(-aside, along),
                1 => v2(-along, -aside),
                2 => v2(aside, -along),
                _ => v2(along, aside),
            };
            let near = way.dot(direction);
            if near > best.0 {
                best = (near, way);
            }
        }
    }
    best.1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keys_give_whole_directions() {
        assert_eq!(snap(V2::ZERO), V2::ZERO);
        assert_eq!(snap(v2(1.0, 0.0)), v2(1.0, 0.0));
        assert_eq!(snap(v2(-0.3, 0.0)), v2(-1.0, 0.0));
        assert_eq!(snap(v2(0.0, -1.0)), v2(0.0, -1.0));
        let both = snap(v2(1.0, 1.0));
        assert!((both.x - both.y).abs() < 1e-6 && (both.length() - 1.0).abs() < 1e-6);
    }
}
