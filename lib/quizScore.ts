import { getDailyQuestions, QUIZ_TOPICS, type QuizTopicId } from '@/data/dailyQuiz';

export function countCorrect(answers: Record<QuizTopicId, number[]>, day: string) {
  const byTopic = {} as Record<QuizTopicId, number>;
  let total = 0;

  for (const topic of QUIZ_TOPICS) {
    const questions = getDailyQuestions(topic, day);
    byTopic[topic.id] = answers[topic.id].filter((option, index) => questions[index]?.answer === option).length;
    total += byTopic[topic.id];
  }

  return { byTopic, total };
}
