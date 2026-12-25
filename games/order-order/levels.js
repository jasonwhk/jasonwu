/* n: numbers in fixed order. gaps: signs that are already there. use: signs to choose from. br: brackets allowed. */
const ALL = '+−×÷';
export const LEVELS = [
  { t: 'Court is open', n: [2, 3, 4], use: '+×', want: 14, say: 'Judge Walrus wants to hear 14. Tap the gaps to choose the signs, then bang the hammer.', why: '3 × 4 comes first, although it stands at the end: 2 + 12 = 14. Times goes before plus.' },
  { t: 'Objection', n: [2, 3, 4], gaps: '+×', br: 1, want: 20, say: 'Same numbers, but 20. Tap the first and the last number that belong into a bracket.', why: '(2 + 3) × 4 = 5 × 4 = 20. Brackets are the only thing that may jump the queue.' },
  { t: 'Minus and share', n: [12, 4, 2], use: '−÷', want: 10, say: 'Sharing goes before subtracting, too.', why: '4 ÷ 2 = 2 is done first, then 12 − 2 = 10.' },
  { t: 'Wait your turn', n: [12, 4, 2], gaps: '−÷', br: 1, want: 4, say: 'Now the subtraction wants to go first.', why: '(12 − 4) ÷ 2 = 8 ÷ 2 = 4. Without the bracket it would be 10.' },
  { t: 'Take back', n: [10, 5, 3], gaps: '−−', br: 1, want: 8, say: 'Two minus signs. Does a bracket change anything?', why: '10 − (5 − 3) = 10 − 2 = 8. A minus in front of a bracket turns the signs inside around: 10 − 5 + 3.' },
  { t: 'High five', n: [5, 5, 5], use: ALL, want: 30, say: 'All four signs are allowed from now on.', why: '5 × 5 + 5 and 5 + 5 × 5 are both 30. With plus and times you may swap the sides.' },
  { t: 'Five and dime', n: [5, 5, 5], use: ALL, br: 1, want: 2, say: 'Three fives and one bracket.', why: '(5 + 5) ÷ 5 = 2. You can also share each part alone: 5 ÷ 5 + 5 ÷ 5.' },
  { t: 'Double share', n: [24, 6, 2], gaps: '÷÷', br: 1, want: 8, say: 'From the left it would be 24 ÷ 6 ÷ 2 = 2.', why: '24 ÷ (6 ÷ 2) = 24 ÷ 3 = 8. With ÷ it does matter where you begin, so everybody agreed on left to right.' },
  { t: 'One to four', n: [1, 2, 3, 4], use: '+×', want: 14, say: 'Only plus and times, and no brackets.', why: '1 × 2 + 3 × 4 = 2 + 12. Both products are ready before the plus gets its turn.' },
  { t: 'Middle seat', n: [1, 2, 3, 4], gaps: '++×', br: 1, want: 21, say: 'Where does the bracket have to go?', why: '1 + (2 + 3) × 4 = 1 + 20 = 21. Around all three it would be 24, and with no bracket 15.' },
  { t: 'Four fours', n: [4, 4, 4, 4], use: ALL, want: 1, say: 'A famous old game: make numbers with exactly four fours.', why: '4 × 4 ÷ 4 ÷ 4 = 1, for example. There are several other ways.' },
  { t: 'Four fours again', n: [4, 4, 4, 4], use: ALL, br: 1, want: 3, say: 'Now 3, with one bracket.', why: '(4 + 4 + 4) ÷ 4 = 12 ÷ 4 = 3. Three fours shared by a four.' },
  { t: 'Lucky seven', n: [4, 4, 4, 4], use: ALL, want: 7, say: 'And 7, without a bracket.', why: '4 ÷ 4 = 1 is made first, and 4 + 4 − 1 = 7.' },
  { t: 'Half a dozen', n: [4, 4, 4, 4], use: ALL, br: 1, want: 6, say: 'One more: 6.', why: '(4 + 4) ÷ 4 + 4 = 2 + 4 = 6. People have done this for all numbers up to several thousand, with a few more signs.' },
  { t: 'One for all', n: [7, 6, 4], gaps: '×+', br: 1, want: 70, say: 'What does the 7 have to multiply?', why: '7 × (6 + 4) = 70, and that is the same as 7 × 6 + 7 × 4 = 42 + 28. The 7 is for everybody in the bracket.' },
  { t: 'Two witnesses', n: [3, 5, 6, 2], gaps: '+×−', br: 2, want: 32, say: 'This time two brackets are allowed.', why: '(3 + 5) × (6 − 2) = 8 × 4 = 32. It does not matter which bracket you do first.' },
  { t: 'Plus or minus', n: [1, 2, 3, 4, 5], use: '+−', want: 3, say: 'Only plus and minus.', why: 'All plus gives 15. Every plus that becomes a minus takes away an even number, so only odd results are possible.' },
  { t: 'Inside inside', n: [30, 3, 4, 1], gaps: '÷×+', br: 2, want: 2, say: 'A bracket can sit inside another one.', why: '30 ÷ (3 × (4 + 1)) = 30 ÷ 15 = 2. Always work from the inside out.' },
  { t: 'Round hundred', n: [1, 2, 3, 4, 5], use: ALL, br: 1, want: 100, say: 'One to five in order, and the result is 100.', why: '1 × (2 + 3) × 4 × 5 = 5 × 20 = 100. If you know the factors of the goal, you know what to look for.' },
  { t: 'The last word', n: [8, 3, 8, 3], use: ALL, br: 1, want: 24, say: 'A famous hard one. Don’t be afraid of fractions.', why: '8 ÷ (3 − 8 ÷ 3) = 8 ÷ ⅓ = 24. Sharing by a third makes three times as much.' },
];
