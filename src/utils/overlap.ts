import type { TimeBlock } from '../types';

export interface PositionedBlock {
  block: TimeBlock;
  columnIndex: number;
  totalColumns: number;
  hasOverlap: boolean;
}

/**
 * Computes side-by-side column positions for overlapping blocks on the same day.
 * Guarantees deterministic, crisp, non-colliding horizontal placement.
 */
export function computeOverlapLayout(blocks: TimeBlock[]): PositionedBlock[] {
  if (blocks.length === 0) return [];

  const sorted = [...blocks].sort((a, b) => {
    if (a.startMinutes !== b.startMinutes) return a.startMinutes - b.startMinutes;
    return b.durationMinutes - a.durationMinutes;
  });

  // 1. Partition into connected overlapping clusters
  const clusters: TimeBlock[][] = [];
  let currentCluster: TimeBlock[] = [];
  let clusterEnd = -1;

  for (const block of sorted) {
    const blockEnd = block.startMinutes + block.durationMinutes;
    if (currentCluster.length === 0 || block.startMinutes < clusterEnd) {
      currentCluster.push(block);
      clusterEnd = Math.max(clusterEnd, blockEnd);
    } else {
      clusters.push(currentCluster);
      currentCluster = [block];
      clusterEnd = blockEnd;
    }
  }
  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }

  // 2. Assign greedy columns within each cluster
  const result: PositionedBlock[] = [];

  for (const cluster of clusters) {
    const colEndTimes: number[] = [];
    const assignments: { block: TimeBlock; col: number }[] = [];

    for (const block of cluster) {
      let placedCol = -1;
      for (let c = 0; c < colEndTimes.length; c++) {
        if (colEndTimes[c] <= block.startMinutes) {
          placedCol = c;
          break;
        }
      }
      if (placedCol === -1) {
        placedCol = colEndTimes.length;
        colEndTimes.push(block.startMinutes + block.durationMinutes);
      } else {
        colEndTimes[placedCol] = block.startMinutes + block.durationMinutes;
      }
      assignments.push({ block, col: placedCol });
    }

    const totalColumns = colEndTimes.length;
    for (const { block, col } of assignments) {
      result.push({
        block,
        columnIndex: col,
        totalColumns,
        hasOverlap: totalColumns > 1,
      });
    }
  }

  return result;
}
