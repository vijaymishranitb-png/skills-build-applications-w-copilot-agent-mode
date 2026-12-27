import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function isObjectIdString(value: unknown): value is string {
  return typeof value === 'string' && /^[\da-f]{24}$/i.test(value);
}

function isObjectIdStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isObjectIdString);
}

function invalidActivity(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function invalidTeam(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw invalidActivity('Activity request must be an object');
  const { userId, teamId, type, minutes } = input;
  if (
    !isObjectIdString(userId)
    || !isObjectIdString(teamId)
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw invalidActivity('Activity request has invalid fields');
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) throw invalidActivity('Activity user or team does not exist');

  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw invalidTeam('Team request must be an object');
  const { name, mascot, members } = input;
  if (
    typeof name !== 'string'
    || name.trim().length === 0
    || typeof mascot !== 'string'
    || mascot.trim().length === 0
    || (members !== undefined && !isObjectIdStringArray(members))
  ) {
    throw invalidTeam('Team request has invalid fields');
  }

  const team = await Team.create({
    name,
    mascot,
    ...(members === undefined ? {} : { members }),
  });
  return team.toObject();
}

export async function getLeaderboard() {
  const [teams, activityTotals] = await Promise.all([
    Team.find().select('_id name').lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(activityTotals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map(({ _id, name }) => ({ teamName: name, totalPoints: pointsByTeam.get(_id.toString()) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).select('_id fitnessGoal').lean();
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  const [recentActivity, workouts] = await Promise.all([
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).select('type').lean(),
    Workout.find().lean(),
  ]);
  const goalMatches = workouts.filter(({ focus }) => focus === user.fitnessGoal);
  const activityMatches = workouts.filter(({ focus }) => focus === recentActivity?.type && focus !== user.fitnessGoal);
  const otherWorkouts = workouts.filter(
    ({ focus }) => focus !== user.fitnessGoal && focus !== recentActivity?.type,
  );

  return [...goalMatches, ...activityMatches, ...otherWorkouts].map((workout) => ({
    ...workout,
    reason: workout.focus === user.fitnessGoal
      ? `Recommended for your ${user.fitnessGoal} goal${recentActivity ? ` and recent ${recentActivity.type} activity` : ''}.`
      : workout.focus === recentActivity?.type
        ? `Recommended based on your recent ${recentActivity.type} activity.`
        : `Suggested as another option for your ${user.fitnessGoal} goal.`,
  }));
}

export { User };
