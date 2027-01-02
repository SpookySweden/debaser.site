//! Choosing a card (CardChoice): five are laid out, left and right go along them, jump takes one.

use crate::{checksum::Checksum, player::Keys, rng::Pcg32};
use alloc::vec::Vec;
use rounds_data::{
    cards::{Card, CARDS, HAND},
    numbers::*,
};

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Pick {
    /// Places in `CARDS`.
    pub hand: Vec<u8>,
    pub chosen: usize,
    /// Which way was pressed last: one press, one step.
    pressed: i8,
    since: f32,
    /// How long ago the card was taken.
    taken: Option<f32>,
}

impl Pick {
    /// `has`: the cards the player has already.
    pub fn deal(has: &[u8], dice: &mut Pcg32) -> Pick {
        let mut hand = Vec::with_capacity(HAND);
        while hand.len() < HAND {
            let card = draw(dice);
            if !refused(card, has, &hand) {
                hand.push(card);
            }
        }
        Pick {
            hand,
            chosen: 0,
            pressed: 0,
            since: 0.0,
            taken: None,
        }
    }

    /// One frame, real time. The card, once it is taken and has been shown.
    pub fn frame_step(&mut self, keys: &Keys) -> Option<u8> {
        self.since += FRAME;
        if let Some(taken) = &mut self.taken {
            *taken += FRAME;
            return (*taken >= CARD_TAKEN).then(|| self.hand[self.chosen]);
        }
        let now = match keys.direction.x {
            x if x > CARD_PRESS => 1,
            x if x < -CARD_PRESS => -1,
            _ => 0,
        };
        if now != self.pressed {
            self.pressed = now;
            let last = self.hand.len() as i8 - 1;
            self.chosen = (self.chosen as i8 + now).clamp(0, last) as usize;
        }
        if keys.jump_now && self.since >= CARDS_DEALT {
            self.taken = Some(0.0);
        }
        None
    }

    pub fn taken(&self) -> bool {
        self.taken.is_some()
    }

    pub fn checksum(&self, sum: &mut Checksum) {
        let Pick {
            hand,
            chosen,
            pressed,
            since,
            taken,
        } = self;
        for card in hand {
            sum.u32(u32::from(*card));
        }
        sum.u32(*chosen as u32);
        sum.u32(*pressed as u32);
        sum.f32(*since);
        sum.f32(taken.unwrap_or(-1.0));
    }
}

/// CardChoice.GetRandomCard, of those that are built.
fn draw(dice: &mut Pcg32) -> u8 {
    let ready = || CARDS.iter().enumerate().filter(|(_, c)| c.ready());
    let all: u32 = ready().map(|(_, c)| c.rarity.weight()).sum();
    let mut left = dice.next_u32() % all;
    for (i, card) in ready() {
        let weight = card.rarity.weight();
        if left < weight {
            return i as u8;
        }
        left -= weight;
    }
    unreachable!("the weights add up to all of them")
}

/// CardChoice.SpawnUniqueCard. (The game forgets to ask for the first card of a hand; ours asks.)
fn refused(card: u8, has: &[u8], hand: &[u8]) -> bool {
    let this: &Card = &CARDS[usize::from(card)];
    hand.contains(&card)
        || (this.once && has.contains(&card))
        || has.iter().any(|one| {
            let never = CARDS[usize::from(*one)].never_with;
            this.kind.is_some_and(|kind| never.contains(&kind))
        })
}
