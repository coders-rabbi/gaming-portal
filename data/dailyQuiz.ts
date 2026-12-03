/** Demo question bank and contestants until a real quiz backend exists. */
export type QuizTopicId = 'science' | 'math' | 'knowledge';

export interface QuizQuestion {
  prompt: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
}

export interface QuizTopic {
  id: QuizTopicId;
  name: string;
  perDay: number;
  bank: QuizQuestion[];
}

const q = (prompt: string, options: string[], answer: number): QuizQuestion => ({ prompt, options, answer });

export const QUIZ_TOPICS: QuizTopic[] = [
  {
    id: 'science',
    name: 'Science',
    perDay: 3,
    bank: [
      q('Which planet is known as the Red Planet?', ['Venus', 'Mars', 'Jupiter', 'Mercury'], 1),
      q('What do plants take in from the air to make food?', ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Helium'], 2),
      q('At what temperature does pure water freeze at sea level?', ['0°C', '10°C', '50°C', '100°C'], 0),
      q('Which organ pumps blood around your body?', ['Lungs', 'Brain', 'Stomach', 'Heart'], 3),
      q('What force pulls objects toward the Earth?', ['Magnetism', 'Gravity', 'Friction', 'Electricity'], 1),
      q('Which of these animals is a mammal?', ['Shark', 'Frog', 'Dolphin', 'Penguin'], 2),
      q('What is the closest star to Earth?', ['The Sun', 'Sirius', 'The Pole Star', 'Vega'], 0),
      q('What is water called when it becomes a gas?', ['Ice', 'Dew', 'Rain', 'Water vapour'], 3),
      q('How many legs does an insect have?', ['4', '6', '8', '10'], 1),
    ],
  },
  {
    id: 'math',
    name: 'Math',
    perDay: 4,
    bank: [
      q('What is 7 × 8?', ['54', '56', '64', '48'], 1),
      q('What is half of 90?', ['40', '50', '45', '35'], 2),
      q('How many sides does a hexagon have?', ['6', '5', '7', '8'], 0),
      q('What is 125 − 48?', ['87', '83', '73', '77'], 3),
      q('What is 9 + 6 × 2?', ['30', '21', '24', '17'], 1),
      q('Which of these is a prime number?', ['9', '15', '13', '21'], 2),
      q('What is 3/4 of 20?', ['15', '12', '16', '5'], 0),
      q('How many minutes are in 2 and a half hours?', ['120', '130', '180', '150'], 3),
      q('What is 144 ÷ 12?', ['11', '12', '14', '13'], 1),
      q('What comes next: 2, 4, 8, 16, …?', ['20', '24', '32', '30'], 2),
      q('What is the perimeter of a square with side 5 cm?', ['20 cm', '25 cm', '10 cm', '15 cm'], 0),
      q('What is 1000 − 1?', ['990', '909', '1001', '999'], 3),
    ],
  },
  {
    id: 'knowledge',
    name: 'General Knowledge',
    perDay: 5,
    bank: [
      q('What is the capital of Bangladesh?', ['Chattogram', 'Dhaka', 'Sylhet', 'Khulna'], 1),
      q('Which is the largest ocean?', ['Atlantic', 'Indian', 'Pacific', 'Arctic'], 2),
      q('How many continents are there?', ['7', '5', '6', '8'], 0),
      q('Which is the national flower of Bangladesh?', ['Rose', 'Lotus', 'Marigold', 'Water lily'], 3),
      q('How many days are in a leap year?', ['365', '366', '364', '360'], 1),
      q('Which is the national animal of Bangladesh?', ['Elephant', 'Deer', 'Royal Bengal Tiger', 'Lion'], 2),
      q('In which direction does the Sun rise?', ['East', 'West', 'North', 'South'], 0),
      q('Which is the largest animal on Earth?', ['Elephant', 'Giraffe', 'Shark', 'Blue whale'], 3),
      q('How many colours are usually named in a rainbow?', ['5', '7', '6', '9'], 1),
      q('Which country is famous for the pyramids of Giza?', ['India', 'China', 'Egypt', 'Greece'], 2),
      q('What is the tallest mountain above sea level?', ['Everest', 'K2', 'Kilimanjaro', 'Fuji'], 0),
      q('Which instrument has black and white keys?', ['Guitar', 'Flute', 'Drum', 'Piano'], 3),
      q('In which month is Bangladesh’s Victory Day?', ['March', 'December', 'February', 'August'], 1),
      q('Which bird is the national bird of Bangladesh?', ['Parrot', 'Crow', 'Magpie robin', 'Peacock'], 2),
      q('How many players from one team are on a football pitch?', ['11', '9', '10', '12'], 0),
    ],
  },
];

export const TOTAL_QUESTIONS = QUIZ_TOPICS.reduce((sum, topic) => sum + topic.perDay, 0);

/** Calendar day in the visitor's own time zone, e.g. "2026-12-03". */
export function getDayKey(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const dayNumber = (dayKey: string) => Math.floor(Date.parse(`${dayKey}T00:00:00Z`) / 86_400_000);

/** The bank is split into daily sets that repeat in order. */
export function getDailyQuestions(topic: QuizTopic, dayKey: string): QuizQuestion[] {
  const sets = Math.floor(topic.bank.length / topic.perDay);
  const start = (dayNumber(dayKey) % sets) * topic.perDay;
  return topic.bank.slice(start, start + topic.perDay);
}

export interface Contestant {
  name: string;
  answered: Record<QuizTopicId, number>;
  correct: Record<QuizTopicId, number>;
  seconds: number;
  isYou?: boolean;
}

const DEMO_CONTESTANTS = ['PixelPanda', 'StarFox', 'MathWizard', 'NovaKid', 'LuckyOwl', 'RocketRina', 'BrainyBee'];

/** The same day always gives the same demo contestants. */
export function getDemoContestants(dayKey: string): Contestant[] {
  const day = dayNumber(dayKey);

  return DEMO_CONTESTANTS.map((name, index) => {
    const seed = (day * 37 + index * 101) % 997;
    const answered = {} as Contestant['answered'];
    const correct = {} as Contestant['correct'];

    QUIZ_TOPICS.forEach((topic, topicIndex) => {
      // The last two are still part-way through.
      const unfinished = index >= DEMO_CONTESTANTS.length - 2 && topicIndex === 2;
      answered[topic.id] = unfinished ? 2 : topic.perDay;
      correct[topic.id] = Math.max(0, answered[topic.id] - ((seed >> (topicIndex * 2)) % 3));
    });

    return { name, answered, correct, seconds: 70 + (seed % 140) };
  });
}
