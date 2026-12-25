'use strict';
/* The cast. m: mass in GeV, q: charge, B: heavy-family count (baryon number), e/u/t: electron, muon and tau family counts.
   stop: where the particle ends in the detector. ecal: inner calorimeter, hcal: outer one, mu: goes through all of it, none: leaves nothing. */
const P = (() => {
const list = {
  'e-':  { n: 'Electron', q: -1, m: .000511, e: 1, stop: 'ecal', c: '#2fc4de', f: 'ew', y: 1897, mass: '0.51 MeV', kind: 'Lepton', about: 'The lightest thing with a charge. Every atom wears a cloud of them.' },
  'mu-': { n: 'Muon', q: -1, m: .10566, u: 1, stop: 'mu', c: '#3f82f2', f: 'ew', y: 1936, mass: '106 MeV', kind: 'Lepton', about: 'An electron that is 207 times as heavy. It lives two millionths of a second. About one a minute falls through every square centimetre of ground.' },
  'tau-':{ n: 'Tau', q: -1, m: 1.7769, t: 1, stop: 'none', c: '#5547cf', f: 'ew', y: 1975, mass: '1.78 GeV', kind: 'Lepton', about: 'The heaviest cousin of the electron. It falls apart before it can reach the first layer.' },
  've':  { n: 'Electron neutrino', q: 0, m: 0, e: 1, stop: 'none', c: '#b9ecf5', f: 'w', y: 1956, mass: 'less than a millionth of an electron', kind: 'Lepton', about: 'Feels almost nothing. Billions from the Sun pass through your thumbnail every second.' },
  'vm':  { n: 'Muon neutrino', q: 0, m: 0, u: 1, stop: 'none', c: '#bcd3fb', f: 'w', y: 1962, mass: 'tiny, not yet measured', kind: 'Lepton', about: 'The partner of the muon. Neutrinos can change from one kind into another on the way.' },
  'vt':  { n: 'Tau neutrino', q: 0, m: 0, t: 1, stop: 'none', c: '#cdc6f7', f: 'w', y: 2000, mass: 'tiny, not yet measured', kind: 'Lepton', about: 'The partner of the tau, and the last lepton to be caught.' },
  'u':   { n: 'Up quark', q: 2 / 3, m: .0022, B: 1 / 3, stop: 'jet', c: '#ffb52b', f: 'sew', y: 1968, mass: '2 MeV', kind: 'Quark', about: 'Two of these and one down quark make a proton.' },
  'd':   { n: 'Down quark', q: -1 / 3, m: .0047, B: 1 / 3, stop: 'jet', c: '#ff8a3d', f: 'sew', y: 1968, mass: '5 MeV', kind: 'Quark', about: 'Two of these and one up quark make a neutron.' },
  'c':   { n: 'Charm quark', q: 2 / 3, m: 1.27, B: 1 / 3, stop: 'jet', c: '#ff6f91', f: 'sew', y: 1974, mass: '1.27 GeV', kind: 'Quark', about: 'A heavy copy of the up quark. Two teams found it in the same month.' },
  's':   { n: 'Strange quark', q: -1 / 3, m: .093, B: 1 / 3, stop: 'jet', c: '#f0559f', f: 'sew', y: 1968, mass: '93 MeV', kind: 'Quark', about: 'Particles that carry it lived strangely long, and the name stuck.' },
  't':   { n: 'Top quark', q: 2 / 3, m: 172.6, B: 1 / 3, stop: 'jet', c: '#a3123f', f: 'sew', y: 1995, mass: '173 GeV', kind: 'Quark', about: 'The heaviest of all, as heavy as a whole atom of tungsten. It is gone before it can team up with another quark.' },
  'b':   { n: 'Bottom quark', q: -1 / 3, m: 4.18, B: 1 / 3, stop: 'jet', c: '#d92d62', f: 'sew', y: 1977, mass: '4.2 GeV', kind: 'Quark', about: 'What the Higgs turns into most often.' },
  'ph':  { n: 'Photon', q: 0, m: 0, stop: 'ecal', c: '#ffe93b', f: '', y: 1905, mass: 'none', kind: 'Force carrier', about: 'A piece of light. It carries the electromagnetic force.' },
  'g':   { n: 'Gluon', q: 0, m: 0, stop: 'jet', c: '#3fbf6a', f: 's', y: 1979, mass: 'none', kind: 'Force carrier', about: 'Carries the strong force and glues quarks together. It feels that force itself.' },
  'W-':  { n: 'W boson', q: -1, m: 80.37, stop: 'none', c: '#a765dd', f: 'ew', y: 1983, mass: '80 GeV', kind: 'Force carrier', about: 'Carries the weak force, the only one that can turn one kind of particle into another.' },
  'Z':   { n: 'Z boson', q: 0, m: 91.188, stop: 'none', c: '#8145c2', f: 'w', y: 1983, mass: '91 GeV', kind: 'Force carrier', about: 'The neutral partner of the W. Nearly a hundred times as heavy as a proton, and gone at once.' },
  'H':   { n: 'Higgs boson', q: 0, m: 125.2, stop: 'none', c: '#ff5d8f', f: 'w', y: 2012, mass: '125 GeV', kind: 'One of a kind', about: 'A ripple in the field that gives the others their mass. Predicted in 1964, found 48 years later.' },
  'p':   { n: 'Proton', q: 1, m: .93827, B: 1, stop: 'hcal', c: '#ffd9a0', bag: ['u', 'u', 'd'] },
  'n':   { n: 'Neutron', q: 0, m: .93957, B: 1, stop: 'hcal', c: '#d9d5e6', bag: ['u', 'd', 'd'] },
  'pi+': { n: 'Pion', q: 1, m: .13957, stop: 'hcal', c: '#ffe3b8', bag: ['u', 'd'] },
  'pi-': { n: 'Pion', q: -1, m: .13957, stop: 'hcal', c: '#ffe3b8', bag: ['d', 'u'] },
  'pi0': { n: 'Neutral pion', q: 0, m: .13498, stop: 'none', c: '#ece8f2', bag: ['u', 'u'] },
};
const twins = { 'e+': ['e-', 'Positron'], 'mu+': ['mu-', 'Antimuon'], 'tau+': ['tau-', 'Antitau'], 've~': ['ve', 'Electron antineutrino'], 'vm~': ['vm', 'Muon antineutrino'], 'W+': ['W-', 'W boson'], 'p~': ['p', 'Antiproton'], 'n~': ['n', 'Antineutron'], 'u~': ['u', 'Up antiquark'], 'd~': ['d', 'Down antiquark'], 's~': ['s', 'Strange antiquark'], 'c~': ['c', 'Charm antiquark'], 't~': ['t', 'Top antiquark'] };
for (const [id, [of, n]] of Object.entries(twins)) { const o = list[of]; list[id] = { ...o, n, of, anti: id !== 'W+', q: -o.q || 0, B: -o.B || 0, e: -o.e || 0, u: -o.u || 0, t: -o.t || 0 }; }
for (const id in list) list[id] = { B: 0, e: 0, u: 0, t: 0, ...list[id], id };
return list;
})();
/* The 17 in the album, in the order of the usual table. */
const ALBUM = ['u', 'c', 't', 'ph', 'd', 's', 'b', 'g', 'e-', 'mu-', 'tau-', 'Z', 've', 'vm', 'vt', 'W-', 'H'];
const FORCES = [['s', 'Strong'], ['e', 'Electromagnetic'], ['w', 'Weak']];
if (typeof module !== 'undefined') module.exports = { P, ALBUM, FORCES };
