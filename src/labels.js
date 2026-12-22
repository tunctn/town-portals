import * as T from "three";

export function label(width, height, w, h, draw, x, y) {
  const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
  draw(canvas.getContext("2d"));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0.15 }),
  );
  mesh.position.set(x, y, -0.0345);
  mesh.rotation.y = Math.PI;
  mesh.receiveShadow = true;
  mesh.userData.noShadow = true;
  return mesh;
}

// The address plate: what this portal is and where it leads.
export const plateLabel = ({ title, lines }) =>
  label(0.16, 0.08, 512, 256, (g) => {
    g.fillStyle = "#a9a8a2";
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#1d1f20";
    g.font = "600 40px Arial, sans-serif";
    g.fillText(title, 28, 70, 456);
    g.font = "32px Arial, sans-serif";
    lines.slice(0, 2).forEach((line, i) => g.fillText(line, 28, 134 + i * 56, 456));
  }, -0.2, 0.83);

export const warningLabel = () =>
  label(0.09, 0.08, 288, 256, (g) => {
    g.fillStyle = "#e2b31c";
    g.beginPath();
    g.moveTo(144, 8);
    g.lineTo(282, 248);
    g.lineTo(6, 248);
    g.closePath();
    g.fill();
    g.lineWidth = 12;
    g.strokeStyle = "#151515";
    g.stroke();
    g.fillStyle = "#151515";
    g.beginPath();
    for (const [i, [x, y]] of [[160, 78], [108, 168], [142, 160], [118, 226], [184, 134], [150, 142]].entries())
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    g.fill();
  }, 0.24, 0.83);

