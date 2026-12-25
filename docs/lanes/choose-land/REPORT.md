# CHOOSING THE LAND: report (as it goes)

## Lines touched in shared files, for the two lanes beside this one
- `round.ts`: the imports; `skins`, `held`, `free`, `slots`, `base`, `frame`, `step`, `faint`, `row`, `bake` are no longer private; `helpers` and `choice` new; in `lost` the skins are marked gone; in `bake` the two loops that lay kind, wetness, cover and METRE's layers side by side (now `sideOf` in `land-helper.ts`: **who gives a skin another number adds it there**, or a helper's squares lack it) and the last lines (`choice.made`); in `land` only where a node's two skins are looked up; `touch`, `slotFor`, `layerFor`, `fetch`, `facesOf`, `ready` and the body of `prepare` have gone to `choose.ts`.
- `squares.ts`: `Node` (six remembered things), `Skin` (moved here), `Square.side`, `Pick.out`, `pick`. `unhidden` and `bed.ts` are untouched: the ground lane had taken the quicker ones already, and `noShade` had lost its question before this lane began (parts 1 and 2 of the brief).
