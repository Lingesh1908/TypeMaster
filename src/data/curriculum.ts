import type { FingerId, LessonDefinition } from '../types/index.ts';

export interface KeyDef {
  code: string;
  label: string;
  shiftLabel?: string;
  width?: number; // relative units, standard key = 1
  finger: FingerId;
  homing?: boolean;
}

export const KEYBOARD_ROWS: KeyDef[][] = [
  [
    { code: '`', label: '`', shiftLabel: '~', finger: 'left-pinky' },
    { code: '1', label: '1', shiftLabel: '!', finger: 'left-pinky' },
    { code: '2', label: '2', shiftLabel: '@', finger: 'left-ring' },
    { code: '3', label: '3', shiftLabel: '#', finger: 'left-middle' },
    { code: '4', label: '4', shiftLabel: '$', finger: 'left-index' },
    { code: '5', label: '5', shiftLabel: '%', finger: 'left-index' },
    { code: '6', label: '6', shiftLabel: '^', finger: 'right-index' },
    { code: '7', label: '7', shiftLabel: '&', finger: 'right-index' },
    { code: '8', label: '8', shiftLabel: '*', finger: 'right-middle' },
    { code: '9', label: '9', shiftLabel: '(', finger: 'right-ring' },
    { code: '0', label: '0', shiftLabel: ')', finger: 'right-pinky' },
    { code: '-', label: '-', shiftLabel: '_', finger: 'right-pinky' },
    { code: '=', label: '=', shiftLabel: '+', finger: 'right-pinky' },
    { code: 'Backspace', label: 'Back', width: 2, finger: 'right-pinky' },
  ],
  [
    { code: 'Tab', label: 'Tab', width: 1.5, finger: 'left-pinky' },
    { code: 'q', label: 'Q', finger: 'left-pinky' },
    { code: 'w', label: 'W', finger: 'left-ring' },
    { code: 'e', label: 'E', finger: 'left-middle' },
    { code: 'r', label: 'R', finger: 'left-index' },
    { code: 't', label: 'T', finger: 'left-index' },
    { code: 'y', label: 'Y', finger: 'right-index' },
    { code: 'u', label: 'U', finger: 'right-index' },
    { code: 'i', label: 'I', finger: 'right-middle' },
    { code: 'o', label: 'O', finger: 'right-ring' },
    { code: 'p', label: 'P', finger: 'right-pinky' },
    { code: '[', label: '[', shiftLabel: '{', finger: 'right-pinky' },
    { code: ']', label: ']', shiftLabel: '}', finger: 'right-pinky' },
    { code: '\\', label: '\\', shiftLabel: '|', width: 1.5, finger: 'right-pinky' },
  ],
  [
    { code: 'CapsLock', label: 'Caps', width: 1.75, finger: 'left-pinky' },
    { code: 'a', label: 'A', finger: 'left-pinky' },
    { code: 's', label: 'S', finger: 'left-ring' },
    { code: 'd', label: 'D', finger: 'left-middle' },
    { code: 'f', label: 'F', finger: 'left-index', homing: true },
    { code: 'g', label: 'G', finger: 'left-index' },
    { code: 'h', label: 'H', finger: 'right-index' },
    { code: 'j', label: 'J', finger: 'right-index', homing: true },
    { code: 'k', label: 'K', finger: 'right-middle' },
    { code: 'l', label: 'L', finger: 'right-ring' },
    { code: ';', label: ';', shiftLabel: ':', finger: 'right-pinky' },
    { code: "'", label: "'", shiftLabel: '"', finger: 'right-pinky' },
    { code: 'Enter', label: 'Enter', width: 2.25, finger: 'right-pinky' },
  ],
  [
    { code: 'ShiftLeft', label: 'Shift', width: 2.25, finger: 'left-pinky' },
    { code: 'z', label: 'Z', finger: 'left-pinky' },
    { code: 'x', label: 'X', finger: 'left-ring' },
    { code: 'c', label: 'C', finger: 'left-middle' },
    { code: 'v', label: 'V', finger: 'left-index' },
    { code: 'b', label: 'B', finger: 'left-index' },
    { code: 'n', label: 'N', finger: 'right-index' },
    { code: 'm', label: 'M', finger: 'right-index' },
    { code: ',', label: ',', shiftLabel: '<', finger: 'right-middle' },
    { code: '.', label: '.', shiftLabel: '>', finger: 'right-ring' },
    { code: '/', label: '/', shiftLabel: '?', finger: 'right-pinky' },
    { code: 'ShiftRight', label: 'Shift', width: 2.75, finger: 'right-pinky' },
  ],
  [
    { code: 'Space', label: 'Space', width: 6.5, finger: 'thumb' },
  ],
];

const KEY_TO_FINGER: Record<string, FingerId> = {};
for (const row of KEYBOARD_ROWS) {
  for (const key of row) {
    KEY_TO_FINGER[key.code.toLowerCase()] = key.finger;
    if (key.shiftLabel) {
      KEY_TO_FINGER[key.shiftLabel] = key.finger;
    }
  }
}
KEY_TO_FINGER[' '] = 'thumb';

export function getFingerForKey(char: string): FingerId {
  if (char === ' ') return 'thumb';
  return KEY_TO_FINGER[char.toLowerCase()] ?? KEY_TO_FINGER[char] ?? 'right-index';
}

export function getThumbForMobileChar(char: string): 'left-thumb' | 'right-thumb' | 'either-thumb' {
  if (char === ' ') return 'either-thumb';
  const leftKeys = new Set('qwertasdfgzxcvb12345'.split(''));
  return leftKeys.has(char.toLowerCase()) ? 'left-thumb' : 'right-thumb';
}

export const PLACEMENT_PASSAGES = {
  laptop:
    'Good typing rhythm grows from calm accuracy first. Keep your index fingers anchored on F and J, let each reach return smoothly, and watch your speed climb week by week.',
  mobile:
    'Alternating both thumbs keeps mobile typing steady and light. Tap clean letters, watch punctuation spacing, and stay relaxed as your pace improves.',
};

export const LAPTOP_LESSONS: LessonDefinition[] = [
  {
    id: 'laptop-1',
    order: 1,
    course: 'laptop',
    title: '01. Posture & Keyboard Orientation',
    description: 'Establish neutral wrists, seated alignment, and locate the tactile F and J bumps without looking down.',
    difficulty: 'beginner',
    learningObjective: 'Anchor both hands comfortably on the home row and type clean F, J, and Space taps.',
    targetKeys: ['f', 'j', ' '],
    steps: [
      {
        title: 'Neutral wrists and relaxed shoulders',
        body: 'Sit upright with elbows near 90 degrees. Keep wrists hovering gently above the palm rest rather than bent downward.',
        highlightKeys: ['f', 'j'],
        demoAction: 'posture',
      },
      {
        title: 'Feel the F and J homing bars',
        body: 'Rest your left index finger on F and right index finger on J. Use either thumb lightly on the Spacebar.',
        highlightKeys: ['f', 'j', 'Space'],
        demoAction: 'home-row',
      },
    ],
    practiceText: 'f j f j ff jj fj jf fff jjj fjf jfj f j fj jf',
    requiredAccuracy: 90,
    targetWpm: 16,
    xpReward: 60,
  },
  {
    id: 'laptop-2',
    order: 2,
    course: 'laptop',
    title: '02. Home Row Anchor Keys',
    description: 'Build automatic muscle memory across the core eight home-row keys: A S D F and J K L ;.',
    difficulty: 'beginner',
    learningObjective: 'Strike each home-row key with its dedicated finger without lifting the rest of your hand.',
    targetKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
    steps: [
      {
        title: 'Eight fingers on eight home keys',
        body: 'Left hand: Pinky A, Ring S, Middle D, Index F. Right hand: Index J, Middle K, Ring L, Pinky ;.',
        highlightKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
        demoAction: 'home-row',
      },
      {
        title: 'Press straight down and release',
        body: 'Tap keys crisply instead of holding them down. Keep eyes on the screen.',
        highlightKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l'],
      },
    ],
    practiceText: 'asdf jkl; asdf jkl; dad sad lad fad; ask fall salad flask;',
    requiredAccuracy: 90,
    targetWpm: 20,
    xpReward: 70,
    unlockRequirement: 'laptop-1',
  },
  {
    id: 'laptop-3',
    order: 3,
    course: 'laptop',
    title: '03. Index Finger Extensions (G & H)',
    description: 'Train both index fingers to reach inward to G and H and snap immediately back to F and J.',
    difficulty: 'beginner',
    learningObjective: 'Reach G with left index and H with right index while keeping other fingers anchored.',
    targetKeys: ['g', 'h', 'f', 'j'],
    steps: [
      {
        title: 'Inward index stretch',
        body: 'Slide only your left index to G and right index to H, then return immediately to F and J.',
        highlightKeys: ['f', 'g', 'h', 'j'],
        demoAction: 'reach',
      },
    ],
    practiceText: 'fg jh fgf jhj glad half dash flash shall glass hall flag;',
    requiredAccuracy: 90,
    targetWpm: 22,
    xpReward: 75,
    unlockRequirement: 'laptop-2',
  },
  {
    id: 'laptop-4',
    order: 4,
    course: 'laptop',
    title: '04. Upper Row Keys (Q through P)',
    description: 'Reach cleanly up to the top alpha row while preserving finger-to-column lanes.',
    difficulty: 'beginner',
    learningObjective: 'Master Q W E R T and Y U I O P reaches with smooth return paths.',
    targetKeys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    steps: [
      {
        title: 'Follow diagonal column lanes',
        body: 'Each finger moves slightly up-left to the upper row: Left index owns R & T; Right index owns Y & U.',
        highlightKeys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
        demoAction: 'reach',
      },
    ],
    practiceText: 'quite power write true type quiet your trip route priority',
    requiredAccuracy: 90,
    targetWpm: 25,
    xpReward: 85,
    unlockRequirement: 'laptop-3',
  },
  {
    id: 'laptop-5',
    order: 5,
    course: 'laptop',
    title: '05. Lower Row Keys (Z through /)',
    description: 'Develop precision on downward reaches without curling your wrists or losing home-row alignment.',
    difficulty: 'beginner',
    learningObjective: 'Type Z X C V B and N M , . / accurately using the correct finger assignments.',
    targetKeys: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
    steps: [
      {
        title: 'Downward reach without wrist drop',
        body: 'Keep palms elevated as fingers tuck down to Z X C V B and N M , . /.',
        highlightKeys: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.'],
        demoAction: 'reach',
      },
    ],
    practiceText: 'calm move box zinc next voice climb zebra cabin common mix.',
    requiredAccuracy: 90,
    targetWpm: 26,
    xpReward: 90,
    unlockRequirement: 'laptop-4',
  },
  {
    id: 'laptop-6',
    order: 6,
    course: 'laptop',
    title: '06. Letter Combinations & Common Words',
    description: 'Accelerate common English bigrams (th, he, in, er, an, re) into unified motion.',
    difficulty: 'intermediate',
    learningObjective: 'Chain high-frequency letter pairs smoothly rather than thinking letter by letter.',
    targetKeys: ['t', 'h', 'e', 'i', 'n', 'r', 'a'],
    steps: [
      {
        title: 'Read whole syllables ahead',
        body: 'Let your eyes scan one word ahead while your fingers execute familiar pairs like "the", "ing", and "tion".',
        highlightKeys: ['t', 'h', 'e', 'i', 'n', 'g'],
      },
    ],
    practiceText: 'there is another morning where every person learns faster together',
    requiredAccuracy: 91,
    targetWpm: 32,
    xpReward: 100,
    unlockRequirement: 'laptop-5',
  },
  {
    id: 'laptop-7',
    order: 7,
    course: 'laptop',
    title: '07. Capitalization & Opposite Shift',
    description: 'Use the opposite-hand pinky Shift rule so capitals never break your typing flow.',
    difficulty: 'intermediate',
    learningObjective: 'Hold Right Shift for left-hand capitals and Left Shift for right-hand capitals.',
    targetKeys: ['ShiftLeft', 'ShiftRight'],
    steps: [
      {
        title: 'The opposite-hand Shift rule',
        body: 'Typing "A"? Hold Right Shift with your right pinky. Typing "J"? Hold Left Shift with your left pinky.',
        highlightKeys: ['ShiftLeft', 'ShiftRight', 'a', 'j'],
        demoAction: 'shift',
      },
    ],
    practiceText: 'Alice and Mark visited Tokyo, Berlin, and Toronto in October.',
    requiredAccuracy: 91,
    targetWpm: 32,
    xpReward: 105,
    unlockRequirement: 'laptop-6',
  },
  {
    id: 'laptop-8',
    order: 8,
    course: 'laptop',
    title: '08. Punctuation & Sentence Flow',
    description: 'Integrate commas, periods, apostrophes, colons, and question marks seamlessly.',
    difficulty: 'intermediate',
    learningObjective: 'Maintain steady cadence through punctuation without pausing before periods or commas.',
    targetKeys: [',', '.', ';', "'", '?'],
    steps: [
      {
        title: 'Right-hand punctuation ownership',
        body: 'Middle finger hits comma, ring hits period, pinky handles semicolon, apostrophe, and Shift+/ for question mark.',
        highlightKeys: [',', '.', ';', "'", '/'],
      },
    ],
    practiceText: "Wait, did you save the draft? Yes; it's clean, clear, and ready.",
    requiredAccuracy: 91,
    targetWpm: 34,
    xpReward: 110,
    unlockRequirement: 'laptop-7',
  },
  {
    id: 'laptop-9',
    order: 9,
    course: 'laptop',
    title: '09. Numbers & Top-Row Symbols',
    description: 'Practice the number row and shifted symbols like @, #, $, %, &, and parentheses.',
    difficulty: 'intermediate',
    learningObjective: 'Reach top-row digits and symbols accurately without looking down at the keyboard.',
    targetKeys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    steps: [
      {
        title: 'Anchor and return on long reaches',
        body: 'Number-row reaches are twice as far as upper-row reaches. Keep at least one finger anchored on the home row.',
        highlightKeys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
        demoAction: 'reach',
      },
    ],
    practiceText: 'Order #408: 25 units @ $19.50 each (10% off) = $438.75 total!',
    requiredAccuracy: 90,
    targetWpm: 28,
    xpReward: 120,
    unlockRequirement: 'laptop-8',
  },
  {
    id: 'laptop-10',
    order: 10,
    course: 'laptop',
    title: '10. Multi-Sentence Paragraphs',
    description: 'Sustain focus and steady cadence across longer connected prose.',
    difficulty: 'intermediate',
    learningObjective: 'Hold 92%+ accuracy across a full multi-sentence paragraph.',
    targetKeys: ['e', 't', 'a', 'o', 'i', 'n', 's'],
    steps: [
      {
        title: 'Breathe and keep steady tempo',
        body: 'Consistent pacing beats bursts of speed followed by backspaces.',
      },
    ],
    practiceText:
      'Consistent daily practice transforms awkward key hunting into effortless thought-to-screen expression. When your hands trust the layout, your mind stays focused on ideas.',
    requiredAccuracy: 92,
    targetWpm: 38,
    xpReward: 125,
    unlockRequirement: 'laptop-9',
  },
  {
    id: 'laptop-11',
    order: 11,
    course: 'laptop',
    title: '11. Accuracy & Rhythm Control',
    description: 'Eliminate rushing on tricky consonant clusters with deliberate metronomic pacing.',
    difficulty: 'intermediate',
    learningObjective: 'Reach 95%+ accuracy on dense, varied vocabulary.',
    targetKeys: ['x', 'z', 'q', 'k', 'v'],
    steps: [
      {
        title: 'Equal spacing between every keystroke',
        body: 'Avoid hammering easy words and stumbling on rare letters. Keep every beat even.',
      },
    ],
    practiceText:
      'Quickly checking complex rhythm patterns exposes hidden finger tension and builds quiet, unshakable precision.',
    requiredAccuracy: 95,
    targetWpm: 36,
    xpReward: 130,
    unlockRequirement: 'laptop-10',
  },
  {
    id: 'laptop-12',
    order: 12,
    course: 'laptop',
    title: '12. Timed Speed Training',
    description: 'Push net WPM under a 60-second clock while protecting accuracy.',
    difficulty: 'advanced',
    learningObjective: 'Complete the sprint before the timer expires with 93%+ accuracy.',
    targetKeys: ['e', 'r', 't', 's', 'a', 'n'],
    steps: [
      {
        title: 'Look ahead by two words',
        body: 'Keep your gaze slightly ahead of the active cursor so your fingers stay queued up.',
      },
    ],
    practiceText:
      'Speed is the natural byproduct of clean technique. Keep your shoulders loose, glide lightly over the keys, and trust the muscle memory you have built across every row.',
    timeLimitSeconds: 60,
    requiredAccuracy: 93,
    targetWpm: 45,
    xpReward: 145,
    unlockRequirement: 'laptop-11',
  },
  {
    id: 'laptop-13',
    order: 13,
    course: 'laptop',
    title: '13. Professional Writing',
    description: 'Practice structured workplace prose, memos, metrics, and dates.',
    difficulty: 'advanced',
    learningObjective: 'Type business summaries with mixed capitals, dates, percentages, and punctuation.',
    targetKeys: ['ShiftLeft', 'ShiftRight', ',', '.', '%'],
    steps: [
      {
        title: 'Fluid transitions between prose and figures',
        body: 'Keep your wrists steady when switching from lowercase prose to numbers and symbols.',
      },
    ],
    practiceText:
      'Hi Priya, Q3 onboarding completion rose 18% to 94.2%. Please review the summary before Friday at 3:30 PM.',
    requiredAccuracy: 93,
    targetWpm: 45,
    xpReward: 150,
    unlockRequirement: 'laptop-12',
  },
  {
    id: 'laptop-14',
    order: 14,
    course: 'laptop',
    title: '14. Coding & Programming Syntax',
    description: 'Master brackets, braces, underscores, equals, arrows, and camelCase identifiers.',
    difficulty: 'advanced',
    learningObjective: 'Type TypeScript-style syntax cleanly with right-pinky symbol precision.',
    targetKeys: ['[', ']', '=', '-', ';', "'"],
    steps: [
      {
        title: 'Right-pinky discipline on brackets and symbols',
        body: 'Return your right pinky to the semicolon key immediately after striking brackets, braces, or quotes.',
        highlightKeys: ['[', ']', '=', ';', "'"],
      },
    ],
    practiceText: "const nextScore = scores.filter((s) => s.accuracy >= 95).map((s) => s.wpm);",
    requiredAccuracy: 92,
    targetWpm: 38,
    xpReward: 165,
    unlockRequirement: 'laptop-13',
  },
  {
    id: 'laptop-15',
    order: 15,
    course: 'laptop',
    title: '15. Grand Mastery Challenge',
    description: 'Final capstone combining rapid prose, numbers, capitalization, and precision punctuation.',
    difficulty: 'advanced',
    learningObjective: 'Achieve 50+ WPM with 95%+ accuracy across a demanding mixed passage.',
    targetKeys: ['f', 'j', 'ShiftLeft', 'ShiftRight'],
    steps: [
      {
        title: 'Full-stack keyboard command',
        body: 'Combine posture, opposite-hand Shift, symbol precision, and smooth look-ahead reading.',
      },
    ],
    practiceText:
      'Mastery means calm precision under pressure: 98.5% accuracy, zero wasted motion, and crisp focus on every sentence from start to finish.',
    timeLimitSeconds: 75,
    requiredAccuracy: 95,
    targetWpm: 50,
    xpReward: 220,
    unlockRequirement: 'laptop-14',
  },
];

export const MOBILE_LESSONS: LessonDefinition[] = [
  {
    id: 'mobile-1',
    order: 1,
    course: 'mobile',
    title: '01. Mobile Grip & Thumb Orientation',
    description: 'Hold your phone symmetrically so both thumbs sweep the keyboard without straining your wrists.',
    difficulty: 'beginner',
    learningObjective: 'Position both thumbs comfortably over the lower keyboard zone in portrait mode.',
    targetKeys: ['f', 'j', ' '],
    steps: [
      {
        title: 'Balanced two-hand cradle',
        body: 'Support the phone with your middle and ring fingers behind the case so both thumbs float freely above the screen.',
        demoAction: 'posture',
      },
      {
        title: 'Split the keyboard mentally at G / H',
        body: 'Left thumb owns Q-T, A-G, Z-B. Right thumb owns Y-P, H-L, N-M and Space.',
        demoAction: 'thumb-alternate',
      },
    ],
    practiceText: 'the and for you that with have this will your from',
    requiredAccuracy: 88,
    targetWpm: 16,
    xpReward: 60,
  },
  {
    id: 'mobile-2',
    order: 2,
    course: 'mobile',
    title: '02. Alternating-Thumb Rhythm',
    description: 'Practice words that alternate between left and right thumbs to eliminate single-thumb fatigue.',
    difficulty: 'beginner',
    learningObjective: 'Alternate left and right thumb taps smoothly across balanced letter pairs.',
    targetKeys: ['a', 'k', 's', 'l', 'd', 'j'],
    steps: [
      {
        title: 'Left-Right-Left cadence',
        body: 'Notice how "hand", "work", and "island" naturally bounce between left and right thumbs.',
        demoAction: 'thumb-alternate',
      },
    ],
    practiceText: 'work hand land make form risk island panel sign auto',
    requiredAccuracy: 89,
    targetWpm: 19,
    xpReward: 70,
    unlockRequirement: 'mobile-1',
  },
  {
    id: 'mobile-3',
    order: 3,
    course: 'mobile',
    title: '03. Center-Key Letter Accuracy',
    description: 'Sharpen taps on tight center keys (T, Y, G, H, V, B, N) where mobile typos happen most.',
    difficulty: 'beginner',
    learningObjective: 'Hit adjacent center letters cleanly without relying on autocorrect rescue.',
    targetKeys: ['t', 'y', 'g', 'h', 'b', 'n'],
    steps: [
      {
        title: 'Tap with the thumb tip, not the flat pad',
        body: 'Angling your thumb slightly gives a smaller, cleaner contact point on narrow center keys.',
      },
    ],
    practiceText: 'night bright thing young bring think habit button rhythm',
    requiredAccuracy: 90,
    targetWpm: 20,
    xpReward: 75,
    unlockRequirement: 'mobile-2',
  },
  {
    id: 'mobile-4',
    order: 4,
    course: 'mobile',
    title: '04. Common Mobile Word Patterns',
    description: 'Build speed on everyday messaging phrases and contractions.',
    difficulty: 'beginner',
    learningObjective: 'Type high-frequency mobile chat words smoothly with consistent spacing.',
    targetKeys: ['e', 'o', 'u', 'i', 'n'],
    steps: [
      {
        title: 'Keep spaces deliberate',
        body: 'Hit the Spacebar cleanly with your dominant thumb right after finishing each word.',
      },
    ],
    practiceText: 'hey can we meet soon just let me know when you get there',
    requiredAccuracy: 90,
    targetWpm: 24,
    xpReward: 85,
    unlockRequirement: 'mobile-3',
  },
  {
    id: 'mobile-5',
    order: 5,
    course: 'mobile',
    title: '05. Spacebar & Quick Punctuation',
    description: 'Master periods, commas, apostrophes, and question marks on touch keyboards.',
    difficulty: 'intermediate',
    learningObjective: 'Insert punctuation cleanly without extra stray spaces.',
    targetKeys: ['.', ',', '?', "'"],
    steps: [
      {
        title: 'Clean punctuation spacing',
        body: 'Place periods and commas immediately after the last letter, followed by one space.',
      },
    ],
    practiceText: "Yes, I'm on my way! Did you grab the tickets, or should I?",
    requiredAccuracy: 90,
    targetWpm: 24,
    xpReward: 95,
    unlockRequirement: 'mobile-4',
  },
  {
    id: 'mobile-6',
    order: 6,
    course: 'mobile',
    title: '06. Capitalization & Number Layer',
    description: 'Switch smoothly between letters, Shift capitals, and the numeric/symbol layer.',
    difficulty: 'intermediate',
    learningObjective: 'Toggle Shift and ?123 layers cleanly for addresses, times, and names.',
    targetKeys: ['1', '2', '3', '4', '5'],
    steps: [
      {
        title: 'Left-thumb layer switch, right-thumb tap',
        body: 'Tap Shift or ?123 with your left thumb while your right thumb prepares the next character.',
      },
    ],
    practiceText: 'Meet Maya at Gate 14 by 6:30 PM on 2nd Ave.',
    requiredAccuracy: 90,
    targetWpm: 22,
    xpReward: 100,
    unlockRequirement: 'mobile-5',
  },
  {
    id: 'mobile-7',
    order: 7,
    course: 'mobile',
    title: '07. Precision Corrections & Backspace',
    description: 'Spot slips immediately and fix them cleanly without over-deleting whole words.',
    difficulty: 'intermediate',
    learningObjective: 'Maintain 92%+ keystroke accuracy on tricky double-letter and similar words.',
    targetKeys: ['s', 'l', 'e', 'r'],
    steps: [
      {
        title: 'Short tap vs hold on Backspace',
        body: 'Single taps erase one letter cleanly; avoid holding Backspace and wiping out whole words.',
      },
    ],
    practiceText: 'little letter coffee street follow mirror address success',
    requiredAccuracy: 92,
    targetWpm: 25,
    xpReward: 105,
    unlockRequirement: 'mobile-6',
  },
  {
    id: 'mobile-8',
    order: 8,
    course: 'mobile',
    title: '08. Predictive Text & Autocorrect Awareness',
    description: 'Learn when exact manual letters matter (names, codes, jargon) versus everyday prose.',
    difficulty: 'intermediate',
    learningObjective: 'Type exact proper nouns and identifiers inside TypeMaster without relying on autocorrect.',
    targetKeys: ['k', 'x', 'z', 'q'],
    steps: [
      {
        title: 'Note on third-party keyboards',
        body: 'TypeMaster measures the characters delivered into this exercise field. For names and codes, type exact letters deliberately rather than letting autocorrect guess.',
      },
    ],
    practiceText: 'Kiran sent zip code 94107 and promo ID XQ-42 to Priya.',
    requiredAccuracy: 92,
    targetWpm: 23,
    xpReward: 110,
    unlockRequirement: 'mobile-7',
  },
  {
    id: 'mobile-9',
    order: 9,
    course: 'mobile',
    title: '09. Swipe & Glide Typing Flow',
    description: 'Practice continuous glide-friendly words if your installed Android keyboard supports swipe typing.',
    difficulty: 'intermediate',
    learningObjective: 'Glide smoothly across connected words (or tap crisply if using two-thumb tapping).',
    targetKeys: ['s', 'w', 'i', 'p', 'e'],
    steps: [
      {
        title: 'Smooth arcs and clear pauses on corners',
        body: 'If your keyboard supports glide typing, trace straight paths between letters and pause briefly on sharp corners. Tap typing works too!',
        demoAction: 'swipe-flow',
      },
    ],
    practiceText: 'simple smooth glide across bright morning clouds today',
    requiredAccuracy: 91,
    targetWpm: 28,
    xpReward: 120,
    unlockRequirement: 'mobile-8',
  },
  {
    id: 'mobile-10',
    order: 10,
    course: 'mobile',
    title: '10. Real-World Sentence Practice',
    description: 'Write full, natural multi-sentence messages cleanly on a smartphone.',
    difficulty: 'advanced',
    learningObjective: 'Sustain 93%+ accuracy across longer conversational sentences.',
    targetKeys: ['a', 'e', 'i', 'o', 'u'],
    steps: [
      {
        title: 'Keep a steady two-thumb tempo',
        body: 'Read one short phrase ahead while your thumbs finish the current word.',
      },
    ],
    practiceText:
      'Thanks for sending the updated notes! I read through section two and left a quick comment before heading home.',
    requiredAccuracy: 93,
    targetWpm: 30,
    xpReward: 130,
    unlockRequirement: 'mobile-9',
  },
  {
    id: 'mobile-11',
    order: 11,
    course: 'mobile',
    title: '11. Mobile Speed & Accuracy Challenge',
    description: 'Timed smartphone sprint balancing rapid thumb cadence with crisp precision.',
    difficulty: 'advanced',
    learningObjective: 'Finish the sprint within 60 seconds at 34+ WPM and 93%+ accuracy.',
    targetKeys: ['t', 'h', 'e', 'a', 'r', 's'],
    steps: [
      {
        title: 'Relaxed speed',
        body: 'Light taps travel faster than hard presses. Keep both thumbs moving in rhythm.',
      },
    ],
    practiceText:
      'Clean thumb coordination turns every quick message into effortless flow. Stay accurate first, keep your grip light, and finish strong!',
    timeLimitSeconds: 60,
    requiredAccuracy: 93,
    targetWpm: 34,
    xpReward: 160,
    unlockRequirement: 'mobile-10',
  },
];

export const ALL_LESSONS: LessonDefinition[] = [...LAPTOP_LESSONS, ...MOBILE_LESSONS];

export function getLessonById(id: string): LessonDefinition | undefined {
  return ALL_LESSONS.find((l) => l.id === id);
}
