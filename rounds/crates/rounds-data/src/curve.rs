/// A key of a Unity AnimationCurve: time, value, slope (none of the game's keys we use breaks its slope).
#[derive(Clone, Copy, Debug)]
pub struct Key(pub f32, pub f32, pub f32);

/// Unity's AnimationCurve: a cubic between two keys, and flat outside them.
#[derive(Clone, Copy, Debug)]
pub struct Curve(pub &'static [Key]);

impl Curve {
    pub fn at(&self, time: f32) -> f32 {
        let keys = self.0;
        let first = keys[0];
        if time <= first.0 {
            return first.1;
        }
        for pair in keys.windows(2) {
            let (Key(t0, v0, s0), Key(t1, v1, s1)) = (pair[0], pair[1]);
            if time < t1 {
                let long = t1 - t0;
                let t = (time - t0) / long;
                let (m0, m1) = (s0 * long, s1 * long);
                let (t2, t3) = (t * t, t * t * t);
                return (2.0 * t3 - 3.0 * t2 + 1.0) * v0
                    + (t3 - 2.0 * t2 + t) * m0
                    + (t3 - t2) * m1
                    + (3.0 * t2 - 2.0 * t3) * v1;
            }
        }
        keys[keys.len() - 1].1
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn goes_through_its_keys_and_stays_flat_outside() {
        let curve = Curve(&[Key(0.0, 1.0, 2.0), Key(2.0, 3.0, -1.0)]);
        assert_eq!(curve.at(-5.0), 1.0);
        assert_eq!(curve.at(0.0), 1.0);
        assert_eq!(curve.at(9.0), 3.0);
        // Halfway: the mean of the values, and an eighth of the difference of the slopes x the length.
        assert_eq!(curve.at(1.0), 2.0 + (2.0 - -1.0) * 2.0 / 8.0);
    }
}
