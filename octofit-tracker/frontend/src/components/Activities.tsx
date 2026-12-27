import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

const endpoint = '/api/activities';
const loadActivities = () => getJson<unknown>(endpoint);

export default function Activities() {
  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      endpoint={endpoint}
      collection="activities"
      emptyMessage="No activities yet."
      load={loadActivities}
    />
  );
}
