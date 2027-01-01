# EVEN WHEEL: many rolls are one glide
Branch `claude/even-wheel` from the newest `origin/main`. No database. No look of anything changes: only how the eye moves.

**The fault.** Each roll of the wheel is a small journey of its own in OMEGA: it starts fast and dies away. Who rolls evenly, as everybody does on a long way, gets a pulse: fast, slow, fast, slow, twice a second, from the web down to the ground. In the film of the great ride (`claude/journey-4`, `docs/lanes/journey`) the whole way pumps by it. A flight must be one movement.

**What it should be like.** The first roll sets off at once, softly, and nobody waits for it. A second one that comes while the first still runs carries its speed on: the pace stays even as long as the rolls come evenly, grows if they come quicker, and dies away once, at the end, when the hand rests. The whole way after n rolls is just the way of n rolls (nothing overshoots, nothing is lost, the last picture stands where it stands today). Turned round in the middle of a glide, it comes to rest and goes back without a jerk.

## 1. Measure first (PULSE in the subject, within an hour)
The eye's depth picture by picture (in steps of the ratio, so that all stages compare), for one roll, ten at two a second, ten at four a second, ten uneven as a hand makes them (0.2 to 0.7 s apart), a touchpad's stream of small steps, in and out: over the web, at the door into a galaxy, among suns, to a world, down to the ground, and from there the walk. One curve for each; pulse = greatest over least pace while the hand is rolling. Where is it made: one place for all stages, or several?

## 2. One law for all stages
Time by the clock and not by pictures: at 30, 60 and 144 pictures a second the same way. No place of its own for a stage unless it needs one, and then it says why: the door into a galaxy that waits until the galaxy is ready; a gas world's clouds, where the view sets off a tenth of a second later (`HEARD`); the last metres to the ground. What makes pictures ahead for the stops of the wheel (`claude/nebula-near`) must still know where a glide will end: tell it, in one function anybody can ask.
A click that flies somewhere stays as it is, but if a roll comes during it, it goes over into the glide without a jerk.

## 3. Behind a key
`EVEN_WHEEL.on` false in every push; `?wheel=1` for one tab. Off = `main`, picture for picture, on ten recorded ways. **The owner tries it with his own hand before it goes on for anybody.**

## Prove (`Temp/check-even-wheel.cjs`, each with its fault planted and seen red)
Even rolls: pace while rolling never under 80 and never over 125 of 100 of its mean · the end after n rolls is today's end, at every stage, to a thousandth · nothing starts later than 40 ms after the first roll · the last glide is over within 0.6 s after the last roll · 30, 60, 144 pictures a second: the same place at the same moment, to a hundredth of a step · turning round: no picture jumps · a picture that comes 200 ms late makes no leap of the eye greater than twice the usual, and nothing is lost.
Two films side by side, today and new, 12 s each: ten even rolls into the web, and the way from orbit to the ground.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `docs/omega-files.md`. Own machine, checks of about a minute, split and side by side. `Temp/` by `git add -f`. The repository is public: no names, no private paths, no quotes. Never push `main`, no pull request. Films stay on your branch. Read `FEEDBACK.md` here on `origin/main` at each push. `REPORT.md`: first what isn't right. Last commit's subject starts with exactly **EVEN WHEEL READY**.
