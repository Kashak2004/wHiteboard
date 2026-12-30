/**
 * Local Magic Shape Auto-Snap recognizer (zero API calls).
 * Converts a rough freehand stroke into clean geometric points
 * for Lines, Circles/Ellipses, Rectangles/Squares, and Triangles.
 */

function dist(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function pathLength(pts) {
  let len = 0;
  for (let i = 1; i < pts.length; i += 1) {
    len += dist(pts[i - 1], pts[i]);
  }
  return len;
}

function getBounds(pts) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
  };
}

function interpolateSegment(a, b, steps, style) {
  const out = [];
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    out.push({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      color: style.color,
      size: style.size,
    });
  }
  return out;
}

function perpDist(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function simplifyRDP(pts, epsilon) {
  if (pts.length <= 2) return pts;
  let maxD = 0;
  let idx = 0;
  const start = pts[0];
  const end = pts[pts.length - 1];

  for (let i = 1; i < pts.length - 1; i += 1) {
    const d = perpDist(pts[i], start, end);
    if (d > maxD) {
      maxD = d;
      idx = i;
    }
  }

  if (maxD > epsilon) {
    const left = simplifyRDP(pts.slice(0, idx + 1), epsilon);
    const right = simplifyRDP(pts.slice(idx), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [start, end];
}

export function detectAndSnapShape(stroke) {
  if (!stroke?.start || !Array.isArray(stroke.points) || stroke.points.length < 8) {
    return null;
  }

  const lastPt = stroke.points[stroke.points.length - 1];
  // Never auto-snap eraser strokes
  if (lastPt.color === "white") return null;

  const style = {
    color: lastPt.color || "black",
    size: typeof lastPt.size === "number" ? lastPt.size : 5,
  };

  const allPts = [stroke.start, ...stroke.points];
  const totalLen = pathLength(allPts);
  if (totalLen < 45) return null;

  const bounds = getBounds(allPts);
  const diag = Math.hypot(bounds.width, bounds.height);
  if (diag < 30) return null;

  const endGap = dist(allPts[0], allPts[allPts.length - 1]);

  // 1. Straight Line
  if (endGap / totalLen > 0.91) {
    const a = allPts[0];
    const b = allPts[allPts.length - 1];
    return {
      shape: "Line",
      stroke: {
        start: { x: a.x, y: a.y },
        points: interpolateSegment(a, b, 12, style),
      },
    };
  }

  // Only test closed shapes if start & end are reasonably close
  const isClosed = endGap < Math.max(28, diag * 0.36);
  if (!isClosed) return null;

  // 2. Circle / Ellipse
  const rx = bounds.width / 2;
  const ry = bounds.height / 2;
  if (rx > 12 && ry > 12) {
    let normErrorSum = 0;
    for (const p of allPts) {
      const nx = (p.x - bounds.cx) / rx;
      const ny = (p.y - bounds.cy) / ry;
      const r = Math.hypot(nx, ny);
      normErrorSum += Math.abs(r - 1);
    }
    const avgEllipseErr = normErrorSum / allPts.length;

    if (avgEllipseErr < 0.17) {
      const isCircle = Math.abs(rx - ry) / Math.max(rx, ry) < 0.22;
      const finalRx = isCircle ? (rx + ry) / 2 : rx;
      const finalRy = isCircle ? (rx + ry) / 2 : ry;
      const segments = 48;
      const start = {
        x: bounds.cx + finalRx,
        y: bounds.cy,
      };
      const points = [];
      for (let i = 1; i <= segments; i += 1) {
        const angle = (i / segments) * Math.PI * 2;
        points.push({
          x: bounds.cx + Math.cos(angle) * finalRx,
          y: bounds.cy + Math.sin(angle) * finalRy,
          color: style.color,
          size: style.size,
        });
      }
      return {
        shape: isCircle ? "Circle" : "Ellipse",
        stroke: { start, points },
      };
    }
  }

  // 3. Rectangle / Square
  if (bounds.width > 20 && bounds.height > 20) {
    let edgeDistSum = 0;
    for (const p of allPts) {
      const dLeft = Math.abs(p.x - bounds.minX);
      const dRight = Math.abs(p.x - bounds.maxX);
      const dTop = Math.abs(p.y - bounds.minY);
      const dBottom = Math.abs(p.y - bounds.maxY);
      edgeDistSum += Math.min(dLeft, dRight, dTop, dBottom);
    }
    const avgEdgeDist = edgeDistSum / allPts.length;

    if (avgEdgeDist / diag < 0.085) {
      const ratio = Math.abs(bounds.width - bounds.height) / Math.max(bounds.width, bounds.height);
      let x0 = bounds.minX;
      let y0 = bounds.minY;
      let w = bounds.width;
      let h = bounds.height;

      if (ratio < 0.18) {
        const side = (w + h) / 2;
        x0 = bounds.cx - side / 2;
        y0 = bounds.cy - side / 2;
        w = side;
        h = side;
      }

      const c1 = { x: x0, y: y0 };
      const c2 = { x: x0 + w, y: y0 };
      const c3 = { x: x0 + w, y: y0 + h };
      const c4 = { x: x0, y: y0 + h };

      return {
        shape: ratio < 0.18 ? "Square" : "Rectangle",
        stroke: {
          start: c1,
          points: [
            ...interpolateSegment(c1, c2, 8, style),
            ...interpolateSegment(c2, c3, 8, style),
            ...interpolateSegment(c3, c4, 8, style),
            ...interpolateSegment(c4, c1, 8, style),
          ],
        },
      };
    }
  }

  // 4. Triangle via RDP simplification
  const simplified = simplifyRDP(allPts, diag * 0.12);
  if (simplified.length === 4) {
    const v1 = simplified[0];
    const v2 = simplified[1];
    const v3 = simplified[2];
    if (dist(v1, v2) > 20 && dist(v2, v3) > 20 && dist(v3, v1) > 20) {
      return {
        shape: "Triangle",
        stroke: {
          start: { x: v1.x, y: v1.y },
          points: [
            ...interpolateSegment(v1, v2, 8, style),
            ...interpolateSegment(v2, v3, 8, style),
            ...interpolateSegment(v3, v1, 8, style),
          ],
        },
      };
    }
  }

  return null;
}
