import { gallery } from "./photos";
import React, { useState } from "react";
import { Building2, ImagePlus, Check, MapPin, Save } from "lucide-react";
import { Card, useApp } from "./ui";
import { call } from "./store";
export type Campus = {
  directory_code: string;
  id: number;
  name: string;
  city: string;
  theme: string;
  banner: number | null;
  rooms: string[];
  disabled: string[];
  headline: string;
  notice: string;
  revision: number;
};
export type Listing = Pick<
  Campus,
  "id" | "name" | "city" | "theme" | "banner" | "directory_code"
> & { domains: string[]; review_root?: string };
export type Info = {
  directory: import("./Directory").Entry[];
  mode: string;
  domains: string[];
  campuses: Listing[];
};
const options = [
  ["forest", "#135943"],
  ["plum", "#77456a"],
  ["terracotta", "#9c462d"],
  ["indigo", "#434985"],
];
const modules = [
  ["food", "Campus Food"],
  ["items", "Lost & Found"],
  ["loans", "Resource Exchange"],
  ["groups", "Societies & Study"],
  ["events", "Events & Volunteering"],
  ["help", "HumRaah"],
  ["explore", "Explore"],
  ["ask", "Ask a Senior"],
];
export function campusImage(
  c: Pick<Campus, "id" | "banner" | "theme" | "directory_code">,
) {
  return c.banner
    ? "/api/campus/banner/" + c.id + "/" + c.banner
    : gallery[c.directory_code] ||
        "/quad" +
          Math.max(
            0,
            options.findIndex((x) => x[0] === c.theme),
          ) +
          ".svg";
}
export function campusArt(
  c: Pick<Campus, "id" | "banner" | "theme" | "directory_code">,
  login = false,
  src?: string | null,
): React.CSSProperties {
  const image = src ?? campusImage(c);
  if (c.id === 1 && !c.banner && !src && c.theme === "forest") return {};
  const color = options.find((o) => o[0] === c.theme)?.[1] || "#155241";
  return {
    backgroundImage:
      (login
        ? "linear-gradient(180deg,#f7faf6 6%,#f5f6eefa 29%,#f9f7f025 74%)"
        : "linear-gradient(90deg,#f8faf7 1%,#f6f8f1ee 43%,transparent 85%)") +
      "," +
      (image
        ? 'url("' + image + '")'
        : "repeating-radial-gradient(circle at 90% 100%,transparent 0 20px,#ffffff24 21px 22px),linear-gradient(150deg,#f4ecd3," +
          color +
          ")"),
    backgroundPosition: login ? "72% center" : "68% center",
    backgroundSize: "cover",
    color: "#1b352d",
  };
}
export function Photo({
  label,
  set,
  wide = false,
  profile = false,
  busy,
}: {
  label: string;
  set: (s: string) => void;
  wide?: boolean;
  profile?: boolean;
  busy?: (state: boolean) => void;
}) {
  const [pending, wait] = useState(false),
    [error, err] = useState(""),
    [preview, show] = useState("");
  return (
    <div className="picture">
      <label>
        <span>
          <ImagePlus size={18} /> {label}
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={pending}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            wait(true);
            busy?.(true);
            err("");
            try {
              if (
                file.size > 8_000_000 ||
                !["image/jpeg", "image/png", "image/webp"].includes(file.type)
              )
                throw Error();
              const bitmap = await createImageBitmap(file);
              const scale = Math.min(
                1,
                (wide ? 1400 : profile ? 500 : 1000) /
                  Math.max(bitmap.width, bitmap.height),
              );
              const canvas = document.createElement("canvas");
              canvas.width = Math.max(1, Math.round(bitmap.width * scale));
              canvas.height = Math.max(1, Math.round(bitmap.height * scale));
              canvas
                .getContext("2d")!
                .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
              bitmap.close();
              let url = canvas.toDataURL("image/jpeg", 0.8);
              for (const quality of [0.63, 0.47, 0.3])
                if (url.length > 360000)
                  url = canvas.toDataURL("image/jpeg", quality);
              if (url.length > 360000) throw Error();
              show(url);
              set(url);
            } catch {
              err("Choose a smaller JPEG, PNG or WebP under 8 MB.");
            } finally {
              wait(false);
              busy?.(false);
            }
          }}
        />
      </label>
      {pending && <small>Preparing image…</small>}
      {error && <small role="alert">{error}</small>}
      {preview && (
        <div className="flex">
          <img width="85" src={preview} alt="Selected photo" />
          <button
            type="button"
            className="actionButton"
            onClick={() => {
              set("");
              show("");
            }}
          >
            Remove selection
          </button>
        </div>
      )}
      <small>
        {profile
          ? "Choose a square portrait. Other members can see it with your profile."
          : wide
            ? "Choose a wide image approved for public use."
            : "Keep faces, ID cards and private documents out of frame."}
      </small>
    </div>
  );
}
export function Settings() {
  const { campus: c, refresh, toast } = useApp();
  const [draft, edit] = useState(c),
    [photo, pick] = useState<string | null>(null),
    [room, write] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const change = (data: Partial<Campus>) => edit({ ...draft, ...data });
  const add = () => {
    const s = room.trim();
    if (!s || draft.rooms.some((v) => v.toLowerCase() === s.toLowerCase()))
      return warn("Enter a new room or equipment name.");
    change({ rooms: [...draft.rooms, s] });
    write("");
    warn("");
  };
  async function save() {
    if (room.trim())
      return warn("Add the new location or clear its name first.");
    wait(true);
    warn("");
    try {
      const { revision, rooms, headline, notice, theme, disabled } = draft;
      await call("admin/campus", {
        revision,
        rooms,
        headline,
        notice,
        theme,
        disabled,
        photo,
      });
      await refresh();
      toast("Campus settings saved");
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      <div
        className="hero miniHero"
        style={campusArt(
          { ...draft, banner: photo === "" ? null : c.banner },
          false,
          photo || undefined,
        )}
      >
        <div className="eyebrow">{draft.city} · Student preview</div>
        <h1>{c.name}</h1>
        <p>{draft.headline || "What’s happening on campus today?"}</p>
      </div>
      <div className="settingsGrid">
        <Card title="Campus banner">
          <div className="stack">
            <div className="flex">
              {options.map(([key, color]) => (
                <button
                  key={key}
                  className="swatch"
                  style={{ backgroundColor: color }}
                  aria-pressed={draft.theme === key}
                  aria-label={key}
                  title={key}
                  onClick={() => change({ theme: key })}
                >
                  {draft.theme === key && <Check />}
                </button>
              ))}
            </div>
            <label>
              Welcome message
              <input
                maxLength={85}
                value={draft.headline}
                placeholder="What’s happening on campus today?"
                onChange={(e) => change({ headline: e.target.value })}
              />
            </label>
            <Photo wide label="Upload campus banner" set={pick} />
            {c.banner && (
              <button className="actionButton" onClick={() => pick("")}>
                Restore default banner
              </button>
            )}
            <label>
              Campus announcement
              <textarea
                rows={3}
                maxLength={240}
                value={draft.notice}
                placeholder="Leave blank to clear the announcement"
                onChange={(e) => change({ notice: e.target.value })}
              />
            </label>
          </div>
        </Card>
        <Card title="Services">
          <p>
            Changes apply to {c.name} only. Paused services keep their data.
            Report &amp; Resolve stays available.
          </p>
          {modules.map(([id, title]) => (
            <label key={id} className="listrow">
              <span className="grow">{title}</span>
              <input
                className="switcher"
                type="checkbox"
                role="switch"
                checked={!draft.disabled.includes(id)}
                onChange={(e) =>
                  change({
                    disabled: e.target.checked
                      ? draft.disabled.filter((v) => v !== id)
                      : [...draft.disabled, id],
                  })
                }
              />
            </label>
          ))}
        </Card>
      </div>
      <Card title="QR locations and equipment">
        <p>
          Each label keeps its number. Add a specific item such as Lab 3 ·
          Computer 24. Print labels from Report &amp; Resolve.
        </p>
        <div className="flex">
          {draft.rooms.map((v, i) => (
            <small className="badge" key={v}>
              {c.id}.{i + 1} · {v}{" "}
              {i >= c.rooms.length && (
                <button
                  aria-label={"Remove " + v}
                  onClick={() =>
                    change({ rooms: draft.rooms.filter((r) => r !== v) })
                  }
                >
                  ×
                </button>
              )}
            </small>
          ))}
        </div>
        <div className="flex">
          <input
            className="grow"
            aria-label="New location"
            value={room}
            maxLength={50}
            onChange={(e) => write(e.target.value)}
            placeholder="Room or equipment name"
          />
          <button className="outline" onClick={add}>
            <MapPin />
            Add location
          </button>
        </div>
      </Card>
      <div className="row stickySave">
        <small>{error || "Only this campus will be updated."}</small>
        <button className="primary" onClick={save} disabled={busy}>
          <Save />
          Save changes
        </button>
      </div>
    </div>
  );
}
