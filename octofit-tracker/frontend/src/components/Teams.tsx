import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

const endpoint = '/api/teams';
const loadTeams = () => getJson<unknown>(endpoint);

export default function Teams() {
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      endpoint={endpoint}
      collection="teams"
      emptyMessage="No teams yet."
      load={loadTeams}
    />
  );
}
