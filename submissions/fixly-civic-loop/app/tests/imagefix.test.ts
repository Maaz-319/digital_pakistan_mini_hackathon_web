import { describe, it, expect } from "vitest";
import sharp from "sharp";
import { cleanImage, checkImage } from "../lib/imagefix";
import { signV4, sha256hex } from "../lib/sigv4";

describe("photo privacy", () => {
  it("removes EXIF and GPS from an uploaded JPEG", async () => {
    const src = await sharp({ create: { width: 400, height: 300, channels: 3, background: "#468" } })
      .withExif({ IFD0: { Copyright: "Secret Owner", ImageDescription: "home camera" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "31/1 32/1 18/1", GPSLongitudeRef: "E", GPSLongitude: "74/1 19/1 13/1" } }).jpeg().toBuffer();
    expect((await sharp(src).metadata()).exif).toBeTruthy();            // the test file really has EXIF
    expect(src.includes(Buffer.from("Secret Owner"))).toBe(true);
    const out = await cleanImage(src);
    const m = await sharp(out).metadata();
    expect(m.exif).toBeUndefined(); expect(m.format).toBe("jpeg");
    expect(out.includes(Buffer.from("Secret Owner"))).toBe(false);
    expect(out.includes(Buffer.from("GPS"))).toBe(false); expect(out.includes(Buffer.from("Exif"))).toBe(false);
  });
  it("applies orientation then drops the tag", async () => {
    const src = await sharp({ create: { width: 400, height: 100, channels: 3, background: "#fff" } }).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const out = await sharp(await cleanImage(src)).metadata(); expect(out.width).toBe(100); expect(out.height).toBe(400); expect(out.orientation).toBeUndefined();
  });
  it("rejects a non-image renamed to .jpg", async () => { await expect(checkImage(Buffer.from("<script>alert(1)</script>"))).rejects.toThrow(); });
});
describe("SigV4 (private bucket signing)", () => {
  it("matches the AWS documented GET Object example", () => {
    const r = signV4({ method: "GET", url: new URL("https://examplebucket.s3.amazonaws.com/test.txt"), headers: { Range: "bytes=0-9" }, payloadHash: sha256hex(""), region: "us-east-1", accessKey: "AKIAIOSFODNN7EXAMPLE", secretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY", date: new Date("2013-05-24T00:00:00Z") });
    expect(r.signature).toBe("f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41");
  });
});
