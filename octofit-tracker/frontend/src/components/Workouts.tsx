import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

const endpoint = `/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`;
const loadSuggestions = () => getJson<unknown>(endpoint);

export default function Workouts() {
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      endpoint={endpoint}
      collection="suggestions"
      emptyMessage="No workout suggestions yet."
      load={loadSuggestions}
    />
  );
}
