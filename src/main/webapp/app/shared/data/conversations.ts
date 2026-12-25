import dayjs from 'dayjs';

import { IMessage } from 'app/shared/model/message.model';

export interface Conversation {
  otherId: number;
  /** Oldest first. */
  messages: IMessage[];
}

const sentAt = (message: IMessage) => dayjs(message.sentAt).valueOf();

/** Groups messages by the other person, with the most recent conversation first. */
export const buildConversations = (messages: IMessage[], myId: number): Conversation[] => {
  const byPerson = new Map<number, Map<number, IMessage>>();
  messages.forEach(message => {
    const from = message.senderProfile?.id;
    const to = message.receiverProfile?.id;
    if (message.isDeleted || !from || !to || (from !== myId && to !== myId)) {
      return;
    }
    const otherId = from === myId ? to : from;
    if (!byPerson.has(otherId)) {
      byPerson.set(otherId, new Map());
    }
    // Keyed by id, because a note to yourself is both sent and received
    byPerson.get(otherId).set(message.id, message);
  });
  return [...byPerson]
    .map(([otherId, thread]) => ({ otherId, messages: [...thread.values()].sort((a, b) => sentAt(a) - sentAt(b)) }))
    .sort((a, b) => sentAt(b.messages[b.messages.length - 1]) - sentAt(a.messages[a.messages.length - 1]));
};
