import { describe, expect, it } from "vitest";
import { applyArt } from "./effects/apply-art.ts";
import { makeSpirit } from "./spirit-entity.ts";
import { RngStream } from "../rng/rng-stream.ts";
import { speedOrder } from "./side.ts";
import { openBattle } from "../sim/run-sim.ts";
import { ClassicSlice } from "../run/classic-slice.ts";

describe("training in battle", () => {
  it("raises attack and lowers speed for a fierce temper, and stacks bone doses", () => {
    const plain = new ClassicSlice({ seed: "growth-plain", starterId: "zao_li" });
    plain.beginWave();
    const fierce = new ClassicSlice({ seed: "growth-plain", starterId: "zao_li" });
    fierce.beginWave();
    fierce.run.partyTempers = ["fierce"];
    fierce.run.partyCharms = [["bone_dose_atk", "bone_dose_atk"]];
    const plainUnit = openBattle(plain).active;
    const fierceUnit = openBattle(fierce).active;
    expect(fierceUnit.atk).toBe(Math.round(Math.round(plainUnit.atk * 1.1) * 1.04));
    expect(fierceUnit.spd).toBe(Math.round(plainUnit.spd * 0.9));
  });

  it("skips the art when paralyzed and halves speed for ordering", () => {
    const user = makeSpirit({ id: "zao_li", side: "player", level: 10, atkOverride: 80 });
    user.ailment = { kind: "paralyze" };
    user.focusLeft.cinder_claw = 5;
    let skipped = false;
    for (let i = 0; i < 40 && !skipped; i++) {
      const foe = makeSpirit({ id: "tao_geng", side: "foe", level: 10, hpOverride: 400, defOverride: 10 });
      const before = user.focusLeft.cinder_claw;
      applyArt(user, foe, "cinder_claw", new RngStream(`para-${i}`));
      skipped = foe.hp === 400 && user.focusLeft.cinder_claw === before;
    }
    expect(skipped).toBe(true);
    const slow = makeSpirit({ id: "luan_shi", side: "foe", level: 5, instanceId: "slow" });
    const fast = makeSpirit({ id: "dian_zhu", side: "player", level: 20, instanceId: "fast" });
    fast.spd = slow.spd + 1;
    const halved = { ...fast, spd: fast.spd * 0.5 };
    expect(speedOrder([slow, halved])[0].instanceId).toBe("slow");
  });
});
