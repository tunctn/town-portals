import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ring, solid } from "./geometry.js";
import { label, plateLabel } from "./labels.js";

export const R = 1.5; // outer radius of the ring, metres

// The back of the drum: cast panel with two grooves, a bolted service hatch,
// louvres and a type plate.
export function backCover(wheel, shell, dark, { plate, sticker }) {
  const groove = (r) => [[r, -0.42, 0.008], [r + 0.012, -0.398], [r + 0.03, -0.398], [r + 0.042, -0.42, 0.008]];
  wheel.add(solid(ring([[0.001, -0.42], ...groove(0.66), ...groove(1.08), [R - 0.2, -0.42, 0.07], [R - 0.14, -0.34]]), shell, 0, 0, 0));
  const steel = new T.MeshStandardMaterial({ color: 0x8e8c86, metalness: 1, roughness: 0.34 });
  const brushed = document.createElement("canvas");
  brushed.width = brushed.height = 512;
  const g = brushed.getContext("2d");
  g.scale(0.5, 0.5); // drawn in 1024 units
  g.fillStyle = "#808080";
  g.fillRect(0, 0, 1024, 1024);
  let seed = 11;
  for (let r = 2; r < 512; r += 1.6) {
    seed = (seed * 16807) % 2147483647;
    const v = 70 + (seed % 120);
    g.strokeStyle = `rgb(${v},${v},${v})`;
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(512, 512, r, 0, Math.PI * 2);
    g.stroke();
  }
  const rings = new T.CanvasTexture(brushed);
  rings.anisotropy = 8;
  const hatch = new T.MeshStandardMaterial({ color: 0x565a5c, metalness: 0.85, roughness: 0.6, roughnessMap: rings, bumpMap: rings, bumpScale: 0.6 });
  const door = new T.Mesh(new T.CircleGeometry(0.5, 128), hatch);
  door.rotation.y = Math.PI;
  door.position.z = -0.434;
  door.receiveShadow = true;
  wheel.add(door, solid(ring([[0.54, -0.42], [0.53, -0.445, 0.01], [0.5, -0.445, 0.008], [0.495, -0.43]]), dark, 0, 0, 0));
  const bolt = (x, y, z, size) => {
    const washer = solid(new T.CylinderGeometry(size * 1.5, size * 1.5, 0.006, 32).rotateX(Math.PI / 2), dark, x, y, z);
    const head = solid(new T.CylinderGeometry(size, size * 1.05, 0.016, 6).rotateX(Math.PI / 2), steel, x, y, z - 0.006);
    wheel.add(washer, head);
  };
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    bolt(Math.cos(a) * 0.9, Math.sin(a) * 0.9, -0.422, 0.022);
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    bolt(Math.cos(a) * 0.45, Math.sin(a) * 0.45, -0.437, 0.011);
  }
  wheel.add(solid(new RoundedBoxGeometry(0.035, 0.16, 0.03, 4, 0.013), steel, -0.34, 0, -0.456));
  for (const y of [-0.07, 0.07]) wheel.add(solid(new RoundedBoxGeometry(0.022, 0.022, 0.03, 3, 0.008), steel, -0.34, y, -0.44));
  for (let i = 0; i < 6; i++) {
    const y = -0.98 + i * 0.038;
    wheel.add(solid(new RoundedBoxGeometry(0.5, 0.012, 0.006, 2, 0.003), dark, 0, y, -0.421));
    wheel.add(solid(new RoundedBoxGeometry(0.52, 0.012, 0.018, 3, 0.005), steel, 0, y + 0.012, -0.424));
  }
  const address = plateLabel(plate);
  address.scale.setScalar(1.6);
  address.position.set(0, 0.79, -0.423);
  wheel.add(address);
  if (!sticker) return;
  const radiation = radiationSticker();
  radiation.position.set(0.25, -0.18, -0.436);
  radiation.rotation.z = 0.09;
  wheel.add(radiation);
}

// A round trefoil sticker, a little faded and scuffed.
const radiationSticker = () => {
  const mesh = label(0.24, 0.24, 512, 512, (g) => {
    g.fillStyle = "#e3b418";
    g.beginPath();
    g.arc(256, 256, 250, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 16;
    g.strokeStyle = "#161616";
    g.beginPath();
    g.arc(256, 256, 232, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#161616";
    g.beginPath();
    g.arc(256, 256, 34, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      g.beginPath();
      g.arc(256, 256, 190, a - Math.PI / 6, a + Math.PI / 6);
      g.arc(256, 256, 54, a + Math.PI / 6, a - Math.PI / 6, true);
      g.closePath();
      g.fill();
    }
    let seed = 71;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) {
      const x = random() * 512,
        y = random() * 512,
        length = 4 + random() * random() * 80;
      g.strokeStyle = `rgba(240,236,220,${0.15 + 0.35 * random()})`;
      g.lineWidth = 0.8 + random() * 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + length, y - length * 0.4 * random());
      g.stroke();
    }
  }, 0, 0);
  // Cut to the circle: the rest of the square stays clear.
  mesh.material.alphaTest = 0.5;
  return mesh;
};
