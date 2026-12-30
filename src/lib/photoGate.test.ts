import { describe, expect, it } from "vitest";
import { mustUploadPhoto } from "./photoGate";

const base = {
  role: "student" as const,
  profileImage: undefined,
  workoutInProgress: false,
  pathname: "/entrenamiento",
};

describe("mustUploadPhoto", () => {
  it("pide la foto al alumno que no tiene", () => {
    expect(mustUploadPhoto(base)).toBe(true);
    expect(mustUploadPhoto({ ...base, profileImage: "" })).toBe(true);
  });

  it("no la pide si ya tiene, ni a los coaches", () => {
    expect(mustUploadPhoto({ ...base, profileImage: "https://x/a.webp" })).toBe(false);
    expect(mustUploadPhoto({ ...base, role: "coach" })).toBe(false);
  });

  it("no interrumpe un entrenamiento ni su cierre", () => {
    expect(mustUploadPhoto({ ...base, workoutInProgress: true })).toBe(false);
    expect(mustUploadPhoto({ ...base, pathname: "/entrenamiento/completado" })).toBe(false);
  });
});
