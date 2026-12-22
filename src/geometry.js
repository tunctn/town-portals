import * as T from "three";

// Cross-section [radius, z] revolved about the screen axis, with rounded corners.
export function ring(corners, segments = 192) {
  const points = [];
  for (let i = 0; i < corners.length; i++) {
    const [r, z, round = 0] = corners[i];
    const here = new T.Vector2(r, z);
    if (!round || i === 0 || i === corners.length - 1) {
      points.push(here);
      continue;
    }
    const from = new T.Vector2(corners[i - 1][0], corners[i - 1][1]).sub(here);
    const to = new T.Vector2(corners[i + 1][0], corners[i + 1][1]).sub(here);
    const a = from.setLength(Math.min(round, from.length() / 2)).add(here);
    const b = to.setLength(Math.min(round, to.length() / 2)).add(here);
    points.push(...new T.QuadraticBezierCurve(a, here, b).getPoints(10));
  }
  return new T.LatheGeometry(points, segments).rotateX(Math.PI / 2);
}

export function solid(geometry, material, x, y, z) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// Seeded noise for paper tooth and powder coat, so every visit looks alike.
export function noise(size, low, high) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  const image = g.createImageData(size, size);
  let seed = 41;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = low + (seed / 2147483647) * (high - low);
    image.data.set([v, v, v, 255], i);
  }
  g.putImageData(image, 0, 0);
  return canvas;
}

export function detail(canvas, x, y) {
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(x, y);
  texture.anisotropy = 8;
  return texture;
}

