/** OVER THE CROWNS: what the ground and the crowns ask the sun's sheets (`crowns.ts`). By itself, for `paper-country.ts` reads it and `crown-words.ts` reads that. */
/** How much sun the other crowns leave a place told from the eye: two sheets, a fine one round the eye and a broad one. 1 where neither knows. */
/**
 * HOW TREES COME IN: by one weight for all of it, crown, shadow and the gaps between, so that a wood goes over from its one ink a step at a time and nothing ends in a line. It goes by the metres of ground a cell covers there, straight across the way one looks:
 * AND NEVER BEFORE THEY ARE THERE (`knownAt`): trees come square by square, the nearest first, and only as far out as all of them lie on the card (`uCrownKnown`, metres) does the wood give up its ink; past a soft ring it is the wood it was. (One switch for the whole
 * picture left a wood without its trees as bright bare meadow while they came, and for good where land has none to give.)
 * nothing at `none` (where the last tree stands: 2.4 km with 600 cells over 74 degrees), all of it from `all` on.
 */
export const FADE = { none: 6, all: 3 } as const;
export const COMES = `float comes(float metres) { return clamp((${FADE.none}.0 - metres) / ${FADE.none - FADE.all}.0, 0.0, 1.0); }
uniform float uCrownKnown; float knownAt(vec3 r) { return 1.0 - smoothstep(0.8, 1.0, length(r) / uCrownKnown); }
`;
export const CROWN_SUN = `${COMES}uniform highp sampler2DArrayShadow uCrownMap; uniform vec4 uCrownU[2], uCrownV[2], uCrownW[2]; uniform vec2 uCrownLayer; uniform float uCrownOn;
float crownSun(vec3 r) { if (uCrownOn <= 0.0) return 1.0; for (int k = 0; k < 2; k += 1) { vec3 p = vec3(dot(uCrownU[k].xyz, r) + uCrownU[k].w, dot(uCrownV[k].xyz, r) + uCrownV[k].w, dot(uCrownW[k].xyz, r) + uCrownW[k].w); vec2 e = abs(p.xy - 0.5); if (max(e.x, e.y) < 0.497 && p.z > 0.0 && p.z < 1.0) return textureGrad(uCrownMap, vec4(p.xy, uCrownLayer[k], p.z), vec2(0), vec2(0)); } return 1.0; }
`;
