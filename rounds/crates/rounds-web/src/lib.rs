//! The WASM side, as plain as it can be: numbers in, numbers out, and the picture as a row of numbers in the memory. So it
//! needs no glue code. What the page does with it: `public/rounds/play.js`.

use rounds_core::World;
use rounds_data::{
    cards::{Rarity, CARDS},
    maps::MAPS,
    Input,
};
use rounds_net::Session;
use std::cell::RefCell;

enum Game {
    /// Everybody on this computer.
    Here(Box<World>),
    /// One player here, the others far away.
    Far(Box<Session>),
}

struct Run {
    game: Game,
    inputs: Vec<Input>,
    picture: Vec<f32>,
    /// What has happened in the last frame: 6 numbers each.
    marks: Vec<f32>,
    /// Packets, in and out, pass through here.
    packet: Vec<u8>,
}

impl Run {
    fn world(&self) -> &World {
        match &self.game {
            Game::Here(world) => world,
            Game::Far(session) => session.world(),
        }
    }
}

/// The longest packet there can be, and room to spare.
const PACKET_ROOM: usize = 2048;

thread_local! {
    static RUN: RefCell<Option<Run>> = const { RefCell::new(None) };
}

fn with_run<T>(f: impl FnOnce(&mut Run) -> T) -> T {
    RUN.with_borrow_mut(|run| f(run.as_mut().expect("start() comes first")))
}

#[no_mangle]
pub extern "C" fn maps() -> u32 {
    MAPS.len() as u32
}

/// The ground of a map, 8 numbers a box: its corners.
#[no_mangle]
pub extern "C" fn ground(map: u32) -> *const f32 {
    MAPS[map as usize].ground.as_ptr().cast()
}

#[no_mangle]
pub extern "C" fn ground_boxes(map: u32) -> u32 {
    MAPS[map as usize].ground.len() as u32
}

/// The round ground of a map, 3 numbers each: its middle and its radius.
#[no_mangle]
pub extern "C" fn rounds(map: u32) -> *const f32 {
    MAPS[map as usize].rounds.as_ptr().cast()
}

#[no_mangle]
pub extern "C" fn ground_rounds(map: u32) -> u32 {
    MAPS[map as usize].rounds.len() as u32
}

/// `cards`: 0 for a game without them.
#[no_mangle]
pub extern "C" fn start(map: u32, seed: u32, players: u32, cards: u32) {
    let players = players as usize;
    let world = match cards {
        0 => World::new(map, seed, players),
        _ => World::with_cards(map, seed, players),
    };
    begin(Game::Here(Box::new(world)), players);
}

/// Everybody here chooses a card now.
#[no_mangle]
pub extern "C" fn deal() {
    with_run(|run| {
        if let Game::Here(world) = &mut run.game {
            world.deal();
        }
    });
}

/// The card a player took as number `n`, or -1.
#[no_mangle]
pub extern "C" fn owned(player: u32, n: u32) -> i32 {
    with_run(|run| {
        let cards = run.world().owned(player as usize);
        cards.get(n as usize).map_or(-1, |card| i32::from(*card))
    })
}

/// What stands on a card, in lines: its name, how rare (0 to 2), its colour (three numbers), its text, and then what it
/// changes, each line with + for good or - for bad before it. It lies at `packet`; this gives its length.
#[no_mangle]
pub extern "C" fn card(number: u32) -> u32 {
    let card = &CARDS[number as usize];
    let rare = match card.rarity {
        Rarity::Common => 0,
        Rarity::Uncommon => 1,
        Rarity::Rare => 2,
    };
    let [r, g, b] = card.colour;
    let mut says = format!("{}\n{rare}\n{r} {g} {b}\n{}", card.name, card.text);
    for (good, line) in card.lines {
        says.push_str(if *good { "\n+" } else { "\n-" });
        says.push_str(line);
    }
    with_run(|run| {
        let length = says.len().min(PACKET_ROOM);
        run.packet[..length].copy_from_slice(&says.as_bytes()[..length]);
        length as u32
    })
}

/// The same, but only player `me` is here. All sides must be given the same map, seed, players and delay (in frames).
#[no_mangle]
pub extern "C" fn start_far(map: u32, seed: u32, players: u32, me: u32, delay: u32) {
    let players = players as usize;
    let world = World::with_cards(map, seed, players);
    let session = Session::new(world, players, me as usize, delay);
    begin(Game::Far(Box::new(session)), players);
}

fn begin(game: Game, players: usize) {
    RUN.set(Some(Run {
        game,
        inputs: vec![Input::default(); players],
        picture: Vec::new(),
        marks: Vec::new(),
        packet: vec![0; PACKET_ROOM],
    }));
}

/// `buttons`: 1 jump, 2 shoot, 4 block.
#[no_mangle]
pub extern "C" fn set_input(player: u32, move_x: f32, move_y: f32, aim: f32, buttons: u32) {
    let input = Input {
        move_x,
        move_y,
        aim,
        jump: buttons & 1 != 0,
        shoot: buttons & 2 != 0,
        block: buttons & 4 != 0,
    };
    with_run(|run| run.inputs[player as usize] = input);
}

/// One drawn frame of the game, 1/180 s. 0: far away they are too far behind, so nothing was played.
#[no_mangle]
pub extern "C" fn advance() -> u32 {
    with_run(|run| match &mut run.game {
        Game::Here(world) => {
            world.advance(&run.inputs);
            1
        }
        Game::Far(session) => u32::from(session.advance(&run.inputs[session.me()])),
    })
}

fn with_far<T: Default>(f: impl FnOnce(&mut Session, &mut Vec<u8>) -> T) -> T {
    with_run(|run| match &mut run.game {
        Game::Here(_) => T::default(),
        Game::Far(session) => f(session, &mut run.packet),
    })
}

/// Where packets are put, and read from.
#[no_mangle]
pub extern "C" fn packet() -> *const u8 {
    with_run(|run| run.packet.as_ptr())
}

/// Puts the packet for that player there. Gives its length.
#[no_mangle]
pub extern "C" fn packet_for(player: u32) -> u32 {
    with_far(|session, room| {
        let bytes = session.packet_for(player as usize);
        let bytes = bytes.get(..PACKET_ROOM).unwrap_or(&bytes);
        room[..bytes.len()].copy_from_slice(bytes);
        bytes.len() as u32
    })
}

/// A packet of that length has been put there.
#[no_mangle]
pub extern "C" fn receive(length: u32) {
    with_far(|session, room| session.receive(&room[..PACKET_ROOM.min(length as usize)]));
}

/// How many frames this side is ahead of the others: above 0, run slower.
#[no_mangle]
pub extern "C" fn lead() -> f32 {
    with_far(|session, _| session.lead())
}

/// The frame at which the two games were found to differ, or -1. After that they must not go on.
#[no_mangle]
pub extern "C" fn parted_at() -> i32 {
    with_far(|session, _| session.parted().map_or(0, |p| p.frame as i32 + 1)) - 1
}

/// How many frames have been played again so far.
#[no_mangle]
pub extern "C" fn replayed() -> u32 {
    with_far(|session, _| session.replayed())
}

/// How many things have happened in the last frame, for the eye and the ear. They lie at `marks`, 6 numbers each: what
/// (rounds-core, `What`), who, x y, and two more that depend on it. To be asked after each `advance`.
#[no_mangle]
pub extern "C" fn noted() -> u32 {
    with_run(|run| {
        let marks = run.world().marks().to_vec();
        run.marks.clear();
        for m in &marks {
            run.marks.extend([
                m.what as u8 as f32,
                m.who as f32,
                m.at[0],
                m.at[1],
                m.a,
                m.b,
            ]);
        }
        marks.len() as u32
    })
}

#[no_mangle]
pub extern "C" fn marks() -> *const f32 {
    with_run(|run| run.marks.as_ptr())
}

#[no_mangle]
pub extern "C" fn checksum() -> u64 {
    with_run(|run| run.world().checksum())
}

/// What is to be drawn now. First 15 numbers: the map, who has won the game (-1: nobody yet), how many players, how many
/// bullets; who is choosing a card (-1: nobody), which of them is before them, whether it is taken (1 or 0), the five
/// cards, how many fields lie or hang there, how many things of the map move, and how many ropes there are. Then 24 for each player: up (1 or 0), body x y, its radius, health (0 to 1), the left hip, the right hip, the left foot,
/// the right foot, the gun x y, where it points x y, bullets in it, how far it is reloaded (0 to 1), blocking (1 or 0), how
/// far the block is back (0 to 1), points, rounds, how many bullets there can be. Then 6 for each bullet: whose, x y, its speed x y, its radius. Then 4 for each
/// field: what it is (rounds-data, `Does::number`), x y, and how far it reaches. Then 6 for each thing: what it is
/// (rounds-data, `THINGS`; 100 a platform, 101 a smasher), x y, how it is turned, how wide and high (high 0: a ball, and
/// wide its radius). Then 5 for each rope: its two ends, and 1 for a chain.
#[no_mangle]
pub extern "C" fn picture() -> *const f32 {
    with_run(|run| {
        let bullets: Vec<_> = run.world().seen_bullets().collect();
        run.picture.clear();
        run.picture.extend([
            run.world().map() as f32,
            run.world().winner().map_or(-1.0, |n| n as f32),
            run.inputs.len() as f32,
            bullets.len() as f32,
        ]);
        let mut choice = [-1.0; 8];
        if let Some((who, hand, chosen, taken)) = run.world().picking() {
            choice[0] = who as f32;
            choice[1] = chosen as f32;
            choice[2] = f32::from(u8::from(taken));
            for (place, card) in choice[3..].iter_mut().zip(hand) {
                *place = f32::from(*card);
            }
        }
        run.picture.extend(choice);
        let fields: Vec<_> = run.world().seen_fields().collect();
        let things: Vec<_> = run.world().seen_things().collect();
        let ropes: Vec<_> = run.world().seen_ropes().collect();
        run.picture
            .extend([fields.len(), things.len(), ropes.len()].map(|n| n as f32));
        for player in 0..run.inputs.len() {
            let seen = run.world().seen(player);
            let [x, y] = seen.body;
            let up = if seen.up { 1.0 } else { 0.0 };
            run.picture.extend([up, x, y, seen.radius, seen.health]);
            for place in seen.hips.iter().chain(&seen.feet) {
                run.picture.extend(place);
            }
            run.picture.extend(seen.gun);
            run.picture.extend(seen.gun_way);
            run.picture.extend([
                seen.bullets as f32,
                seen.reloaded,
                f32::from(u8::from(seen.blocking)),
                seen.block_back,
                seen.points as f32,
                seen.rounds as f32,
                seen.bullets_most as f32,
            ]);
        }
        for bullet in bullets {
            run.picture.push(bullet.owner as f32);
            run.picture.extend(bullet.pos);
            run.picture.extend(bullet.vel);
            run.picture.push(bullet.radius);
        }
        for (what, [x, y], reach) in fields {
            run.picture.extend([what.number() as f32, x, y, reach]);
        }
        for thing in things {
            let ([x, y], [wide, high]) = (thing.pos, thing.size);
            run.picture
                .extend([thing.kind as f32, x, y, thing.turn, wide, high]);
        }
        run.picture.extend(ropes.into_iter().flatten());
        run.picture.as_ptr()
    })
}
