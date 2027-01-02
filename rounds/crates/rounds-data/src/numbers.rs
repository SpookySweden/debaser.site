//! The game's own numbers (ROUNDS, Steam build 21020021), each with the class and field it was read from: out of its
//! scenes where a scene sets it, otherwise out of the method that uses it. Used by permission of Landfall.
//!
//! Lengths in Unity units, speeds per second, times in seconds of game time (real time x `SPEED`) unless they say real.

use crate::curve::{Curve, Key};

// Time. The game has two clocks: bodies and collision on the fixed step; jump, block, gun and bullets once per drawn
// frame. Ours draws 180 a second whatever the screen does. In 1/4500 s both are whole numbers, so nothing drifts.
/// Steps of `FRAME_TICKS` and `BODY_TICKS` in a second.
pub const TICKS: u32 = 4500;
/// A drawn frame: 1/180 s.
pub const FRAME_TICKS: u32 = 25;
/// Time.fixedDeltaTime: 0.014 s.
pub const BODY_TICKS: u32 = 63;
pub const FRAME: f32 = FRAME_TICKS as f32 / TICKS as f32;
pub const BODY: f32 = 0.014;
/// TimeHandler.baseTimeScale
pub const SPEED: f32 = 0.85;

/// PlayerVelocity.FixedUpdate: the steady gravity.
pub const GRAVITY: f32 = 20.0;
/// Gravity.gravityForce and .exponent: a second gravity that grows with the time in the air.
pub const AIR_GRAVITY: f32 = 1000.0;
pub const AIR_GRAVITY_POWER: f32 = 1.5;
/// PlayerVelocity.AddForce: what a lasting force counts for. A push counts whole.
pub const LASTING: f32 = 0.02;

/// PlayerVelocity.mass and the Player's scale, until the first card is picked.
pub const MASS: f32 = 100.0;
pub const SCALE: f32 = 1.2;
/// CircleCollider2D.radius on the Player, before its scale.
pub const BODY_RADIUS: f32 = 0.53;
/// The one on its ObjectCollider: where the things of a map fall on a player.
pub const HEART_RADIUS: f32 = 0.15;

/// PlayerMovement.force x the 0.01 in Move.
pub const MOVE: f32 = 17000.0 * 0.01;
/// PlayerMovement.Move: pressing down counts for this much.
pub const MOVE_DOWN: f32 = 2.0;
/// PlayerMovement.airControl: of the move and of the drag.
pub const AIR_CONTROL: f32 = 0.8;
/// PlayerMovement.extraDrag x the 0.01 x 0.1 in FixedUpdate.
pub const DRAG: f32 = 200.0 * 0.001;

/// PlayerJump.upForce; `JUMP_PUSH` is its 0.01 in Jump.
pub const JUMP: f32 = 5500.0;
pub const JUMP_PUSH: f32 = 0.01;
/// PlayerJump.Jump: a jump from the ground also adds this x the sideways speed (sideForce 1 x 0.01).
pub const JUMP_ALONG: f32 = 0.01;
/// PlayerJump.Update: holding the key lifts on for this long, and counts double.
pub const JUMP_HOLD: f32 = 0.2;
pub const JUMP_HOLD_COUNTS: f32 = 2.0;
/// PlayerJump.Jump
pub const JUMP_AGAIN: f32 = 0.1;
pub const WALL_JUMP_UP: f32 = 0.8;
pub const WALL_JUMP_AWAY: f32 = 0.4;
pub const WALL_JUMP_LATE: f32 = 0.1;
/// CharacterData.jumps
pub const JUMPS: i32 = 1;
/// CharacterData.TouchGround: the jumps come back this long after one.
pub const JUMPS_BACK: f32 = 0.2;
/// CharacterData.TouchWall: a wall doesn't count this soon after a jump.
pub const WALL_AFTER_JUMP: f32 = 0.15;
/// CharacterData.Ground: nearer than this to a wall, the time in the air grows at half speed.
pub const WALL_NEAR: f32 = 0.7;
pub const WALL_AIR_TIME: f32 = 0.5;
/// CharacterData.Ground: how fast a push upwards (a negative time in the air) wears off.
pub const LIFT_WEARS_OFF: f32 = 15.0;

// PlayerCollision.FixedUpdate
pub const WALL_LEAN: f32 = 0.45;
pub const WALL_PRESS: f32 = 0.1;
pub const CORE: f32 = 0.75;
pub const PUSH_OUT: f32 = 10.0;
pub const SLOW_DOWN: f32 = 1.0;
pub const THROWN_BACK: f32 = 0.5;

// The legs: springs that hold the body up. LegRaycasters, its two rays, and IkLeg, which takes the steps.
pub const LEG_SPRING: f32 = 1000.0;
pub const LEG_DAMPING: f32 = 100.0;
pub const LEG_RAY_ABOVE: f32 = 0.5;
pub const LEG_RAY: f32 = 1.0;
/// Ground is what leans less than 70 degrees: the cosine of it.
pub const LEG_LEAN: f32 = 0.342_020_14;
/// No ground this soon after a jump.
pub const LEG_AFTER_JUMP: f32 = 0.2;
/// Hips and feet as they stand on the Player, already x its scale of 1.2 (IkLeg.Start). The left leg; the right one is
/// its mirror image.
pub const HIP: [f32; 2] = [-0.2 * 1.2, -0.3 * 1.2];
pub const FOOT: [f32; 2] = [-0.33 * 1.2, -1.272 * 1.2];
/// Where the ray that looks for the next foothold starts (the leg's own place, which isn't scaled).
pub const STEP_RAY_X: f32 = -0.2;
/// IkLeg.legLenth, from its place to the foot.
pub const LEG_LENGTH: f32 = 1.278_626 * 1.2;
pub const STEP_RAY: f32 = 1.5;
pub const STEP_SPEED: f32 = 10.0;
/// IkLeg.prediction
pub const STEP_AHEAD: f32 = 6.0;
pub const STEP_SMOOTH: f32 = 15.0;
/// IkLeg.DoStep: a foot is lifted when walking faster than this, or when the body has left it behind.
pub const STEP_WALKING: f32 = 1.0;
pub const STEP_LOST: f32 = 0.5;
/// IkLeg.UpdateMiscVariables and AirFootMovement: how the feet hang in the air.
pub const FOOT_HANGS: f32 = 0.7;
pub const FOOT_TRAILS: f32 = 0.08;

/// LegRaycasters.animationCurve: the spring, by how far the ground is from the hip.
pub const LEG_BY_HEIGHT: Curve = Curve(&[
    Key(-0.183_706_52, 0.158_366_11, -0.270_388_87),
    Key(0.401_991_07, 0.0, -0.270_388_87),
]);
/// LegRaycasters.forceCurve: the bob of walking, by how far the step is.
pub const LEG_BOB: Curve = Curve(&[
    Key(0.0, -99.646_225, -1.580_522),
    Key(0.5, 70.536_36, 0.0),
    Key(1.0, -99.646_225, 1.015_483_3),
]);
/// IkLeg.upCurve and .forwardCurve: the way of a foot during a step.
pub const STEP_UP: Curve = Curve(&[
    Key(0.0, 0.0, 2.553_960_3),
    Key(0.5, 0.5, 0.0),
    Key(1.0, 0.0, -2.158_110_6),
]);
pub const STEP_FORWARD: Curve = Curve(&[
    Key(0.0, 0.0, -0.076_016_13),
    Key(0.498_189_5, 0.498_189_5, 1.534_126_6),
    Key(1.0, 1.0, -0.029_872_844),
]);

// OutOfBoundsHandler.LateUpdate: the edge of the screen hits back.
pub const EDGE: [f32; 2] = [35.56, 20.0];
pub const EDGE_DAMAGE: f32 = 51.0;
pub const EDGE_PUSH: f32 = 200.0;
pub const EDGE_AGAIN: f32 = 0.1;

/// CharacterData.health; a player dies below 0.
pub const HEALTH: f32 = 100.0;
/// HealthHandler.TakeForce: a push upwards also holds off the growing gravity, by its speed x this.
pub const PUSH_LIFTS: f32 = 0.003;
/// (The mass falls out of it but for this.)
pub const LIFT_COUNTS: f32 = 100.0;
pub const PUSH_LIFTS_MOST: f32 = -0.5;

// The gun. GeneralInput, Aim, Holding, WeaponHandler, Gun and GunAmmo on WeaponBase.
/// GeneralInput.Update: the aim is lifted by this (/ the bullets' speed stat), before its length is made 1.
pub const AIM_LIFT: f32 = 0.13;
/// HandPos: where the hand is, along the aim, x the player's scale.
pub const HAND: f32 = 1.0;
/// Holding: the spring that pulls the gun to the hand, and how far it looks ahead.
pub const GUN_SPRING: f32 = 500.0;
pub const GUN_DAMPING: f32 = 25.0;
pub const GUN_AHEAD: f32 = 0.04;
/// Gun.recoil, x the time between shots but at most 1: a push on the gun alone, never on the player.
pub const GUN_KICK: f32 = 150.0;
/// Gun.attackSpeed
pub const BETWEEN_SHOTS: f32 = 0.3;
/// WeaponHandler.Attack: a held trigger goes on by itself when shots are closer than this.
pub const BY_ITSELF: f32 = 0.3;
/// GunAmmo.maxAmmo and .reloadTime. An emptied gun reloads; so does one that hasn't fired for as long.
pub const BULLETS: i32 = 3;
/// ApplyCardStats: never more, and never less damage than this part.
pub const BULLETS_MOST: i32 = 90;
pub const DAMAGE_LEAST: f32 = 0.25;
pub const RELOAD: f32 = 2.0;

// A bullet. MoveTransform, RayCastTrail, ProjectileHit and RemoveAfterSeconds on Bullet_Base.
pub const BULLET_SPEED: f32 = 50.0;
pub const BULLET_LIFT: f32 = 5.0;
pub const BULLET_GRAVITY: f32 = 100.0;
pub const BULLET_LIVES: f32 = 15.0;
pub const BULLET_DAMAGE: f32 = 55.0;
/// ProjectileHit.force, x (damage / 55) ^ 2. On a body lighter than 100 it counts for as much less.
pub const BULLET_PUSH: f32 = 5000.0;
pub const BULLET_PUSH_MASS: f32 = 100.0;
/// RayCastTrail.Start: the radius that hits a player is damage ^ 0.85 / 400 + 0.3. The ground is met by its middle.
pub const BULLET_RADIUS_POWER: f32 = 0.85;
pub const BULLET_RADIUS_PART: f32 = 1.0 / 400.0;
pub const BULLET_RADIUS: f32 = 0.3;
/// Real time: it passes its own shooter this long, and whoever it met this long.
pub const PASSES_SHOOTER: f32 = 0.2;
pub const PASSES_MET: f32 = 0.3;
/// Gun.getShootRotation and ApplyProjectileStats: what the spread does to the way and the speed of a bullet.
pub const SPREAD_HALVES: f32 = 0.5;
pub const SPREAD_SPEED: f32 = 50.0;
pub const DRAG_MOST: f32 = 45.0;
/// RayHitReflect: where a bullet goes on after a bounce, and what is left of the gain of the next one.
pub const BOUNCE_AWAY: f32 = 0.1;
pub const BOUNCE_GAIN_LEFT: f32 = 0.6;
/// RayHitPoison: how often it hurts; and DamageOverTime for a body that takes its own damage slowly.
pub const POISON_EVERY: f32 = 0.3;
pub const SLOW_HURT_EVERY: f32 = 0.25;
/// What a bullet that hurts over time does at once.
pub const POISON_AT_ONCE: f32 = 1.0;
/// ProjectileHit.RPCA_DoHit: who is hit loses this part of their speed first.
pub const HIT_SLOWS: f32 = 0.1;

// Block
pub const BLOCK: f32 = 0.3;
pub const BLOCK_AGAIN: f32 = 4.0;

/// Block.timeBetweenBlocks, real time: a second block from a card follows after this.
pub const BLOCK_ECHO: f32 = 0.2;

// What cards do. Levels are AttackLevel.levelScaleM: what each card after the first adds.
/// ObjectsToSpawn: how far off the ground, how much of the size comes from the damage, and what each more adds.
pub const LEFT_OFF: f32 = 0.1;
pub const LEFT_FROM_DAMAGE: f32 = 0.5;
pub const LEFT_EACH: f32 = 0.7;
pub const BOMB_SEEN: f32 = 0.35;
/// StunPlayer on E_StunOverTime: how long each time, how often, and until when (x its size).
pub const DAZZLE_STUN: f32 = 0.1;
pub const DAZZLE_EVERY: f32 = 0.35;
pub const DAZZLE_LASTS: f32 = 2.0;
/// DealDamageToPlayer on A_DemonicPact: what each press costs, but never the last of it.
pub const PACT_COSTS: f32 = 5.0;
/// Teleport.distance, in ten steps, each only where a circle of this radius has room.
pub const TELEPORT: f32 = 6.0;
pub const TELEPORT_ROOM: f32 = 0.5;
/// TrickShot on A_Grow
pub const GROW: f32 = 4.0;
pub const GROW_UNTIL: f32 = 40.0;
/// Homing
pub const HOMING: f32 = 350.0 * 0.025;
pub const HOMING_TURN_DRAG: f32 = 0.05;
pub const HOMING_DRAG: f32 = 5.0;
pub const HOMING_ANGLE: f32 = 70.0;
/// DodgeGround on A_Sneak
pub const SNEAK_RAY: f32 = 3.0;
pub const SNEAK_ASIDE: f32 = 0.3;
pub const SNEAK: f32 = 20.0;
/// BounceEffectRetarget: how long it waits after a bounce, real time; and MoveTransform.GetUpwardsCompensation.
pub const RETARGET_WAIT: f32 = 0.1;
pub const AIM_UP_POWER: f32 = 2.06;
pub const AIM_UP: f32 = 0.012;
/// Chase and ToggleStats: faster towards who is seen, within 70 degrees (the cosine of it).
pub const CHASE_SPEED: f32 = 1.6;
pub const CHASE_ANGLE: f32 = 0.342_020_14;
/// StatsAfterDealingDamage
pub const AFTER_DAMAGE: f32 = 3.0;
pub const BRAWLER_HEALTH: f32 = 3.0;
pub const TASTE_SPEED: f32 = 1.5;
pub const TASTE_JUMP: f32 = 1.25;
/// StatsWhenFullHP
pub const PRISTINE_HEALTH: f32 = 5.0;
pub const PRISTINE_SIZE: f32 = 0.85;
pub const PRISTINE_ABOVE: f32 = 0.9;
/// SpawnObjectOnDealDamage on A_Refresh, the wait in real time.
pub const REFRESH_DAMAGE: f32 = 10.0;
pub const REFRESH_WAIT: f32 = 0.5;
/// DeathEffect.RespawnPlayer: 26 waits of 0.1 s, real time.
pub const ASHES: f32 = 2.6;
/// Block.IDoBlock: what an implosion makes the rest of a block wait, real time.
pub const IMPLODE_DELAYS: f32 = 0.2;
/// CharacterStatModifiers.Update: how fast a fast slow wears off.
pub const FAST_SLOW_WEARS_OFF: f32 = 2.0;
/// PlayerInRangeTrigger, PlayerInRangeSlow on A_ChillingPresence: within, how often, how much, at most, and each more.
pub const CHILL: [f32; 5] = [4.5, 0.2, 0.5, 0.7, 0.25];
/// A_Lifestealer: within, how often, what it takes and what it gives.
pub const LEECH: [f32; 4] = [4.0, 0.3, 5.0, 8.0];
/// RadarShot: within, how long before each shot (real time), and how high it aims.
pub const RADAR: [f32; 3] = [12.0, 0.1, 0.015];
/// A_Radiance: a wave so often (real time), quicker by this curve, which goes on by so much each time.
pub const RADIANCE_WAIT: f32 = 0.5;
pub const RADIANCE_MORE: f32 = 0.25;
pub const RADIANCE_QUICKER: Curve = Curve(&[
    Key(0.0, 1.0, 0.139_258_74),
    Key(2.0, 10.0, 10.397_275),
    Key(2.988_432_2, 19.911_005, 0.0),
]);
/// LineRangeEffect and LineEffect on E_Radiance: its ring, how thick, how long, damage and push.
pub const RADIANCE_RING: Curve = Curve(&[
    Key(0.0, 0.0, 5.488_332_7),
    Key(0.020_826_18, 0.025_958_38, -0.020_754_363),
    Key(0.884_270_4, 0.872_628_33, 0.289_745_54),
]);
pub const RADIANCE: [f32; 5] = [25.0, 2.0, 0.7, 4.0, 100.0];
/// RemoteControl.rotateSpeed, a second; ten times that is how fast it gets its speed back; not so soon after a block.
pub const REMOTE: f32 = 7.0;
pub const REMOTE_AFTER_BLOCK: f32 = 2.0;
/// AbyssalCountdown: to fill and to empty standing still, how long it lasts, health, a saw, and a block anew so often.
pub const ABYSS: [f32; 6] = [7.0, 10.0, 5.0, 2.0, 90.0, 0.29];
/// Saw on E_NewSaw: within, damage a second, force, for how long (real time).
pub const SAW: [f32; 4] = [4.5, 60.0, 3_000_000.0, 2.0];
pub const SAW_PUSH: f32 = 0.0005;
/// Empower
pub const EMPOWER: f32 = 1.5;
/// RayHitDrill: how far, and what it does to the bullet's time (the second x the speed it was fired at).
pub const DRILL: [f32; 3] = [7.0, 0.8, 0.05];
/// Thruster: force, power of its size, for how long (real time), and how much of the size is the damage.
pub const THRUSTER: [f32; 4] = [15_000.0, 1.5, 4.6, 0.7];
/// On a thing of the map: so much harder (.physicsObjectM), and only for this part of the time.
pub const THRUSTER_ON_THING: [f32; 2] = [25.0, 0.2];
/// Bullet_EMP and Bullet_NoTrail, as the guns on A_EMP and A_BombsAway fire them: how many a level, in a ring.
pub const EMP_RING: u32 = 30;
pub const BOMBS_RING: u32 = 6;
pub const RING_LIVES: f32 = 5.0;
pub const RING_PASSES_MET: f32 = 1.5;
/// MoveTransformGravity on the bombs: each frame the time in the air to this power.
pub const BOMBS_SINK: f32 = 0.2;
pub const BOMBS_JUMP: f32 = 2.0;
/// ShieldCharge: for how long and each more (real time), force and each more, drag, damage, push and what each more adds.
pub const CHARGE_TIME: [f32; 2] = [0.2, 0.05];
pub const CHARGE_FORCE: [f32; 2] = [1_700_000.0, 150_000.0];
pub const CHARGE_DRAG: f32 = 300_000.0;
pub const CHARGE_DAMAGE: [f32; 2] = [25.0, 25.0];
pub const CHARGE_PUSH: [f32; 2] = [10_000.0, 5_000.0];
pub const CHARGE_CURVE: Curve = Curve(&[
    Key(0.0, 0.005_310_058_6, -16.689_66),
    Key(0.219_510_94, 0.218_184_49, 14.148_807),
    Key(0.869_948_4, 0.049_984_276, -9.317_379),
    Key(1.0, 0.005_310_058_6, -0.121_591_06),
]);
/// PlayerCollision.DoBounce, for who is thrown by a shockwave: the stun, the damage, and when they fly on (real time).
pub const THROWN: [f32; 3] = [0.2, 5.0, 0.25];
/// E_HealingCircle: how long it fills, within what, and how much it heals.
pub const HEALING: [f32; 3] = [1.5, 2.0, 55.0];
/// Implosion on E_Implode: force, drag, for how long, and how far it reaches at most.
pub const PULL: [f32; 4] = [10_000.0, 10.0, 0.2, 9.0];

/// RayHitPoison.time on A_Poison and A_Parasite
pub const POISON_TIME: f32 = 3.0;
pub const PARASITE_TIME: f32 = 5.0;

// Slowed down by a bullet. CharacterStatModifiers.
pub const SLOW_MOST: f32 = 0.9;
pub const SLOW_WEARS_OFF: f32 = 0.3;

// Choosing a card. CardChoice; real time.
/// Until all five lie there and one can be taken; and how long the one taken is shown.
pub const CARDS_DEALT: f32 = 0.7;
pub const CARD_TAKEN: f32 = 0.9;
/// How far a stick has to lean to go to the next one.
pub const CARD_PRESS: f32 = 0.7;

// A point and what follows it. GM_ArmsRace, TimeHandler, PlayerManager.Move.
pub const POINTS_FOR_A_ROUND: u32 = 2;
pub const ROUNDS_FOR_A_GAME: u32 = 5;
/// Real time from the last death to the next map; then the players glide to their places.
pub const NEXT_MAP_AFTER: f32 = 1.5;
pub const GLIDE: f32 = 0.9;
/// PlayerManager.playerMoveCurve
pub const GLIDE_CURVE: Curve = Curve(&[
    Key(0.0, 0.0, 0.0),
    Key(0.39, 0.483_856_23, 5.912_307_3),
    Key(0.799_999_95, 1.0, 0.0),
]);
/// TimeHandler.slowDown: the world slows when the point is decided.
pub const SLOW_DOWN_CURVE: Curve = Curve(&[
    Key(0.0, 1.0, -0.318_409_38),
    Key(0.065, 0.729_965_4, -14.303_119),
    Key(0.105_616_45, 0.264_166_27, -4.384_866),
    Key(0.2, 0.15, 0.0),
]);

// What moves on the maps. Physics2DSettings, and the bodies in Resources/4 Map Objects.
/// Real time, all of it: the game's slowing down doesn't reach Unity's own bodies.
pub const SOLID_GRAVITY: f32 = -50.0;
/// m_DefaultContactOffset
pub const SOLID_SKIN: f32 = 0.01;
/// m_VelocityIterations and m_PositionIterations
pub const SOLID_ROUNDS: [u32; 2] = [8, 3];
/// m_VelocityThreshold: slower than this nothing bounces.
pub const SOLID_BOUNCES_FROM: f32 = 1.0;
/// m_MaxTranslationSpeed and m_MaxRotationSpeed (360 degrees), a step.
pub const SOLID_MOST: [f32; 2] = [100.0, core::f32::consts::TAU];
/// m_TimeToSleep, m_LinearSleepTolerance and m_AngularSleepTolerance (2 degrees)
pub const SOLID_SLEEP: [f32; 3] = [0.5, 0.01, 0.034_906_585];
/// Rigidbody2D.drag and .angularDrag of them all.
pub const SOLID_DRAG: f32 = 0.2;
/// PhysicsMaterial2D: what has none (Unity's own friction), and the boxes': friction and bounce.
pub const GROUND_GRIP: f32 = 0.4;
pub const BOX_MATERIAL: [f32; 2] = [0.5, 0.4];
/// SpringJoint2D as a script adds it: how often a second it swings, and how soon that dies out.
pub const ROPE_SPRING: [f32; 2] = [1.0, 0.0];

/// One of the things that lie about or hang on a map, by the number `Map::things` gives it.
#[derive(Clone, Copy, Debug)]
pub struct Thing {
    /// Wide and high (BoxCollider2D.size x scale); high 0: a ball, and its radius.
    pub size: [f32; 2],
    pub mass: f32,
    /// Players and bullets pass it (BackgroundObject).
    pub back: bool,
    /// DamagableEvent.currentHP, for what breaks.
    pub health: f32,
    pub saw: bool,
    /// On a FixedJoint2D: it stands still.
    pub fixed: bool,
    pub turns: bool,
}
const BOX: Thing = Thing {
    size: [1.98, 1.98],
    mass: 20_000.0,
    back: false,
    health: f32::INFINITY,
    saw: false,
    fixed: false,
    turns: true,
};
const SAW_THING: Thing = Thing {
    size: [1.15 * 3.1179, 0.0],
    mass: 100_000.0,
    saw: true,
    turns: false,
    ..BOX
};
#[rustfmt::skip] // One kind, one line.
pub const THINGS: [Thing; 14] = [
    BOX,
    Thing { size: [5.97, 1.98], mass: 60_000.0, ..BOX }, // Box_Long
    Thing { size: [11.94, 0.99], mass: 40_000.0, ..BOX }, // Box_Long2
    Thing { size: [4.95, 4.95], mass: 100_000.0, ..BOX }, // Box_Big
    Thing { size: [2.97, 2.97], mass: 50_000.0, ..BOX }, // Box_Medium
    Thing { size: [2.5, 0.0], mass: 500_000.0, ..BOX }, // Ball_Big
    Thing { health: 100.0, ..BOX }, // Box_Destructible
    Thing { size: [1.287, 1.287], health: 50.0, ..BOX }, // Box_Destructible_Small
    Thing { back: true, ..BOX }, // Box_BG
    Thing { size: [5.97, 1.98], mass: 60_000.0, back: true, ..BOX }, // Box_Long_BG
    SAW_THING, // MapObject_Saw
    Thing { mass: 500_000.0, turns: true, ..SAW_THING }, // MapObject_Saw_Rotate
    Thing { fixed: true, ..SAW_THING }, // MapObject_Saw_Stat
    Thing { size: [1.15, 0.0], fixed: true, ..SAW_THING }, // MapObject_Saw_Stat_Small
];

/// MapTransition.Move: real time from when a map comes in until it is there; PhotonMapObject.IGo lets its things go a
/// few frames later, and brakes them for the first second, each frame by this part more.
pub const MAP_COMES: f32 = 0.95;
pub const THINGS_WAIT: f32 = 5.0 * FRAME;
pub const THINGS_BRAKED: f32 = 0.05;
/// GM_ArmsRace.PointTransition: how long a map has been loaded before it comes in.
pub const MAP_LOADED: f32 = 0.5;

// NetworkPhysicsObject
/// Who walks against a thing: 8 x .speed x the 1000 in Push, sent so often (real time).
pub const PUSH_THING: f32 = 8.0 * 8_000.0 * 1_000.0;
pub const PUSH_THING_EVERY: f32 = 0.1;
/// .bulletPushMultiplier; and what of a bullet's push and of its damage pushes.
pub const SHOT_PUSHES: [f32; 3] = [20.0, 0.5, 100.0];
/// What hits a player: .dmgAmount, .playerColThreshold, how often at most (real time), the 0.3 of the damage,
/// .forceAmount, the mass it is measured by, how long one flies, and how heavy still comes off them.
pub const THING_HITS: [f32; 8] = [0.5, 5.0, 1.0, 0.3, 1_500.0, 20_000.0, 0.05, 80_000.0];
/// How it comes off them, and off a shield.
pub const THING_COMES_OFF: [f32; 2] = [-0.5, -1.1];
/// FlyingFor is only set above this.
pub const FLIES_FROM: f32 = 0.25;
/// .collisionThreshold: softer knocks are neither heard nor felt.
pub const THUD_FROM: f32 = 200_000.0;
/// PlayerSounds.TouchGround: a landing is heard after this long in the air.
pub const LANDS_AFTER: f32 = 0.05;

/// DamageBox on the saws: damage, push, how long one flies, and how often (real time).
pub const SAW_CUTS: [f32; 4] = [55.0, 40_000.0, 0.5, 0.2];

// MoveSequence, and RigLookUp, on the platforms that move by themselves.
pub const MOVER_MASS: f32 = 100_000.0;
pub const MOVER_DRAG: f32 = 3.0;
/// .cap: how far away counts at most; .threshold: near enough; CappedDeltaTime.
pub const MOVER_FAR: f32 = 5.0;
pub const MOVER_NEAR: f32 = 3.0;
pub const MOVER_FRAME: f32 = 0.02;
/// RigLookUp.force, a degree.
pub const MOVER_UPRIGHT: f32 = 3.0;

// The smashers: CurveAnimation and KillBox.
pub const SMASHER_WIDE: f32 = 1.0;
/// .speed, and how long the curve is.
pub const SMASHER_SPEED: f32 = 0.2;
/// Where on it the smasher is down.
pub const SMASHER_LANDS: f32 = 0.337_749_6;
/// When it kills, real time from when it starts (.delay / .speed), and for how long (KillBox.toggleTime).
pub const SMASHER_KILLS: [f32; 2] = [0.338 / 0.2, 0.3];
/// Its box, before it is made as long as the smasher: how far down, half wide, half high.
pub const SMASHER_KILLS_AT: [f32; 3] = [0.859, 1.762_375 / 2.0, 0.307 / 2.0];
pub const SMASHER_DAMAGE: f32 = 1_000.0;
/// How long it is. (Where a slope breaks the key stands twice.)
pub const SMASHER_CURVE: Curve = Curve(&[
    Key(0.0, 1.0, 0.0),
    Key(0.02, 1.0, -0.082_191_06),
    Key(0.186_867_5, 1.179_852_1, 3.654_717_2),
    Key(0.276_632_28, 2.176_710_8, 27.947_668),
    Key(0.327_346_12, 5.596_631, 149.225_71),
    Key(0.337_749_6, 8.0, 65.140_12),
    Key(0.337_749_6, 8.0, -24.325_583),
    Key(0.390_937, 8.0, 14.783_724),
    Key(0.390_937, 8.0, -0.000_342_219_63),
    Key(0.435_029_92, 8.0, 0.001_974_158),
    Key(0.736_197_23, 8.0, -0.005_792_947),
    Key(0.826_586_1, 2.358_986_4, -53.866_188),
    Key(0.930_623_4, 1.0, -0.013_798_55),
    Key(1.0, 1.0, 0.0),
]);
