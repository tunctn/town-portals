import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ring, solid } from "./geometry.js";
import { stone } from "./stone.js";
import { screenMaterial, mirrorMaterial, funnelMaterial, pool } from "./shaders.js";
import { createBoard } from "./board.js";
import { backCover, R } from "./back.js";
import { travelUrl, readArrival, resolveArrival, safeUrl } from "./protocol.js";

export { travelUrl, readArrival, resolveArrival, safeUrl };

const PLINTH = 0.3;
const SCREEN = 0.87;
const CENTER = PLINTH + R - 0.05;
const BOARD = { side: 2.75, forward: 0.55, yaw: -0.38 };

const DEFAULT_TEXT = (self, destination) => ({
  title: "A new link",
  place: `${self.name} – ${destination.name}`,
  body: ["This portal connects two worlds made by two different people."],
  hint: safeUrl(destination.url)?.host ?? "",
});

/**
 * One portal. Units are metres, +Y up, the screen faces +Z of portal.group.
 * Move and turn portal.group, then call portal.update() each frame.
 */
export function createPortal({
  self,
  destination,
  board = {},
  plate,
  sticker = true,
  assets = new URL("../assets/", import.meta.url),
  brightness = 1,
  onTravel = (url) => location.assign(url),
  onRead,
  fade = true,
}) {
  const uniforms = { time: { value: 0 }, close: { value: 0 }, enter: { value: 0 }, night: { value: 0 } };
  const loader = new T.TextureLoader();
  // A plain path such as "/town-portals/assets" works too.
  const folder = new URL(String(assets).replace(/\/?$/, "/"), globalThis.location?.href);
  const texture = (file, colour = true) => {
    const map = loader.load(new URL(file, folder).href);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 8;
    if (colour) map.colorSpace = T.SRGBColorSpace;
    return map;
  };

  // The view: a still, or a muted looping clip.
  // With no picture the sheet is a mirror.
  let video = null;
  let view = null;
  if (destination.image && /\.(mp4|webm)(\?|$)/i.test(destination.image) === false) view = loader.load(destination.image);
  else if (destination.image) {
    video = Object.assign(document.createElement("video"), {
      src: destination.image, muted: true, loop: true, playsInline: true, crossOrigin: "anonymous",
    });
    video.play().catch(() => {});
    view = new T.VideoTexture(video);
  }
  if (view) {
    view.colorSpace = T.SRGBColorSpace;
    view.anisotropy = 8;
  }

  const address = plate ?? {
    title: `PORTAL  ${self.name} – ${destination.name}`.toUpperCase(),
    lines: [safeUrl(destination.url)?.host ?? "not connected", "Town Portals v1"],
  };

  const group = new T.Group();
  group.name = "Portal";

  const rock = { colour: texture("stone.jpg"), data: texture("stone-data.jpg", false), uniforms };
  const face = stone({ ...rock, tint: 0x6f6c67, scale: 1.1, halo: true });
  const base = stone({ ...rock, tint: 0x55534f, scale: 1.1 });
  const dark = new T.MeshStandardMaterial({ color: 0x2c2e31, roughness: 0.38, metalness: 0.7 });

  const wheel = new T.Group();
  wheel.position.y = CENTER;
  group.add(wheel);
  wheel.add(solid(ring([[0.99, -0.14], [R, -0.14, 0.05], [R, 0.3, 0.09], [1.03, 0.3, 0.045], [0.99, 0.22]]), face, 0, 0, 0));
  wheel.add(solid(ring([[R - 0.1, -0.2], [R - 0.02, -0.2, 0.025], [R - 0.02, -0.14, 0.01], [R - 0.1, -0.14]]), dark, 0, 0, 0));
  wheel.add(solid(ring([[0.9, -0.34], [R - 0.03, -0.34, 0.06], [R - 0.03, -0.2, 0.04], [0.9, -0.2]]), base, 0, 0, 0));
  backCover(wheel, base, dark, { plate: address, sticker });

  const funnel = new T.Mesh(ring([[0.99, 0.22], [0.95, 0.19, 0.02], [0.875, 0.14]]), funnelMaterial(uniforms));
  const rim = new T.Mesh(new T.TorusGeometry(0.878, 0.011, 16, 192), dark);
  rim.position.z = 0.14;
  const screen = new T.Mesh(new T.CircleGeometry(SCREEN + 0.008, 192), view ? screenMaterial(view, uniforms, brightness) : mirrorMaterial(uniforms));
  screen.position.z = 0.132;
  const glass = new T.Mesh(
    new T.CircleGeometry(SCREEN, 192),
    new T.MeshStandardMaterial({
      color: 0x000000, roughness: 0.06, transparent: true, blending: T.AdditiveBlending,
      depthWrite: false, envMapIntensity: 0.6,
    }),
  );
  glass.position.z = 0.15;
  const webcam = solid(new RoundedBoxGeometry(0.15, 0.055, 0.04, 3, 0.018), dark, 0, 0.945, 0.265);
  const lens = new T.Mesh(new T.SphereGeometry(0.016, 24, 16), new T.MeshStandardMaterial({ color: 0x05070a, roughness: 0.04, metalness: 0.6 }));
  lens.position.set(0, 0.945, 0.285);
  wheel.add(funnel, rim, screen, glass, webcam, lens);

  const led = new T.MeshStandardMaterial({ color: 0x222222, emissive: 0xfff1dc, emissiveIntensity: 1.2 });
  const line = solid(new RoundedBoxGeometry(4.06, 0.028, 1.26, 3, 0.012), led, 0, 0.113, 0);
  group.add(
    solid(new RoundedBoxGeometry(3.9, 0.1, 1.1, 4, 0.02), dark, 0, 0.05, 0),
    line,
    solid(new RoundedBoxGeometry(4.1, 0.17, 1.3, 5, 0.035), base, 0, 0.212, 0),
    solid(new RoundedBoxGeometry(2.0, 0.14, 0.72, 4, 0.045), base, 0, 0.34, -0.03),
  );
  const spill = pool(5.4, 4.2, 0xffd9a8, 0, T.AdditiveBlending);
  spill.position.set(0, 0.016, 1.2);
  group.add(pool(4.9, 2.1, 0x000000, 0.55), spill);

  const text = board ? { ...DEFAULT_TEXT(self, destination), ...board } : null;
  let sign = null;
  if (text) {
    sign = createBoard({ text, plate: address });
    sign.group.position.set(BOARD.side, 0, BOARD.forward);
    sign.group.rotation.y = BOARD.yaw;
    const shade = pool(1.7, 0.8, 0x000000, 0.45);
    shade.position.y = 0.014;
    sign.group.add(shade);
    group.add(sign.group);
  }

  let lit = true;
  let entering = 0;
  let timer = null;
  let veil = null;
  const reset = () => {
    clearTimeout(timer);
    entering = 0;
    uniforms.enter.value = 0;
    if (veil) veil.style.opacity = 0;
  };
  globalThis.addEventListener?.("pageshow", reset);

  function enter() {
    const url = travelUrl(destination.url, self);
    if (!url || entering) return false;
    entering = performance.now();
    if (fade) {
      if (!veil) {
        veil = document.createElement("div");
        veil.style.cssText = "position:fixed;inset:0;z-index:999;background:#fff;opacity:0;pointer-events:none;transition:opacity .9s ease-in .5s";
        document.body.append(veil);
        veil.getBoundingClientRect();
      }
      veil.style.opacity = 1;
    }
    timer = setTimeout(() => onTravel(url), fade ? 1600 : 0);
    return true;
  }

  // Positions and facings in world space, after the host has placed the group.
  const world = (x, y, z) => group.localToWorld(new T.Vector3(x, y, z));
  const facing = (yaw) => new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).transformDirection(group.matrixWorld);
  const inFront = (camera, at, normal, reach) => {
    const d = new T.Vector3().subVectors(camera.position, at).setY(0);
    const length = d.length();
    return length > 0.2 && length < reach && d.dot(normal) / length > 0.5;
  };

  /** Things a player can do. The host shows the prompt and binds the key. */
  function interactions(camera) {
    group.updateWorldMatrix(true, false);
    const list = [];
    const host = safeUrl(destination.url)?.host;
    if (!entering && host && inFront(camera, world(0, 0, 0), facing(0), 3.2))
      list.push({ id: "enter", at: world(0, 0, 0), host, label: `Step through the portal (${host})`, use: enter });
    if (sign) {
      const at = world(BOARD.side, 0, BOARD.forward);
      if (inFront(camera, at, facing(BOARD.yaw), 2.2))
        list.push({ id: "read", at, label: "Read the board", use: () => onRead?.(text) });
      if (inFront(camera, at, facing(BOARD.yaw + Math.PI), 2.2))
        list.push({ id: "light", at, label: lit ? "Turn off the board light" : "Turn on the board light", use: () => (lit = !lit) });
    }
    const near = ({ at }) => Math.hypot(camera.position.x - at.x, camera.position.z - at.z);
    return list.sort((a, b) => near(a) - near(b));
  }

  /** Simple collision: true when a point on the ground is inside the portal or board. */
  function blocks(x, z, radius = 0.25) {
    group.updateWorldMatrix(true, false);
    const p = group.worldToLocal(new T.Vector3(x, group.getWorldPosition(new T.Vector3()).y, z));
    if (Math.abs(p.x) < 2.05 + radius && Math.abs(p.z) < 0.65 + radius) return true;
    return !!sign && Math.hypot(p.x - BOARD.side, p.z - BOARD.forward) < 0.45 + radius;
  }

  /** night: 0 (day) to 1. time: seconds. */
  function update({ camera, time = performance.now() / 1000, night = 0 }) {
    group.updateWorldMatrix(true, false);
    const distance = camera.position.distanceTo(world(0, CENTER, 0));
    uniforms.time.value = time % 1000;
    uniforms.night.value = night;
    uniforms.close.value = 1 - T.MathUtils.smoothstep(distance, 1.6, 6);
    if (entering) uniforms.enter.value = Math.min(1, (performance.now() - entering) / 1400);
    spill.material.uniforms.opacity.value = 0.01 + 0.09 * night;
    led.emissiveIntensity = 1.2 + 1.8 * night;
    if (sign) {
      sign.face.emissiveIntensity = lit ? 0.22 + 0.6 * night : 0;
      sign.tray.emissiveIntensity = lit ? 0.25 + 0.5 * night : 0;
    }
  }

  function dispose() {
    reset();
    globalThis.removeEventListener?.("pageshow", reset);
    veil?.remove();
    video?.pause();
    group.removeFromParent();
    group.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const value of Object.values(o.material)) if (value?.isTexture) value.dispose();
      o.material.dispose();
    });
    view?.dispose();
    rock.colour.dispose();
    rock.data.dispose();
  }

  return {
    group, update, interactions, blocks, enter, dispose,
    /** Meshes worth a soft bloom at night, if the host has selective bloom. */
    glow: [funnel, line],
  };
}
