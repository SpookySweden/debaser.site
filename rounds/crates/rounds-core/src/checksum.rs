/// FNV-1a, 64 bits: small, the same everywhere, good enough to tell two states apart.
pub struct Checksum(u64);

impl Checksum {
    pub fn new() -> Checksum {
        Checksum(0xcbf2_9ce4_8422_2325)
    }

    fn bytes(&mut self, bytes: &[u8]) {
        for byte in bytes {
            self.0 = (self.0 ^ u64::from(*byte)).wrapping_mul(0x0000_0100_0000_01b3);
        }
    }

    pub fn u32(&mut self, n: u32) {
        self.bytes(&n.to_le_bytes());
    }

    pub fn u64(&mut self, n: u64) {
        self.bytes(&n.to_le_bytes());
    }

    /// Bit for bit, but for "not a number": its bits are the one thing in float arithmetic a target may choose.
    pub fn f32(&mut self, n: f32) {
        self.u32(if n.is_nan() { 0x7fc0_0000 } else { n.to_bits() });
    }

    pub fn vec2(&mut self, v: &[f32; 2]) {
        self.f32(v[0]);
        self.f32(v[1]);
    }

    pub fn finish(self) -> u64 {
        self.0
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn is_the_published_fnv_1a() {
        let mut sum = Checksum::new();
        sum.bytes(b"foobar");
        assert_eq!(sum.finish(), 0x8594_4171_f739_67e8);
    }
}
