// What the scan found, and what it could not see.

import { SEVERITY_WEIGHT } from '../severity.js';
import { severityColour, readableOn } from '../theme.js';
import { band } from '../risk.js';
import { cased, e, note, places, quiet, system as whole, table, tabs, tongue, verdict } from './parts.js';

const MOST = 400;
const word = (group, value) => tongue.report[group][value] || value;
export const chip = (severity) => {
  const background = severityColour(severity);
  return `<span class="chip" style="background:${background};color:${readableOn(background)}">${cased(word('severity', severity))}</span>`;
};
export const risk = (score) => `<span class="risk"><i><b style="width:${score}%;background:${severityColour(band(score) === 'none' ? 'low' : band(score))}"></b></i><span>${score}</span></span>`;

const inSystem = (state) => (item) => !state.system || item.system === state.system || String(item.file || item.source || '').startsWith(`${state.system}/`);
const matches = (state, ...texts) => !state.filter || texts.filter(Boolean).join(' ').toLowerCase().includes(state.filter);
const place = (item) => (item.line ? `${item.file}:${item.line}` : item.file);

function lists({ estate, assets, summary, result }, state) {
  const here = inSystem(state);
  const { say, told } = tongue;
  const own = (list) => (list || []).filter(here);
  return {
    systems: summary.systems.filter((system) => (!state.system || system.name === state.system) && matches(state, system.name, told(system.owner), told(system.data), system.supplier)),
    cryptography: assets(state.system).filter((asset) => matches(state, asset.name, asset.primitive, asset.replacement, tongue.rtl ? say(asset.name) : '')),
    findings: own(estate.findings).filter((finding) => finding.severity !== 'info' && matches(state, finding.title, finding.file, finding.rule, tongue.rtl ? say(finding.title) : ''))
      .sort((a, b) => (SEVERITY_WEIGHT[b.severity] || 0) - (SEVERITY_WEIGHT[a.severity] || 0)),
    certificates: own(estate.certificates).filter((cert) => cert && !cert.error && matches(state, cert.subject, cert.source, cert.publicKey && cert.publicKey.name, cert.signatureAlgorithm)),
    keystores: own(estate.keystores).filter((store) => matches(state, store.file, store.format)),
    libraries: own(estate.dependencies).filter((library) => matches(state, library.name, library.ecosystem, library.manifest)),
    servers: [...own(estate.endpoints), ...own(estate.sshEndpoints)].filter((server) => matches(state, server.endpoint)),
    gaps: result.violations.filter((one) => one.policy === 'inventory' && here(one) && matches(state, one.system, one.item))
  };
}

const TABS = ['systems', 'cryptography', 'findings', 'certificates', 'keystores', 'libraries', 'servers', 'gaps'];

export function discoverView(model, state, tab = 'systems') {
  const { ui, words, put } = tongue;
  const own = ui.discover;
  const all = lists(model, { filter: '', system: '' });
  // A tab with nothing in it is left out, but the first two and the gaps always answer.
  const shown = TABS.filter((id) => all[id].length || ['systems', 'cryptography', 'gaps', tab].includes(id)).filter((id) => id !== 'systems' || model.described);
  const current = shown.includes(tab) ? tab : shown[0];
  const systems = model.estate.estate.systems;
  const algorithms = own.algorithms(all.cryptography.length);
  const title = model.described || systems.length > 1 ? own.title(algorithms, tongue.lang === 'ar' ? tongue.words.count.systems(systems.length).replace('نظامان', 'نظامين') : words.count.systems(systems.length)) : `${algorithms}`;
  return `<header class="view-head"><div><h1 tabindex="-1">${put(title)}</h1><p class="lead">${put(model.result.unread.length ? own.unread(words.count.systems(model.result.unread.length)) : own.full)}</p></div></header>
${tabs('discover', shown.map((id) => ({ id, label: own.tab[id], count: all[id].length })), current)}
<div class="filters"><label class="field search"><span class="hidden">${e(own.filterLabel)}</span><input type="search" id="search" data-on="search" value="${e(state.filter)}" placeholder="${e(own.filter)}" autocomplete="off"></label>
${systems.length > 1 ? `<label class="field inline"><span>${e(own.system)}</span><select id="system" data-on="system"><option value="">${e(own.allSystems)}</option>${systems.map((system) => `<option${system.name === state.system ? ' selected' : ''}>${e(system.name)}</option>`).join('')}</select></label>` : ''}</div>
<div id="found" data-region="found">${foundRegion(model, state, current)}</div>`;
}

export function foundRegion(model, state, tab) {
  const { ui, words, put, say, report } = tongue;
  const own = ui.discover;
  const { col } = own;
  const all = lists(model, state)[tab] || [];
  const list = all.slice(0, MOST);
  const more = all.length > list.length ? `<p class="help">${put(own.first(list.length, all.length))}</p>` : '';
  const empty = state.filter || state.system ? own.none : tab === 'gaps' ? own.gapsNone : own.nothing;
  const draw = (columns, row, name) => `${more}${table(columns, list.map(row), { name, empty })}`;

  if (tab === 'systems') {
    const serves = (name) => model.result.services.filter((service) => !service.derived && service.systems.includes(name)).map((service) => tongue.own(service.name)).join(words.comma);
    return draw([
      { head: col.system, wide: '18%', phone: 'line' }, { head: col.owner, wide: '15%', phone: 'named' }, { head: col.data, wide: '19%', phone: 'line named' }, { head: col.read, wide: '10%', phone: 'named' },
      { head: col.algorithms, wide: '12%', phone: 'named' }, { head: col.broken, wide: '14%', phone: 'named' }, { head: col.weak, phone: 'named' }
    ], (system) => {
      const unread = !system.assets && !system.steps.seen;
      return [
        `<strong>${whole(system.name)}</strong>${serves(system.name) ? note(serves(system.name)) : ''}`,
        system.owner ? tongue.own(system.owner) : `<span class="warn">${cased(own.noOwner)}</span>`,
        system.data ? tongue.own(system.data) : quiet(cased(own.noOwner)),
        unread ? `<span class="warn">${cased(own.read.none)}</span>` : system.steps.seen ? cased(own.read.full) : `<span class="warn">${cased(own.read.part)}</span>`,
        unread ? '' : String(system.assets), unread ? '' : String(system.broken), unread ? '' : system.weakToday ? `<span class="bad">${system.weakToday}</span>` : '0'
      ];
    }, 'systems');
  }
  if (tab === 'cryptography') {
    const scored = new Map(model.risk(state.system).assets.map((item) => [item.id, item.score]));
    list.sort((a, b) => (scored.get(b.id) || 0) - (scored.get(a.id) || 0) || (b.occurrences || []).length - (a.occurrences || []).length);
    return draw([
      { head: report.colAsset, wide: '27%', phone: 'line' }, { head: report.colPrimitive, wide: '13%', phone: 'named' }, { head: report.colClassical, wide: '12%', phone: 'named' }, { head: report.colQuantum, wide: '12%', phone: 'named' },
      { head: report.colRisk, wide: '10%', phone: 'named' }, { head: report.colUses, wide: '8.5%', phone: 'named' }, { head: report.colTarget, phone: 'line named' }
    ], (asset) => [
      `<strong class="asset-name">${say(asset.name)}</strong>${asset.note ? `<span class="note asset-note">${say(asset.note)}</span>` : ''}`,
      cased(word('primitive', asset.primitive)), cased(word('classical', asset.classical)), verdict(word('quantum', asset.quantum), asset.quantum),
      risk(scored.get(asset.id) || 0), String((asset.occurrences || []).length), tongue.tell(asset.replacement || '')
    ], 'inventory');
  }
  if (tab === 'findings') {
    return draw([
      { head: report.colSeverity, wide: '12%' }, { head: report.colFinding, wide: '27%', phone: 'line' }, { head: report.colLocation, wide: '24%', phone: 'line' }, { head: report.colAdvice, phone: 'line' }
    ], (finding) => [chip(finding.severity), `<strong>${say(finding.title)}</strong>${finding.detail ? note(say(finding.detail)) : ''}`, places([place(finding)]), say(finding.advice || '')], 'findings');
  }
  if (tab === 'certificates') {
    const year = model.profile.crqcYear;
    return draw([
      { head: col.name, wide: '30%', phone: 'line' }, { head: col.key, wide: '14%', phone: 'named' }, { head: col.signature, wide: '24%', phone: 'named' }, { head: report.colQuantum, wide: '14%', phone: 'named' }, { head: col.ends, phone: 'named' }
    ], (cert) => {
      const ends = new Date(cert.validTo);
      const gone = ends < model.now;
      return [
        `<strong><bdi>${e(String(cert.subject || '').split('\n').pop().replace(/^CN=/, ''))}</bdi></strong>${note(places([cert.source]))}`,
        put((cert.publicKey && cert.publicKey.name) || ''), put(cert.signatureAlgorithm || ''), verdict(word('quantum', cert.quantum), cert.quantum),
        `<span class="${gone ? 'bad' : ends.getUTCFullYear() >= year && cert.quantum === 'broken' ? 'warn' : ''}">${e(tongue.day(ends.toISOString()))}</span>${gone ? note(cased(own.gone)) : ''}`
      ];
    }, 'certificates');
  }
  if (tab === 'keystores') {
    return draw([
      { head: col.file, wide: '40%', phone: 'line' }, { head: col.format, wide: '14%', phone: 'named' }, { head: col.holds, wide: '26%', phone: 'named' }, { head: col.state, phone: 'line' }
    ], (store) => [places([store.file]), put(store.format || ''), e([own.keys(store.privateKeys || 0), own.certs(store.certificates || 0)].join(words.comma)), store.locked ? `<span class="warn">${cased(own.closed)}</span>${store.reason ? note(say(store.reason)) : ''}` : cased(own.opened)], 'keystores');
  }
  if (tab === 'libraries') {
    return draw([
      { head: col.library, wide: '24%', phone: 'line' }, { head: col.version, wide: '14%', phone: 'named' }, { head: report.colQuantum, wide: '14%', phone: 'named' }, { head: report.colAdvice, phone: 'line' }
    ], (library) => [`<strong><bdi dir="ltr">${e(library.name)}</bdi></strong>${note(places([library.manifest]))}`, `<bdi dir="ltr">${e(library.version || '')}</bdi>`, verdict(word('quantum', library.quantum), library.quantum), say(library.advice || '')], 'libraries');
  }
  if (tab === 'servers') {
    return draw([
      { head: col.server, wide: '32%', phone: 'line' }, { head: col.state, wide: '16%', phone: 'named' }, { head: col.agreed, phone: 'line named' }
    ], (server) => [`<strong><bdi dir="ltr">${e(server.endpoint)}</bdi></strong>${note(whole(server.system))}`, server.reachable ? cased(own.answered) : `<span class="warn">${cased(own.silent)}</span>`,
      server.negotiated ? put([server.negotiated.version, server.negotiated.cipher, server.negotiated.group].filter(Boolean).join(' ')) : server.algorithms ? put((server.algorithms.kex || []).slice(0, 3).join(' ')) : ''], 'servers');
  }
  return draw([{ head: col.system, wide: '24%', phone: 'line' }, { head: col.what, phone: 'line' }], (one) => [`<strong>${whole(one.system)}</strong>`, model.what(one)], 'gaps');
}
