import { describe, expect, it } from "vitest";
import { walkRecap } from "./recap";

describe("walkRecap", () => {
  const e = (id: string, r: number | null, rev = false) => ({ id, name: id, brand: "B", overall_rating: r, to_revisit: rev });
  const rec = walkRecap([e("a", 7), e("b", 9.5), e("c", null, true), e("d", 8), e("f", 4)]);
  it("compte tout mais ne moyenne que les parfums notés", () => {
    expect(rec.count).toBe(5);
    expect(rec.ratedCount).toBe(4);
    expect(rec.average).toBeCloseTo(7.125);
  });
  it("top 3, meilleures découvertes et à retrouver", () => {
    expect(rec.top3.map((x) => x.id)).toEqual(["b", "d", "a"]);
    expect(rec.best.map((x) => x.id)).toEqual(["b", "d"]);
    expect(rec.toRevisit.map((x) => x.id)).toEqual(["c"]);
  });
  it("balade vide", () => expect(walkRecap([]).average).toBeNull());
});
