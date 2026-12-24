/* pies: how many. knives: into how many equal parts they cut. cuts: how many the cook allows. want: a wish as written on the card. */
export const LEVELS = [
  { t: 'Half each', pies: 1, knives: [2], cuts: 1, want: ['1/2', '1/2'], say: 'Two guests, one cherry pie. Tap the pie, cut it in 2, then drag a piece to each guest.', why: 'Two halves make a whole. 1/2 means one pie, shared by two.' },
  { t: 'The big eater', pies: 1, knives: [2], cuts: 2, want: ['1/2', '1/4', '1/4'], say: 'A piece can be cut again. The cook only allows two cuts.', why: 'Half of a half is a quarter. 1/2 × 1/2 = 1/4.' },
  { t: 'A new knife', pies: 1, knives: [2, 3], cuts: 1, want: ['2/3', '1/3'], say: 'The new knife cuts into 3 equal parts. A guest can have more than one piece.', why: 'The number below says how big the pieces are, the number above how many you get. 2/3 is two thirds.' },
  { t: 'Bigger is smaller', pies: 1, knives: [2, 3], cuts: 2, want: ['1/2', '1/3', '1/6'], say: 'Who gets the biggest piece? Look closely at the numbers.', why: '1/2 is more than 1/3, and 1/3 is more than 1/6. The more people share, the less there is for each. And 1/2 = 1/3 + 1/6.' },
  { t: 'Fancy words', pies: 1, knives: [2, 3], cuts: 1, want: ['2/4', '3/6'], say: 'One of them says two quarters, the other says three sixths. The cook allows one cut.', why: '2/4 and 3/6 are both exactly 1/2. They only wanted to sound posh.' },
  { t: 'Quarter past', pies: 1, knives: [2, 3], cuts: 2, want: ['3/4', '1/4'], say: 'Three quarters is a lot of pie. Do you need three quarters of it to be cut?', why: '3/4 = 1/2 + 1/4, so two cuts are enough. You never had to make four pieces.' },
  { t: 'Two for three', pies: 2, knives: [2, 3], cuts: 2, want: ['2/3', '2/3', '2/3'], say: 'Two pies, three guests, everybody the same.', why: '2 pies shared by 3 people is 2/3 each. A fraction is a division: 2 ÷ 3 = 2/3.' },
  { t: 'Three for four', pies: 3, knives: [2, 3], cuts: 5, want: ['3/4', '3/4', '3/4', '3/4'], say: 'Three pies, four guests, everybody the same. Five cuts.', why: '3 ÷ 4 = 3/4 = 1/2 + 1/4. The ancient Egyptians shared bread in this way, half a loaf and a quarter.' },
  { t: 'Family trouble', pies: 2, knives: [2, 3], cuts: 2, want: ['5/6', '2/3', '1/2'], say: 'Sixths, thirds and halves on one table. What do they have in common?', why: 'Count in sixths: 5/6, 4/6 and 3/6. Together that is 12/6, which is 2 pies.' },
  { t: 'Percent, darling', pies: 2, knives: [2, 3], cuts: 3, want: ['75%', '50%', '75%'], say: 'Percent means “out of a hundred”. 50% is 50 out of 100.', why: '75% = 75/100 = 3/4. Percent are just hundredths in a better suit.' },
  { t: 'Fifths', pies: 1, knives: [2, 5], cuts: 2, want: ['2/5', '3/10', '3/10'], say: 'This knife cuts into 5. What is a tenth?', why: 'Half of 1/5 is 1/10. So 3/10 = 1/5 + 1/10, and 2/5 is the same as 4/10.' },
  { t: 'Mind the point', pies: 1, knives: [2, 5], cuts: 2, want: ['0.5', '0.2', '0.3'], say: 'These guests order in decimals.', why: '0.5 = 5/10, 0.2 = 2/10 and 0.3 = 3/10. The first place after the point counts tenths.' },
  { t: 'Seconds', pies: 3, knives: [2, 3], cuts: 3, want: ['1 1/2', '3/4', '3/4'], say: 'The first guest wants more than a whole pie.', why: '1 1/2 is also 3/2, three halves. Fractions are allowed to be bigger than 1. Guests too.' },
  { t: 'All the same', pies: 3, knives: [2, 5], cuts: 3, want: ['3/5', '60%', '0.6', '3/5', '6/10'], say: 'Everybody at this table insists on something different. Do they really?', why: '3/5, 60%, 0.6 and 6/10 are four names for the same number.' },
  { t: 'The will', pies: 1, knives: [2, 3], cuts: 3, want: ['1/2', '1/3', '1/9'], say: 'Great-uncle left 1/2, 1/3 and 1/9 of his pie to the family. Something will be left over.', why: '1/2 + 1/3 + 1/9 = 17/18. The missing 1/18 is for the cook. An old riddle tells this with 17 camels.' },
  { t: 'Never quite', pies: 1, knives: [2], cuts: 4, want: ['1/2', '1/4', '1/8', '1/16'], say: 'Everybody takes half of what is left. Will the pie ever be gone?', why: 'There is always a crumb left, as big as the last piece. Go on forever and 1/2 + 1/4 + 1/8 + 1/16 + … adds up to exactly 1.' },
  { t: 'Twelfths', pies: 1, knives: [2, 3], cuts: 3, want: ['5/12', '1/3', '1/4'], say: 'Don’t make twelve pieces. Think of 5/12 as a sum.', why: '5/12 = 1/4 + 1/6 or 1/3 + 1/12. To add fractions, first cut them into pieces of the same size: 3/12 + 2/12.' },
  { t: 'Mixed company', pies: 2, knives: [2, 3], cuts: 3, want: ['7/12', '3/4', '2/3'], say: 'Two pies and very few cuts. Give out the big pieces first.', why: '7/12 + 9/12 + 8/12 = 24/12. Twelve is so useful because 2, 3, 4 and 6 all divide it.' },
  { t: 'Tea for five', pies: 4, knives: [2, 5], cuts: 4, want: ['4/5', '80%', '0.8', '4/5', '8/10'], say: 'Four pies, five guests.', why: '4 ÷ 5 = 4/5 = 80%. Give everybody one fifth from each pie, or four fifths from the same one. It is the same amount.' },
  { t: 'Grand finale', pies: 3, knives: [2, 3], cuts: 4, want: ['0.25', '5/6', '50%', '11/12', '1/2'], say: 'Decimals, percent and twelfths, all at one table.', why: '3/12 + 10/12 + 6/12 + 11/12 + 6/12 = 36/12 = 3 pies. Not a crumb left. You may now retire to the drawing room.' },
];
export function read(w) {
  if (w.endsWith('%')) return { n: parseInt(w), d: 100, w };
  if (w.includes('.')) return { n: Math.round(+w * 100), d: 100, w };
  const [whole, f] = w.includes(' ') ? w.split(' ') : [0, w], [n, d] = f.split('/').map(Number);
  return { n: whole * d + n, d, w };
}
