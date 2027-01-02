//! What travels, as few bytes as it can be: three for each frame of keys.

use rounds_data::Input;
use std::f32::consts::TAU;

/// The keys of one frame. Both sides play from this, the one who pressed them too, so both play the same.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Packed {
    /// Bits: 0 jump, 1 shoot, 2 block; 3 to 7 the direction, 0 for none, else 1 to 16 around the circle.
    keys: u8,
    /// The aim, in 65536 parts of the circle.
    aim: u16,
}

const AROUND: f32 = 16.0;

impl Packed {
    pub fn new(input: &Input) -> Packed {
        let way = if input.move_x == 0.0 && input.move_y == 0.0 {
            0
        } else {
            let turn = (input.move_y.atan2(input.move_x) / TAU).rem_euclid(1.0);
            (turn * AROUND).round() as u8 % AROUND as u8 + 1
        };
        let bit = |on: bool, n: u8| u8::from(on) << n;
        Packed {
            keys: bit(input.jump, 0) | bit(input.shoot, 1) | bit(input.block, 2) | way << 3,
            aim: ((input.aim / TAU).rem_euclid(1.0) * 65536.0) as u32 as u16,
        }
    }

    pub fn input(self) -> Input {
        // (The world turns any direction into the nearest of its 16, so a table of whole numbers is exact enough.)
        const WAYS: [[f32; 2]; 5] = [
            [1.0, 0.0],
            [0.92, 0.38],
            [0.71, 0.71],
            [0.38, 0.92],
            [0.0, 1.0],
        ];
        let way = self.keys >> 3;
        let [move_x, move_y] = match way.checked_sub(1) {
            None => [0.0, 0.0],
            Some(n) => {
                let [x, y] = WAYS[usize::from(n % 4)];
                match n / 4 {
                    0 => [x, y],
                    1 => [-y, x],
                    2 => [-x, -y],
                    _ => [y, -x],
                }
            }
        };
        Input {
            move_x,
            move_y,
            aim: f32::from(self.aim) / 65536.0 * TAU,
            jump: self.keys & 1 != 0,
            shoot: self.keys & 2 != 0,
            block: self.keys & 4 != 0,
        }
    }
}

#[derive(Clone, Debug, PartialEq)]
pub struct Packet {
    pub player: u8,
    pub frame: u32,
    pub lead: i32,
    /// How many frames of the receiver's keys the sender has.
    pub has_yours: u32,
    pub from: u32,
    pub pressed: Vec<Packed>,
    /// A frame that is certain, and the checksum of the world before it.
    pub sum: Option<(u32, u64)>,
}

/// The first byte of every packet: another shape of them gets another one.
const SHAPE: u8 = 0xA1;

impl Packet {
    pub fn write(&self) -> Vec<u8> {
        let mut out = vec![SHAPE, self.player];
        out.extend(self.frame.to_le_bytes());
        out.extend(self.lead.to_le_bytes());
        out.extend(self.has_yours.to_le_bytes());
        out.extend(self.from.to_le_bytes());
        let (frame, sum) = self.sum.unwrap_or((u32::MAX, 0));
        out.extend(frame.to_le_bytes());
        out.extend(sum.to_le_bytes());
        for one in &self.pressed {
            out.push(one.keys);
            out.extend(one.aim.to_le_bytes());
        }
        out
    }

    pub fn read(bytes: &[u8]) -> Option<Packet> {
        fn take<const N: usize>(rest: &mut &[u8]) -> Option<[u8; N]> {
            let (head, tail) = rest.split_first_chunk::<N>()?;
            *rest = tail;
            Some(*head)
        }
        let mut rest = bytes;
        let [shape, player] = take::<2>(&mut rest)?;
        if shape != SHAPE {
            return None;
        }
        let frame = u32::from_le_bytes(take(&mut rest)?);
        let lead = i32::from_le_bytes(take(&mut rest)?);
        let has_yours = u32::from_le_bytes(take(&mut rest)?);
        let from = u32::from_le_bytes(take(&mut rest)?);
        let sum = (
            u32::from_le_bytes(take(&mut rest)?),
            u64::from_le_bytes(take(&mut rest)?),
        );
        let (pressed, over) = rest.as_chunks::<3>();
        if !over.is_empty() {
            return None;
        }
        let pressed = pressed.iter().map(|[keys, a, b]| Packed {
            keys: *keys,
            aim: u16::from_le_bytes([*a, *b]),
        });
        Some(Packet {
            player,
            frame,
            lead,
            has_yours,
            from,
            pressed: pressed.collect(),
            sum: (sum.0 != u32::MAX).then_some(sum),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_packet_is_read_as_it_was_written_and_rubbish_is_not() {
        let packet = Packet {
            player: 1,
            frame: 700,
            lead: -3,
            has_yours: 690,
            from: 695,
            pressed: vec![Packed { keys: 9, aim: 77 }; 5],
            sum: Some((630, u64::MAX - 4)),
        };
        let bytes = packet.write();
        assert_eq!(Packet::read(&bytes), Some(packet.clone()));
        let none = Packet {
            sum: None,
            pressed: vec![],
            ..packet
        };
        assert_eq!(Packet::read(&none.write()), Some(none));
        for end in 0..30 {
            assert_eq!(Packet::read(&bytes[..end]), None, "cut at {end}");
        }
        assert_eq!(Packet::read(&bytes[1..]), None);
    }

    #[test]
    fn keys_stay_what_they_are() {
        for (x, y) in [(1.0, 0.0), (-1.0, 0.0), (0.0, 1.0), (0.0, -1.0), (0.0, 0.0)] {
            let input = Input {
                move_x: x,
                move_y: y,
                shoot: true,
                ..Input::default()
            };
            let back = Packed::new(&input).input();
            assert_eq!((back.move_x, back.move_y), (x, y));
            assert!(back.shoot && !back.jump && !back.block);
        }
        for n in 0..100 {
            let aim = n as f32 * 0.0628 - 3.0;
            let input = Input {
                aim,
                ..Input::default()
            };
            let back = Packed::new(&input).input().aim;
            let apart = (back - aim).rem_euclid(TAU);
            assert!(apart.min(TAU - apart) < 2e-4, "{aim} came back as {back}");
        }
    }
}
