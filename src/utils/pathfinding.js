// A* pathfinding over the campus location graph.
export function findPath(startId, endId, locations, paths) {
  if (startId === endId) return { path: [startId], distance: 0 };

  const graph = {};
  locations.forEach(loc => { graph[loc.id] = []; });
  paths.forEach(path => {
    graph[path.from].push({ id: path.to, distance: path.distance });
    graph[path.to].push({ id: path.from, distance: path.distance });
  });

  const openSet = [{ id: startId, g: 0, f: 0, parent: null }];
  const closedSet = new Set();
  const gScores = { [startId]: 0 };

  const heuristic = (id1, id2) => {
    const loc1 = locations.find(l => l.id === id1);
    const loc2 = locations.find(l => l.id === id2);
    return Math.sqrt((loc2.x - loc1.x) ** 2 + (loc2.y - loc1.y) ** 2);
  };

  while (openSet.length > 0) {
    openSet.sort((a, b) => a.f - b.f);
    const current = openSet.shift();

    if (current.id === endId) {
      const path = [];
      let node = current;
      let totalDistance = 0;

      while (node) {
        path.unshift(node.id);
        if (node.parent) {
          const parentId = node.parent.id;
          const nodeId = node.id;
          const edge = paths.find(p =>
            (p.from === parentId && p.to === nodeId) ||
            (p.to === parentId && p.from === nodeId)
          );
          totalDistance += edge.distance;
        }
        node = node.parent;
      }
      return { path, distance: totalDistance };
    }

    closedSet.add(current.id);
    const neighbors = graph[current.id] || [];
    neighbors.forEach(neighbor => {
      if (closedSet.has(neighbor.id)) return;
      const tentativeG = current.g + neighbor.distance;
      if (tentativeG < (gScores[neighbor.id] || Infinity)) {
        gScores[neighbor.id] = tentativeG;
        const f = tentativeG + heuristic(neighbor.id, endId);
        const existingNode = openSet.find(n => n.id === neighbor.id);
        if (existingNode) {
          existingNode.g = tentativeG;
          existingNode.f = f;
          existingNode.parent = current;
        } else {
          openSet.push({ id: neighbor.id, g: tentativeG, f, parent: current });
        }
      }
    });
  }
  return null;
}

export function getDirection(fromLoc, toLoc) {
  const dx = toLoc.x - fromLoc.x;
  const dy = toLoc.y - fromLoc.y;
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  if (angle >= -22.5 && angle < 22.5) return "East";
  if (angle >= 22.5 && angle < 67.5) return "Southeast";
  if (angle >= 67.5 && angle < 112.5) return "South";
  if (angle >= 112.5 && angle < 157.5) return "Southwest";
  if (angle >= 157.5 || angle < -157.5) return "West";
  if (angle >= -157.5 && angle < -112.5) return "Northwest";
  if (angle >= -112.5 && angle < -67.5) return "North";
  if (angle >= -67.5 && angle < -22.5) return "Northeast";
  return "straight";
}

export function getEdgeDistance(fromLoc, toLoc, paths) {
  const path = paths.find(p =>
    (p.from === fromLoc.id && p.to === toLoc.id) ||
    (p.to === fromLoc.id && p.from === toLoc.id)
  );
  return path ? path.distance : 0;
}
