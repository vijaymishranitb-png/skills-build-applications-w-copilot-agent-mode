import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

const endpoint = '/api/leaderboard';
const loadLeaderboard = () => getJson<unknown>(endpoint);

export default function Leaderboard() {
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      endpoint={endpoint}
      collection="leaderboard"
      emptyMessage="No leaderboard rankings yet."
      load={loadLeaderboard}
    />
  );
}
