/* y yellow, w white, t turquoise, p pink, l lime, n navy; G guinea pig, O button, B bell, S tassel.
   Rows have 8 and 7 cells in turn. every: shots until the beam comes down a row. par: shots for three stars, measured by test.js. */
export const LEVELS = [
  { t: 'Good morning', say: 'Drag to aim, let go to spit. Three of a colour come off.', every: 10, par: 4, rows: ['yyywwppp', 'yywwwpp', '.yywwpp.'] },
  { t: 'Layer cake', say: 'Whatever loses its hold falls down too.', every: 10, par: 7, rows: ['wwttttww', '.pyyyp.', '..pyyp..', '...p...'] },
  { t: 'Four threads', say: 'Tap the guinea pig to swap your pompom for the next one.', every: 9, par: 6, rows: ['yyttppww', 'yttppww', 'yyttppww', 'yttppww'] },
  { t: 'Round the corner', say: 'Pompoms bounce off the sides.', every: 9, par: 9, rows: ['yywttwyy', 'y.ttt.y', '..wttw..', '..www..', '..pppp..', '..ppp..'] },
  { t: 'Mountains', say: 'When the pegs on the beam run out, everything comes down a row.', every: 7, par: 6, rows: ['pyywttpp', 'pywwttp', '.yw..tp.', '.w...t.', '.w....t.'] },

  { t: 'Hang on', say: 'Guinea pigs cannot be popped. Take away what they hang on.', every: 8, par: 4, rows: ['yyyttppp', 'yytttpp', '.G.ww.G.', '...w...'] },
  { t: 'Bunk beds', say: 'One big drop saves them all.', every: 8, par: 9, rows: ['ttppllyy', 'tGpplGy', 'wttppyyw', '.wGw.G.', '.ww..ww.'] },
  { t: 'Swing', say: 'A long thread, and someone at the end of it.', every: 7, par: 9, rows: ['wwlyylww', '.lw.wl.', '.l....l.', '.y...y.', '.yp..py.', '.Gp.pG.'] },
  { t: 'Terraces', say: 'Up here even the potatoes grow on steps.', every: 7, par: 9, rows: ['llllyyyy', 'ttttppp', 'wwpwttG.', 'lllyy..', 'pppG....', 'ww.....'] },
  { t: 'Family photo', say: 'Everybody smile.', every: 7, par: 27, rows: ['ywppppwy', 'yGttGwy', 'wtllltpw', '.pGlGp.', '..pttp..', '...t...'] },

  { t: 'Button up', say: 'Buttons are sewn on. They stay, and things hang from them.', every: 8, par: 7, rows: ['yy.pp.tt', 'y.....t', '........', '.O...O.', '.ww..ll.', 'wGw.lGl'] },
  { t: 'Shirt', say: 'Work your way up between the buttons.', every: 8, par: 8, rows: ['ttt..lll', 'tt.O.ll', '.t.ww.l.', '..yOy..', '..yppy..', '..pOp..', '...ww...'] },
  { t: 'Two planets', say: 'A button holds a whole world together.', every: 8, par: 16, rows: ['w......w', '.pp.ll.', 'pttplyyl', 'ptOtOyl', 'pttplyyl', '.pp.ll.'] },
  { t: 'Clothes line', say: 'Socks first.', every: 7, par: 7, rows: ['........', 'O.O.O.O', 'yy.tt.pp', 'y.wt.lp', 'ww.wl.ll', 'G..G..G'] },
  { t: 'Trapdoor', say: 'The guinea pigs swear it was like this when they came.', every: 7, par: 12, rows: ['nnyyyynn', 'nGyGyGn', 'nnpppnnt', 'tt...tt', 'OwwwwwwO', '.wtttw.'] },

  { t: 'Ding dong', say: 'Touch a bell and it shakes off everything around it.', every: 8, par: 13, rows: ['ytpwwpty', 'tpwBwpt', 'ytpwwpty', '.ytpty.'] },
  { t: 'Chain of bells', say: 'One bell wakes the next.', every: 7, par: 28, rows: ['ypltypln', 'lBntpBw', 'nytBwnly', 'wpl.pyt', '.wn..lp.'] },
  { t: 'Church tower', say: 'The bell is at the top, of course.', every: 7, par: 7, rows: ['...BB...', '..lwl..', '..ltwl..', '.pltwp.', '.pyltyp.', 'pyGwGyp', 'pp.tt.pp'] },
  { t: 'Night shift', say: 'Somebody has to ring at six.', every: 6, par: 13, rows: ['nnynnynn', 'nBnynGn', 'yynnyynn', 'wGnynBw', '.wwnnww.', '..wtw..', '...tt...'] },
  { t: 'Pinball', say: 'Mind the buttons.', every: 7, par: 15, rows: ['pp.tt.yy', 'p.B.B.y', '.wwttll.', '.O.w.O.', '.pp..tt.', 'pG...Gt'] },

  { t: 'Any colour you like', say: 'A tassel takes every pompom of the colour that touches it.', every: 8, par: 11, rows: ['ytpytpyt', 'ptyptyp', 'ytpSpyty', '.pt.yt.'] },
  { t: 'Sunday best', say: 'Think before you spit. It is only polite.', every: 7, par: 15, rows: ['lwnlwnlw', 'nplSlpn', 'wnpwwpnw', 'lpGnGpl', '.wl..lw.', '..S....'] },
  { t: 'Checkers', say: 'No three together anywhere.', every: 7, par: 30, rows: ['ypypypyp', 'twtwtwt', 'pypSpypy', '.twtwt.'] },
  { t: 'Sun and rain', say: 'It is usually both.', every: 7, par: 12, rows: ['tntnntnt', 'ntyyytn', '.yySyyy.', '.nyyyt.', '.t.yy.n.', 'nG...Gt', 't......n'] },
  { t: 'The market', say: 'Everything must go.', every: 7, par: 28, rows: ['llppyytt', 'wGwSwGw', 'ttnnllpp', 'nBnyyBl', 'ppwwttyy', '.G.O.G.'] },

  { t: 'Condor', say: 'He is only looking.', every: 7, par: 14, rows: ['t.lwwl.t', 'nnnynnn', 'nltnntln', 'l.tnt.l', 't..nn..t', '..lnl..', '..t..t..'] },
  { t: 'Lake crossing', say: 'The boat is made of reeds. The guinea pigs know.', every: 6, par: 9, rows: ['ttnttntt', 'tntSntt', 'nnttttnn', '.yyyyy.', '.lGBGGl.', '..lll..', '...pp...'] },
  { t: 'Buttonholes', say: 'Small gaps, straight spit.', every: 7, par: 37, rows: ['ppwyywpp', 'O.O.O.O', 'llnnnntt', 'lG.B.Gt', 'O.y..y.O', '.yy.yy.'] },
  { t: 'Carnival', say: 'All the colours, all the bells.', every: 6, par: 17, rows: ['ypltwnyp', 'nBptlBy', 'wwGyyGll', 'llSwwSy', '.yyttpp.', '..GttG.'] },
  { t: 'The whole blanket', say: 'Grandmother needed a winter for this. Take your time.', every: 6, par: 14, rows: ['nnppppnn', 'npyyypn', 'pyGttGyp', 'pytStyp', 'pyGttGyp', 'npyyypn', 'nBppppBn'] },
];
export const ENDLESS = { t: 'All day long', say: 'New rows keep coming. How long can you hold out?', endless: true };
export const CHAPTERS = ['Pompoms', 'Guinea pigs', 'Buttons', 'Bells', 'Tassels', 'Everything'];
