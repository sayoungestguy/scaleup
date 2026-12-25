import axios, { isAxiosError } from 'axios';

import { IActivity } from 'app/shared/model/activity.model';
import { IActivityInvite } from 'app/shared/model/activity-invite.model';
import { ISkill } from 'app/shared/model/skill.model';
import { IUserProfile } from 'app/shared/model/user-profile.model';
import { Reply } from './sessions';

type Codes = Record<string, number>;

const codeRef = (codes: Codes, key: string) => {
  if (!codes[key]) {
    throw new Error(`ScaleUp is missing its "${key}" setting. Ask your administrator to add it.`);
  }
  return { id: codes[key] };
};

/** Turns a failed request into something a person can act on. */
export const explain = (error: unknown, fallback: string) => {
  if (isAxiosError(error)) {
    if (!error.response) {
      return `${fallback} Check your connection and try again.`;
    }
    if (error.response.status === 403) {
      return `${fallback} You don't have permission to do this.`;
    }
    return `${fallback} Try again.`;
  }
  return error instanceof Error ? error.message : fallback;
};

export const saveProfile = async (profile: IUserProfile) =>
  profile.id ? axios.put(`api/user-profiles/${profile.id}`, profile) : axios.post('api/user-profiles', profile);

export const addUserSkill = async (codes: Codes, profileId: number, skillId: number, type: 'teach' | 'learn', years = 0) =>
  axios.post('api/user-skills', {
    yearsOfExperience: years,
    userProfile: { id: profileId },
    skill: { id: skillId },
    skillType: codeRef(codes, type),
  });

export const removeUserSkill = async (recordId: number) => axios.delete(`api/user-skills/${recordId}`);

export const createSkill = async (skillName: string) => (await axios.post<ISkill>('api/skills', { skillName })).data;

export const saveSession = async (activity: IActivity) =>
  (activity.id
    ? await axios.put<IActivity>(`api/activities/${activity.id}`, activity)
    : await axios.post<IActivity>('api/activities', activity)
  ).data;

export const cancelSession = async (id: number) => axios.delete(`api/activities/${id}`);

/** Invites each person in turn and returns the ids of those who could not be invited. */
export const invitePeople = async (codes: Codes, activityId: number, profileIds: number[]) => {
  const results = await Promise.allSettled(
    profileIds.map(async id =>
      axios.post('api/activity-invites', {
        willParticipate: false,
        activity: { id: activityId },
        inviteeProfile: { id },
        status: codeRef(codes, 'pending'),
      }),
    ),
  );
  return profileIds.filter((_, i) => results[i].status === 'rejected');
};

export const replyToInvite = async (codes: Codes, invite: IActivityInvite, reply: Reply) =>
  axios.put(`api/activity-invites/${invite.id}`, { ...invite, willParticipate: reply === 'accepted', status: codeRef(codes, reply) });

export const removeInvite = async (id: number) => axios.delete(`api/activity-invites/${id}`);

export const sendMessage = async (senderId: number, receiverId: number, content: string) =>
  axios.post('api/messages', {
    content,
    sentAt: new Date().toISOString(),
    isDeleted: false,
    senderProfile: { id: senderId },
    receiverProfile: { id: receiverId },
  });

export const deleteMessage = async (id: number) => axios.delete(`api/messages/${id}`);
