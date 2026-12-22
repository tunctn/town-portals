import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { solid, noise, detail } from "./geometry.js";
import { plateLabel, warningLabel } from "./labels.js";

// The optional light box. createBoard returns { group, face, tray }; drive
// face.emissiveIntensity and tray.emissiveIntensity to light it.

// The board: a print on a milky, matte, slightly clear plastic.
// colour.a holds the clearness; glow is what the light box shows at night.
function boardTextures(text) {
  const W = 1024,
    H = 2048;
  const sheet = (scale = 1) => {
    const canvas = Object.assign(document.createElement("canvas"), { width: W * scale, height: H * scale });
    canvas.getContext("2d").scale(scale, scale);
    return canvas;
  };
  let seed = 97;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // The print, on a clear layer.
  const print = sheet();
  const g = print.getContext("2d");
  const ink = "#152322",
    accent = "#96301f";
  g.textAlign = "center";
  g.strokeStyle = "#16292b";
  for (const [radius, width] of [[118, 22], [80, 5]]) {
    g.lineWidth = width;
    g.beginPath();
    g.arc(512, 230, radius, 0, Math.PI * 2);
    g.stroke();
  }
  const write = (text, y, font, colour = ink) => {
    g.font = font + " Georgia, serif";
    g.fillStyle = colour;
    g.fillText(text, 512, y, 880);
  };
  const paragraph = (sentences, y, font, lead, colour) => {
    g.font = font + " Georgia, serif";
    g.fillStyle = colour;
    for (const sentence of sentences) {
      let line = "";
      for (const word of sentence.split(" ")) {
        if (g.measureText(line + " " + word).width > 870 && line) {
          g.fillText(line, 512, y);
          y += lead;
          line = word;
        } else line = line ? line + " " + word : word;
      }
      g.fillText(line, 512, y);
      y += lead * 1.25;
    }
  };
  write(text.title, 500, "700 88px");
  write(text.place, 610, "700 66px", accent);
  g.fillStyle = accent;
  g.fillRect(412, 670, 200, 7);
  paragraph(text.body, 820, "600 64px", 84, ink);
  g.fillStyle = accent;
  g.fillRect(70, 1860, 884, 120);
  write(text.hint, 1940, "700 58px", "#fff4e4");

  // Wear: soft smudges, hair scratches, trapped specks.
  const wear = (context, strength) => {
    for (let i = 0; i < 26; i++) {
      const x = random() * W,
        y = i % 2 ? H - random() * 500 : random() * H,
        r = 40 + random() * 220;
      const blot = context.createRadialGradient(x, y, 0, x, y, r);
      blot.addColorStop(0, `rgba(96,84,62,${(0.03 + 0.07 * random()) * strength})`);
      blot.addColorStop(1, "rgba(96,84,62,0)");
      context.fillStyle = blot;
      context.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 130; i++) {
      const x = random() * W,
        y = random() * H,
        turn = -0.9 + random() * 0.7,
        length = 14 + random() * random() * 240;
      context.strokeStyle = random() < 0.5 ? `rgba(255,255,255,${0.5 * strength})` : `rgba(70,66,58,${0.22 * strength})`;
      context.lineWidth = 0.6 + random() * 1.3;
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x + length * 0.5, y + length * turn * 0.4, x + length, y + length * turn * 0.7);
      context.stroke();
    }
    for (let i = 0; i < 420; i++) {
      context.fillStyle = `rgba(60,52,40,${(0.1 + 0.3 * random()) * strength})`;
      context.beginPath();
      context.arc(random() * W, random() * H, 0.6 + random() * random() * 3.2, 0, Math.PI * 2);
      context.fill();
    }
  };
  const mottle = (context, alpha) => {
    context.globalCompositeOperation = "multiply";
    context.globalAlpha = alpha;
    context.drawImage(noise(48, 170, 255), 0, 0, W, H);
    context.drawImage(noise(512, 190, 255), 0, 0, W, H);
    context.globalAlpha = 1;
    context.globalCompositeOperation = "source-over";
  };

  const colour = sheet();
  const c = colour.getContext("2d");
  c.fillStyle = "rgba(238,240,236,0.8)";
  c.fillRect(0, 0, W, H);
  c.drawImage(print, 0, 0);
  c.globalCompositeOperation = "source-atop";
  mottle(c, 0.16);
  c.globalCompositeOperation = "source-atop";
  wear(c, 1);
  c.globalCompositeOperation = "source-over";

  // Behind it two tubes: brighter down the middle, dim towards the frame.
  const glow = sheet(0.5); // soft light: half size is enough
  const l = glow.getContext("2d");
  l.fillStyle = "#8d8a80";
  l.fillRect(0, 0, W, H);
  for (const x of [330, 694]) {
    const tube = l.createLinearGradient(x - 360, 0, x + 360, 0);
    tube.addColorStop(0, "rgba(255,250,236,0)");
    tube.addColorStop(0.5, "rgba(255,250,236,0.7)");
    tube.addColorStop(1, "rgba(255,250,236,0)");
    l.fillStyle = tube;
    l.fillRect(0, 90, W, H - 180);
  }
  l.globalCompositeOperation = "multiply";
  l.drawImage(print, 0, 0);
  l.globalCompositeOperation = "source-over";
  mottle(l, 0.3);
  wear(l, 1.4);

  const map = new T.CanvasTexture(colour);
  const light = new T.CanvasTexture(glow);
  for (const texture of [map, light]) {
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 16;
  }
  return { map, light };
}

// The blind side of a light box: a service door on a sheet-steel back.
function serviceBack(group, part, coat, steel, plate) {
  const dark = new T.MeshStandardMaterial({ color: 0x07080a, roughness: 0.9 });
  part(0.93, 1.9, 0.02, 0.006, coat, 0, 1.22, -0.014);
  // Door with a shadow gap round it.
  part(0.8, 1.42, 0.004, 0.0018, dark, 0, 1.36, -0.025);
  part(0.788, 1.408, 0.012, 0.005, coat, 0, 1.36, -0.028);
  for (const y of [0.82, 1.36, 1.9]) {
    const hinge = solid(new T.CylinderGeometry(0.009, 0.009, 0.1, 20), steel, 0.4, y, -0.035);
    group.add(hinge);
  }
  // Quarter-turn lock.
  const lock = solid(new T.CylinderGeometry(0.022, 0.024, 0.012, 32).rotateX(Math.PI / 2), steel, -0.345, 1.36, -0.038);
  group.add(lock);
  part(0.022, 0.0045, 0.004, 0.0015, dark, -0.345, 1.36, -0.045);
  // Louvres under the door: a slot and a pressed hood over each.
  for (let i = 0; i < 6; i++) {
    const y = 0.36 + i * 0.038;
    part(0.46, 0.012, 0.004, 0.0018, dark, 0, y, -0.025);
    part(0.48, 0.012, 0.014, 0.005, coat, 0, y + 0.011, -0.029);
  }
  // Cable gland and a short lead into the post.
  const gland = solid(new T.CylinderGeometry(0.016, 0.016, 0.022, 6).rotateX(Math.PI / 2), steel, -0.36, 0.32, -0.035);
  const lead = new T.CatmullRomCurve3(
    [[-0.36, 0.32, -0.045], [-0.37, 0.3, -0.075], [-0.43, 0.24, -0.072], [-0.5, 0.21, -0.045], [-0.545, 0.2, -0.04]].map((p) => new T.Vector3(...p)),
  );
  group.add(gland, solid(new T.TubeGeometry(lead, 40, 0.007, 12), dark, 0, 0, 0));
  group.add(plateLabel(plate), warningLabel());
}

// A powder-coated steel frame holding the printed plastic.
export function createBoard({ text, plate }) {
  const group = new T.Group();
  const coat = new T.MeshPhysicalMaterial({
    color: 0x202527,
    metalness: 0.55,
    roughness: 0.55,
    roughnessMap: detail(noise(256, 190, 255), 3, 6),
    bumpMap: detail(noise(128, 0, 255), 4, 12),
    bumpScale: 0.35,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
  });
  const steel = new T.MeshStandardMaterial({ color: 0xb9b6ae, metalness: 1, roughness: 0.3 });
  const part = (w, h, d, round, material, x, y, z = 0) =>
    group.add(solid(new RoundedBoxGeometry(w, h, d, 4, round), material, x, y, z));
  for (const x of [-0.545, 0.545]) {
    part(0.08, 2.3, 0.11, 0.03, coat, x, 1.15);
    part(0.088, 0.02, 0.118, 0.009, steel, x, 2.305);
    part(0.24, 0.03, 0.36, 0.012, coat, x, 0.015);
    for (const z of [-0.13, 0.13]) part(0.04, 0.022, 0.04, 0.01, steel, x, 0.038, z);
  }
  // A raised frame round the plastic on both sides.
  for (const z of [-0.031, 0.031]) {
    part(1.02, 0.055, 0.028, 0.012, coat, 0, 2.183, z);
    part(1.02, 0.055, 0.028, 0.012, coat, 0, 0.257, z);
    for (const x of [-0.4825, 0.4825]) part(0.055, 1.9, 0.028, 0.012, coat, x, 1.22, z);
    for (const x of [-0.4825, 0.4825])
      for (const y of [0.257, 2.183]) {
        const screw = solid(new T.SphereGeometry(0.011, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), steel, x, y, z * 1.45);
        screw.rotation.x = (Math.sign(z) * Math.PI) / 2;
        screw.scale.y = 0.45;
        group.add(screw);
      }
  }
  const { map, light } = boardTextures(text);
  const face = new T.MeshStandardMaterial({
    map,
    color: 0xc8c8c8,
    roughness: 0.58,
    roughnessMap: detail(noise(64, 170, 255), 1, 2),
    bumpMap: detail(noise(256, 0, 255), 2, 4),
    bumpScale: 0.3,
    transparent: true,
    emissive: 0xffffff,
    emissiveMap: light,
    emissiveIntensity: 0,
  });
  // One printed face. Behind the plastic: the white tray with its two tubes.
  const front = new T.Mesh(new T.PlaneGeometry(0.915, 1.875), face);
  front.position.set(0, 1.22, 0.02);
  front.receiveShadow = true;
  front.userData.noShadow = true;
  group.add(front);
  const tray = new T.MeshStandardMaterial({ color: 0xb9b8b2, roughness: 0.6 });
  const inside = new T.Mesh(new T.PlaneGeometry(0.93, 1.88), tray);
  inside.position.set(0, 1.22, -0.002);
  group.add(inside);
  for (const x of [-0.17, 0.17]) {
    const tube = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 1.7, 16), new T.MeshStandardMaterial({ color: 0xf4f3ec, roughness: 0.25 }));
    tube.position.set(x, 1.22, 0.008);
    group.add(tube);
  }
  serviceBack(group, part, coat, steel, plate);
  tray.emissive.set(0xfff3dd);
  return { group, face, tray };
}
