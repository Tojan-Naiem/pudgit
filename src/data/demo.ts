import type { GuideData } from '../types';
import data from '../../public/guides/redis/redis.json';

/** The example guide. Its source of truth is public/guides/redis/redis.json (also served as a saved guide). */
export const DEMO = data as unknown as GuideData;
