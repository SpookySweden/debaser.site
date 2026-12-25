/** OVER THE CROWNS: what the ground and the crowns ask the sun's sheets (`crowns.ts`). By itself, for `paper-country.ts` reads it and `crown-words.ts` reads that. */
/** How much sun the other crowns leave a place told from the eye: two sheets, a fine one round the eye and a broad one. 1 where neither knows. */
export const CROWN_SUN = `uniform highp sampler2DArrayShadow uCrownMap; uniform vec4 uCrownU[2], uCrownV[2], uCrownW[2]; uniform float uCrownOn;
float crownSun(vec3 r) { if (uCrownOn <= 0.0) return 1.0; for (int k = 0; k < 2; k += 1) { vec3 p = vec3(dot(uCrownU[k].xyz, r) + uCrownU[k].w, dot(uCrownV[k].xyz, r) + uCrownV[k].w, dot(uCrownW[k].xyz, r) + uCrownW[k].w); vec2 e = abs(p.xy - 0.5); if (max(e.x, e.y) < 0.497 && p.z > 0.0 && p.z < 1.0) return texture(uCrownMap, vec4(p.xy, float(k), p.z)); } return 1.0; }
`;
