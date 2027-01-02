//! What Unity's Physics2D answers for the game's questions: a ray, and the nearest place of a shape. Ground is a box of
//! four corners, a player a circle.

use crate::math::V2;
use rounds_data::maps::Corners;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Hit {
    pub far: f32,
    pub point: V2,
    pub normal: V2,
}

impl Hit {
    /// A ray that starts inside a shape hits it at once, and the normal looks back along the ray.
    fn inside(from: V2, way: V2) -> Hit {
        Hit {
            far: 0.0,
            point: from,
            normal: -way,
        }
    }
}

fn corner(box_: &Corners, i: usize) -> V2 {
    V2 {
        x: box_[i % 4 * 2],
        y: box_[i % 4 * 2 + 1],
    }
}

/// `way` has length 1.
pub fn ray_box(box_: &Corners, from: V2, way: V2, longest: f32) -> Option<Hit> {
    let (mut enter, mut leave, mut normal) = (0.0, longest, None);
    for i in 0..4 {
        let (a, b) = (corner(box_, i), corner(box_, i + 1));
        let out = V2 {
            x: b.y - a.y,
            y: a.x - b.x,
        }
        .unit();
        let (speed, gap) = (out.dot(way), out.dot(a - from));
        if speed == 0.0 {
            if gap < 0.0 {
                return None;
            }
            continue;
        }
        let at = gap / speed;
        if speed < 0.0 && at > enter {
            (enter, normal) = (at, Some(out));
        } else if speed > 0.0 && at < leave {
            leave = at;
        }
        if enter > leave || leave < 0.0 {
            return None;
        }
    }
    Some(match normal {
        Some(normal) => Hit {
            far: enter,
            point: from + way * enter,
            normal,
        },
        None => Hit::inside(from, way),
    })
}

/// `way` has length 1.
pub fn ray_circle(middle: V2, radius: f32, from: V2, way: V2, longest: f32) -> Option<Hit> {
    let to = middle - from;
    if to.dot(to) <= radius * radius {
        return Some(Hit::inside(from, way));
    }
    let along = to.dot(way);
    let under = radius * radius - (to.dot(to) - along * along);
    if along <= 0.0 || under < 0.0 {
        return None;
    }
    let far = along - libm::sqrtf(under);
    let point = from + way * far;
    (far <= longest).then(|| Hit {
        far,
        point,
        normal: (point - middle).unit(),
    })
}

/// The place of the box nearest to `from`; `from` itself when it is inside.
pub fn nearest_of_box(box_: &Corners, from: V2) -> V2 {
    let (mut best, mut inside) = ((f32::INFINITY, from), true);
    for i in 0..4 {
        let (a, b) = (corner(box_, i), corner(box_, i + 1));
        let (side, to) = (b - a, from - a);
        inside &= side.x * to.y - side.y * to.x >= 0.0;
        let place = a + side * (to.dot(side) / side.dot(side)).clamp(0.0, 1.0);
        let gap = from - place;
        if gap.dot(gap) < best.0 {
            best = (gap.dot(gap), place);
        }
    }
    if inside {
        from
    } else {
        best.1
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::math::v2;

    const BOX: Corners = [0.0, 0.0, 4.0, 0.0, 4.0, 2.0, 0.0, 2.0];

    #[test]
    fn a_ray_finds_the_side_it_meets() {
        let hit = ray_box(&BOX, v2(1.0, 5.0), v2(0.0, -1.0), 9.0).unwrap();
        assert_eq!(hit.far, 3.0);
        assert_eq!((hit.point, hit.normal), (v2(1.0, 2.0), V2::UP));
        assert_eq!(ray_box(&BOX, v2(1.0, 5.0), v2(0.0, -1.0), 2.9), None);
        assert_eq!(ray_box(&BOX, v2(5.0, 5.0), v2(0.0, -1.0), 9.0), None);
        assert_eq!(ray_box(&BOX, v2(1.0, 5.0), v2(0.0, 1.0), 9.0), None);
        let inside = ray_box(&BOX, v2(1.0, 1.0), v2(1.0, 0.0), 9.0).unwrap();
        assert_eq!((inside.far, inside.normal), (0.0, v2(-1.0, 0.0)));
    }

    #[test]
    fn a_ray_finds_a_circle() {
        let hit = ray_circle(v2(5.0, 0.0), 1.0, V2::ZERO, v2(1.0, 0.0), 9.0).unwrap();
        assert_eq!((hit.far, hit.normal), (4.0, v2(-1.0, 0.0)));
        assert!(ray_circle(v2(5.0, 0.0), 1.0, V2::ZERO, v2(-1.0, 0.0), 9.0).is_none());
        assert!(ray_circle(v2(5.0, 1.1), 1.0, V2::ZERO, v2(1.0, 0.0), 9.0).is_none());
    }

    #[test]
    fn the_nearest_place() {
        assert_eq!(nearest_of_box(&BOX, v2(1.0, 7.0)), v2(1.0, 2.0));
        assert_eq!(nearest_of_box(&BOX, v2(-3.0, 9.0)), v2(0.0, 2.0));
        assert_eq!(nearest_of_box(&BOX, v2(1.0, 1.0)), v2(1.0, 1.0));
    }
}
