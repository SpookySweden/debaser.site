//! One player's body: what the game's scripts on a player do to it, in the order the game runs them. Each part says which
//! class it is. Mass falls out of every sum here: what pushes the body is always multiplied by it first.

use crate::{
    checksum::Checksum,
    gun::{Block, Gun},
    legs::Leg,
    math::{snap, v2, V2},
    shapes::{self, Hit},
};
use rounds_data::{maps::Map, numbers::*, Input};

/// What the scripts read from GeneralInput. Bodies move on what was pressed in the frame before.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub(crate) struct Keys {
    pub direction: V2,
    pub jump: bool,
    pub jump_now: bool,
    pub shoot: bool,
    pub shoot_now: bool,
    pub block: bool,
    pub block_now: bool,
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Player {
    pub start: V2,
    pub keys: Keys,
    pub pos: V2,
    /// Where the body was before its last step, so that a picture between two steps can be drawn.
    pub was: V2,
    pub vel: V2,
    pub scale: f32,
    pub health: f32,
    pub fallen: bool,

    pub grounded: bool,
    pub touched_ground: bool,
    pub since_ground: f32,
    pub since_jump: f32,
    pub jumps: i32,

    pub on_wall: bool,
    pub touched_wall: bool,
    pub since_wall: f32,
    pub wall_gap: f32,
    pub wall_normal: V2,

    pub seen_at: V2,
    pub through_walls: i32,
    pub since_edge: f32,
    pub legs: [Leg; 2],
    /// Where the player aims, lifted a little, of length 1.
    pub aim: V2,
    pub gun: Gun,
    pub block: Block,
}

/// Everything else a body can meet: the ground, and the other players who are up.
pub(crate) struct Around<'a> {
    pub map: &'static Map,
    /// How fast the game's time goes now (TimeHandler.timeScale).
    pub speed: f32,
    pub others: &'a [(u32, V2, f32)],
}

/// What a ray met.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) enum Thing {
    Ground,
    Player(u32),
}

impl Around<'_> {
    /// The nearest thing along the ray that passes `keep`.
    pub fn ray(
        &self,
        from: V2,
        way: V2,
        longest: f32,
        keep: impl Fn(&Hit) -> bool,
    ) -> Option<(Thing, Hit)> {
        let way = way.unit();
        if way == V2::ZERO {
            return None;
        }
        let ground = self
            .map
            .ground
            .iter()
            .map(|b| (Thing::Ground, shapes::ray_box(b, from, way, longest)));
        let players = self.others.iter().map(|(i, middle, radius)| {
            let hit = shapes::ray_circle(*middle, *radius, from, way, longest);
            (Thing::Player(*i), hit)
        });
        let mut best: Option<(Thing, Hit)> = None;
        for (thing, hit) in ground.chain(players) {
            if let Some(hit) = hit.filter(|h| keep(h)) {
                if best.is_none_or(|(_, b)| hit.far < b.far) {
                    best = Some((thing, hit));
                }
            }
        }
        best
    }

    /// Of everything a circle touches, the nearest place.
    fn touching(&self, middle: V2, radius: f32) -> impl Iterator<Item = V2> + '_ {
        let ground = self
            .map
            .ground
            .iter()
            .map(move |b| shapes::nearest_of_box(b, middle));
        let players = self.others.iter().map(move |(_, other, r)| {
            let away = middle - *other;
            if away.dot(away) <= r * r {
                // So deep in each other that the edge is behind it: still away from the other one. A guess, unmeasured.
                middle - away.unit() * 0.001
            } else {
                *other + away.unit() * *r
            }
        });
        ground
            .chain(players)
            .filter(move |place| (*place - middle).dot(*place - middle) <= radius * radius)
    }
}

impl Player {
    pub fn new(start: V2) -> Player {
        Player {
            start,
            keys: Keys::default(),
            pos: start,
            was: start,
            vel: V2::ZERO,
            scale: SCALE,
            health: HEALTH,
            fallen: false,
            grounded: true,
            touched_ground: true,
            since_ground: 0.0,
            since_jump: 1.0,
            jumps: JUMPS,
            on_wall: false,
            touched_wall: false,
            since_wall: f32::INFINITY,
            wall_gap: 1.0,
            wall_normal: V2::ZERO,
            seen_at: start,
            through_walls: 0,
            since_edge: 0.0,
            legs: [Leg::new(start, 1.0), Leg::new(start, -1.0)],
            aim: v2(1.0, 0.0),
            gun: Gun::new(start),
            block: Block::new(),
        }
    }

    /// HealthHandler.Revive, at their start: as new, but for what is held down.
    pub fn stand_up(&mut self) {
        let (keys, aim) = (self.keys, self.aim);
        *self = Player::new(self.start);
        (self.keys, self.aim) = (keys, aim);
    }

    /// PlayerManager.Move: carried to a place, legs and gun and all.
    pub fn glide(&mut self, to: V2) {
        let start = self.start;
        *self = Player {
            start,
            keys: self.keys,
            aim: self.aim,
            ..Player::new(to)
        };
    }

    pub fn up(&self) -> bool {
        !self.fallen
    }

    pub fn radius(&self) -> f32 {
        BODY_RADIUS * self.scale
    }

    /// GeneralInput.Update
    pub fn read(&mut self, input: &Input) {
        self.keys = Keys {
            direction: snap(v2(input.move_x, input.move_y)),
            jump: input.jump,
            jump_now: input.jump && !self.keys.jump,
            shoot: input.shoot,
            shoot_now: input.shoot && !self.keys.shoot,
            block: input.block,
            block_now: input.block && !self.keys.block,
        };
        // (Its end is the last of Aim.Update and Holding, where only the direction is left.)
        let way = v2(libm::cosf(input.aim), libm::sinf(input.aim));
        self.aim = (way + V2::UP * AIM_LIFT).unit();
    }

    /// Every FixedUpdate of a player, in the order they stand on it.
    pub fn body_step(&mut self, around: &Around) {
        let speed = around.speed;
        self.was = self.pos;
        self.gun.body_step(self.pos, self.vel, self.scale, self.aim);
        self.ground(speed);
        self.growing_gravity(speed);
        self.walk(speed);
        // PlayerVelocity
        self.vel.y -= BODY * speed * GRAVITY;
        self.pos += self.vel * (BODY * speed);
        self.collide(around);
        self.stand(around);
        for leg in &mut self.legs {
            leg.body_step(self.pos, speed);
        }
    }

    /// CharacterData.Ground
    fn ground(&mut self, speed: f32) {
        if !self.grounded {
            let near_wall = self.on_wall && self.wall_gap < WALL_NEAR;
            self.since_ground += BODY * speed * if near_wall { WALL_AIR_TIME } else { 1.0 };
            if self.since_ground < 0.0 {
                self.since_ground -= self.since_ground * (BODY * speed * LIFT_WEARS_OFF);
            }
        }
        if !self.touched_ground {
            self.grounded = false;
        }
        self.touched_ground = false;
    }

    /// Gravity. A negative time in the air, after a push upwards, lifts.
    fn growing_gravity(&mut self, speed: f32) {
        let time = self.since_ground.min(self.since_wall);
        let pull = if time > 0.0 {
            libm::powf(time, AIR_GRAVITY_POWER)
        } else {
            time
        };
        self.vel.y -= speed * pull * AIR_GRAVITY * LASTING;
    }

    /// PlayerMovement
    fn walk(&mut self, speed: f32) {
        let control = if self.grounded { 1.0 } else { AIR_CONTROL };
        let mut way = self.keys.direction;
        way.y = way.y.clamp(-1.0, 0.0) * MOVE_DOWN;
        self.vel += way * (speed * MOVE * control * LASTING);
        self.vel -= self.vel * (speed * DRAG * control);
    }

    /// PlayerCollision
    fn collide(&mut self, around: &Around) {
        if self.through_walls <= 0 {
            let moved = self.pos - self.seen_at;
            // What the middle of the body went into from outside throws it back.
            let into = |hit: &Hit| hit.normal.dot(moved) <= 0.0;
            if let Some((_, hit)) = around.ray(self.seen_at, moved, moved.length(), into) {
                self.pos = hit.point + hit.normal * THROWN_BACK;
            }
        }
        self.through_walls -= 1;
        let radius = self.radius();
        // All it touches from here; it is moved meanwhile, and measured anew for each.
        for place in around.touching(self.pos, radius) {
            let away = self.pos - place;
            let far = away.length();
            let normal = away.unit();
            let soft = (radius - far).clamp(0.0, 10.0);
            let hard = (radius * CORE - far).clamp(0.0, 10.0);
            self.pos += normal * hard;
            let pressed = self.keys.direction;
            if normal.y.abs() < WALL_LEAN
                && pressed.x.abs() > WALL_PRESS
                && pressed.dot(normal) < 0.0
            {
                self.touch_wall(normal, place);
            }
            self.vel += normal * (soft * PUSH_OUT * around.speed);
            self.vel -= self.vel * (soft * SLOW_DOWN * around.speed);
        }
        self.seen_at = self.pos;
    }

    /// CharacterData.TouchWall
    fn touch_wall(&mut self, normal: V2, place: V2) {
        if self.grounded {
            return;
        }
        self.wall_normal = normal;
        self.wall_gap = (self.pos - place).length();
        if self.since_jump >= WALL_AFTER_JUMP {
            self.jumps = JUMPS;
            self.since_wall = 0.0;
            self.touched_wall = true;
            self.on_wall = true;
        }
    }

    /// LegRaycasters: each leg looks down, and is a spring that holds the body over the ground.
    fn stand(&mut self, around: &Around) {
        let stepping: f32 = self.legs.iter().map(Leg::stepping).sum();
        for i in 0..self.legs.len() {
            let hip = self.legs[i].hip;
            let down = -V2::UP;
            let from = hip + V2::UP * LEG_RAY_ABOVE;
            let Some((_, hit)) = around.ray(from, down, LEG_RAY * self.scale, |_| true) else {
                continue;
            };
            if self.since_jump < LEG_AFTER_JUMP || hit.normal.y < LEG_LEAN {
                continue;
            }
            // CharacterData.TouchGround
            if self.since_jump > JUMPS_BACK {
                self.jumps = JUMPS;
            }
            self.touched_ground = true;
            self.grounded = true;
            self.since_ground = 0.0;

            if self.keys.direction.x != 0.0 {
                self.vel.y += LEG_BOB.at(stepping) * LASTING;
            }
            let spring = LEG_BY_HEIGHT.at(((hit.point.y - hip.y) / self.scale).abs()) * LASTING;
            self.vel.y += spring * LEG_SPRING;
            self.vel.y -= spring * self.vel.y * LEG_DAMPING;
        }
    }

    /// Every Update of a player. True: the gun fires.
    pub fn frame_step(&mut self, time: f32) -> bool {
        self.gun.frame_step(time);
        // CharacterData.Update
        self.since_jump += time;
        if !self.on_wall {
            self.since_wall += time;
        }
        if !self.touched_wall {
            self.on_wall = false;
        }
        self.touched_wall = false;
        self.block.frame_step(time, self.keys.block_now);
        let fires = self.keys.shoot_now && self.gun.pull_trigger();
        // PlayerJump.Update
        if self.keys.jump_now {
            self.jump();
        }
        if self.keys.jump && self.since_jump < JUMP_HOLD {
            self.vel.y += time * JUMP_HOLD_COUNTS * JUMP * LASTING;
        }
        fires
    }

    /// PlayerJump.Jump
    fn jump(&mut self) {
        if self.since_jump < JUMP_AGAIN || (self.jumps <= 0 && self.since_wall > WALL_JUMP_LATE) {
            return;
        }
        let off_wall = self.since_wall < WALL_JUMP_LATE && !self.grounded;
        let way = if off_wall {
            V2::UP * WALL_JUMP_UP + self.wall_normal * WALL_JUMP_AWAY
        } else {
            V2::UP
        };
        self.vel.y = self.vel.y.max(0.0);
        self.since_ground = 0.0;
        self.since_jump = 0.0;
        self.grounded = false;
        self.on_wall = false;
        self.jumps = JUMPS - 1;
        self.vel += way * (JUMP * JUMP_PUSH);
        if !off_wall {
            self.vel.x += JUMP_ALONG * self.vel.x;
        }
    }

    /// Every LateUpdate: the legs take their steps, then the edge of the screen.
    pub fn late_step(&mut self, around: &Around) {
        for i in 0..self.legs.len() {
            let other_down = self.legs[1 - i].down;
            self.legs[i].late_step(
                around,
                self.pos,
                self.vel,
                self.scale,
                self.grounded,
                other_down,
            );
        }
        self.edge(around.speed);
    }

    /// OutOfBoundsHandler
    fn edge(&mut self, speed: f32) {
        self.since_edge += FRAME * speed;
        let inside = v2(
            self.pos.x.clamp(-EDGE[0], EDGE[0]),
            self.pos.y.clamp(-EDGE[1], EDGE[1]),
        );
        if self.pos.x.abs() < EDGE[0] && self.pos.y.abs() < EDGE[1] {
            return;
        }
        self.since_ground = 0.0;
        if self.since_edge > EDGE_AGAIN {
            self.since_edge = 0.0;
            let back = (inside - self.pos).unit();
            let back = if back == V2::ZERO { V2::UP } else { back };
            if self.block.on() {
                // The shield takes it, and throws twice as hard.
                self.vel = V2::ZERO;
                self.pushed(back * EDGE_PUSH * 2.0);
                self.pos = inside;
            } else {
                self.pushed(back * EDGE_PUSH);
                self.health -= EDGE_DAMAGE;
            }
        }
    }

    /// HealthHandler.TakeForce, in speed rather than force.
    pub fn pushed(&mut self, speed: V2) {
        self.vel += speed;
        if speed.y > 0.0 {
            self.since_ground -= speed.y * MASS * PUSH_LIFTS;
        }
        self.since_ground = self.since_ground.clamp(PUSH_LIFTS_MOST, 100.0);
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        // Taken apart by name: a new field that is left out of it doesn't compile.
        let Player {
            start,
            keys:
                Keys {
                    direction,
                    jump,
                    jump_now,
                    shoot,
                    shoot_now,
                    block: block_key,
                    block_now,
                },
            pos,
            was,
            vel,
            scale,
            health,
            fallen,
            grounded,
            touched_ground,
            since_ground,
            since_jump,
            jumps,
            on_wall,
            touched_wall,
            since_wall,
            wall_gap,
            wall_normal,
            seen_at,
            through_walls,
            since_edge,
            legs,
            aim,
            gun,
            block,
        } = self;
        for v in [start, direction, pos, was, vel, wall_normal, seen_at, aim] {
            sum.vec2(&(*v).into());
        }
        for n in [
            scale,
            health,
            since_ground,
            since_jump,
            since_wall,
            wall_gap,
            since_edge,
        ] {
            sum.f32(*n);
        }
        for yes in [
            fallen,
            jump,
            jump_now,
            shoot,
            shoot_now,
            block_key,
            block_now,
            grounded,
            touched_ground,
            on_wall,
            touched_wall,
        ] {
            sum.u32(u32::from(*yes));
        }
        sum.u32(*jumps as u32);
        sum.u32(*through_walls as u32);
        for leg in legs {
            leg.checksum(sum);
        }
        gun.checksum(sum);
        block.checksum(sum);
    }
}
