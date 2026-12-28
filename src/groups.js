// The verdict on a cipher suite and on a key exchange group, by its name.

import { CLASSICAL, QUANTUM, gradeModulus } from './catalog.js';

export function classifySuite(name) {
  if (!name) return { severity: 'low', quantum: QUANTUM.UNKNOWN, notes: [] };
  const upper = name.toUpperCase();
  const notes = [];
  let severity = 'info';
  let quantum = QUANTUM.RESISTANT;

  if (/NULL|EXPORT|ANON|_ADH_|_AECDH_/.test(upper)) {
    notes.push('No confidentiality or no authentication.');
    severity = 'critical';
  }
  if (/RC4/.test(upper)) {
    notes.push('RC4 keystream bias.');
    severity = 'critical';
  }
  if (/3DES|DES_CBC/.test(upper)) {
    notes.push('64-bit block, exposed to Sweet32.');
    severity = 'high';
  }
  if (/_CBC_/.test(upper)) {
    notes.push('CBC construction. Prefer an AEAD suite.');
    if (severity === 'info') severity = 'medium';
  }
  if (/_MD5|_SHA(?![0-9])/.test(upper)) {
    notes.push('Legacy MAC digest.');
    if (severity === 'info' || severity === 'medium') severity = 'high';
  }
  if (/AES_128/.test(upper)) {
    notes.push('AES-128 leaves about 64 bits against Grover.');
    quantum = QUANTUM.WEAKENED;
    if (severity === 'info') severity = 'low';
  }
  if (/ECDHE|DHE|_DH_/.test(upper) && !/MLKEM|KYBER/.test(upper)) {
    notes.push('Classical key agreement. Session keys captured today are readable once Shor runs.');
    quantum = QUANTUM.BROKEN;
    if (severity === 'info' || severity === 'low') severity = 'medium';
  }
  if (/MLKEM|KYBER/.test(upper)) {
    notes.push('Post quantum key establishment in the suite.');
    quantum = QUANTUM.RESISTANT;
  }

  return { severity, quantum, notes };
}

export function classifyGroup(group) {
  if (!group) return { severity: 'low', quantum: QUANTUM.UNKNOWN, note: 'Key exchange group not reported.' };
  const upper = group.toUpperCase();
  if (/MLKEM|KYBER/.test(upper)) {
    return { severity: 'info', quantum: QUANTUM.RESISTANT, note: 'Hybrid post quantum group. This is the destination.' };
  }
  if (/X25519|P-?256|P-?384|P-?521|SECP|ECDH/.test(upper)) {
    return {
      severity: 'high',
      quantum: QUANTUM.BROKEN,
      note: 'Classical group. Any recorded session is decryptable once a quantum computer of the right size exists.'
    };
  }
  if (/^DH/.test(upper)) {
    const [bits] = upper.match(/\d+/) || [];
    return {
      severity: 'high',
      classical: bits ? gradeModulus(Number(bits)).classical : CLASSICAL.ACCEPTABLE,
      quantum: QUANTUM.BROKEN,
      note: 'Finite field group. Same exposure, slower handshake.'
    };
  }
  return { severity: 'medium', quantum: QUANTUM.UNKNOWN, note: 'Group not recognised.' };
}
