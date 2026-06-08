import { SessionStats } from '../../types';
import { PersistenceService } from './PersistenceService';

/** Tracks completed/broken sessions and the current streak. Reads/writes through PersistenceService — no separate storage. */
export class SessionStatsService {
  constructor(private readonly persistence: PersistenceService) {}

  getStats(): SessionStats {
    return this.persistence.read().sessionStats;
  }

  async recordComplete(): Promise<SessionStats> {
    const stats = this.getStats();
    const updated: SessionStats = {
      completed: stats.completed + 1,
      broken: stats.broken,
      streak: stats.streak + 1,
    };
    await this.persistence.writeStats(updated);
    return updated;
  }

  async recordBroken(): Promise<SessionStats> {
    const stats = this.getStats();
    const updated: SessionStats = {
      completed: stats.completed,
      broken: stats.broken + 1,
      streak: 0,
    };
    await this.persistence.writeStats(updated);
    return updated;
  }
}
