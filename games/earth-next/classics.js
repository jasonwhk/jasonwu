// Ready-made off-road trips: where they start, the line they follow and what time of day suits them.
// t title, s what to expect, a start [name, lat, lon, country], b end [name, lat, lon, country], via points between, phase km into the 480 km day (see DAY in trip.js)
export const CLASSICS=[
 {t:'Swim the Channel',s:'From Dover to the beach at Calais, straight across the sea',a:['Dover',51.1222,1.3160,'gb'],b:['Calais',50.9655,1.8440,'fr'],via:[],phase:215},
 {t:'Grand Canyon, rim to rim',s:'Over the edge, through the Colorado and up the other side',a:['Grand Canyon',36.0660,-112.1170,'us'],b:['the North Rim',36.1985,-112.0530,'us'],via:[],phase:300},
 {t:'Over the Matterhorn',s:'From Zermatt to Italy, straight over the top',a:['Zermatt',46.0125,7.7420,'ch'],b:['Breuil-Cervinia',45.9365,7.6300,'it'],via:[[45.9768,7.6571]],phase:300},
 {t:'Dunes of the Namib',s:'Over some of the highest dunes on earth to Deadvlei',a:['Dune 45',-24.7270,15.4700,'na'],b:['Deadvlei',-24.7590,15.2925,'na'],via:[[-24.78,15.42],[-24.769,15.303]],phase:280},
 {t:'Loch Ness, end to end',s:'The whole loch by water. Look out for the monster',a:['Loch Ness',57.3950,-4.3365,'gb'],b:['Fort Augustus',57.1455,-4.6770,'gb'],via:[[57.3782,-4.3422],[57.3623,-4.3628],[57.3454,-4.3807],[57.331,-4.4051],[57.3142,-4.4235],[57.2983,-4.4441],[57.282,-4.4636],[57.2663,-4.4847],[57.2529,-4.5118],[57.2364,-4.5307],[57.222,-4.5551],[57.2067,-4.5773],[57.1906,-4.5973],[57.1749,-4.6185],[57.1597,-4.6407],[57.1486,-4.6600]],phase:165},
 {t:'Venice by Grand Canal',s:'The main street of Venice, as it should be driven',a:['Venice',45.44191,12.31622,'it'],b:['the Lido',45.4178,12.3685,'it'],phase:20,
  via:[[45.44099,12.31765],[45.44035,12.31811],[45.43901,12.31908],[45.43882,12.31953],[45.43889,12.31992],[45.43942,12.32071],[45.44054,12.32181],[45.44107,12.32259],[45.44171,12.32423],[45.44229,12.32643],[45.4424,12.32741],[45.44232,12.32907],[45.44194,12.33074],[45.44129,12.33222],[45.44058,12.33347],[45.44015,12.33451],[45.43972,12.33537],[45.43896,12.33605],[45.43837,12.33619],[45.43799,12.33586],[45.43721,12.33473],[45.43672,12.3336],[45.43589,12.33072],[45.43547,12.32921],[45.43494,12.32776],[45.43434,12.32713],[45.43302,12.32748],[45.43243,12.32768],[45.43186,12.32852],[45.43148,12.32942],[45.43125,12.33073],[45.43124,12.33202],[45.43144,12.33496],[45.43159,12.33707],[45.43143,12.34066],[45.4319,12.34192],[45.43166,12.34829],[45.42954,12.35305],[45.42664,12.35691]]},
];

// bare ground instead of grass: box [south, north, west, east], c colour, rock on steep slopes, snow line in metres, bands of rock
const LANDS=[
 {box:[35.5,37.2,-114.2,-111.5],c:[.42,.23,.13],a:.8,rock:[.46,.2,.11],snow:9e3,band:1},
 {box:[-27.5,-18,12,16.6],c:[.68,.3,.12],a:1,rock:[.62,.25,.09],snow:9e3,band:0},
 {box:[45.3,47.6,6.5,13.8],c:[.3,.3,.2],a:0,rock:[.27,.25,.24],snow:2700,band:0},
];
// the great deserts, roughly: sand and rock wherever the map shows no park, field or wood. [south, north, west, east], sand, rock
const DESERTS=[
 [[37.2,39.4,-112.2,-108.8],[.45,.22,.12],[.44,.18,.09]],
 [[31.4,37.6,-116.9,-109],[.5,.36,.24],[.3,.2,.14]],[[29,34.2,-109,-103.6],[.5,.38,.26],[.32,.24,.18]],[[23,32.4,-116.4,-109.2],[.52,.38,.25],[.32,.22,.15]],
 [[-14.5,-5,-81.6,-76.6],[.5,.4,.28],[.33,.26,.19]],[[-28,-14.5,-76.5,-68.6],[.5,.34,.23],[.36,.23,.15]],
 [[15.5,31.3,-17.5,34.6],[.62,.43,.25],[.36,.25,.16]],[[12.5,31.2,34.6,60],[.63,.45,.28],[.35,.25,.17]],[[2,12.5,43,51.6],[.55,.35,.2],[.36,.23,.14]],
 [[25,34.6,52,67.5],[.52,.4,.27],[.35,.26,.18]],[[24,29.6,68,74],[.6,.43,.26],[.4,.27,.16]],[[37.4,45,54,64.4],[.52,.41,.28],[.36,.28,.2]],[[37,43.4,77,106],[.54,.42,.28],[.33,.26,.19]],
 [[-31,-19.5,114.8,142],[.55,.22,.1],[.42,.15,.07]],
].map(([box,c,rock])=>({box,c,a:.92,rock,snow:9e3,band:.35,arid:1}));
export const landAt=(la,lo)=>[...LANDS,...DESERTS].find(({box:[s,n,w,e]})=>la>s&&la<n&&lo>w&&lo<e);
