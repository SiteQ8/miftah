// The inventory of a scan: one row for each algorithm, with every place it was found in.
//
// It reads nothing from the disk, so the console counts with the same code.

import { lookup, CLASSICAL, QUANTUM } from './catalog.js';
import { SEVERITY_WEIGHT } from './severity.js';

// Fold findings into one row per algorithm. This is what the CBOM and the
// risk model both consume.
export function inventory(findings) {
  const assets = new Map();

  for (const finding of findings) {
    // A finding is only an inventory entry if it names something cryptographic.
    // Disabled certificate verification is a real problem, but it is not an
    // asset, and putting it in the CBOM would be a category error.
    const name = finding.algorithm || finding.mode || finding.materialType || finding.protocol;
    if (!name) continue;

    const bucket = finding.bits ? `${name}-${finding.bits}` : name;
    if (!assets.has(bucket)) {
      const meta = lookup(finding.algorithm) || {};
      const label = finding.assetLabel || meta.name || name;
      assets.set(bucket, {
        id: bucket,
        name: finding.bits ? `${label} ${finding.bits}` : label,
        algorithm: finding.algorithm,
        mode: finding.mode || null,
        protocol: finding.protocol || null,
        materialType: finding.materialType || null,
        primitive: finding.assetPrimitive || meta.primitive || 'unknown',
        classical: finding.classical || meta.classical || CLASSICAL.ACCEPTABLE,
        quantum: finding.quantum || meta.quantum || QUANTUM.UNKNOWN,
        nistLevel: meta.nistLevel || 0,
        oid: meta.oid || null,
        replacement: meta.replacement || null,
        note: meta.note || '',
        bits: finding.bits || null,
        functions: meta.functions || [],
        severity: finding.severity,
        occurrences: []
      });
    }
    const asset = assets.get(bucket);
    if (SEVERITY_WEIGHT[finding.severity] > SEVERITY_WEIGHT[asset.severity]) {
      asset.severity = finding.severity;
    }
    // One low count among good ones makes the row of PBKDF2 weak.
    if (finding.algorithm === 'PBKDF2' && finding.classical === CLASSICAL.WEAK) asset.classical = CLASSICAL.WEAK;
    asset.occurrences.push({
      file: finding.file,
      line: finding.line,
      rule: finding.rule,
      detail: finding.detail || undefined
    });
  }

  return [...assets.values()].sort(
    (a, b) => SEVERITY_WEIGHT[b.severity] - SEVERITY_WEIGHT[a.severity] || b.occurrences.length - a.occurrences.length
  );
}

export function countBySeverity(findings) {
  const counts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const finding of findings) counts[finding.severity] += 1;
  return counts;
}

export default inventory;
