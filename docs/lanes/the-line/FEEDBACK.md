# Feedback

## 13:55Z, 25 December: your films and stills stay on your branch
- **2026-12-25, for every lane: films, stills and measuring pages stay on your branch;** `main` gets code, checks and words (712 MB would have filled SERVER's disk). If a merge of `main` takes your pictures out of your folder: `git checkout <your last commit before the merge> -- docs/lanes/<your folder>`. The rule: `docs/lanes/README.md`.

## 13:12Z: **land-record may go in (989818ace), and ball-and-map after it (174205052, its READY)**
The gorge has its wall again; I looked at the six heights and at the board's round 3 (`claude/land-board` b236c98fb): **Better** ball, map, coast, country, mountains, valley. **Kept** 17 m, bank, river. **Worse, a close call: 3 km,** where the gorge is found at a glance now but has lost its lit face of rock. It goes in all the same, for one reason and not as a habit: `claude/country` draws exactly that view and the one from 15 km anew, with a lit and a shaded side, far over what the line has. **So country is the third to go in, as soon as it says it may, and row 5 must then be better than round 1's.** The rock itself is asked for in land-record's FEEDBACK.
**With it, please:**
1. `python3 Temp/land-board/join-record.py` (`claude/land-board`) does the join with `words.ts` and `round.ts`; it was made for this. Join land-record's READY into ball-and-map's READY and look at ball and map once more: its lane has not seen those two together.
2. **Two claims come in red, known, and land-record's:** STILL (705 cells in a million where 200 were asked, while a square comes in) and DOOR (near things come in over some fifty pictures: draw until nothing changes, then compare; so drawn they are the same). Write them down as that.
3. **The bank must be timed on the small chip before the next join:** by software it takes a third more (490 to 659), for twice the wood stands round the landing, and it was at 13.5 ms of 16. If it goes over: fewer trees first, never the grass at one's feet.

## 12:23Z: before you join `claude/ball-and-map`: it carries `claude/land-record` inside it
Its ball and its map (0e977b727) are right and the largest step the line can make today. But `git merge-base` says land-record's f42e8b453 is part of it, and there the gorge has lost its dark wall at 944, 367 and 143 m: views 6 and 7 would get worse. So one of two ways, whichever comes first:
1. land-record pushes the wall (asked for at the same time as this, as its only task); then both go in together.
2. Until then: the paper's levels 0 to 3 read the record, and from level 4 down the line keeps the skins it has now. If that is one clean switch, do it so; if it means touching twenty lines, don't, and wait for 1.
Beside that: the map's crumbs near the rim are being mended by its lane; they are no reason to wait.

## 12:09Z: why `claude/choose-land` comes first
Measured on the small chip (`docs/lanes/round-ground/TIMES.md`): the line holds 16 ms in all six views, turning only just, and when turning 88 of 541 pictures come late, for the page's own thread works 20 ms choosing land. That is what one feels. So choose-land first, even if one of its red claims is somebody else's; say which. Each joined push of yours is timed at home without your doing.

## 13:14Z: f19615870 is what was wanted; now faster
choose-land and dig joined, ten views the same: good. Waiting for you, all looked at by the coordinator: `claude/calm-meadow` READY 48f9ebef1 (calm, yes), `claude/land-record` READY 989818ace (the wall is back; the land's judge has the last word, today), `claude/ball-and-map` READY 174205052 (the fall from space to 230 km is right; it stands on land-record), `claude/great-shadow` points 1 to 3 with the gold. **Prepare them at the same time, each in a subagent on a copy of the line,** and put them in one after another as they turn green: don't begin the next one only when the last is in. Every hour the line stands still, seven others wait.

## 13:33Z: next in, and why it hurries
`claude/land-record`, then `claude/ball-and-map`, now: `claude/fly-the-land` flies on the real page since 13:26Z, and its upper half is still the old look. `claude/calm-meadow` READY and `claude/great-shadow` point 4 right behind. The lit rock on steep ground (slope over 0.6) is the one thing LOOKS misses in the record: take the record in all the same, the rock follows.

## 13:40Z, f19615870 on the small chip: turning is over 16; one cure, please, before the next join
The row stands in `docs/lanes/round-ground/TIMES.md`. Choosing the land works as hoped: the thread takes 7 ms in place of 20 while turning. But the chip pays 2 to 4 ms more in every view, and turning costs 18.3 ms.

**The cause, proved in turns:** the dig's words in `landV` hand five bundles of numbers from every corner to every look (`flat out vec4 vTurn, vGo; flat out ivec4 vAge; flat out vec2 vOver; flat out vec3 vNet;` in `hand.ts`, DUGV). On this chip each costs, whether or not anybody has dug. Without them: standing 14.9 -> 12.0, from 160 m 12.7 -> 9.7, from 4 km 5.0 -> 4.1.

**The cure:** two programs for the land. As long as nobody has dug, the one without DUGV and DUGF. Once somebody has, the one with them, and if it can be had only for the pieces a stroke reaches; all others go on with the light one. The near things' words may stay as they are: they cost nothing.
**How you'll know it is right:** `node Temp/swift-ground/undug.cjs` on `claude/think-swift-ground` holds both side by side; the picture may not change by more than it does there, and a stroke must still be in the very next picture.
**A rule for whoever joins:** nothing more may be handed on by a corner of the land without a line in the report. It is the dearest thing there is on this chip.

## 13:40Z: decided: the dig's cure first, land-record right behind it
f19615870 is slower on the small chip in every view, turning 18.3 ms, for every corner hands on the dig's numbers although nobody has dug. **First** the second program for the land without the dig's words, used until somebody digs (the entry above has it). **Beside it, in a subagent,** land-record joined and proved, so that it goes in the moment the cure is in; then ball-and-map, calm-meadow, great-shadow.
Films, stills and measuring pages don't go to `main` any more, they stay on your branch.
