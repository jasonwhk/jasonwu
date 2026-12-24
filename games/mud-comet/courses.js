// The eight courses. Each is a line of pen moves: see Builder in sim.js.
// ramp = curved kicker with a sheer drop, gap = pit, plat = high road, item N = nitro, item T = +5 seconds.
globalThis.COURSES = [
  { name: 'MEADOW MILE', theme: 'hills', build: b => b
    .flat(320).hill(120, 14).flat(120).item('N', 60, 14).flat(100).ramp(52, 20).flat(220)
    .whoops(4, 56, 8).flat(150).table(56, 26, 70).flat(170).item('N', -90, 14)
    .flat(110).loop(24).flat(200).log().flat(180).ramp(56, 24).plat(70, 200, 52).item('T', 150, 66).item('N', 200, 66).flat(360)
    .ramp(48, 18, 18).gap(44).flat(260).hill(160, 30).flat(100).whoops(3, 64, 10).flat(140).ramp(60, 28).flat(300) },
  { name: 'QUARRY HOP', theme: 'hills', build: b => b
    .flat(280).rise(90, 40).flat(60).fall(80, 50).flat(80).item('N', 0, 14).flat(120).ramp(50, 20).gap(50).flat(200)
    .mud(90).flat(150).log().flat(130).log().flat(160).fall(140, 60).flat(26).loop(26).flat(190).item('N', -60, 14)
    .ramp(56, 24).gap(84).flat(220).whoops(5, 52, 9).flat(120).rise(70, 30).flat(40).ramp(44, 18, 70).item('T', 60, 60).flat(260)
    .table(50, 24, 50).flat(60).table(50, 28, 60).flat(180).ramp(50, 20).gap(52).flat(280) },
  { name: 'CACTUS RUN', theme: 'desert', build: b => b
    .flat(300).whoops(6, 60, 11).flat(120).item('N', 0, 14).ramp(56, 25).plat(80, 260, 56).item('N', 170, 70).item('N', 230, 70).item('T', 300, 70)
    .flat(60).mud(120).flat(80).log().flat(200).ramp(50, 21).gap(60, -10).flat(240).loop(26).flat(80).item('N', 0, 14).flat(130).loop(26).flat(220)
    .hill(200, 44).flat(80).log().flat(140).fall(100, 40).flat(60).ramp(60, 28).gap(100, 10).flat(240).whoops(4, 72, 13).flat(160).mud(80).flat(120)
    .ramp(56, 26).flat(320) },
  { name: 'MESA LEAP', theme: 'desert', build: b => b
    .flat(280).item('N', 0, 14).flat(60).rise(80, 36).ramp(44, 16).gap(56).flat(200).ramp(44, 16).gap(56, 10).flat(200).ramp(48, 20).gap(70, 20).flat(200)
    .item('N', 0, 14).fall(120, 54).flat(24).loop(28).flat(200).table(60, 34, 40).table(60, 34, 40).flat(150).log().flat(130)
    .ramp(60, 28).plat(110, 180, 62).item('N', 190, 76).item('T', 240, 76).flat(80).mud(150).flat(200).rise(120, 60).flat(80)
    .ramp(52, 22, 82).item('N', 90, 60).flat(300).whoops(5, 60, 12).flat(140).ramp(56, 26).gap(96).flat(320) },
  { name: 'PINE DROP', theme: 'pines', build: b => b
    .flat(260).rise(200, 90).flat(80).item('N', -30, 14).fall(120, 40).flat(50).fall(120, 60).flat(20).loop(26).flat(180).log().flat(110).log().flat(110).log().flat(170)
    .ramp(50, 21).gap(58, 14).flat(180).mud(100).flat(120).whoops(4, 50, 9).flat(100).item('N', 0, 14).flat(60)
    .ramp(56, 25).plat(80, 150, 54).plat(290, 170, 70).item('N', 150, 68).item('T', 370, 84).flat(130).mud(120).flat(70).log().flat(200)
    .fall(90, 40).ramp(60, 30).gap(110, 16).flat(260).hill(150, 36).hill(150, 36).flat(140).loop(28).flat(260) },
  { name: 'NIGHT SHIFT', theme: 'night', build: b => b
    .flat(280).ramp(48, 19).gap(48).flat(150).ramp(48, 19).gap(52).flat(180).item('N', 0, 14).log().flat(130).whoops(6, 48, 10).flat(140)
    .rise(80, 40).ramp(46, 18, 66).flat(230).loop(26).flat(70).item('N', 0, 14).flat(110).loop(28).flat(200).mud(140).flat(60).log().flat(190)
    .ramp(60, 28).plat(90, 120, 56).plat(250, 120, 74).plat(410, 150, 60).item('N', 150, 70).item('N', 310, 88).item('T', 480, 74).flat(200).log().flat(130).mud(110).flat(200)
    .table(54, 30, 36).flat(130).ramp(56, 26).gap(104).flat(200).item('N', -40, 14).ramp(52, 22).gap(72).flat(300) },
  { name: 'BIG TOP BOWL', theme: 'stadium', build: b => b
    .flat(260).whoops(8, 44, 10).flat(110).item('N', 0, 14).table(50, 30, 60).flat(80).table(50, 30, 60).flat(140).ramp(60, 30).item('N', 110, 66).flat(330)
    .loop(24).flat(90).item('N', 0, 14).flat(60).loop(26).flat(90).item('N', 0, 14).flat(60).loop(28).flat(200)
    .ramp(52, 22).gap(66).flat(150).log().flat(100).log().flat(100).log().flat(160).mud(110).flat(140)
    .ramp(60, 30).plat(100, 220, 60).item('T', 200, 74).item('N', 270, 74).flat(420).whoops(5, 70, 15).flat(140).ramp(60, 30).gap(116).flat(320) },
  { name: 'COMET TAIL', theme: 'night', build: b => b
    .flat(260).item('N', 0, 14).fall(140, 60).flat(20).loop(28).flat(180).ramp(56, 26).gap(100, -10).flat(200).log().flat(100).mud(130).flat(130).item('N', 0, 14)
    .rise(100, 50).ramp(46, 18).gap(60).flat(150).ramp(46, 18).gap(64, 12).flat(170).whoops(5, 56, 12).flat(120).ramp(52, 22, 74).item('N', 100, 60).flat(260)
    .loop(26).flat(110).loop(28).flat(160).log().flat(90).log().flat(170).ramp(60, 30).plat(110, 130, 60).plat(290, 130, 80).plat(470, 160, 64).item('N', 170, 74).item('N', 350, 94).item('T', 550, 78)
    .flat(120).mud(160).flat(100).log().flat(260).table(56, 32, 40).table(56, 32, 40).flat(150).ramp(60, 30).gap(120, 10).flat(240).item('N', -80, 14)
    .fall(120, 50).flat(24).loop(28).flat(120).ramp(64, 34).flat(380) },
].map(c => Object.assign(c.build(new Sim.Builder()).done(), { name: c.name, theme: c.theme }));
