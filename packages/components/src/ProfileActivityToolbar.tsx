import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { BlockComponent } from '../../framework/src/BlockComponent';
import { IBlock } from '../../framework/src/IBlock';
import { Message } from '../../framework/src/Message';
import MessageEnum, { getName } from '../../framework/src/Messages/MessageEnum';
import { runEngine } from '../../framework/src/RunEngine';
import { getStorageData } from '../../framework/src/Utilities';

/**
 * Profile activity toolbar (Instagram-style) shown on the logged-in user's own
 * profile for every account type (fan, band/artist, venue).
 *
 *   ♡ Likes  ·  Comments  ·  Follow back  ·  Shares  ·  Chat
 *
 * Each icon shows a red dot when there is something new since the user last
 * opened that tab. The first four open the ProfileActivity screen on that tab;
 * Chat opens the chat inbox. Data comes from existing endpoints only:
 *   - account_block/get_activity_log?tab=you  (notifications / activity log)
 *   - bx_block_chat/chats                      (unread chat messages)
 */

export type ProfileActivityKey =
  | 'likes'
  | 'comments'
  | 'followBack'
  | 'shares'
  | 'chat';

export type ProfileActivityFilter = Exclude<ProfileActivityKey, 'chat'>;

/** Storage key holding when the user last opened a ProfileActivity tab. */
export const profileActivitySeenKey = (tab: ProfileActivityFilter) =>
  `profileActivitySeen_${tab}`;

const ACTIVITY_LOG_ENDPOINT = 'account_block/get_activity_log?tab=you';
const CHAT_LIST_ENDPOINT = '/bx_block_chat/chats';

const lower = (value: unknown) =>
  typeof value === 'string' ? value.toLowerCase() : '';

/**
 * Works out which toolbar category an activity-log item belongs to, using its
 * notification_type first and the message text as a fallback.
 */
export const getActivityCategory = (
  item: any,
): ProfileActivityFilter | null => {
  const data = item?.attributes ?? item ?? {};
  const type = lower(data.notification_type);
  const message = lower(data.message);

  if (type.includes('follow')) return 'followBack';
  if (type.includes('share')) return 'shares';
  if (type.includes('like')) return 'likes';
  if (type.includes('comment') || type.includes('repl')) return 'comments';

  if (message.includes('shared')) return 'shares';
  if (message.includes('liked')) return 'likes';
  if (
    message.includes('commented') ||
    message.includes('replied') ||
    message.includes('comment')
  ) {
    return 'comments';
  }
  if (message.includes('follow')) return 'followBack';
  return null;
};

/**
 * True when someone is waiting for the user to Confirm / Remove their follow
 * request. (follow_back on old notifications is not kept up to date, so it is
 * not used for the dot.)
 */
const isFollowActionPending = (data: any) =>
  !data.is_confirm && (data.follow_back === null || data.follow_back === '');

type ActivityDots = Record<ProfileActivityKey, boolean>;

const EMPTY_DOTS: ActivityDots = {
  likes: false,
  comments: false,
  followBack: false,
  shares: false,
  chat: false,
};

export interface ProfileActivityToolbarTheme {
  foreground: string;
  muted: string;
  primary: string;
  border: string;
  card: string;
}

interface Props {
  navigation?: any;
  theme: ProfileActivityToolbarTheme;
  /** Opens the ProfileActivity screen on the given tab. */
  onOpenActivity: (tab: ProfileActivityFilter) => void;
  onOpenChat: () => void;
  testID?: string;
}

interface S {
  dots: ActivityDots;
  /** Total unread chat messages, shown as a count on the chat icon. */
  unreadChatCount: number;
}

interface SS {}

const ICONS: { key: ProfileActivityKey; icon: string; label: string }[] = [
  { key: 'likes', icon: 'heart', label: 'Likes' },
  { key: 'comments', icon: 'message-square', label: 'Comments' },
  { key: 'followBack', icon: 'repeat', label: 'Follow back' },
  { key: 'shares', icon: 'corner-up-left', label: 'Shares' },
  { key: 'chat', icon: 'message-circle', label: 'Chat' },
];

export default class ProfileActivityToolbar extends BlockComponent<
  Props,
  S,
  SS
> {
  activityLogCallId: string = '';
  chatListCallId: string = '';
  focusUnsubscribe: (() => void) | null = null;

  constructor(props: Props) {
    super(props);
    this.receive = this.receive.bind(this);
    this.subScribedMessages = [getName(MessageEnum.RestAPIResponceMessage)];
    this.state = { dots: { ...EMPTY_DOTS }, unreadChatCount: 0 };
    runEngine.attachBuildingBlock(this as IBlock, this.subScribedMessages);
  }

  async componentDidMount() {
    super.componentDidMount();
    this.refresh();
    const nav = this.props.navigation;
    if (nav && typeof nav.addListener === 'function') {
      const sub = nav.addListener('focus', this.refresh);
      this.focusUnsubscribe =
        typeof sub === 'function' ? sub : () => sub?.remove?.();
    }
  }

  async componentWillUnmount() {
    if (this.focusUnsubscribe) {
      this.focusUnsubscribe();
      this.focusUnsubscribe = null;
    }
    await super.componentWillUnmount();
  }

  refresh = async () => {
    const token = await getStorageData('authToken');
    if (!token) {
      this.setState({ dots: { ...EMPTY_DOTS }, unreadChatCount: 0 });
      return;
    }
    this.activityLogCallId = this.sendGet(ACTIVITY_LOG_ENDPOINT, token);
    this.chatListCallId = this.sendGet(CHAT_LIST_ENDPOINT, token);
  };

  sendGet = (endpoint: string, token: string) => {
    const msg = new Message(getName(MessageEnum.RestAPIRequestMessage));
    msg.addData(getName(MessageEnum.RestAPIResponceEndPointMessage), endpoint);
    msg.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({ 'Content-Type': 'application/json', token }),
    );
    msg.addData(getName(MessageEnum.RestAPIRequestMethodMessage), 'GET');
    runEngine.sendMessage(msg.id, msg);
    return msg.messageId;
  };

  async receive(_from: string, message: Message) {
    if (getName(MessageEnum.RestAPIResponceMessage) !== message.id) {
      return;
    }
    const callId = message.getData(
      getName(MessageEnum.RestAPIResponceDataMessage),
    );
    if (callId !== this.activityLogCallId && callId !== this.chatListCallId) {
      return;
    }
    const json = message.getData(
      getName(MessageEnum.RestAPIResponceSuccessMessage),
    );
    const list = Array.isArray(json?.data) ? json.data : [];

    if (callId === this.activityLogCallId) {
      this.activityLogCallId = '';
      await this.applyActivityLog(list);
    } else {
      this.chatListCallId = '';
      // Same chats the inbox shows: archived and deleted ones are left out.
      const unreadChatCount = list.reduce((total: number, item: any) => {
        const a = item?.attributes ?? {};
        if (a.is_archived || a.is_deleted) return total;
        const unread = Number(a.unread_message ?? 0);
        return total + (Number.isFinite(unread) && unread > 0 ? unread : 0);
      }, 0);
      this.setState(prev => ({
        unreadChatCount,
        dots: { ...prev.dots, chat: unreadChatCount > 0 },
      }));
    }
  }

  applyActivityLog = async (list: any[]) => {
    const tabs: ProfileActivityFilter[] = [
      'likes',
      'comments',
      'followBack',
      'shares',
    ];
    const lastSeen: Record<string, number> = {};
    for (const tab of tabs) {
      const stored = await getStorageData(profileActivitySeenKey(tab));
      const t = new Date(stored || 0).getTime();
      lastSeen[tab] = Number.isNaN(t) ? 0 : t;
    }
    const next = {
      likes: false,
      comments: false,
      followBack: false,
      shares: false,
    };
    list.forEach(item => {
      const data = item?.attributes ?? {};
      const category = getActivityCategory(item);
      if (!category) return;
      const created = new Date(data.created_at || 0).getTime() || 0;
      if (!data.is_read && created > lastSeen[category]) {
        next[category] = true;
      }
      if (category === 'followBack' && isFollowActionPending(data)) {
        next.followBack = true;
      }
    });
    this.setState(prev => ({ dots: { ...prev.dots, ...next } }));
  };

  handlePress = (key: ProfileActivityKey) => {
    if (key === 'chat') {
      this.props.onOpenChat();
      return;
    }
    this.setState(prev => ({ dots: { ...prev.dots, [key]: false } }));
    this.props.onOpenActivity(key);
  };

  render() {
    const { theme, testID } = this.props;
    return (
      <View
        testID={testID ?? 'profileActivityToolbar'}
        style={[
          styles.container,
          { borderColor: theme.border, backgroundColor: theme.card },
        ]}
      >
        {ICONS.map(({ key, icon, label }) => (
          <TouchableOpacity
            key={key}
            testID={`profileActivity_${key}`}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={styles.button}
            activeOpacity={0.7}
            onPress={() => this.handlePress(key)}
          >
            <Feather
              name={icon}
              size={24}
              color={key === 'likes' ? theme.primary : theme.foreground}
            />
            {key === 'chat' && this.state.unreadChatCount > 0 ? (
              <View
                testID="profileActivityChatCount"
                style={[styles.countBadge, { borderColor: theme.card }]}
              >
                <Text style={styles.countBadgeText}>
                  {this.state.unreadChatCount > 99
                    ? '99+'
                    : String(this.state.unreadChatCount)}
                </Text>
              </View>
            ) : (
              this.state.dots[key] && (
                <View
                  testID={`profileActivityDot_${key}`}
                  style={[styles.dot, { borderColor: theme.card }]}
                />
              )
            )}
          </TouchableOpacity>
        ))}
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginTop: 12,
    marginBottom: 4,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  countBadge: {
    position: 'absolute',
    top: -6,
    left: '52%',
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF1F1F',
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 13,
  },
  dot: {
    position: 'absolute',
    top: 0,
    right: '28%',
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
    backgroundColor: '#FF1F1F',
  },
});
