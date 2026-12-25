# EVEN WHEEL: the pulse, measured

Pictures: `pages/today.png` (every stage on `main`), `pages/journey.png` (`claude/journey-4` with its switches on, brown; blue came later). Tools: `Temp/even-wheel/pace.cjs`, `kit.cjs`, `curves.cjs`.
Pace: how fast the eye comes nearer, in steps of 1.25 a second (one of the web's rolls). Pulse: greatest over least pace from the second roll to the last. 60 pictures a second.

## What isn't measured
- The land page's own way (the prepared land's fall in metres, `fly-the-land-on.ts`) needs its files and a card; its height goes by the ground camera's spring, measured here.
- On `claude/journey-4`: the web's cloth past the whole map and the rope to one galaxy (`out-journey.ts`, `toward-*.ts`), which are an engine laid over this one with a spring of their own. The web, the suns and a world there are measured.
- "The walk" is the arrow keys over the ground at the lowest height: at the floor a roll of the wheel moves nothing.

## The pulse, rolled in (out is the same but where a stage has no way out)
| Stage | Two a second: least, greatest | Pulse | Four a second | Pulse | Last glide over after |
|---|---|---|---|---|---|
| The web | 0.06, 9.85 | 176 | 0.86, 10.5 | 12 | 0.42 s |
| The door | 0.05, 9.85 | 211 | 0.73, 10.5 | 14 | 0.42 s |
| Among suns | 0.06, 9.85 | 176 | 0.86, 10.5 | 12 | 0.42 s |
| To a world, as shipped | 0.06, 9.85 | 176 | 0.86, 10.5 | 12 | 0.42 s |
| To a world, by the near ways | 0.17, 10.8 | 64 | 2.98, 10.8 | 3.6 | 0.52 s |
| To the ground | 1.15, 2.81 | 2.5 | 2.30, 4.59 | 2.0 | **1.03 s** |
| The walk (own heights a second) | 0.16, 0.82 | 5.0 | 0.66, 1.19 | 1.8 | 0.62 s |

Uneven, as a hand makes them, it comes to a stand between two rolls everywhere but near the ground (5.8). A touchpad's strokes are four separate leaps. On `claude/journey-4` the web and the suns are the same to the last digit; to a world 185 (two a second) and 13 (four).

## Where it is made: three places
| Place | Stages | What it does |
|---|---|---|
| `cyclical/sim.ts` `easeCam` | the web, up to the door | a fixed share of what is left, every step |
| `starfieldplus/step-visit.ts` `easeZoom` | suns, worlds, down to 2.4 radii | the same share, with caps of its own (`MOST_ZOOM`, `CALM`, `ROLL_PACE`) |
| `terrain/camera.ts` `cameraStep` | the ground, and the walk | a spring: sets off softly, so its pulse is small, but it needs a second to end |

The first two leap to full pace in the first picture and have lost nine tenths of it 0.23 s later. That is the whole pulse. All three count steps of 1/60 s, not time: the page makes up to three a picture and drops the rest, so below 20 pictures a second a glide takes longer.

At the hand-over from one place to the next the pace is not handed on: each starts from what is left to go.
