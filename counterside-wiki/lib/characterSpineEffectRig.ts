import type { SpineSprite, TextureAtlas } from "@pixi-spine/base";
import type { Spine } from "@pixi-spine/runtime-3.7";
import type { BaseTexture, Container, Matrix, Mesh, MeshMaterial, Texture } from "pixi.js";
import type { characterSpineActorTransform } from "./characterSpineActorTransform";
import type { CharacterSpineEffectMain } from "./characterSpineEffectScene";
import type { NativeEffectBone } from "./characterSpineEffectSpawn";
import { loadCloudflareSpine } from "./cloudflareSpine";
import { readSpineAsset } from "./characterSpineAssetLoading";
import { sharedSpineEffectAssetUrl } from "./spineEffectAssetUrl";
import { CharacterSpineEventEffects, type CharacterSpineEventEffectCatalog } from "./characterSpineEventEffects";
import { createSpineEmissionMaterial, createSpineEmissionQuad, createSpineEmissionRenderer, fitSpineEmissionQuad,
  loadSpineEmissionTextures, type SpineEmissionAssets } from "./characterSpineEmission";

type SourceRig = {
  readonly asset: string;
  readonly directory?: "fx" | "combat" | "effects";
  readonly atlasFilePrefix?: string;
  readonly emission?: { readonly image: string; readonly color: readonly [number, number, number, number]; readonly strength?: number; readonly animatedColor?: true };
  readonly materialBlendFactor?: true;
  readonly dissolve?: { readonly texture: string; readonly borderWidth: number;
    readonly glowColor: readonly [number, number, number, number]; readonly strength: number;
    readonly objectSpaceSize?: readonly [x: number, y: number]; readonly damageEvent?: true };
  readonly skeletonScale: number;
  readonly defaultMix?: number;
  readonly objectScale: number | readonly [x: number, y: number];
  readonly clips: readonly string[];
  readonly clipAliases?: Readonly<Record<string, string>>;
  readonly clipSpeeds?: Readonly<Record<string, number>>;
  readonly frontSlot?: string;
  readonly behindActor?: boolean;
  readonly followsPreviewLoop?: boolean;
  readonly syncEventsToAnimation?: boolean;
  readonly placeBeforeEventStarts?: true;
  readonly automaticTransition?: readonly [from: string, to: string];
  readonly eventRootUsesRigOffset?: boolean;
  readonly offset?: readonly [number, number];
  readonly child?: {
    readonly phase: string;
    readonly clip: string;
    /** NKCComSpineActiveReset owns the track for the entire enabled lifetime. */
    readonly playOnEnable?: true;
    readonly queuedClip?: string;
    readonly timeScale: number;
    readonly offset: readonly [number, number];
  };
};

const commonRocketRig: SourceRig = {
  asset: "ab_fx_de_common_rpg/FX_DE_COMMON_RPG",
  skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE2", "BASE_END"],
};

const groundCrackCircleRig: SourceRig = {
  asset: "ab_fx_pf_spine_ground_crack_circle/FX_GROUND_CRACK_CIRCLE",
  skeletonScale: .01, objectScale: 1, clips: ["BASE"],
};

const groundCrackLineRig: SourceRig = {
  asset: "ab_fx_pf_spine_ground_crack_line/FX_GROUND_CRACK_LINE",
  skeletonScale: .01, objectScale: 1, clips: ["BASE"],
};

const groundCrackBigRig: SourceRig = {
  asset: "ab_fx_pf_spine_ground_crack_big/FX_GROUND_CRACK_BIG",
  skeletonScale: .01, objectScale: 1, clips: ["BASE_FRONT", "BASE_BACK"],
};

// Both prefabs use an identity root and child rotation and a uniform XY
// SkeletonDataAsset / child scale. The weapon controller maps each passive
// state to a single, same-named Spine clip.
const blackRoseRigs: Readonly<Record<string, SourceRig>> = {
  AB_FX_DE_BETA_S_REPLICA_PASSIVE: {
    asset: "ab_fx_de_beta_s_replica_passive/UNIT_BETA_S_REPLICA",
    skeletonScale: .01, objectScale: 30,
    clips: ["PASSIVE1", "PASSIVE2", "PASSIVE3", "PASSIVE1_AIR", "PASSIVE2_AIR", "PASSIVE3_AIR"],
    syncEventsToAnimation: true,
  },
  AB_FX_DE_COMMON_RPG: commonRocketRig,
};

const elizabethWingClips = ["START", "ASTAND", "ATTACK1", "RA_SKILL1", "HYPER_SKILL1"];
const sigmaArmClips = ["PASSIVE", "PASSIVE_AIR", "PASSIVE_SKILL", "SKILL1", "NOANI"];
const foxMortarRig: SourceRig = {
  asset: "ab_fx_de_unit_s_fox_mortar_attack1/FX_DE_UNIT_S_FOX_MORTAR_ATTACK1",
  skeletonScale: .01, objectScale: 31, clips: ["BASE", "BASE_END"],
};
const edithImpactRig: SourceRig = {
  asset: "ab_fx_de_unit_c_school_chair_skill1/FX_DE_UNIT_C_SCHOOL_CHAIR_SKILL1",
  skeletonScale: .01, objectScale: 27.5, clips: ["BASE"],
  offset: [-8.589111328125, -103.54049682617188],
};
const evePassiveRig: SourceRig = {
  asset: "ab_fx_de_nkm_unit_espr_ca_shadow_passive1/FX_DE_NKM_UNIT_ESPR_CA_SHADOW_PASSIVE1",
  skeletonScale: .01, objectScale: 50, clips: ["BASE", "BASE_END"],
};
const eveSkillRig: SourceRig = {
  asset: "ab_fx_de_nkm_unit_espr_ca_shadow_skill1/FX_DE_NKM_UNIT_ESPR_CA_SHADOW_SKILL1",
  skeletonScale: .01, objectScale: 70, clips: ["BASE", "BASE_END"],
};

const eveHyperRearRig: SourceRig = {
  asset: "ab_fx_de_nkm_unit_espr_ca_shadow_hyper1_attack/FX_DE_NKM_UNIT_ESPR_CA_SHADOW_HYPER1_ATTACK_BACK",
  skeletonScale: .01, objectScale: 30, clips: ["BASE"], behindActor: true,
  dissolve: { texture: "/spine/effects/prefabs/textures/39a9f8f9e5e0abcea37589be79a42c03881993c76cf5e65ad6561ceaaca29cf6.png",
    borderWidth: 1, glowColor: [1, 0, 0, 1], strength: 4, objectSpaceSize: [10, 10] },
};

const missileStartRig: SourceRig = {
  asset: "ab_fx_de_unit_c_school_chair_skill1/FX_DE_UNIT_C_SCHOOL_CHAIR_SKILL1",
  skeletonScale: .01, objectScale: 27.5, clips: ["BASE"],
};

export function characterSpineEffectRigsForUnit(unit: string, skinId?: number): Readonly<Record<string, SourceRig>> {
  // Ship damage effects use the original parent skeleton. Companion FXM
  // sprites and particles are not part of the rig's Spine animations.
  if (unit === "NKM_SHIP_A_DOMINION" || unit === "NKM_SHIP_C_ALBION") return {
    AB_FX_DE_NKM_COMMON_MISSILE_HELL_DARK: {
      asset: "ab_fx_de_nkm_common_missile_hell_dark/FX_DE_NKM_COMMON_MISSILE_HELL_DARK",
      skeletonScale: .01, objectScale: 25, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_SHIP_C_ARONDIGHT" || unit === "NKM_SHIP_H_NORMANDIE" || unit === "NKM_SHIP_A_GRAYSTATION") {
    const rigs: Record<string, SourceRig> = {
      AB_FX_DE_NKM_UNIT_M_SL_AIR_HELI_MISSILE: {
        asset: "ab_fx_de_nkm_unit_m_sl_air_heli_missile/FX_DE_NKM_UNIT_M_SL_AIR_HELI_MISSILE",
        skeletonScale: .01, objectScale: 25, clips: ["BASE", "BASE_END"],
      },
    };
    if (unit === "NKM_SHIP_C_ARONDIGHT") rigs.AB_FX_DE_SHIP_COMMON_UAV_SKILL1 = {
      asset: "ab_fx_de_ship_common_uav_skill1/FX_DE_SHIP_COMMON_UAV_SKILL1",
      skeletonScale: .01, objectScale: 30, behindActor: true, clips: ["BASE", "LOOP", "BASE_END"],
    };
    if (unit === "NKM_SHIP_A_GRAYSTATION") rigs.AB_FX_DE_SHIP_COMMON_WIRE_SKILL1 = {
      asset: "ab_fx_de_ship_common_wire_skill1/FX_DE_SHIP_COMMON_WIRE_SKILL1",
      skeletonScale: .01, objectScale: 120, behindActor: true, clips: ["BASE"],
      child: { phase: "BASE", clip: "BASE", playOnEnable: true, timeScale: 1, offset: [0, 0] },
    };
    return rigs;
  }
  if (unit === "NKM_SHIP_A_GLEIPNIR") return {
    AB_FX_DE_SHIP_A_GLEIPNIR_SKILL1: {
      asset: "ab_fx_de_ship_a_gleipnir_skill1/FX_DE_SHIP_A_GLEIPNIR_SKILL1",
      skeletonScale: .01, objectScale: 80, offset: [0, 622], behindActor: true, clips: ["BASE", "LOOP", "END"],
    },
  };
  if (unit === "NKM_SHIP_X_GLEIPNIR_MISSILE") return {
    AB_FX_DE_SHIP_X_GLEIPNIR_MISSILE_SKILL1: {
      asset: "ab_fx_de_ship_x_gleipnir_missile_skill1/DE_SHIP_X_GLEIPNIR_MISSILE_SKILL1",
      skeletonScale: .01, objectScale: 100, defaultMix: Math.fround(.2), clips: ["BASE", "BASE_LOOP", "BASE_END"],
    },
  };
  if (unit === "NKM_SHIP_H_BAYREN") return {
    AB_FX_DE_SHIP_H_BAYREN_SKILL1: {
      asset: "ab_fx_de_ship_h_bayren_skill1/FX_DE_SHIP_H_BAYREN_SKILL1",
      skeletonScale: .01, objectScale: 138.3188018798828, offset: [0, -66], behindActor: true, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_SHIP_X_DOMINION_AIRCRAFT") return {
    AB_FX_DE_SHIP_X_DOMINION_AIRCRAFT_ATTACK1: {
      asset: "ab_fx_de_ship_x_dominion_aircraft_attack1/FX_DE_SHIP_X_DOMINION_AIRCRAFT_ATTACK1",
      skeletonScale: .01, objectScale: 90, offset: [0, 400], behindActor: true, clips: ["BASE", "BASE_LOOP", "BASE_END"],
    },
    AB_FX_DE_SHIP_X_DOMINION_AIRCRAFT_SKILL1: {
      asset: "ab_fx_de_ship_x_dominion_aircraft_skill1/FX_DE_SHIP_X_DOMINION_AIRCRAFT_SKILL1",
      skeletonScale: .01, objectScale: 90, offset: [0, 400], behindActor: true, clips: ["BASE", "BASE_LOOP", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_ADMIN_CA_BIRDCAGE") return {
    "AB_FX_UNIT_ADMIN_CA_BIRDCAGE_PASSIVE1/ANIMATOR_FIRST": {"asset":"ab_fx_unit_admin_ca_birdcage_passive1/FX_UNIT_ADMIN_CA_BIRDCAGE_PASSIVE1","skeletonScale":0.009999999776482582,"objectScale":60,"clips":["BASE"],"behindActor":true},
    "AB_FX_DE_UNIT_ADMIN_CA_BIRDCAGE_HYPER1/ANIMATOR_FIRST": {"asset":"ab_fx_de_unit_admin_ca_birdcage_hyper1/FX_DE_UNIT_ADMIN_CA_BIRDCAGE_HYPER1","skeletonScale":0.009999999776482582,"objectScale":80,"clips":["BASE"],"behindActor":true,"dissolve":{"texture":"/spine/effects/prefabs/textures/45778a3eb782807393242186c4b03ba650da64599b02abaad37a744d4b4b09f7.png","borderWidth":3.5999999046325684,"glowColor":[0.3543306589126587,1,0,1],"strength":5}},
  };
  if (unit === "NKM_UNIT_ALT_C_SEO_YOON_PR") return {
    AB_FX_DE_UNIT_ALT_C_SEO_YOON_PR_PASSIVE1: {
      asset: "ab_fx_de_unit_alt_c_seo_yoon_pr_passive1/FX_DE_UNIT_ALT_C_SEO_YOON_PR_PASSIVE1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE"],
      child: { phase: "BASE", clip: "BASE", timeScale: 1, offset: [0, 0] },
    },
    AB_FX_DE_UNIT_ALT_C_SEO_YOON_PR_HYPER1: {
      asset: "ab_fx_de_unit_alt_c_seo_yoon_pr_hyper1/FX_DE_UNIT_ALT_C_SEO_YOON_PR_HYPER1",
      skeletonScale: .01, objectScale: 32, clips: ["BASE"],
    },
  };
  if (unit === "NKM_UNIT_BAR_S_BARTENDER_PR") return {
    AB_FX_DE_BAR_S_BARTENDER_PR_PASSIVE1: {
      asset: "ab_fx_de_bar_s_bartender_pr_passive1/FX_DE_UNIT_BAR_S_BARTENDER_PR_PASSIVE1",
      skeletonScale: .01, objectScale: 50, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_RAS_C_RIBBON") return {
    AB_FX_DE_NKM_UNIT_RAS_C_RIBBON_SKILL1: {
      asset: "ab_fx_de_nkm_unit_ras_c_ribbon_skill1/AB_FX_DE_UNIT_RAS_C_RIBBON_SKILL1",
      skeletonScale: 0.01, objectScale: 70, clips: ["BASE", "BASE_END"],
    },
    AB_FX_DE_NKM_UNIT_RAS_C_RIBBON_HYPER1: {
      asset: "ab_fx_de_nkm_unit_ras_c_ribbon_hyper1/AB_FX_DE_UNIT_RAS_C_RIBBON_HYPER1",
      skeletonScale: 0.01, objectScale: 30, clips: ["BASE", "BASE_LOOP", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_REAPER_SA_COMMANDER") {
    const missile: SourceRig = {
      asset: "ab_fx_de_unit_reaper_sa_commander_missile_passive1/FX_DE_UNIT_REAPER_SA_COMMANDER_MISSILE_PASSIVE1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"], clipAliases: { BASE_END: "END" },
    };
    return {
      AB_FX_DE_UNIT_REAPER_SA_COMMANDER_AIRCRAFT_PASSIVE1: {
        asset: "ab_fx_de_unit_reaper_sa_commander_aircraft_passive1/FX_DE_UNIT_REAPER_SA_COMMANDER_AIRCRAFT_PASSIVE1",
        skeletonScale: .01, objectScale: 30, clips: ["BASE"],
      },
      AB_FX_DE_UNIT_REAPER_SA_COMMANDER_MISSILE_PASSIVE1: missile,
      AB_FX_DE_UNIT_REAPER_SA_COMMANDER_SUMMER_MISSILE_PASSIVE1: missile,
    };
  }
  if (unit === "NKM_UNIT_BORDER_C_BOWGUN") return {
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: { ...groundCrackCircleRig, clips: ["BASE_BLUE"] },
  };
  if (unit === "NKM_UNIT_GEASS_MA_SEITEN") return {
    ...(skinId === 122826 ? {
      AB_FX_DE_UNIT_GEASS_MA_SEITEN_LIMITED_START: {
        directory: "effects" as const, asset: "prefabs/rigs/ab_fx_de_unit_geass_ma_seiten_limited_start/FX_DE_UNIT_GEASS_MA_SEITEN_LIMITED_START",
        skeletonScale: Math.fround(.01), objectScale: 1, clips: ["BASE"],
      },
    } : {}),
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: groundCrackCircleRig,
  };
  if (unit === "NKM_UNIT_S_ESPR_PILE_RA") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: { ...groundCrackCircleRig, clips: ["BASE_BLUE"] },
  };
  if (unit === "NKM_UNIT_DELTA_CA_MARIA") return {
    AB_FX_UNIT_DELTA_CA_MARIA_HYPER_PORTAL: {
      asset: "ab_fx_unit_delta_ca_maria_hyper_portal/FX_UNIT_DELTA_CA_MARIA_HYPER_PORTAL",
      skeletonScale: .01, objectScale: 1, clips: ["BASE"],
    },
    AB_FX_UNIT_DELTA_CA_MARIA_HYPER_PORTALEDGE: {
      asset: "ab_fx_unit_delta_ca_maria_hyper_portaledge/FX_UNIT_DELTA_CA_MARIA_HYPER_PORTALEDGE",
      skeletonScale: .01, objectScale: 1, clips: ["BASE"],
    },
  };
  if (unit === "NKM_UNIT_SECURITY_S_AGENT") return {
    AB_FX_DE_UNIT_SECURITY_S_AGENT_BOMB: {
      asset: "ab_fx_de_unit_security_s_agent_bomb/FX_DE_UNIT_SECURITY_S_AGENT_BOMB",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_CORRUPTED_M_ARMOR") return {
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: groundCrackLineRig,
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
  };
  if (unit === "NKM_UNIT_OZ_C_SWORD") return {
    AB_FX_DE_UNIT_OZ_C_SWORD_HYPER1: {
      asset: "ab_fx_de_unit_oz_c_sword_hyper1/FX_DE_UNIT_OZ_C_SWORD_HYPER1",
      skeletonScale: .01, objectScale: 40, clips: ["HYPER_SKILL1"],
      child: { phase: "BASE", clip: "HYPER_SKILL1", timeScale: 1, offset: [0, 0] },
    },
  };
  if (unit === "NKM_UNIT_OZ_S_RUNNER") return {
    AB_FX_DE_UNIT_OZ_S_RUNNER_SPEED: {
      asset: "ab_fx_de_unit_oz_s_runner_speed/FX_DE_UNIT_OZ_S_RUNNER_SPEED",
      atlasFilePrefix: "/spine/combat/ab_unit_game_spine_nkm_unit_oz_s_runner/UNIT_OZ_S_RUNNER/UNIT_OZ_S_RUNNER",
      skeletonScale: .01, objectScale: 30,
      clips: ["EMPTY", "ATTACK1_BASE", "ATTACK1_BASE_END", "PASSIVE_ATTACK1_BASE", "PASSIVE_ATTACK1_BASE_END",
        "SKILL1_BASE", "SKILL1_BASE_LOOP", "SKILL1_BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_FRONTBAY_C_HARPOON") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
  };
  if (unit === "NKM_UNIT_DANMACHI_CA_AIS") return {
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: { ...groundCrackLineRig, clips: ["BASE_WHITE_LONG"] },
  };
  if (unit === "NKM_UNIT_ESPR_CA_BLUE") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: { ...groundCrackBigRig, clips: ["BASE", "BASE_BACK"] },
  };
  if (unit === "NKM_UNIT_VARUNA_CA_CHAKRAM") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: { ...groundCrackBigRig, materialBlendFactor: true },
  };
  if (unit === "NKM_UNIT_ALPHA_C_SPEAR_RUN") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: { ...groundCrackLineRig, clips: ["BASE_WHITE_LONG"] },
  };
  if (unit === "NKM_UNIT_KNIGHT_C_FLAG") return {
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: {
      ...groundCrackLineRig, clips: ["BASE_WHITE_LONG"],
      emission: { image: "FX_GROUND_CRACK_LINE_EMISSIVE.png", color: [.8688201308250427, .20283019542694092, 1, 1] },
    },
  };
  if (unit === "NKM_UNIT_BAR_S_BARTENDER") return {
    AB_FX_DE_UNIT_BAR_S_BARTENDER_SKILL1: {
      asset: "ab_fx_de_unit_bar_s_bartender_skill1/FX_DE_UNIT_BAR_S_BARTENDER_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
    AB_FX_DE_UNIT_BAR_S_BARTENDER_SKILL1_SUMMER: {
      asset: "ab_fx_de_unit_bar_s_bartender_skill1_summer/FX_DE_UNIT_BAR_S_BARTENDER_SKILL1_SUMMER",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_JAPAN_C_OROCHI") return {
    AB_FX_DE_UNIT_JAPAN_C_OROCHI_SNAKE: {
      asset: "ab_fx_de_unit_japan_c_orochi_snake/FX_DE_UNIT_JAPAN_C_OROCHI_SNAKE",
      skeletonScale: .01, objectScale: 30, behindActor: true, followsPreviewLoop: true,
      clips: ["START", "ASTAND", "ATTACK1", "ATTACK1_LOOP", "ATTACK1_END", "SKILL1", "HYPER_SKILL1"],
    },
  };
  if (unit === "NKM_UNIT_JAPAN_S_KUNOICHI") return {
    AB_FX_DE_JAPAN_S_KUNOICHI_SKILL1: {
      asset: "ab_fx_de_japan_s_kunoichi_skill1/FX_DE_JAPAN_S_KUNOICHI_SKILL1",
      skeletonScale: .01, objectScale: 60,
      clips: ["BASE", "BASE_LOOP", "BASE_END"],
      clipSpeeds: { BASE: 2, BASE_LOOP: 3, BASE_END: 3 },
    },
  };
  if (unit === "NKM_UNIT_BETA_S_REPLICA") return blackRoseRigs;
  if (unit === "NKM_UNIT_SCAVENGER_S_HAMMER") return {
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: groundCrackLineRig,
  };
  if (unit === "NKM_UNIT_EXPRESS_C_LALA") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: groundCrackCircleRig,
  };
  if (unit === "NKM_UNIT_GUILTY_S_MILLIA" || unit === "NKM_UNIT_SCAVENGER_MA_EVOLVE"
    || unit === "NKM_UNIT_KNIGHT_C_HOLY" || unit === "NKM_UNIT_HORIZON_M_LOAN"
    || unit === "NKM_UNIT_FUTURE_MA_LOAN" || unit === "NKM_UNIT_DELTA_CA_JAKE") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
  };
  if (unit === "NKM_UNIT_GUILTY_S_MAY") return {
    AB_FX_UNIT_GUILTY_S_MAY_ATTACK3: {
      asset: "ab_fx_unit_guilty_s_may_attack3/FX_UNIT_GUILTY_S_MAY_ATTACK3",
      skeletonScale: .01, objectScale: 28.7, clips: ["BASE", "BASE_END"],
      automaticTransition: ["BASE", "BASE_END"],
    },
    AB_FX_UNIT_GUILTY_S_MAY_SKILL: {
      asset: "ab_fx_unit_guilty_s_may_skill/FX_UNIT_GUILTY_S_MAY_SKILL",
      skeletonScale: .01, objectScale: 28.7, clips: ["BASE", "BASE_AIR"],
    },
    AB_FX_UNIT_GUILTY_S_MAY_HYPER_SKILL: {
      asset: "ab_fx_unit_guilty_s_may_hyper_skill/FX_UNIT_GUILTY_S_MAY_HYPER_SKILL",
      skeletonScale: .01, objectScale: 28.7, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_SCHOOL_C_PENCIL") return {
    AB_FX_PF_SPINE_PENCIL_X_MAS_SKILL1: {
      asset: "ab_fx_pf_spine_pencil_x_mas_skill1/FX_PF_SPINE_PENCIL_X_MAS_SKILL1",
      skeletonScale: .01, objectScale: 1, clips: ["BASE2"],
    },
  };
  if (unit === "NKM_UNIT_HORIZON_C_STAND") {
    const rigs: Record<string, SourceRig> = {};
    for (const suffix of ["ATTACK1", "PASSIVE", "SKILL1", "HYPER1"]) {
      const asset = `DE_UNIT_HORIZON_C_STAND_${suffix}`;
      const bundle = `AB_FX_${asset}`;
      rigs[bundle] = {
        asset: `${bundle.toLowerCase()}/${asset}`, skeletonScale: .01, objectScale: 30,
        clips: suffix === "PASSIVE" ? ["BASE", "BASE_END"] : ["BASE", "BASE_LOOP", "BASE_END"],
        syncEventsToAnimation: true,
      };
    }
    for (const suffix of ["PASSIVE", "HYPER1"]) {
      const asset = `FX_UNIT_HORIZON_C_STAND_${suffix}`;
      const bundle = `AB_${asset}`;
      rigs[bundle] = {
        asset: `${bundle.toLowerCase()}/${asset}`, skeletonScale: .01, objectScale: 30,
        clips: ["BASE", "BASE_END"], syncEventsToAnimation: true,
      };
    }
    return rigs;
  }
  if (unit === "NKM_UNIT_ACADEMY_S_HANDGUN") return {
    AB_FX_DE_UNIT_ACADEMY_S_HANDGUN_SKILL1: {
      asset: "ab_fx_de_unit_academy_s_handgun_skill1/FX_DE_UNIT_ACADEMY_S_HANDGUN_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_ACADEMY_C_TWINTAIL") {
    const rigs: Record<string, SourceRig> = {};
    for (const [suffix, objectScale] of [["", 27.5], ["X_MAS_", 20]] as const) {
      const clipAsset = `FX_DE_UNIT_ACADEMY_C_TWINTAIL_${suffix}HYPER_SKILL`;
      const bundle = `AB_${clipAsset}`;
      rigs[bundle] = {
        asset: `${bundle.toLowerCase()}/${clipAsset}`, skeletonScale: .01, objectScale,
        offset: [0, 158], clips: ["BASE", "BASE_ACT", "BASE_END"], syncEventsToAnimation: true, eventRootUsesRigOffset: true,
      };
    }
    for (const suffix of ["HYPER_SKILL", "X_MAS_HYPER_SKILL", "SPORTS_HYPER_SKILL", "CHANGE_HYPER_SKILL", "START"]) {
      const clipAsset = `FX_UNIT_ACADEMY_C_TWINTAIL_${suffix}`;
      const bundle = `AB_${clipAsset}`;
      rigs[bundle] = {
        asset: `${bundle.toLowerCase()}/${clipAsset}`, skeletonScale: .01,
        objectScale: suffix === "START" ? 28 : 27.5, clips: ["BASE", "BASE_END"], syncEventsToAnimation: true,
        automaticTransition: ["BASE", "BASE_END"],
      };
    }
    return rigs;
  }
  if (unit === "NKM_UNIT_CORRUPTED_C_MIMIC") return {
    AB_FX_DE_UNIT_CORRUPTED_C_MIMIC_HYPER1: {
      asset: "ab_fx_de_unit_corrupted_c_mimic_hyper1/FX_DE_UNIT_CORRUPTED_C_MIMIC_HYPER1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE"],
    },
  };
  if (unit === "NKM_UNIT_CORRUPTED_CA_MINISTRA") return {
    AB_FX_DE_MINISTRA_SWORD: {
      asset: "ab_fx_de_ministra_sword/FX_DE_MINISTRA_SWORD",
      skeletonScale: .01, objectScale: 30, offset: [-89, 0], clips: ["BASE", "BASE_END"],
    },
    AB_FX_DE_UNIT_CORRUPTED_CA_MINISTRA_CONTEST_ATTACK1: {
      asset: "ab_fx_de_unit_corrupted_ca_ministra_contest_attack1/FX_DE_UNIT_CORRUPTED_CA_MINISTRA_CONTEST_ATTACK1",
      skeletonScale: .01, objectScale: 30, offset: [-89, 0], clips: ["BASE", "BASE_END"],
    },
    AB_FX_DE_UNIT_CORRUPTED_CA_MINISTRA_SKILL1: {
      asset: "ab_fx_de_unit_corrupted_ca_ministra_skill1/FX_DE_UNIT_CORRUPTED_CA_MINISTRA_SKILL1",
      skeletonScale: .01, objectScale: 32.5, clips: ["BASE", "BASE_END"], syncEventsToAnimation: true,
    },
    AB_FX_DE_UNIT_CORRUPTED_CA_MINISTRA_CONTEST_SKILL1: {
      asset: "ab_fx_de_unit_corrupted_ca_ministra_contest_skill1/FX_DE_UNIT_CORRUPTED_CA_MINISTRA_CONTEST_SKILL1",
      skeletonScale: .01, objectScale: 32.5, clips: ["BASE", "BASE_END"], syncEventsToAnimation: true,
    },
    AB_FX_DE_UNIT_CORRUPTED_CA_MINISTRA_HYPER1: {
      asset: "ab_fx_de_unit_corrupted_ca_ministra_hyper1/FX_DE_UNIT_CORRUPTED_CA_MINISTRA_HYPER1",
      skeletonScale: .01, objectScale: 65, clips: ["BASE", "BASE_END"], syncEventsToAnimation: true,
    },
    AB_FX_DE_UNIT_CORRUPTED_CA_MINISTRA_CONTEST_HYPER1: {
      asset: "ab_fx_de_unit_corrupted_ca_ministra_contest_hyper1/FX_DE_UNIT_CORRUPTED_CA_MINISTRA_CONTEST_HYPER1",
      skeletonScale: .01, objectScale: 65, clips: ["BASE", "BASE_END"], syncEventsToAnimation: true,
    },
  };
  if (unit === "NKM_UNIT_CORRUPTED_C_SHADOW") return {
    AB_FX_UNIT_CORRUPTED_C_SHADOW_HYPER_SKILL1: {
      asset: "ab_fx_monster_boss_basic_shadow_hyper_skill1/FX_MONSTER_BOSS_BASIC_SHADOW_HYPER_SKILL1",
      skeletonScale: .01,
      objectScale: [1.8583221435546875, 1.6336897611618042],
      offset: [17.567642211914062, 4.853931427001953],
      clips: ["BASE"],
      behindActor: true,
    },
  };
  if (unit === "NKM_UNIT_ALT_CA_SEO_YOON") {
    const effects: Record<string, SourceRig> = {
      AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
      AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: groundCrackCircleRig,
    };
    for (const number of [3, 4, 6, 9]) {
      const asset = `FX_DE_NKM_MONSTER_BOSS_REPLACER_SEO_YOON_HYPER_${number}`;
      const bundle = `AB_${asset}`;
      effects[bundle] = {
        asset: `${bundle.toLowerCase()}/${asset}`, skeletonScale: .01, objectScale: 30,
        clips: number === 9 ? ["BASE", "BASE_2", "BASE_END"] : ["BASE", "BASE_END"],
      };
    }
    return effects;
  }
  if (unit === "NKM_UNIT_MAID_C_MASK") {
    const skillBomb: SourceRig = {
      asset: "ab_fx_de_maid_mask_skill1_start/FX_DE_MAID_MASK_SKILL1_START",
      skeletonScale: .01, objectScale: 35, clips: ["BASE", "BASE_END"],
      child: { phase: "BASE", clip: "BASE", queuedClip: "BASE_END", timeScale: 1, offset: [0, 300] },
    };
    return {
      AB_FX_DE_MAID_C_MASK_SKILL1: skillBomb,
      AB_FX_DE_MAID_C_MASK_NEWYEAR2025_SKILL1: skillBomb,
      AB_FX_DE_MAID_MASK_HYPER_SKILL1: {
        asset: "ab_fx_de_maid_mask_hyper_skill1/FX_DE_MAID_MASK_HYPER_SKILL1",
        skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
      },
    };
  }
  if (unit === "NKM_UNIT_CA_STREGA_YOO_NA" || unit === "NKM_UNIT_MAID_C_TONFA") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: groundCrackCircleRig,
  };
  if (unit === "NKM_UNIT_C_HB_MIYA_RA") return {
    FX_C_HB_MIYA_HYPER_SKILL1_END3: {
      asset: "ab_fx_unit_c_hb_miya_hyper_skill1_end3/FX_C_HB_MIYA_HYPER_SKILL1_END3",
      skeletonScale: 0.009999999776482582, objectScale: 1, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_M_RAS_TOWER") return {
    AB_FX_UNIT_M_RAS_TOWER_HYPER_SKILL1: {
      asset: "ab_fx_unit_m_ras_tower_hyper_skill1/FX_UNIT_M_RAS_TOWER_HYPER_SKILL1",
      skeletonScale: .01, objectScale: 1, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_ADMIN_GREATSWORD_RB") return {
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: groundCrackCircleRig,
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: groundCrackLineRig,
  };
  if (unit === "NKM_UNIT_C_ADMIN_GREATSWORD") return {
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: groundCrackCircleRig,
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: groundCrackLineRig,
  };
  if (unit === "NKM_UNIT_C_ADMIN_ARTILLERY") return {
    AB_FX_DE_NKM_UNIT_C_ADMIN_ARTILLERY_HYPER1: {
      asset: "ab_fx_de_nkm_unit_c_admin_artillery_hyper1/FX_DE_NKM_UNIT_C_ADMIN_ARTILLERY_HYPER1",
      skeletonScale: .01, objectScale: 28.5, clips: ["BASE", "BASE_END"],
      syncEventsToAnimation: true,
    },
  };
  if (unit === "NKM_UNIT_C_FRONTIER_MAYA") return { AB_FX_DE_COMMON_RPG: commonRocketRig };
  if (unit === "NKM_UNIT_C_YG_HARIM") return {
    AB_FX_DE_NKM_UNIT_C_YG_HARIM_SKILL1: {
      asset: "ab_fx_de_nkm_unit_c_yg_harim_skill1/FX_DE_NKM_UNIT_C_YG_HARIM_SKILL1",
      skeletonScale: .01, objectScale: 29.5, clips: ["BASE"],
    },
    AB_FX_DE_NKM_UNIT_C_YG_HARIM_VALEN_SKILL1: {
      asset: "ab_fx_de_nkm_unit_c_yg_harim_valen_skill1/FX_DE_NKM_UNIT_C_YG_HARIM_VALEN_SKILL1",
      skeletonScale: .01, objectScale: 29.5, clips: ["BASE"],
    },
    AB_FX_DE_NKM_UNIT_C_YG_HARIM_SPORTS_SKILL1: {
      asset: "ab_fx_de_nkm_unit_c_yg_harim_sports_skill1/FX_DE_NKM_UNIT_C_YG_HARIM_SKILL_SPORTS",
      skeletonScale: .01, objectScale: 29.5, clips: ["BASE"],
    },
    AB_FX_DE_NKM_UNIT_C_YG_HARIM_CLB_003_SKILL1: {
      asset: "ab_fx_de_nkm_unit_c_yg_harim_clb_003_skill1/FX_DE_NKM_UNIT_C_YG_HARIM_CLB_003_SKILL1",
      skeletonScale: .01, objectScale: 29.5, clips: ["BASE"],
    },
  };
  if (unit === "NKM_UNIT_C_YG_HOJIN") return {
    AB_FX_DE_NKM_UNIT_C_YG_HOJIN_SKILL1: {
      asset: "ab_fx_de_nkm_unit_c_yg_hojin_skill1/FX_DE_NKM_UNIT_C_YG_HOJIN_SKILL1",
      skeletonScale: .01, objectScale: 35, clips: ["BASE", "BASE_LOOP"],
    },
    AB_FX_DE_NKM_UNIT_C_YG_HOJIN_HYPER_SKILL1: {
      asset: "ab_fx_de_nkm_unit_c_yg_hojin_hyper_skill1/FX_DE_NKM_UNIT_C_YG_HOJIN_HYPER_SKILL1",
      skeletonScale: .01, objectScale: 100, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_DELTA_KYLE_AP") {
    const shipRig: SourceRig = {
      asset: "ab_fx_de_unit_c_delta_kyle_ap_hyper1_ship/FX_DE_UNIT_C_DELTA_KYLE_AP_HYPER1_SHIP",
      skeletonScale: .01, objectScale: 60, clips: ["BASE"],
    };
    return {
      AB_FX_DE_UNIT_C_DELTA_KYLE_AP_HYPER1_SHIP: shipRig,
      AB_FX_DE_UNIT_C_DELTA_KYLE_AP_SUMMER_HYPER1_SHIP: shipRig,
    };
  }
  if (unit === "NKM_UNIT_C_ORCA_RA") return {
    AB_FX_DE_UNIT_C_ORCA_RA: {
      asset: "ab_fx_de_unit_c_orca_ra/FX_DE_UNIT_C_ORCA_RA",
      skeletonScale: .01, objectScale: 1, clips: ["BASE", "BASE2"],
    },
  };
  if (unit === "NKM_UNIT_S_ORCA_EDDIE") return {
    AB_FX_DE_UNIT_S_ORCA_EDDIE_SKILL: {
      asset: "ab_fx_de_unit_s_orca_eddie_skill/FX_DE_NKM_UNIT_S_ORCA_EDDIE_SKILL",
      skeletonScale: .01, objectScale: 50, clips: ["BASE", "END"],
    },
  };
  if (unit === "NKM_UNIT_S_ORCA_JESSICA") return {
    AB_FX_DE_UNIT_S_ORCA_JESSICA_SKILL: {
      asset: "ab_fx_de_unit_s_orca_jessica_skill/FX_DE_NKM_UNIT_S_ORCA_JESSICA_SKILL",
      skeletonScale: .01, objectScale: 40, clips: ["BASE", "BASE_ASTAND", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_DELTA_KING") return {
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: groundCrackLineRig,
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: groundCrackCircleRig,
  };
  if (unit === "NKM_UNIT_C_ESPR_SHADOW") {
    const attack: SourceRig = {
      asset: "ab_fx_de_unit_c_espr_shadow_attack1/FX_DE_UNIT_C_ESPR_SHADOW_ATTACK1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    };
    const skill: SourceRig = {
      asset: "ab_fx_de_unit_c_espr_shadow_skill1/FX_DE_UNIT_C_ESPR_SHADOW_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    };
    return {
      AB_FX_DE_UNIT_C_ESPR_SHADOW_ATTACK1: attack,
      AB_FX_DE_UNIT_C_ESPR_SHADOW_SUMMER_ATTACK1: attack,
      AB_FX_DE_UNIT_C_ESPR_SHADOW_SKILL1: skill,
      AB_FX_DE_UNIT_C_ESPR_SHADOW_SUMMER_SKILL1: skill,
      AB_FX_DE_UNIT_C_ESPR_SHADOW_CLB_003_ATTACK1: {
        ...attack, asset: "ab_fx_de_unit_c_espr_shadow_clb_003_attack1/FX_DE_UNIT_C_ESPR_SHADOW_CLB_003_ATTACK1",
      },
      AB_FX_DE_UNIT_C_ESPR_SHADOW_CLB_003_SKILL1: {
        ...skill, asset: "ab_fx_de_unit_c_espr_shadow_clb_003_skill1/FX_DE_UNIT_C_ESPR_SHADOW_CLB_003_SKILL1",
        syncEventsToAnimation: true,
      },
    };
  }
  if (unit === "NKM_UNIT_C_DELTA_MARIA") return {
    AB_FX_DE_UNIT_C_DELTA_MARIA_SKILL_AIR_FIGHTER: {
      asset: "ab_fx_de_unit_c_delta_maria_skill_air_fighter/FX_DE_UNIT_C_DELTA_MARIA_SKILL_AIR_FIGHTER",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_DELTA_SYLVIA" || unit === "NKM_UNIT_CA_HILDE") return {
    AB_FX_DE_UNIT_C_DELTA_SYLVIA_HYPER_SKILL1_HUD: {
      asset: "ab_fx_de_unit_c_delta_sylvia_hyper_skill1_hud/FX_DE_NKM_UNIT_C_DELTA_SYLVIA_HYPER_SKILL_HUD",
      skeletonScale: .01, objectScale: 30, clips: ["BASE"],
    },
  };
  if (unit === "NKM_UNIT_S_FOX_RPG") return {
    AB_FX_DE_UNIT_S_FOX_RPG_ATTACK: {
      asset: "ab_fx_de_unit_s_fox_rpg_attack/FX_DE_UNIT_S_FOX_RPG_ATTACK",
      skeletonScale: .01, objectScale: 29, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_S_FOX_STINGER") return {
    AB_FX_DE_UNIT_S_FOX_STINGER_ATTACK: {
      asset: "ab_fx_de_unit_s_fox_stinger_attack/FX_DE_UNIT_S_FOX_STINGER_ATTACK",
      skeletonScale: .01, objectScale: 29, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_M_FOX_HOWITZER") return {
    AB_FX_DE_NKM_UNIT_M_FOX_HOWITZER_ATTACK1: {
      asset: "ab_fx_de_nkm_unit_m_fox_howitzer_attack1/FX_DE_NKM_UNIT_M_FOX_HOWITZER_ATTACK1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE"],
    },
  };
  if (unit === "NKM_UNIT_M_FOX_ROCKET") return {
    AB_FX_DE_NKM_UNIT_M_FOX_ROCKET_ATTACK1: {
      asset: "ab_fx_de_nkm_unit_m_fox_rocket_attack1/FX_DE_NKM_UNIT_M_FOX_ROCKET_ATTACK1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_M_SL_AIR_BOMBER") return {
    AB_FX_DE_UNIT_AIR_DRONE_BOMBER_ATTACK1: {
      asset: "ab_fx_de_unit_air_drone_bomber_attack1/FX_DE_UNIT_AIR_DRONE_BOMBER_ATTACK1",
      skeletonScale: .01, objectScale: 25, clips: ["BASE", "BASE2"],
    },
  };
  if (unit === "NKM_UNIT_M_SL_AIR_HELI" || unit === "NKM_UNIT_M_TIDE_DRONE" || unit === "NKM_UNIT_M_STATE_TANK") return {
    AB_FX_DE_NKM_COMMON_MISSILE_HELL: {
      asset: "ab_fx_de_nkm_common_missile_hell/FX_DE_NKM_COMMON_MISSILE_HELL",
      skeletonScale: .01, objectScale: 25, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_M_STATE_AIRCRAFT") return {
    AB_FX_DE_NKM_UNIT_M_STATE_AIRCRAFT_MISSILE: {
      asset: "ab_fx_de_nkm_unit_m_state_aircraft_missile/FX_DE_NKM_UNIT_M_STATE_AIRCRAFT_MISSILE",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "END"],
    },
  };
  if (unit === "NKM_UNIT_M_STATE_BOMBER") return {
    AB_FX_DE_NKM_UNIT_M_STATE_BOMBER_ATTACK: {
      asset: "ab_fx_de_nkm_unit_m_state_bomber_attack/FX_DE_NKM_UNIT_M_STATE_BOMBER_ATTACK",
      skeletonScale: .01, objectScale: 35, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_ALT_KIM_SOBIN") return {
    AB_FX_DE_NKM_UNIT_C_ALT_KIM_SOBIN_START: {
      asset: "ab_fx_de_nkm_unit_c_alt_kim_sobin_start/FX_DE_NKM_UNIT_C_ALT_KIM_SOBIN_START",
      skeletonScale: .01, objectScale: 30, clips: ["BASE"],
    },
    AB_FX_DE_NKM_UNIT_C_ALT_KIM_SOBIN_SKILL1: {
      asset: "ab_fx_de_nkm_unit_c_alt_kim_sobin_skill1/FX_DE_NKM_UNIT_C_ALT_KIM_SOBIN_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE"],
    },
    AB_FX_DE_NKM_UNIT_C_ALT_KIM_SOBIN_HYPER_SKILL_TURRET: {
      asset: "ab_fx_de_nkm_unit_c_alt_kim_sobin_hyper_skill_turret/FX_DE_NKM_UNIT_C_ALT_KIM_SOBIN_HYPER_SKILL_TURRET",
      skeletonScale: .01, objectScale: 30, clips: ["BASE"],
    },
  };
  if (unit === "NKM_UNIT_C_ALT_YOO_JIN") return {
    AB_FX_DE_NKM_UNIT_C_ALT_YOO_JIN_SKILL1: {
      asset: "ab_fx_de_nkm_unit_c_alt_yoo_jin_skill1/FX_DE_NKM_UNIT_C_ALT_YOO_JIN_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_ALT_SEO_YOON") return {
    AB_FX_DE_UNIT_C_SEO_YOON_HYPER_SKILL1: {
      asset: "ab_fx_de_unit_c_seo_yoon_hyper_skill1/FX_UNIT_C_SEO_YOON_HYPER",
      skeletonScale: .01, objectScale: 33, clips: ["HYPER_SKILL_1", "END"],
    },
  };
  if (unit === "NKM_UNIT_C_JOO_SHI_YOON") return {
    AB_FX_DE_UNIT_C_JOO_SHI_YOON_HYPER_SKILL1: {
      asset: "ab_fx_de_unit_c_joo_shi_yoon_hyper_skill1/FX_DE_UNIT_C_JOO_SHI_YOON_HYPER_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["START", "BASE"],
    },
    AB_FX_DE_UNIT_C_JOO_SHI_YOON_HYPER_SKILL1_X_MAS: {
      asset: "ab_fx_de_unit_c_joo_shi_yoon_hyper_skill1_x_mas/FX_DE_UNIT_C_JOO_SHI_YOON_HYPER_SKILL1_X_MAS",
      skeletonScale: .01, objectScale: 30, clips: ["START", "BASE"],
    },
  };
  if (unit === "NKM_UNIT_SHARKS_C_KNIFE") return {
    "AB_FX_DE_UNIT_SHARKS_C_KNIFE_PASSIVE/ANIMATOR_FIRST": {
      asset: "ab_fx_de_unit_sharks_c_knife_passive/FX_DE_UNIT_SHARKS_C_KNIFE_PASSIVE",
      skeletonScale: .01, objectScale: 30, clips: ["BASE"], behindActor: true,
    },
  };
  if (unit === "NKM_UNIT_ESPR_CA_SHADOW") return {
    AB_FX_DE_NKM_UNIT_ESPR_CA_SHADOW_PASSIVE1: evePassiveRig,
    AB_FX_DE_NKM_UNIT_ESPR_CA_SHADOW_SUMMER_PASSIVE1: evePassiveRig,
    AB_FX_DE_NKM_UNIT_ESPR_CA_SHADOW_SKILL1: eveSkillRig,
    AB_FX_DE_NKM_UNIT_ESPR_CA_SHADOW_SUMMER_SKILL1: eveSkillRig,
    "AB_FX_DE_NKM_UNIT_ESPR_CA_SHADOW_HYPER1_ATTACK/ANIMATOR_FIRST": eveHyperRearRig,
    "AB_FX_DE_NKM_UNIT_ESPR_CA_SHADOW_SUMMER_HYPER1_ATTACK/ANIMATOR_FIRST": eveHyperRearRig,
  };
  if (unit === "NKM_UNIT_SABOTAGE_CA_SWORD") return {
    AB_FX_DE_UNIT_SABOTAGE_CA_SWORD_ATTACK3: {
      asset: "ab_fx_de_unit_sabotage_ca_sword_attack3/FX_DE_UNIT_SABOTAGE_CA_SWORD_ATTACK3",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: {
      asset: "ab_fx_pf_spine_ground_crack_line/FX_GROUND_CRACK_LINE",
      skeletonScale: .01, objectScale: 1, clips: ["BASE_WHITE_LONG"],
    },
  };
  if (unit === "NKM_UNIT_CHAMBER_S_ENGINEER") return {
    AB_FX_DE_UNIT_CHAMBER_S_ENGINEER: {
      asset: "ab_fx_de_unit_chamber_s_engineer/FX_DE_UNIT_CHAMBER_S_ENGINEER",
      skeletonScale: .01, objectScale: 30, clips: ["NOANI", "BASE_START", "BASE_SKILL1", "BASE_PASSIVE1"],
      followsPreviewLoop: true,
    },
  };
  if (unit === "NKM_UNIT_S_STATE_ENGINEER") return {
    AB_FX_DE_NKM_UNIT_S_STATE_ENGINEER_SKILL1: {
      asset: "ab_fx_de_nkm_unit_s_state_engineer_skill1/FX_DE_NKM_UNIT_S_STATE_ENGINEER_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_LOOP", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_SCHOOL_CHAIR_AIR") return {
    AB_FX_DE_UNIT_C_SCHOOL_CHAIR_SKILL1: edithImpactRig,
    AB_FX_DE_UNIT_C_SCHOOL_CHAIR_SUMMER_SKILL1: edithImpactRig,
    AB_FX_UNIT_C_SCHOOL_CHAIR_SKILL1: {
      asset: "ab_fx_unit_c_school_chair_skill1/FX_UNIT_C_SCHOOL_CHAIR_SKILL1",
      skeletonScale: .01, objectScale: 27.5, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_ESPR_FROZEN") return {
    AB_FX_UNIT_C_ESPR_FROZEN_HYPER_SKILL1: {
      asset: "ab_fx_unit_c_espr_frozen_hyper_skill1/FX_UNIT_C_ESPR_FROZEN_HYPER_SKILL1",
      skeletonScale: .01, objectScale: 60, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_ZODIAC_CA_CHARLOTTE") return {
    AB_FX_PF_SPINE_GROUND_CRACK_LINE_EMISSIVE: {
      ...groundCrackLineRig, clips: ["BASE_WHITE_LONG"],
      emission: { image: "FX_GROUND_CRACK_LINE_EMISSIVE.png", color: [1, 1, 1, 1], animatedColor: true },
    },
  };
  if (unit === "NKM_UNIT_CA_YOO_MI_NA") return {
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: groundCrackLineRig,
  };
  if (unit === "NKM_UNIT_PUPPET_C_WHIP") return {
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: groundCrackLineRig,
    AB_FX_PF_SPINE_GROUND_CRACK_LINE_EMISSIVE: {
      ...groundCrackLineRig,
      emission: { image: "FX_GROUND_CRACK_LINE_EMISSIVE.png", color: [1, .20392155647277832, .6273393034934998, 1] },
    },
  };
  if (unit === "NKM_UNIT_REPLACER_CA_KING") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: groundCrackLineRig,
  };
  if (unit === "NKM_UNIT_REPLACER_C_KNIGHT") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
    AB_FX_PF_SPINE_GROUND_CRACK_LINE_EMISSIVE: {
      ...groundCrackLineRig,
      emission: { image: "FX_GROUND_CRACK_LINE_EMISSIVE.png",
        color: [.25207817554473877, .04828229546546936, .2924528121948242, 1], strength: .5299999713897705 },
    },
  };
  if (unit === "NKM_UNIT_C_SCHOOL_CHAIR_RA_AIR") return {
    AB_FX_DE_UNIT_C_SCHOOL_CHAIR_SKILL1: edithImpactRig,
    AB_FX_DE_UNIT_C_SCHOOL_CHAIR_SUMMER_SKILL1: edithImpactRig,
    AB_FX_UNIT_C_SCHOOL_CHAIR_SKILL1: {
      asset: "ab_fx_unit_c_school_chair_skill1/FX_UNIT_C_SCHOOL_CHAIR_SKILL1",
      skeletonScale: .01, objectScale: 1, clips: ["BASE"],
    },
  };
  if (unit === "NKM_UNIT_GEASS_M_LANCELOT_RA") return {
    AB_FX_COMMON_MISSILE_START: {
      ...missileStartRig,
      asset: "ab_fx_unit_c_school_chair_skill1/FX_UNIT_C_SCHOOL_CHAIR_SKILL1",
    },
    AB_FX_DE_UNIT_C_SCHOOL_CHAIR_SKILL1: edithImpactRig,
  };
  if (unit === "NKM_UNIT_S_YG_SORIM" || unit === "NKM_UNIT_S_YG_SORIM_RA") return {
    AB_FX_DE_NKM_UNIT_S_YG_SORIM_SKILL1: {
      asset: "ab_fx_de_nkm_unit_s_yg_sorim_skill1/FX_DE_NKM_UNIT_S_YG_SORIM_SKILL1",
      skeletonScale: .01, objectScale: 60, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_BD_ELIZABETH") return {
    AB_FX_UNIT_C_BD_ELIZABETH_START: {
      asset: "ab_fx_unit_c_bd_elizabeth_start/FX_C_BD_ELIZABETH_START",
      skeletonScale: .01, objectScale: 28.5, clips: ["BASE", "END"],
    },
    AB_FX_UNIT_C_BD_ELIZABETH_SUMMER_START: {
      asset: "ab_fx_unit_c_bd_elizabeth_summer_start/FX_C_BD_ELIZABETH_SUMMER_START",
      skeletonScale: .01, objectScale: 28.5, clips: ["BASE", "END"],
    },
    AB_FX_UNIT_C_BD_ELIZABETH_HALLOWEEN_START: {
      asset: "ab_fx_unit_c_bd_elizabeth_halloween_start/FX_C_BD_ELIZABETH_HALLOWEEN_START",
      skeletonScale: .01, objectScale: 28.5, clips: ["BASE", "END"],
    },
  };
  if (unit === "NKM_UNIT_C_BD_THADDEUS") return {
    AB_FX_DE_UNIT_C_BD_THADDEUS_SKILL1: {
      asset: "ab_fx_de_unit_c_bd_thaddeus_skill1/FX_DE_UNIT_C_BD_THADDEUS_SKILL1",
      skeletonScale: .01, objectScale: 32, clips: ["BASE"],
    },
    AB_FX_DE_UNIT_C_BD_THADDEUS_C4: {
      asset: "ab_fx_de_unit_c_bd_thaddeus_c4/FX_DE_UNIT_C_BD_THADDEUS_C4",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_BD_ELIZABETH_RA") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
    AB_FX_DE_NKM_UNIT_C_BD_ELIZABETH_RA_WING: {
      asset: "ab_fx_de_nkm_unit_c_bd_elizabeth_ra_wing/FX_DE_NKM_UNIT_C_BD_ELIZABETH_RA_WING",
      skeletonScale: .01, objectScale: 30, clips: elizabethWingClips, frontSlot: "front_left_wing_2",
      followsPreviewLoop: true,
    },
    AB_FX_DE_NKM_UNIT_C_BD_ELIZABETH_RA_HALLOWEEN_WING: {
      asset: "ab_fx_de_nkm_unit_c_bd_elizabeth_ra_halloween_wing/FX_DE_NKM_UNIT_C_BD_ELIZABETH_RA_HALLOWEEN_WING",
      skeletonScale: .01, objectScale: 30, clips: elizabethWingClips, frontSlot: "front_left_wing_2",
      followsPreviewLoop: true,
    },
  };
  if (unit === "NKM_UNIT_C_ALT_XIAOLIN_RA") return {
    AB_FX_DE_UNIT_C_ALT_XIAOLIN_RA_DRONE: {
      asset: "ab_fx_de_unit_c_alt_xiaolin_ra_drone/FX_DE_UNIT_C_ALT_XIAOLIN_RA_DRONE",
      skeletonScale: .01, objectScale: 30, clips: ["START", "ASTAND", "SKILL1", "HYPER_SKILL1", "DAMAGE_DIE"],
      syncEventsToAnimation: true, placeBeforeEventStarts: true,
    },
    AB_FX_DE_UNIT_C_ALT_XIAOLIN_RA_SKILL1_DRONE: {
      asset: "ab_fx_de_unit_c_alt_xiaolin_ra_skill1_drone/FX_DE_UNIT_C_ALT_XIAOLIN_RA_SKILL1_DRONE",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
      syncEventsToAnimation: true, placeBeforeEventStarts: true,
    },
  };
  if (unit === "NKM_UNIT_FUTURE_M_TITAN_PR") return {
    AB_FX_DE_UNIT_FUTURE_M_TITAN_PR_PASSIVE1: {
      asset: "ab_fx_de_unit_future_m_titan_pr_passive1/FX_DE_UNIT_FUTURE_M_TITAN_PR_PASSIVE1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_S_FOX_MORTAR" || unit === "NKM_UNIT_SECURITY_C_SERGEANT") {
    return { AB_FX_DE_UNIT_S_FOX_MORTAR_ATTACK1: foxMortarRig };
  }
  if (unit === "NKM_UNIT_SCHOOL_C_STAFF") return {
    AB_FX_PE_SPINE_GROUND_CRACK_CUBE: {
      asset: "ab_fx_pe_spine_ground_crack_cube/FX_GROUND_CRACK_CUBE",
      skeletonScale: .01, objectScale: 1, clips: ["BASE_BACK", "BASE_FRONT"],
    },
  };
  if (unit === "NKM_UNIT_CHARADE_C_CRIMSON" || unit === "NKM_UNIT_MAID_C_SPEAR_PR") return {
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: groundCrackLineRig,
  };
  if (unit === "NKM_UNIT_C_ZODIAC_CHARLOTTE_RA") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
  };
  if (unit === "NKM_UNIT_HARMONY_CA_ARMOR" || unit === "NKM_UNIT_RAS_MA_DINO") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
  };
  if (unit === "NKM_UNIT_SECURITY_CA_SERGEANT") return {
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: {
      ...groundCrackCircleRig, offset: [-119 / 29, -26.94000244140625 / 29],
    },
  };
  if (unit === "NKM_UNIT_DELTA_CA_KYLE_AP") return {
    AB_FX_DE_UNIT_DELTA_CA_KYLE_AP_SHIP: {
      asset: "ab_fx_de_unit_delta_ca_kyle_ap_ship/FX_DE_UNIT_DELTA_CA_KYLE_AP_SHIP",
      skeletonScale: .01, objectScale: 250, clips: ["BASE"],
      syncEventsToAnimation: true, placeBeforeEventStarts: true,
    },
  };
  if (unit === "NKM_UNIT_CANARY_S_SHIELD") return {
    AB_FX_DE_UNIT_CANARY_S_SHIELD_PASSIVE1_BOMB: {
      asset: "ab_fx_de_unit_canary_s_shield_passive1_bomb/FX_DE_UNIT_CANARY_S_SHIELD_PASSIVE1_BOMB",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
    AB_FX_DE_UNIT_CANARY_S_SHIELD_HALLOWEEN_PASSIVE1_BOMB: {
      asset: "ab_fx_de_unit_canary_s_shield_halloween_passive1_bomb/FX_DE_UNIT_CANARY_S_SHIELD_PASSIVE1_HALLOWEEN_BOMB",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
    AB_FX_DE_UNIT_CANARY_S_SHIELD_PASSIVE1_FIELD: {
      asset: "ab_fx_de_unit_canary_s_shield_passive1_field/FX_DE_UNIT_CANARY_S_SHIELD_PASSIVE1_FIELD",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_LOOP", "BASE_END"],
    },
    AB_FX_DE_UNIT_CANARY_S_SHIELD_HALLOWEEN_PASSIVE1_FIELD: {
      asset: "ab_fx_de_unit_canary_s_shield_halloween_passive1_field/FX_DE_UNIT_CANARY_S_SHIELD_HALLOWEEN_PASSIVE1_FIELD",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_LOOP", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_JUNIOR_C_POLEARM_RA") return {
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: groundCrackCircleRig,
    AB_FX_PF_SPINE_GROUND_CRACK_LINE_EMISSIVE: {
      ...groundCrackLineRig,
      emission: { image: "FX_GROUND_CRACK_LINE_EMISSIVE.png", color: [0, 1, 0.9262845516204834, 1] },
    },
  };
  if (unit === "NKM_UNIT_C_KIM_CHEOLSU_RA") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: { ...groundCrackLineRig, clips: ["BASE_BLUE"] },
  };
  if (unit === "NKM_UNIT_M_FUTURE_TITAN_RA") return {
    AB_FX_DE_UNIT_S_FOX_MORTAR_ATTACK1: foxMortarRig,
    AB_FX_DE_UNIT_C_SCHOOL_CHAIR_SKILL1: edithImpactRig,
    AB_FX_COMMON_MISSILE_START: missileStartRig,
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: groundCrackLineRig,
  };
  if (unit === "NKM_UNIT_M_FUTURE_TITAN") return {
    AB_FX_COMMON_MISSILE_START: missileStartRig,
    AB_FX_DE_UNIT_C_SCHOOL_CHAIR_SKILL1: edithImpactRig,
  };
  if (unit === "NKM_UNIT_S_HB_CHOIENA") return {
    AB_FX_DE_NKM_UNIT_S_HB_CHOIENA_SKILL1: {
      asset: "ab_fx_de_nkm_unit_s_hb_choiena_skill1/FX_DE_NKM_UNIT_S_HB_CHOIENA_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "LOOP1", "LOOP2", "BASE_END"], offset: [0, 500],
    },
  };
  if (unit === "NKM_UNIT_C_HB_RUMI") return {
    AB_FX_DE_NKM_UNIT_C_HB_RUMI_ATTACK1: {
      asset: "ab_fx_de_nkm_unit_c_hb_rumi_attack1/FX_DE_NKM_UNIT_C_HB_RUMI_ATTACK1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_STREGA_LAURA_RA") {
    const skill: SourceRig = {
      asset: "ab_fx_de_unit_c_strega_laura_ra_skill1/FX_DE_UNIT_C_STREGA_LAURA_RA_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    };
    const hyper: SourceRig = {
      asset: "ab_fx_unit_c_strega_laura_ra_hyper1/FX_UNIT_C_STREGA_LAURA_RA_HYPER1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    };
    return {
      AB_FX_DE_UNIT_C_STREGA_LAURA_RA_SKILL1: skill,
      AB_FX_DE_UNIT_C_STREGA_LAURA_RA_SKILL1_WEDDING: skill,
      AB_FX_DE_UNIT_C_STREGA_LAURA_RA_CAFFE_SKILL1: skill,
      AB_FX_UNIT_C_STREGA_LAURA_RA_HYPER1: hyper,
      AB_FX_UNIT_C_STREAGA_LAURA_RA_HYPER1_WEDDING: hyper,
      AB_FX_UNIT_C_STREGA_LAURA_RA_CAFFE_HYPER1: hyper,
    };
  }
  if (unit === "NKM_UNIT_C_DELTA_SYLVIA_RB") return {
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
    AB_FX_DE_UNIT_C_DELTA_SYLVIA_RB_HYPER_BOMB: {
      asset: "ab_fx_de_unit_c_delta_sylvia_rb_hyper_bomb/FX_DE_UNIT_C_DELTA_SYLVIA_RB_HYPER_BOMB",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_LOOP", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_RAS_MA_TOWER") return {
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: groundCrackCircleRig,
    AB_FX_DE_UNIT_RAS_MA_TOWER_ARM: {
      asset: "ab_fx_de_unit_ras_ma_tower_arm/FX_DE_UNIT_RAS_MA_TOWER_ARM",
      skeletonScale: .01, objectScale: 30, clips: sigmaArmClips, frontSlot: "fx_fist_2",
      syncEventsToAnimation: true, placeBeforeEventStarts: true,
    },
    AB_FX_DE_UNIT_RAS_MA_TOWER_SPECIAL_ARM: {
      asset: "ab_fx_de_unit_ras_ma_tower_special_arm/FX_DE_UNIT_RAS_MA_TOWER_SPECIAL_ARM",
      skeletonScale: .01, objectScale: 30, clips: sigmaArmClips, frontSlot: "fx_fist_2",
      syncEventsToAnimation: true, placeBeforeEventStarts: true,
    },
  };
  if (unit === "NKM_UNIT_S_POLICE_SOYEONG_RA") {
    const dissolve = {
      texture: "/spine/effects/prefabs/textures/fa0dd448a7bab6156639e30fc6a91c5a077e9fbdb4dee938255eb8dd22b5f044.png",
      borderWidth: 1, glowColor: [1, 0, 0, 1], strength: 4, damageEvent: true,
    } as const;
    return {
      AB_FX_DE_UNIT_S_POLICE_SOYEONG_START: {
        asset: "ab_fx_de_unit_s_police_soyeong_start/FX_DE_NKM_UNIT_S_POLICE_SOYEONG_START",
        skeletonScale: .01, objectScale: 29.5, clips: ["BASE", "BASE_DIE"], dissolve,
      },
      AB_FX_DE_UNIT_S_POLICE_SOYEONG_RACING_START: {
        asset: "ab_fx_de_unit_s_police_soyeong_racing_start/FX_DE_NKM_UNIT_S_POLICE_SOYEONG_RACING_START",
        skeletonScale: .01, objectScale: 29.5, clips: ["BASE", "BASE_DIE"], dissolve,
      },
      AB_FX_DE_UNIT_S_POLICE_SOYEONG_SUMMER_START: {
        asset: "ab_fx_de_unit_s_police_soyeong_summer_start/FX_DE_UNIT_S_POLICE_SOYEONG_SUMMER_START",
        skeletonScale: .01, objectScale: 29.5, clips: ["BASE", "BASE_DIE"], dissolve,
      },
    };
  }
  // The effect prefab references the same SkeletonData, atlas and texture as
  // the actor. Its SKILL1_PASSIVE clip is the casting afterimage.
  if (unit === "NKM_UNIT_ZODIAC_C_SCISSORS") return {
    AB_FX_DE_UNIT_ZODIAC_C_SCISSORS_SKILL1: {
      directory: "combat",
      asset: "ab_unit_game_spine_nkm_unit_zodiac_c_scissors/UNIT_ZODIAC_C_SCISSORS",
      skeletonScale: .01, objectScale: 30, clips: ["SKILL1_PASSIVE"],
    },
  };
  if (unit === "NKM_UNIT_ATELIER_C_TIMEBLADE") return {
    AB_FX_DE_UNIT_ATELIER_C_TIMEBLADE_SKILL1: {
      asset: "ab_fx_de_unit_atelier_c_timeblade_skill1/FX_DE_UNIT_ATELIER_C_TIMEBLADE_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_LOOP", "BASE_END"],
    },
    AB_FX_DE_UNIT_ATELIER_C_TIMEBLADE_HYPER_SKILL1: {
      asset: "ab_fx_de_unit_atelier_c_timeblade_hyper_skill1/FX_DE_UNIT_ATELIER_C_TIMEBLADE_HYPER_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE1", "BASE2", "BASE3"],
    },
  };
  // The impact player's frame-zero cue starts the ground crack at 2x.
  if (unit === "NKM_UNIT_ZODIAC_C_ARROW") return {
    AB_FX_DE_UNIT_ZODIAC_C_ARROW_HYPER_SKILL1: {
      asset: "ab_fx_pf_spine_ground_crack_line/FX_GROUND_CRACK_LINE",
      skeletonScale: .01, objectScale: 30, clips: ["BASE"],
      child: { phase: "BASE_END", clip: "BASE", timeScale: 2, offset: [75, -186] },
    },
  };
  if (unit === "NKM_UNIT_C_ZODIAC_LIV") return {
    AB_FX_DE_NKM_UNIT_C_ZODIAC_LIV_HYPER_SKILL1: {
      asset: "ab_fx_de_nkm_unit_c_zodiac_liv_hyper_skill1/FX_DE_NKM_UNIT_C_ZODIAC_LIV_HYPER_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_STREGA_INGRID") return {
    AB_FX_PF_SPINE_GROUND_CRACK_LINE: {
      asset: "ab_fx_pf_spine_ground_crack_line/FX_GROUND_CRACK_LINE",
      skeletonScale: .01, objectScale: 1, clips: ["BASE_BLUE", "BASE_WHITE_LONG"],
    },
  };
  if (unit === "NKM_UNIT_C_STREGA_EVELYN") {
    const potion: SourceRig = {
      asset: "ab_fx_de_unit_c_evelyn_attack/FX_UNIT_C_STREGA_EVELYN_ATTACK",
      skeletonScale: .01, objectScale: 30, clips: ["ATTACK1", "END"],
    };
    return {
      AB_FX_DE_UNIT_C_EVELYN_ATTACK: potion,
      AB_FX_DE_UNIT_C_EVELYN_SKILL: potion,
      AB_FX_DE_UNIT_C_STREGA_EVELYN_PASSIVE: {
        asset: "ab_fx_de_unit_c_strega_evelyn_passive/FX_DE_UNIT_C_STREGA_EVELYN_PASSIVE",
        skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
      },
    };
  }
  if (unit === "NKM_UNIT_S_SOF_JOHN") return {
    AB_FX_DE_UNIT_S_SOF_JOHN_SKILL1: {
      asset: "ab_fx_de_unit_s_sof_john_skill1/FX_DE_UNIT_S_SOF_JOHN_SKILL1",
      skeletonScale: .01, objectScale: 40, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_S_POLICE_SOYEONG") return {
    AB_FX_DE_UNIT_S_POLICE_SOYEONG_START: {
      asset: "ab_fx_de_unit_s_police_soyeong_start/FX_DE_NKM_UNIT_S_POLICE_SOYEONG_START",
      skeletonScale: .01, objectScale: 29.5, clips: ["BASE", "BASE_DIE"],
    },
    AB_FX_DE_UNIT_S_POLICE_SOYEONG_RACING_START: {
      asset: "ab_fx_de_unit_s_police_soyeong_racing_start/FX_DE_NKM_UNIT_S_POLICE_SOYEONG_RACING_START",
      skeletonScale: .01, objectScale: 29.5, clips: ["BASE", "BASE_DIE"],
    },
    AB_FX_DE_UNIT_S_POLICE_SOYEONG_SUMMER_START: {
      asset: "ab_fx_de_unit_s_police_soyeong_summer_start/FX_DE_UNIT_S_POLICE_SOYEONG_SUMMER_START",
      skeletonScale: .01, objectScale: 29.5, clips: ["BASE", "BASE_DIE"],
    },
  };
  if (unit === "NKM_UNIT_JUNIOR_C_RULER") return {
    AB_FX_DE_UNIT_JUNIOR_C_RULER_VAULTING: {
      asset: "ab_fx_de_unit_junior_c_ruler_vaulting/FX_DE_UNIT_JUNIOR_C_RULER_VAULTING",
      skeletonScale: .01, objectScale: 27,
      clips: ["HYPER_BASE", "PASSIVE_BASE", "PASSIVE_LOOP", "PASSIVE_END"],
    },
  };
  if (unit === "NKM_UNIT_JUNIOR_C_POLEARM" || unit === "NKM_UNIT_C_DAYMINE_HYUNSOO"
    || unit === "NKM_UNIT_KNIGHT_C_EMPEROR" || unit === "NKM_UNIT_C_ALPHA_SEAROM") return {
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: groundCrackCircleRig,
  };
  if (unit === "NKM_UNIT_REAPER_M_RAILGUN") return {
    AB_FX_UNIT_REAPER_M_RAILGUN_SKILL1: {
      asset: "ab_fx_unit_reaper_m_railgun_skill1/FX_UNIT_REAPER_M_RAILGUN_SKILL1",
      atlasFilePrefix: "/spine/fx/ab_fx_de_unit_reaper_m_railgun_skill1/FX_DE_UNIT_REAPER_M_RAILGUN_SKILL1/FX_DE_UNIT_REAPER_M_RAILGUN_SKILL1",
      skeletonScale: .01, objectScale: 1, clips: ["BASE"],
    },
    FX_DE_UNIT_REAPER_M_RAILGUN_SKILL1: {
      asset: "ab_fx_de_unit_reaper_m_railgun_skill1/FX_DE_UNIT_REAPER_M_RAILGUN_SKILL1",
      skeletonScale: .01, objectScale: 1, clips: ["BASE"],
    },
  };
  if (unit === "NKM_UNIT_BORDER_SA_HORSE") return {
    AB_FX_DE_BORDER_SA_HORSE_SKILL1: {
      asset: "ab_fx_de_border_sa_horse_skill1/FX_DE_BORDER_SA_HORSE_SKILL1",
      skeletonScale: .01, objectScale: 30,
      clips: ["BASE1", "BASE2", "BASE3", "BASE1_END", "BASE2_END", "BASE3_END"],
    },
    AB_FX_PF_SPINE_GROUND_CRACK_BIG: groundCrackBigRig,
    AB_FX_PF_SPINE_GROUND_CRACK_CIRCLE: groundCrackCircleRig,
  };
  if (unit === "NKM_UNIT_S_MILITIA_SEONGTAE") return {
    AB_FX_DE_UNIT_S_MILITIA_TOSHINORI_SKILL1: {
      asset: "ab_fx_de_unit_s_militia_toshinori_skill1/FX_DE_UNIT_S_MILITIA_TOSHINORI_SKILL1",
      skeletonScale: .01, objectScale: 40, clips: ["BASE", "LOOP", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_S_MILITIA_YURI") return {
    AB_FX_DE_UNIT_S_MILITIA_YURI_SKILL1: {
      asset: "ab_fx_de_unit_s_militia_yuri_skill1/FX_DE_UNIT_S_MILITIA_YURI_SKILL1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
  };
  if (unit === "NKM_UNIT_C_JAPAN_RYOHEI") return {
    AB_FX_DE_UNIT_C_JAPAN_RYOHEI_ATTACK1: {
      asset: "ab_fx_de_unit_c_japan_ryohei_attack1/FX_DE_UNIT_C_JAPAN_RYOHEI_ATTACK1",
      skeletonScale: .01, objectScale: 30, clips: ["BASE", "BASE_END"],
    },
  };
  return {};
}

const spineEmissionColors = new WeakMap<Spine, readonly [number, number, number, number]>();

function emissiveSpineSprite(
  pixi: typeof import("pixi.js"),
  Sprite: typeof SpineSprite,
  emission: Texture,
  source: NonNullable<SourceRig["emission"]>,
): new (texture: Texture, getColor?: () => readonly [number, number, number, number] | undefined) => SpineSprite {
  return class extends Sprite {
    private readonly surface: Mesh<MeshMaterial>;
    private lastTexture?: Texture;

    constructor(texture: Texture, private readonly getColor?: () => readonly [number, number, number, number] | undefined) {
      super(texture);
      this.surface = createSpineEmissionQuad(pixi, createSpineEmissionMaterial(pixi, texture, emission,
        { color: source.color, strength: source.strength ?? 1 }));
      this.addChild(this.surface);
    }

    protected override _render() {
      if (this.lastTexture !== this.texture) {
        fitSpineEmissionQuad(this.surface, this);
        this.lastTexture = this.texture;
      }
      this.surface.tint = this.tint;
      this.surface.shader.uniforms.uAdditiveSlot = this.blendMode === pixi.BLEND_MODES.ADD ? 1 : 0;
      const color = this.getColor?.();
      if (color) this.surface.shader.uniforms.uEmissionColor.set(color);
    }
  };
}


const spineMaterialBlend = new WeakMap<Spine, number>();
const spineDissolve = new WeakMap<Spine, { blend: number; border: number; glow: readonly number[]; enabled?: true }>();

function blendFactorSpineSprite(
  pixi: typeof import("pixi.js"), Sprite: typeof SpineSprite,
  material: (texture: Texture) => MeshMaterial, active?: () => boolean,
): new (texture: Texture) => SpineSprite {
  return class extends Sprite {
    private readonly surface: Mesh<MeshMaterial>;
    private lastTexture?: Texture;
    constructor(texture: Texture) {
      super(texture);
      this.surface = createSpineEmissionQuad(pixi, material(texture));
      this.addChild(this.surface);
    }
    protected override _render(renderer: import("pixi.js").Renderer) {
      this.surface.renderable = active?.() ?? true;
      if (!this.surface.renderable) {
        super._render(renderer);
        return;
      }
      if (this.lastTexture !== this.texture) {
        fitSpineEmissionQuad(this.surface, this);
        this.lastTexture = this.texture;
      }
      this.surface.tint = this.tint;
      this.surface.blendMode = this.blendMode;
    }
  };
}

function createSpineBlendMaterial(pixi: typeof import("pixi.js"), texture: Texture, factor: () => number) {
  const program = pixi.Program.from(
    `attribute vec2 aVertexPosition, aTextureCoord;
    uniform mat3 projectionMatrix, translationMatrix, uTextureMatrix;
    varying vec2 vUv;
    void main() {
      gl_Position = vec4((projectionMatrix * translationMatrix * vec3(aVertexPosition, 1.0)).xy, 0.0, 1.0);
      vUv = (uTextureMatrix * vec3(aTextureCoord, 1.0)).xy;
    }`,
    `precision mediump float;
    uniform sampler2D uSampler;
    uniform vec4 uColor;
    uniform float uBlendFactor;
    varying vec2 vUv;
    void main() {
      vec4 color = texture2D(uSampler, vUv) * uColor;
      gl_FragColor = vec4(color.rgb, color.a * uBlendFactor);
    }`,
  );
  return new class extends pixi.MeshMaterial {
    override update() {
      super.update();
      this.uniforms.uBlendFactor = factor();
    }
  }(texture, { program, uniforms: { uBlendFactor: 1 } });
}

/** Spine/Skeleton Dissolve, original DISSOLVE_ON pixel program. */
function createSpineDissolveMaterial(pixi: typeof import("pixi.js"), texture: Texture, noise: Texture,
  config: NonNullable<SourceRig["dissolve"]>, spine: Spine) {
  const program = pixi.Program.from(
    "attribute vec2 aVertexPosition, aTextureCoord; uniform mat3 projectionMatrix, translationMatrix, uTextureMatrix;" +
    "varying vec2 vUv; void main() {" +
    "gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.)).xy,0.,1.);" +
    "vUv=(uTextureMatrix*vec3(aTextureCoord,1.)).xy;}",
    "precision highp float; varying vec2 vUv; uniform sampler2D uSampler, uNoise;" +
    "uniform vec4 uColor, uGlow; uniform float uBlend, uBorder, uStrength, uEnabled; void main() {" +
    "vec4 source=texture2D(uSampler,vUv); vec4 result=source*uColor;" +
    "if(uEnabled>0. || uBlend>0.) { float field=pow(max(0.,texture2D(uNoise,vUv).r*uColor.a*source.a*(1.-uBlend)*5.),35.);" +
    "if(field<.5) discard; if(field<uBorder) result.rgb+=uGlow.rgb*uStrength; } gl_FragColor=result; }",
  );
  return new class extends pixi.MeshMaterial {
    override update() {
      super.update();
      const current = spineDissolve.get(spine);
      this.uniforms.uBlend = current?.blend ?? 0;
      this.uniforms.uEnabled = current?.enabled ? 1 : 0;
      this.uniforms.uBorder = current?.border ?? config.borderWidth;
      this.uniforms.uGlow = current?.glow ?? config.glowColor;
    }
  }(texture, { program, uniforms: { uNoise: noise, uGlow: config.glowColor,
    uStrength: config.strength, uBlend: 0, uBorder: config.borderWidth, uEnabled: 0 } });
}

// UNIT_SHARKS_C_KNIFE_Material uses the shared Spine/Skeleton Dissolve shader and dissolve_demo.
const sonyaBodyDissolve = {
  texture: "/spine/effects/prefabs/textures/fa0dd448a7bab6156639e30fc6a91c5a077e9fbdb4dee938255eb8dd22b5f044.png",
  borderWidth: 1, glowColor: [1, 0, 0, 1], strength: 4,
} as const;
const dissolveBodies = new WeakSet<Spine>();

export function characterSpineBodyDissolveTexture(unit: string | undefined, animationFile: string): string | undefined {
  if (unit === "NKM_UNIT_SHARKS_C_KNIFE" && animationFile === "/spine/combat/ab_unit_game_spine_nkm_unit_sharks_c_knife/UNIT_SHARKS_C_KNIFE/UNIT_SHARKS_C_KNIFE.json")
    return sonyaBodyDissolve.texture;
}

export function createCharacterSpineDissolveBody(pixi: typeof import("pixi.js"), SpineClass: typeof Spine,
  Sprite: typeof SpineSprite, skeleton: ConstructorParameters<typeof Spine>[0], image: HTMLImageElement) {
  const noise = new pixi.Texture(new pixi.BaseTexture(image, {
    scaleMode: pixi.SCALE_MODES.LINEAR, mipmap: pixi.MIPMAP_MODES.OFF, wrapMode: pixi.WRAP_MODES.REPEAT,
    alphaMode: pixi.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,
  }));
  try {
    const body = new class extends SpineClass {
      override newSprite(texture: Texture) {
        const Slot = blendFactorSpineSprite(pixi, Sprite,
          value => createSpineDissolveMaterial(pixi, value, noise, sonyaBodyDissolve, this),
          () => spineDissolve.has(this));
        return new Slot(texture);
      }
      override newMesh(texture: Texture, vertices?: Float32Array, uvs?: Float32Array, indices?: Uint16Array, drawMode?: number) {
        const mesh = super.newMesh(texture, vertices, uvs, indices, drawMode);
        const normal = mesh.shader;
        const material = createSpineDissolveMaterial(pixi, texture, noise, sonyaBodyDissolve, this);
        const render = mesh.render;
        mesh.render = renderer => {
          const shader = spineDissolve.has(this) ? material : normal;
          if (mesh.shader !== shader) {
            shader.texture = mesh.texture;
            mesh.shader = shader;
          }
          render.call(mesh, renderer);
        };
        return mesh;
      }
    }(skeleton);
    dissolveBodies.add(body);
    return { body, noise };
  } catch (error) {
    noise.destroy(true);
    throw error;
  }
}

export function characterSpineHasDissolveBody(spine: Spine): boolean {
  return dissolveBodies.has(spine);
}

export function setCharacterSpineBodyDissolve(spine: Spine, blend: number | null): void {
  if (!dissolveBodies.has(spine)) return;
  if (blend === null) spineDissolve.delete(spine);
  else spineDissolve.set(spine, { enabled: true, blend, border: sonyaBodyDissolve.borderWidth, glow: sonyaBodyDissolve.glowColor });
}

/** Spine/Skeleton Dissolve World samples the renderer's local XY, before object-to-world. */
function createSpinePositionDissolveMaterial(pixi: typeof import("pixi.js"), texture: Texture, noise: Texture,
  config: NonNullable<SourceRig["dissolve"]>, size: readonly [number, number], objectScale: number, spine: Spine) {
  const noiseFromScene = new pixi.Matrix();
  const program = pixi.Program.from(
    `attribute vec2 aVertexPosition, aTextureCoord;
    uniform mat3 projectionMatrix, translationMatrix, uTextureMatrix, uNoiseFromScene;
    varying vec2 vUv, vNoiseUv;
    void main() {
      vec3 scenePosition = translationMatrix * vec3(aVertexPosition, 1.0);
      gl_Position = vec4((projectionMatrix * scenePosition).xy, 0.0, 1.0);
      vUv = (uTextureMatrix * vec3(aTextureCoord, 1.0)).xy;
      vNoiseUv = (uNoiseFromScene * scenePosition).xy;
    }`,
    `precision highp float;
    varying vec2 vUv, vNoiseUv;
    uniform sampler2D uSampler, uNoise;
    uniform vec4 uColor, uGlow;
    uniform float uBlend, uBorder, uStrength;
    void main() {
      vec4 result = texture2D(uSampler, vUv) * uColor;
      if (uBlend > 0.0) {
        float distanceFromBorder = texture2D(uNoise, vNoiseUv).r - uBlend;
        if (distanceFromBorder < 0.0) discard;
        if (distanceFromBorder <= uBorder * 0.02) result.rgb += uGlow.rgb * uStrength * result.a;
      }
      gl_FragColor = result;
    }`,
  );
  return new class extends pixi.MeshMaterial {
    override update() {
      super.update();
      // Spine bakes the authored object scale into its geometry and renders Y down.
      noiseFromScene.copyFrom(spine.worldTransform).invert()
        .scale(1 / (objectScale * size[0]), -1 / (objectScale * size[1])).translate(.5, .5);
      const state = spineDissolve.get(spine);
      this.uniforms.uBlend = state?.blend ?? 0;
      this.uniforms.uBorder = state?.border ?? config.borderWidth;
      this.uniforms.uGlow = state?.glow ?? config.glowColor;
    }
  }(texture, { program, uniforms: { uNoise: noise, uNoiseFromScene: noiseFromScene, uGlow: config.glowColor,
    uStrength: config.strength, uBlend: 0, uBorder: config.borderWidth } });
}

export async function loadCharacterSpineEffectRigAssets(
  source: SourceRig,
  signal: AbortSignal,
  loadImage: (url: string, signal: AbortSignal) => Promise<HTMLImageElement>,
  download?: typeof fetch,
) {
  const prefix = `/spine/${source.directory ?? "fx"}/${source.asset}/${source.asset.split("/").at(-1)}`;
  const atlasPrefix = source.atlasFilePrefix ?? prefix;
  async function loadRigAssets() {
    const jsonUrl = prefix + ".json", atlasUrl = atlasPrefix + ".atlas", textureUrl = atlasPrefix + ".png";
    const hosted = await loadCloudflareSpine({ kind: "spine", id: prefix.slice("/spine/".length), jsonUrl, atlasUrl, textureUrl }, signal, download);
    if (hosted) {
      const url = URL.createObjectURL(hosted.texture);
      try {
        return { json: JSON.parse(hosted.jsonText) as unknown, atlasText: hosted.atlasText, image: await loadImage(url, signal) };
      } catch (error) {
        signal.throwIfAborted();
        if (download) throw error;
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    const [json, atlasText, image] = await Promise.all([
      readSpineAsset(sharedSpineEffectAssetUrl(jsonUrl), signal, download).then(response => response.json() as Promise<unknown>),
      readSpineAsset(sharedSpineEffectAssetUrl(atlasUrl), signal, download).then(response => response.text()),
      loadImage(sharedSpineEffectAssetUrl(textureUrl), signal),
    ]);
    return { json, atlasText, image };
  }
  const [assets, emissionImage, dissolveImage] = await Promise.all([
    loadRigAssets(),
    source.emission && loadImage(atlasPrefix.slice(0, atlasPrefix.lastIndexOf("/") + 1) + source.emission.image, signal),
    source.dissolve && loadImage(source.dissolve.texture, signal),
  ]);
  return { ...assets, emissionImage, dissolveImage };
}

export async function loadCharacterSpineEffectRig(
  source: SourceRig,
  pixi: typeof import("pixi.js"),
  signal: AbortSignal,
  loadImage: (url: string, signal: AbortSignal) => Promise<HTMLImageElement>,
  normalizeTimelines: (json: unknown) => void,
  animatedEmission?: { assets: SpineEmissionAssets; baseUrl: URL },
  download?: typeof fetch,
) {
  const [runtime, spineBase, { json, atlasText, image, emissionImage, dissolveImage }] = await Promise.all([
    import("@pixi-spine/runtime-3.7"), import("@pixi-spine/base"),
    loadCharacterSpineEffectRigAssets(source, signal, loadImage, download),
  ]);
  signal.throwIfAborted();
  const texture: BaseTexture = new pixi.BaseTexture(image, {
    scaleMode: pixi.SCALE_MODES.LINEAR, mipmap: source.emission ? pixi.MIPMAP_MODES.OFF : pixi.MIPMAP_MODES.ON,
    alphaMode: pixi.ALPHA_MODES.PMA,
  });
  const emission = emissionImage && new pixi.Texture(new pixi.BaseTexture(emissionImage, {
    scaleMode: pixi.SCALE_MODES.LINEAR, mipmap: pixi.MIPMAP_MODES.OFF, alphaMode: pixi.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,
  }));
  const dissolveTexture = dissolveImage && new pixi.Texture(new pixi.BaseTexture(dissolveImage, {
    scaleMode: pixi.SCALE_MODES.LINEAR, mipmap: pixi.MIPMAP_MODES.OFF, wrapMode: pixi.WRAP_MODES.REPEAT,
    alphaMode: pixi.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,
  }));
  let atlas: TextureAtlas | undefined;
  try {
    const pageSize = atlasText.trimStart().match(/^[^\r\n]+\r?\nsize:[ \t]*(\d+),[ \t]*(\d+)/);
    const { width, height } = texture;
    const logicalWidth = pageSize ? Number(pageSize[1]) : width;
    const logicalHeight = pageSize ? Number(pageSize[2]) : height;
    const resized = logicalWidth !== width || logicalHeight !== height;
    if (resized) texture.setSize(logicalWidth, logicalHeight);
    atlas = await new Promise<TextureAtlas>((resolve, reject) => {
      try { new spineBase.TextureAtlas(atlasText, (_page, ready) => ready(texture), resolve); }
      catch (error) { reject(error); }
    });
    if (resized) {
      // The atlas rectangles and trim use the logical page size, even if Unity
      // shipped a smaller texture. Preserve trim and scale only the UV frame.
      texture.setSize(width, height);
      const sx = width / logicalWidth, sy = height / logicalHeight;
      for (const { texture: region } of atlas.regions) {
        const frame = region.frame;
        region.frame = new pixi.Rectangle(frame.x * sx, frame.y * sy, frame.width * sx, frame.height * sy);
      }
    }
    signal.throwIfAborted();
    normalizeTimelines(json);
    const parser = new runtime.SkeletonJson(new runtime.AtlasAttachmentLoader(atlas));
    const scaleX = typeof source.objectScale === "number" ? source.objectScale : source.objectScale[0];
    parser.scale = Math.fround(Math.fround(source.skeletonScale) * scaleX);
    const skeleton = parser.readSkeletonData(json);
    for (const clip of source.clips) if (!skeleton.findAnimation(source.clipAliases?.[clip] ?? clip)) {
      throw new Error(`Missing original Spine effect clip: ${source.asset}/${clip}`);
    }
    const effectAtlas = atlas;
    const Sprite = emission && source.emission && emissiveSpineSprite(pixi, spineBase.SpineSprite, emission, source.emission);
    if (source.materialBlendFactor && (source.emission || skeleton.slots.some(slot => slot.blendMode !== 0)))
      throw new Error("Unsupported source Spine material blend combination");
    const dissolve = source.dissolve;
    if (dissolve && (source.emission || source.materialBlendFactor
      || skeleton.slots.some(slot => slot.blendMode !== 0 && !((dissolve.objectSpaceSize || dissolve.damageEvent) && slot.blendMode === 1))))
      throw new Error("Unsupported source Spine dissolve material combination");
    const dissolveMaterial = (texture: Texture, spine: Spine) => {
      if (dissolve!.objectSpaceSize) return createSpinePositionDissolveMaterial(
        pixi, texture, dissolveTexture!, dissolve!, dissolve!.objectSpaceSize, scaleX, spine);
      return createSpineDissolveMaterial(pixi, texture, dissolveTexture!, dissolve!, spine);
    };
    const EffectSpine = dissolve && dissolveTexture ? class extends runtime.Spine {
      override newSprite(texture: Texture) {
        const DissolveSprite = blendFactorSpineSprite(pixi, spineBase.SpineSprite,
          value => dissolveMaterial(value, this));
        return new DissolveSprite(texture);
      }
      override newMesh(texture: Texture, vertices?: Float32Array, uvs?: Float32Array, indices?: Uint16Array, drawMode?: number) {
        const mesh = super.newMesh(texture, vertices, uvs, indices, drawMode);
        mesh.shader = dissolveMaterial(texture, this);
        return mesh;
      }
    } : source.materialBlendFactor ? class extends runtime.Spine {
      override newSprite(texture: Texture) {
        const BlendSprite = blendFactorSpineSprite(pixi, spineBase.SpineSprite,
          value => createSpineBlendMaterial(pixi, value, () => spineMaterialBlend.get(this) ?? 1));
        return new BlendSprite(texture);
      }
      override newMesh(texture: Texture, vertices?: Float32Array, uvs?: Float32Array, indices?: Uint16Array, drawMode?: number) {
        const mesh = super.newMesh(texture, vertices, uvs, indices, drawMode);
        mesh.shader = createSpineBlendMaterial(pixi, texture, () => spineMaterialBlend.get(this) ?? 1);
        return mesh;
      }
    } : Sprite ? class extends runtime.Spine {
      override newSprite(texture: Texture) {
        return new Sprite(texture, source.emission?.animatedColor ? () => spineEmissionColors.get(this) : undefined);
      }
    } : runtime.Spine;
    const animatedTextures = animatedEmission && await loadSpineEmissionTextures(pixi, animatedEmission.assets,
      animatedEmission.baseUrl, signal, loadImage);
    return {
      create: () => {
        const instance = new EffectSpine(skeleton);
        if (source.defaultMix !== undefined) instance.state.data.defaultMix = source.defaultMix;
        return instance;
      },
      source,
      createEmission: animatedTextures && ((spine: Spine) => createSpineEmissionRenderer(pixi, spine, animatedTextures)),
      dispose: () => { effectAtlas.dispose(); emission?.destroy(true); dissolveTexture?.destroy(true); animatedTextures?.dispose(); },
    };
  } catch (error) {
    if (atlas) atlas.dispose(); else texture.destroy();
    emission?.destroy(true);
    dissolveTexture?.destroy(true);
    throw error;
  }
}

export function createCharacterSpineEffectMain(
  spine: Spine,
  layer: Container,
  matrix: Matrix,
  actor: ReturnType<typeof characterSpineActorTransform>,
  actorX: number,
  source: SourceRig,
  rear?: { spine: Spine; layer: Container },
  eventCatalog?: CharacterSpineEventEffectCatalog,
  particleEnvironment?: ConstructorParameters<typeof CharacterSpineEventEffects>[2],
  createEmission?: (spine: Spine) => ReturnType<typeof createSpineEmissionRenderer>,
  createEventRig?: ConstructorParameters<typeof CharacterSpineEventEffects>[1],
): CharacterSpineEffectMain {
  const parts = [{ spine, layer }, ...(rear ? [rear] : [])]
    .map(part => ({ ...part, emission: createEmission?.(part.spine) }));
  for (const part of parts) part.spine.autoUpdate = false;
  const child = source.child;
  const scaleX = typeof source.objectScale === "number" ? source.objectScale : source.objectScale[0];
  const scaleYRatio = typeof source.objectScale === "number" ? 1 : source.objectScale[1] / source.objectScale[0];
  const splitSlot = source.frontSlot ? spine.skeleton.findSlot(source.frontSlot) : null;
  if (rear && !splitSlot) throw new Error(`Missing original Spine separator slot: ${source.frontSlot}`);
  if (eventCatalog?.worldEvents?.some(name => eventCatalog.boneFollowers?.[name]
    || eventCatalog.positionConstraints?.[name]?.some(constraint => constraint.bone))) {
    throw new Error("World effects attached to rig bones require an original rig bone pose");
  }
  const effects = eventCatalog && new CharacterSpineEventEffects(eventCatalog, createEventRig, particleEnvironment);
  let placement: Parameters<CharacterSpineEventEffects["activate"]>[2] = { position: [0, 0, 0], spriteScale: 1 };
  let initialEffectClip: string | undefined;
  let rigOrigin = [0, 0, 0];
  let rigBasis = [1, 0, 0, -1];
  const effectBonePosition = (name: string): NativeEffectBone | null => {
    const bone = spine.skeleton.findBone(name);
    if (!bone) return null;
    const [xx, xy, yx, yy] = rigBasis;
    return { position: [rigOrigin[0] + xx * bone.worldX + yx * bone.worldY,
      rigOrigin[1] + xy * bone.worldX + yy * bone.worldY, rigOrigin[2]] };
  };
  if (effects) {
    spine.state.addListener({
      start: entry => {
        if (entry.trackIndex === 0 && entry.animation.name === source.automaticTransition?.[1])
          effects.startAnimation(entry.animation.name, placement);
      },
      event: (_entry, event) => effects.activate(event.data.name, event.stringValue ?? "", placement),
      interrupt: entry => effects.interrupt(entry.animation.name),
    });
  }
  const setParts = () => {
    if (!rear || !splitSlot) return;
    const order = spine.skeleton.drawOrder;
    const split = order.indexOf(splitSlot);
    for (const [index, slot] of order.entries()) {
      spine.slotContainers[slot.data.index].renderable = index >= split;
      rear.spine.slotContainers[slot.data.index].renderable = index < split;
    }
  };
  const queueClip = (part: Spine, clip: string) => {
    part.state.addAnimation(0, source.clipAliases?.[clip] ?? clip, false, 0).timeScale = source.clipSpeeds?.[clip] ?? 1;
  };
  const updatePart = (part: typeof parts[number], delta: number) => {
    part.emission?.clearFrame();
    part.spine.update(delta);
    part.emission?.update(effects?.bodyEmissionFrame);
  };
  const damageDissolve = source.dissolve?.damageEvent ? source.dissolve : undefined;
  let sourceVisible = true;
  let displayVisible = true;
  const updateVisibility = () => {
    for (const part of parts) part.spine.renderable = sourceVisible && displayVisible;
  };
  return {
    ...(damageDissolve && { setDamageDissolve(blend: number) {
      for (const { spine } of parts) spineDissolve.set(spine, { blend, border: damageDissolve.borderWidth, glow: damageDissolve.glowColor });
    } }),
    followsPreviewLoop: source.followsPreviewLoop,
    play(animation, loop) {
      // WIRE's root Animator changes phase without disabling the nested
      // SPINE_SkeletonAnimation. Only OnEnable starts its non-looping BASE.
      if (child?.playOnEnable && spine.parent) return;
      const clip = child ? child.clip : animation;
      if (!source.clips.includes(clip)) throw new Error(`Unsupported original Spine effect clip: ${clip}`);
      if (child && child.phase !== animation) { spine.removeFromParent(); return; }
      if (effects && source.placeBeforeEventStarts && !placement.rootTransform) initialEffectClip = clip;
      else effects?.startAnimation(clip, placement);
      for (const part of parts) {
        part.spine.skeleton.setToSetupPose();
        part.spine.state.setAnimation(0, source.clipAliases?.[clip] ?? clip, child ? false : loop).timeScale = source.clipSpeeds?.[clip] ?? 1;
        if (child?.queuedClip) queueClip(part.spine, child.queuedClip);
        if (!loop && source.automaticTransition?.[0] === clip)
          queueClip(part.spine, source.automaticTransition[1]);
        updatePart(part, child?.playOnEnable ? 0 : .001);
        if (!part.spine.parent) part.layer.addChild(part.spine);
      }
      setParts();
    },
    queueAnimation(animation) {
      if (child || !source.clips.includes(animation)) throw new Error(`Unsupported queued Spine effect clip: ${animation}`);
      for (const part of parts) queueClip(part.spine, animation);
    },
    advance(delta, frameDelta = delta) {
      if (!spine.parent) return;
      effects?.advance(source.syncEventsToAnimation ? delta : frameDelta, placement, effectBonePosition);
      const elapsed = child?.playOnEnable ? frameDelta : delta;
      for (const part of parts) updatePart(part, elapsed * (child?.timeScale ?? 1));
      setParts();
    },
    setTint(color) {
      const tint = color.slice(0, 3);
      for (const { spine } of parts) {
        spine.tintRgb = tint;
        spine.alpha = color[3];
      }
    },
    setEmissionColor(color) {
      if (!source.emission?.animatedColor || !color.every(Number.isFinite))
        throw new Error("Unsupported source Spine emission color");
      for (const { spine } of parts) spineEmissionColors.set(spine, color);
    },
    setBlendFactor(factor) {
      if (!source.materialBlendFactor || !Number.isFinite(factor)) throw new Error("Unsupported source Spine material blend");
      for (const { spine } of parts) spineMaterialBlend.set(spine, factor);
    },
    setDissolve(properties) {
      const { _DissolveBlend: blend, _DissolveBorderWidth: animatedBorder, _DissolveGlowColor: animatedGlow } = properties;
      const border = animatedBorder ?? (source.dissolve?.objectSpaceSize ? source.dissolve.borderWidth : undefined);
      const glow = animatedGlow ?? (source.dissolve?.objectSpaceSize ? source.dissolve.glowColor : undefined);
      if (!source.dissolve || typeof blend !== "number" || typeof border !== "number" || !Array.isArray(glow)
        || !Number.isFinite(blend) || !Number.isFinite(border) || glow.length !== 4 || !glow.every(Number.isFinite))
        throw new Error("Invalid source Spine dissolve properties");
      for (const part of parts) spineDissolve.set(part.spine, { blend, border, glow });
    },
    setVisible(visible) {
      sourceVisible = visible;
      updateVisibility();
    },
    setDisplayVisible(visible) {
      if (displayVisible === visible) return;
      displayVisible = visible;
      updateVisibility();
    },
    bonePose(name) {
      const bone = spine.skeleton.findBone(name);
      if (!bone || !spine.parent) return null;
      return { x: bone.worldX / scaleX, y: -bone.worldY / scaleX, rotationZ: -bone.getWorldRotationX() };
    },
    place(transform) {
      const { localPosition: [x, y], localEulerAngles: [, yaw, rotation], localScale: [sx, sy] } = transform;
      const angle = rotation * Math.PI / 180;
      const cos = Math.cos(angle), sin = Math.sin(angle), facing = yaw === 180 ? -1 : 1;
      const [ox, oy] = source.offset ?? child?.offset ?? [0, 0];
      const worldX = x + facing * (cos * ox * sx - sin * oy * sy);
      const worldY = y + sin * ox * sx + cos * oy * sy;
      const xx = facing * cos * sx, xy = sin * sx;
      const yx = facing * sin * sy * scaleYRatio, yy = -cos * sy * scaleYRatio;
      if (effects) {
        const position: typeof placement.position = source.eventRootUsesRigOffset
          ? [worldX, worldY, transform.localPosition[2]] : [...transform.localPosition];
        placement = { position, spriteScale: sx, rootTransform: { ...transform, localPosition: position } };
        rigOrigin = [worldX, worldY, transform.localPosition[2]];
        rigBasis = [xx, xy, yx, yy];
        if (initialEffectClip) {
          effects.startAnimation(initialEffectClip, placement);
          initialEffectClip = undefined;
        }
      }
      // The layer shares the actor's viewer transform. Convert Unity XY to
      // its Spine coordinates before applying camera zoom and pan.
      matrix.set(xx / actor.scaleX, -xy / actor.scaleY, yx / actor.scaleX, -yy / actor.scaleY,
        (worldX - actor.offsetX - actorX) / actor.scaleX, (actor.offsetY - worldY) / actor.scaleY);
      for (const part of parts) part.spine.transform.setFromMatrix(matrix);
    },
    eventFrame: effects ? (time, viewProjection) => effects.frameAt(time, placement, effectBonePosition, viewProjection) : undefined,
    isComplete: () => {
      const entry = spine.state.getCurrent(0);
      return !entry || (entry.isComplete() && !(source.automaticTransition && entry.next));
    },
    destroy() {
      effects?.clear();
      for (const part of parts) {
        part.emission?.dispose();
        if (part.spine.destroyed) continue;
        part.spine.removeFromParent();
        part.spine.destroy({ children: true });
      }
    },
  };
}
