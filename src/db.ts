import Dexie, { Table } from 'dexie';

export interface PracticeSession {
  id?: number;
  word: string;
  topic: string;
  subtopic: string;
  score: number;
  correct: boolean;
  date: number;
  sentence: string;
  improved?: string;
  explanation: string;
  level: string;
}

export class VocaMindDB extends Dexie {
  sessions!: Table<PracticeSession>;

  constructor() {
    super('VocaMindDB');
    this.version(1).stores({
      sessions: '++id, word, topic, subtopic, score, date, level'
    });
  }
}

export const db = new VocaMindDB();
