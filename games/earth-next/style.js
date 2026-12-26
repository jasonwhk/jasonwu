// What houses look like from country to country. The worker shapes the buildings with it, local.js paints them.
// mid and low are shares of façade kinds (see looks.js and local.js), for houses above and below about three floors.
const P={
 euro:['#f2d9b0','#e8b9a0','#d9c9bd','#f4ead8','#c9d3cf','#e9c48f','#d8a79a','#c7bfd2','#e6dfd2','#cfc4b4'],
 lime:['#efe3cb','#eaddc4','#f1e8d6','#e4d5b8','#ede0c9'],
 south:['#e9a765','#e2894f','#f0c987','#d9705a','#f3dcae','#e8b98c','#f5ead6','#dd9a6a'],
 white:['#fbf6ec','#f7f1e4','#fffaf0','#f1ece2','#e8dcc6'],
 sand:['#e3cba0','#d9bd8d','#ecd9b6','#cfb084','#f1e4ca','#dcc6a4'],
 japan:['#e6e0d6','#cfc9c0','#bdb2a5','#dcd2c2','#a89a8c','#f0ece4','#c4c8c8','#b8a690'],
 bright:['#e8604c','#f0a63a','#3f9fa8','#e9d8a6','#d85f8a','#7fb069','#f3eee0','#4f7fc0','#e5894f'],
 wood:['#f4f1ea','#d9e2e4','#e8dcb8','#a9bfc6','#c5cfb4','#d8b9a4','#f0e2c4','#9fb0c4'],
 nord:['#a5382c','#e2b04a','#f1ece0','#b5533c','#d9c27a','#6d8a94','#c96f45'],
 pastel:['#f0d58c','#cfe0c8','#f3cdb8','#c3d6e6','#f1e6cf','#e2a98c','#dccae2'],
 hot:['#f3dfb8','#9fd0c4','#f0b8a0','#f7f0e0','#f2c95e','#b7cfe6','#e6a48c']};
const T={red:['#a2492f','#b05a38','#93432e'],terra:['#c07a4e','#b56a42','#cb8a5c','#a95f3e'],dark:['#4a4752','#3f3d49','#55525c'],mix:['#7a4436','#8a4e3a','#4a4752','#3f3d49'],zinc:['#6d7683','#7b8490','#646c78'],kawara:['#3c434d','#4b5560','#2f353e','#5b4a42'],shingle:['#5a5049','#6b6058','#474650','#75563f'],tin:['#8a9298','#a6584a','#6f7f74','#b0aca4']};
// flat: share of flat roofs, chim: chimneys, top: what stands on flat roofs, sign: upright shop signs, ground: a stone ground floor from this height on, palm: share of palms, faith: a guess where the map does not say
const base={mid:{A:.55,B:.28,C:.17},low:{B:.83,C:.17},wall:P.euro,roof:T.mix,flat:.12,ground:5.5,palm:0,faith:'christian'};
export const STYLES={
 euro:base,
 german:{...base,low:{B:.72,C:.13,X:.15},roof:T.mix,chim:.3},
 paris:{...base,mid:{F:.93,B:.07},low:{F:.4,B:.6},wall:P.lime,roof:T.zinc,mans:.92,chim:.75},
 france:{...base,mid:{F:.5,I:.5},low:{I:1},wall:P.lime,roof:T.mix,mans:.25,chim:.4,flat:.08},
 midi:{...base,mid:{I:.85,F:.15},low:{I:1},wall:P.south,roof:T.terra,flat:.05,palm:.35},
 lowland:{...base,mid:{C:.62,A:.38},low:{C:.8,B:.2},roof:T.red,flat:.1,chim:.3},
 britain:{...base,mid:{G:.74,A:.26},low:{G:.9,B:.1},roof:T.dark,flat:.1,chim:.85},
 south:{...base,mid:{I:.88,A:.12},low:{I:1},wall:P.south,roof:T.terra,flat:.12,palm:.3},
 spain:{...base,mid:{I:.6,A:.4},low:{I:1},wall:P.south,roof:T.terra,flat:.3,palm:.35},
 aegean:{...base,mid:{I:1},low:{I:1},wall:P.white,roof:T.terra,flat:.7,top:'solar',palm:.3},
 turkey:{...base,mid:{I:.75,A:.25},low:{I:1},wall:P.pastel,roof:T.terra,flat:.35,top:'solar',faith:'muslim'},
 arab:{...base,mid:{K:1},low:{K:1},wall:P.sand,roof:T.terra,flat:.96,top:'tank',ground:99,palm:.85,faith:'muslim'},
 nordic:{...base,mid:{A:.5,B:.5},low:{W:.85,B:.15},wall:P.nord,roof:T.dark,flat:.08,ground:8},
 east:{...base,mid:{A:.5,B:.5},low:{B:1},wall:P.pastel,roof:T.mix,flat:.15},
 newyork:{...base,mid:{N:.72,A:.28},low:{N:.4,W:.35,C:.25},wall:P.lime,roof:T.dark,flat:.6,top:'water'},
 america:{...base,mid:{C:.55,D:.45},low:{W:.8,C:.2},wall:P.wood,roof:T.shingle,flat:.3,ground:9},
 frisco:{...base,mid:{V:.8,A:.2},low:{V:.8,W:.2},wall:P.pastel,roof:T.shingle,flat:.6,ground:11},
 sunbelt:{...base,mid:{I:.6,D:.4},low:{I:.75,W:.25},wall:P.white,roof:T.terra,flat:.45,ground:9,palm:.8},
 latin:{...base,mid:{I:.55,B:.45},low:{I:1},wall:P.bright,roof:T.terra,flat:.7,top:'tank',palm:.45},
 japan:{...base,mid:{J:1},low:{J:.8,W:.2},wall:P.japan,roof:T.kawara,flat:.35,top:'air',sign:.75,ground:99,hip:.65,faith:'buddhist'},
 korea:{...base,mid:{J:.55,C:.45},low:{C:.7,J:.3},wall:P.japan,roof:T.kawara,flat:.65,top:'tank',sign:.8,ground:99,hip:.6},
 china:{...base,mid:{T:.8,J:.2},low:{T:.5,J:.5},wall:P.japan,roof:T.kawara,flat:.6,top:'solar',sign:.45,ground:99,hip:.6,faith:'buddhist'},
 hongkong:{...base,mid:{T:1},low:{T:1},wall:P.pastel,roof:T.kawara,flat:.9,top:'air',sign:.95,ground:99,palm:.3,faith:'buddhist'},
 tropics:{...base,mid:{T:.6,I:.4},low:{I:1},wall:P.hot,roof:T.terra,flat:.35,top:'tank',sign:.4,ground:99,hip:.6,palm:.8,faith:'buddhist'},
 india:{...base,mid:{T:.6,K:.4},low:{K:.6,I:.4},wall:P.hot,roof:T.terra,flat:.92,top:'tank',sign:.35,ground:99,palm:.55,faith:'hindu'},
 oceania:{...base,mid:{C:.5,D:.5},low:{W:.55,C:.45},wall:P.wood,roof:T.tin,flat:.12,ground:9,palm:.2,hip:.6},
 africa:{...base,mid:{K:.6,I:.4},low:{K:.7,I:.3},wall:P.sand,roof:T.tin,flat:.45,top:'tank',ground:99,palm:.5}};
const BY={german:'de at ch li lu',france:'fr mc',lowland:'nl be',britain:'gb ie im gg je',south:'it va sm mt hr si me al ad',spain:'es pt gi',aegean:'gr cy',turkey:'tr az',arab:'ae sa qa kw bh om eg jo iq ir ma dz tn ly sy lb ye il ps sd mr eh dj so',nordic:'se no dk fi is ee lv lt fo gl',east:'ru ua by md pl cz sk hu ro bg rs ba mk xk kz ge am kg uz tm tj mn',america:'us ca',latin:'mx br ar co pe cl ve ec bo py uy gt hn sv ni cr pa cu do pr ht bz gy sr jm tt bb bs',japan:'jp',korea:'kr kp',china:'cn tw',hongkong:'hk mo',tropics:'sg my th vn id ph kh la mm bn tl lk mv fj pg',india:'in pk bd np bt af',oceania:'au nz'};
const CC={};for(const k in BY)for(const c of BY[k].split(' '))CC[c]=k;
const FAITH={th:'buddhist',my:'muslim',id:'muslim',bn:'muslim',mv:'muslim',ph:'christian',pk:'muslim',bd:'muslim',af:'muslim',np:'hindu',bt:'buddhist',il:'jewish',tl:'christian',fj:'christian',pg:'christian',uz:'muslim',tm:'muslim',tj:'muslim',kg:'muslim',kz:'muslim',xk:'muslim',sn:'muslim',ml:'muslim',ne:'muslim',gm:'muslim',gn:'muslim'};
// old links carry no country: guess from the position
function guess(la,lo){if(lo<-30)return la>14&&lo<-50&&la>24?'america':'latin';if(lo>128&&lo<146&&la>30&&la<46)return'japan';if(lo>73&&la>20&&lo<128)return lo<89&&la<31?'india':'china';if(la<-10&&lo>110)return'oceania';if(lo>90)return'tropics';if(la<36&&la>14)return'arab';if(la<14)return'africa';if(la>49.8&&lo<2&&lo>-11)return'britain';if(la<46&&lo>6.7&&lo<19)return'south';if(la<44&&lo<3)return'spain';if(la<51&&lo<7&&lo>-5)return'france';if(la>55)return'nordic';return lo<16?'german':'euro';}
export function styleOf(cc,la,lo){let k=CC[cc]||(/^[a-z]{2}$/.test(cc||'')?'africa':guess(la,lo));
 if(k=='france')k=la>48&&la<49.4&&lo>1.4&&lo<3.4?'paris':la<44.6?'midi':'france';
 if(k=='america')k=la>37.1&&la<38.2&&lo<-121.7?'frisco':la>38.7&&la<43&&lo>-75.6?'newyork':la<34.6&&(lo<-109||la<31)||lo<-154?'sunbelt':'america';
 const s=STYLES[k];return{...s,key:k,faith:FAITH[cc]||s.faith,kinds:[...new Set([...Object.keys(s.mid),...Object.keys(s.low)])]};}
export const choose=(w,r)=>{let k;for(k in w)if((r-=w[k])<0)return k;return k;};
