import { DeviceEventEmitter } from 'react-native';
import { IBlock } from '../../../framework/src/IBlock';
import { Message } from '../../../framework/src/Message';
import { BlockComponent } from '../../../framework/src/BlockComponent';
import MessageEnum, {
  getName,
} from '../../../framework/src/Messages/MessageEnum';
import { runEngine } from '../../../framework/src/RunEngine';
import {
  getStorageData,
  setStorageData,
} from '../../../framework/src/Utilities';
import {
  lightTheme,
  PROFILE_THEME_CHANGED_EVENT,
  PROFILE_THEME_STORAGE_KEY,
  redesignTheme,
} from '../../utilities/src/Colors';
import {
  getActivityCategory,
  ProfileActivityFilter,
  profileActivitySeenKey,
} from '../../../components/src/ProfileActivityToolbar';

/**
 * Profile activity hub opened from the profile toolbar. Every list is built on
 * the device from APIs the app already uses; no backend change is needed:
 *
 *  - Likes:       GET /shows, keeping items with like_by_me = true
 *  - Comments:    comments on the user's own shows/posts (from /shows), via
 *                 GET /bx_block_comments/comments?commentable_id=&commentable_type=
 *  - Follow back: follow items from GET account_block/get_activity_log?tab=you,
 *                 with the existing confirm_follow / follow_back actions
 *  - Shares:      shows/posts shared in chats ("event" messages in
 *                 GET /bx_block_chat/history?chat_id=), sent and received
 */

const SHOWS_ENDPOINT = '/shows';
const COMMENTS_ENDPOINT = '/bx_block_comments/comments';
const ACTIVITY_LOG_ENDPOINT = 'account_block/get_activity_log?tab=you';
const CHAT_LIST_ENDPOINT = '/bx_block_chat/chats';
const CHAT_HISTORY_ENDPOINT = '/bx_block_chat/history?chat_id=';
const CONFIRM_FOLLOW_ENDPOINT = 'bx_block_favourites/follows/confirm_follow';
const FOLLOW_BACK_ENDPOINT = 'bx_block_favourites/follows/follow_back';
/** Same call the Following screen uses: people the given account follows. */
const FOLLOWING_LIST_ENDPOINT = '/bx_block_favourites/follows?account_id=';

/** Caps so one screen open does not fire an unbounded number of requests. */
const MAX_COMMENT_SOURCES = 25;
const MAX_CHATS_FOR_SHARES = 30;

export const ACTIVITY_TABS: { key: ProfileActivityFilter; label: string }[] = [
  { key: 'likes', label: 'Likes' },
  { key: 'comments', label: 'Comments' },
  { key: 'followBack', label: 'Follow back' },
  { key: 'shares', label: 'Shares' },
];

export interface ActivityContentItem {
  key: string;
  id: string;
  type: 'show' | 'post';
  title: string;
  image: string;
  date: string;
  state: string;
  accountId: string;
  likeByMe: boolean;
  commentsCount: number;
}

export interface ActivityCommentRow {
  key: string;
  comment: string;
  authorName: string;
  authorImage: string;
  authorId: string;
  authorType: string;
  createdAt: string;
  target: ActivityContentItem;
}

export interface ActivityShareRow {
  key: string;
  sharedByMe: boolean;
  personName: string;
  personImage: string;
  title: string;
  image: string;
  date: string;
  createdAt: string;
  contentId: string;
  contentType: 'show' | 'post';
}

export interface Props {
  navigation: any;
  route?: any;
  id?: string;
}

interface S {
  activeTab: ProfileActivityFilter;
  isDarkMode: boolean;
  userId: string;
  loading: Record<ProfileActivityFilter, boolean>;
  loaded: Record<ProfileActivityFilter, boolean>;
  likedItems: ActivityContentItem[];
  commentRows: ActivityCommentRow[];
  followItems: any[];
  shareRows: ActivityShareRow[];
}

interface SS {
  id: any;
}

type PendingRequest =
  | { kind: 'shows'; purpose: 'likes' | 'comments' }
  | { kind: 'comments'; target: ActivityContentItem }
  | { kind: 'activityLog' }
  | { kind: 'followingList' }
  | { kind: 'chatList' }
  | { kind: 'chatHistory'; chat: any }
  | { kind: 'followAction' };

const FALSE_FLAGS: Record<ProfileActivityFilter, boolean> = {
  likes: false,
  comments: false,
  followBack: false,
  shares: false,
};

const toImageUri = (value: any): string => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value.url || value.uri || value.image || '';
};

const timeOf = (value: string) => {
  const t = new Date(value || '').getTime();
  return Number.isNaN(t) ? 0 : t;
};

export default class ProfileActivityController extends BlockComponent<
  Props,
  S,
  SS
> {
  pending: Map<string, PendingRequest> = new Map();
  commentsRemaining = 0;
  collectedComments: ActivityCommentRow[] = [];
  historiesRemaining = 0;
  collectedShares: ActivityShareRow[] = [];
  followLogItems: any[] | null = null;
  followingIds: Set<string> | null = null;
  themeListener: { remove: () => void } | null = null;

  constructor(props: Props) {
    super(props);
    this.receive = this.receive.bind(this);
    this.subScribedMessages = [getName(MessageEnum.RestAPIResponceMessage)];

    const initialTab = props.route?.params?.tab as ProfileActivityFilter;
    this.state = {
      activeTab: ACTIVITY_TABS.some(t => t.key === initialTab)
        ? initialTab
        : 'likes',
      isDarkMode: true,
      userId: '',
      loading: { ...FALSE_FLAGS },
      loaded: { ...FALSE_FLAGS },
      likedItems: [],
      commentRows: [],
      followItems: [],
      shareRows: [],
    };
    runEngine.attachBuildingBlock(this as IBlock, this.subScribedMessages);
  }

  async componentDidMount() {
    super.componentDidMount();
    const savedTheme = await getStorageData(PROFILE_THEME_STORAGE_KEY);
    const userId = String((await getStorageData('user_id')) ?? '');
    this.setState({ isDarkMode: savedTheme !== 'false', userId }, () =>
      this.loadTab(this.state.activeTab),
    );
    this.themeListener = DeviceEventEmitter.addListener(
      PROFILE_THEME_CHANGED_EVENT,
      (isDarkMode: boolean) => this.setState({ isDarkMode }),
    );
  }

  async componentWillUnmount() {
    this.themeListener?.remove();
    this.themeListener = null;
    await super.componentWillUnmount();
  }

  getTheme = () => (this.state.isDarkMode ? redesignTheme : lightTheme);

  // ---------------------------------------------------------------- tabs

  selectTab = (tab: ProfileActivityFilter) => {
    this.setState({ activeTab: tab }, () => {
      if (!this.state.loaded[tab]) {
        this.loadTab(tab);
      } else {
        this.markTabSeen(tab);
      }
    });
  };

  refreshActiveTab = () => this.loadTab(this.state.activeTab);

  /** Records when the user last looked at a tab; the toolbar dot uses it. */
  markTabSeen = (tab: ProfileActivityFilter) => {
    setStorageData(profileActivitySeenKey(tab), new Date().toISOString());
  };

  setTabLoading = (tab: ProfileActivityFilter, value: boolean) => {
    this.setState(prev => ({
      loading: { ...prev.loading, [tab]: value },
      loaded: value ? prev.loaded : { ...prev.loaded, [tab]: true },
    }));
  };

  loadTab = async (tab: ProfileActivityFilter) => {
    const token = await getStorageData('authToken');
    if (!token) {
      this.setTabLoading(tab, false);
      return;
    }
    this.setTabLoading(tab, true);
    this.markTabSeen(tab);
    switch (tab) {
      case 'likes':
        this.request(SHOWS_ENDPOINT, token, { kind: 'shows', purpose: 'likes' });
        break;
      case 'comments':
        this.request(SHOWS_ENDPOINT, token, {
          kind: 'shows',
          purpose: 'comments',
        });
        break;
      case 'followBack':
        // The activity log keeps the state a follow notification had when it
        // was created, so it is checked against the real following list.
        this.followLogItems = null;
        this.followingIds = null;
        this.request(ACTIVITY_LOG_ENDPOINT, token, { kind: 'activityLog' });
        if (this.state.userId) {
          this.request(`${FOLLOWING_LIST_ENDPOINT}${this.state.userId}`, token, {
            kind: 'followingList',
          });
        } else {
          this.followingIds = new Set();
        }
        break;
      case 'shares':
        this.request(CHAT_LIST_ENDPOINT, token, { kind: 'chatList' });
        break;
    }
  };

  // ------------------------------------------------------------- network

  request = (
    endpoint: string,
    token: string,
    pending: PendingRequest,
    method: string = 'GET',
    body?: object,
  ) => {
    const msg = new Message(getName(MessageEnum.RestAPIRequestMessage));
    msg.addData(getName(MessageEnum.RestAPIResponceEndPointMessage), endpoint);
    msg.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({ 'Content-Type': 'application/json', token }),
    );
    msg.addData(getName(MessageEnum.RestAPIRequestMethodMessage), method);
    if (body) {
      msg.addData(
        getName(MessageEnum.RestAPIRequestBodyMessage),
        JSON.stringify(body),
      );
    }
    this.pending.set(msg.messageId, pending);
    runEngine.sendMessage(msg.id, msg);
  };

  async receive(_from: string, message: Message) {
    if (getName(MessageEnum.RestAPIResponceMessage) !== message.id) {
      return;
    }
    const callId = message.getData(
      getName(MessageEnum.RestAPIResponceDataMessage),
    );
    const pending = this.pending.get(callId);
    if (!pending) {
      return;
    }
    this.pending.delete(callId);
    const json = message.getData(
      getName(MessageEnum.RestAPIResponceSuccessMessage),
    );
    const ok = json != null && !json.errors;

    switch (pending.kind) {
      case 'shows':
        this.handleShows(ok ? json : null, pending.purpose);
        break;
      case 'comments':
        this.handleComments(ok ? json : null, pending.target);
        break;
      case 'activityLog':
        this.handleActivityLog(ok ? json : null);
        break;
      case 'followingList':
        this.handleFollowingList(ok ? json : null);
        break;
      case 'chatList':
        this.handleChatList(ok ? json : null);
        break;
      case 'chatHistory':
        this.handleChatHistory(ok ? json : null, pending.chat);
        break;
      case 'followAction':
        this.loadTab('followBack');
        break;
    }
  }

  // --------------------------------------------------------------- shows

  /** Flattens the /shows response ({ data: [{ <state>: [items] }] }). */
  extractContentItems = (json: any): ActivityContentItem[] => {
    const data = json?.data;
    const groups: any[] = Array.isArray(data) ? data : data ? [data] : [];
    const seen = new Set<string>();
    const items: ActivityContentItem[] = [];

    const addItem = (raw: any, stateName: string) => {
      if (!raw || typeof raw !== 'object') return;
      const src = raw.attributes ? { ...raw, ...raw.attributes } : raw;
      const type = src.type === 'post' ? 'post' : 'show';
      const id = String(src.id ?? '');
      if (!id) return;
      const key = `${type}-${id}`;
      if (seen.has(key)) return;
      seen.add(key);
      const media = Array.isArray(src.images_and_videos)
        ? src.images_and_videos[0]
        : null;
      items.push({
        key,
        id,
        type,
        title: src.event_title || src.name || src.description || '',
        image: toImageUri(media) || toImageUri(src.profile_image),
        date: src.date_of_the_show || src.created_at || '',
        state: src.state || stateName || '',
        accountId: String(src.account_id ?? ''),
        likeByMe: !!src.like_by_me,
        commentsCount: Number(src.comments_count ?? 0),
      });
    };

    groups.forEach(group => {
      if (Array.isArray(group)) {
        group.forEach(item => addItem(item, ''));
      } else if (group && typeof group === 'object') {
        Object.keys(group).forEach(stateName => {
          const list = group[stateName];
          if (Array.isArray(list)) {
            list.forEach(item => addItem(item, stateName));
          }
        });
      }
    });
    return items;
  };

  handleShows = async (json: any, purpose: 'likes' | 'comments') => {
    const items = json ? this.extractContentItems(json) : [];

    if (purpose === 'likes') {
      const likedItems = items
        .filter(item => item.likeByMe)
        .sort((a, b) => timeOf(b.date) - timeOf(a.date));
      this.setState({ likedItems });
      this.setTabLoading('likes', false);
      return;
    }

    const myItems = items
      .filter(
        item =>
          this.state.userId !== '' &&
          item.accountId === this.state.userId &&
          item.commentsCount > 0,
      )
      .slice(0, MAX_COMMENT_SOURCES);

    if (myItems.length === 0) {
      this.setState({ commentRows: [] });
      this.setTabLoading('comments', false);
      return;
    }
    const token = await getStorageData('authToken');
    this.collectedComments = [];
    this.commentsRemaining = myItems.length;
    myItems.forEach(target => {
      const commentableType = target.type === 'post' ? 'BxBlockPosts::Post' : 'Show';
      this.request(
        `${COMMENTS_ENDPOINT}?commentable_id=${target.id}&commentable_type=${commentableType}`,
        token,
        { kind: 'comments', target },
      );
    });
  };

  // ------------------------------------------------------------ comments

  handleComments = (json: any, target: ActivityContentItem) => {
    const list = Array.isArray(json?.data) ? json.data : [];
    list.forEach((item: any) => {
      const a = item?.attributes ?? {};
      const authorId = String(a.account_id ?? a.account?.id ?? '');
      if (authorId !== '' && authorId === this.state.userId) {
        return; // the user's own comments are not "new activity"
      }
      this.collectedComments.push({
        key: `${target.key}-c${item.id}`,
        comment: a.comment ?? '',
        authorName: a.account?.first_name ?? a.account_name ?? '',
        authorImage: a.profile_image_url ?? '',
        authorId,
        authorType: a.account?.account_type ?? '',
        createdAt: a.created_at ?? '',
        target,
      });
    });
    this.commentsRemaining -= 1;
    if (this.commentsRemaining <= 0) {
      const commentRows = [...this.collectedComments].sort(
        (x, y) => timeOf(y.createdAt) - timeOf(x.createdAt),
      );
      this.setState({ commentRows });
      this.setTabLoading('comments', false);
    }
  };

  // --------------------------------------------------------- follow back

  handleActivityLog = (json: any) => {
    this.followLogItems = Array.isArray(json?.data) ? json.data : [];
    this.buildFollowItems();
  };

  handleFollowingList = (json: any) => {
    const list = Array.isArray(json?.data) ? json.data : [];
    this.followingIds = new Set(
      list
        .map((item: any) => String(item?.attributes?.account_id ?? ''))
        .filter((id: string) => id !== ''),
    );
    this.buildFollowItems();
  };

  /**
   * Runs once both the activity log and the following list have arrived.
   * Keeps one row per person (the newest) and drops anyone the user already
   * follows, unless that person still has a follow request to confirm.
   */
  buildFollowItems = () => {
    if (this.followLogItems === null || this.followingIds === null) {
      return;
    }
    const following = this.followingIds;
    const seenUsers = new Set<string>();
    const followItems = this.followLogItems
      .filter((item: any) => getActivityCategory(item) === 'followBack')
      .sort(
        (x: any, y: any) =>
          timeOf(y?.attributes?.created_at) - timeOf(x?.attributes?.created_at),
      )
      .filter((item: any) => {
        const a = item?.attributes ?? {};
        const userId = String(a.user_id ?? '');
        if (userId !== '') {
          if (seenUsers.has(userId)) return false;
          seenUsers.add(userId);
        }
        if (needsFollowConfirm(a)) return true;
        if (a.follow_back === 'following') return false;
        return !(userId !== '' && following.has(userId));
      });
    this.setState({ followItems });
    this.setTabLoading('followBack', false);
  };

  confirmFollowRequest = async (item: any, accept: boolean) => {
    const token = await getStorageData('authToken');
    this.setTabLoading('followBack', true);
    this.request(
      CONFIRM_FOLLOW_ENDPOINT,
      token,
      { kind: 'followAction' },
      'PATCH',
      {
        record_id: item?.attributes?.record_id,
        remove: !accept,
        confirmed: accept,
      },
    );
  };

  followBack = async (item: any) => {
    const token = await getStorageData('authToken');
    this.setTabLoading('followBack', true);
    this.request(
      `${FOLLOW_BACK_ENDPOINT}?id=${item?.attributes?.user_id}`,
      token,
      { kind: 'followAction' },
      'POST',
    );
  };

  // -------------------------------------------------------------- shares

  handleChatList = async (json: any) => {
    const chats = (Array.isArray(json?.data) ? json.data : []).slice(
      0,
      MAX_CHATS_FOR_SHARES,
    );
    if (chats.length === 0) {
      this.setState({ shareRows: [] });
      this.setTabLoading('shares', false);
      return;
    }
    const token = await getStorageData('authToken');
    this.collectedShares = [];
    this.historiesRemaining = chats.length;
    chats.forEach((chat: any) => {
      const chatId = chat?.attributes?.id ?? chat?.id;
      this.request(`${CHAT_HISTORY_ENDPOINT}${chatId}`, token, {
        kind: 'chatHistory',
        chat,
      });
    });
  };

  handleChatHistory = (json: any, chat: any) => {
    const messages = Array.isArray(json?.data) ? json.data : [];
    const chatAttrs = chat?.attributes ?? {};
    messages.forEach((msg: any) => {
      const a = msg?.attributes ?? {};
      const eventable = a.eventable;
      const isShare =
        a.message_type === 'event' && (eventable || a.show_id || a.post_id);
      if (!isShare) return;
      const contentType: 'show' | 'post' =
        a.post_id || lowerType(eventable?.type) === 'post' ? 'post' : 'show';
      const contentId = String(
        a.show_id ?? a.post_id ?? eventable?.id ?? '',
      );
      this.collectedShares.push({
        key: `share-${chatAttrs.id ?? chat?.id}-${msg.id}`,
        sharedByMe: !a.from_other_party,
        personName: chatAttrs.user_name || chatAttrs.name || '',
        personImage: chatAttrs.profile_image || '',
        title:
          eventable?.title ||
          a.show_title ||
          eventable?.description ||
          '',
        image: toImageUri(eventable?.image) || toImageUri(a.show_image),
        date: eventable?.date || a.show_date || '',
        createdAt: a.created_at || '',
        contentId,
        contentType,
      });
    });
    this.historiesRemaining -= 1;
    if (this.historiesRemaining <= 0) {
      const shareRows = [...this.collectedShares].sort(
        (x, y) => timeOf(y.createdAt) - timeOf(x.createdAt),
      );
      this.setState({ shareRows });
      this.setTabLoading('shares', false);
    }
  };

  // ---------------------------------------------------------- navigation

  openContent = (id: string, type: 'show' | 'post', state = '', accountId = '') => {
    if (!id) return;
    if (type === 'post') {
      this.sendNavigation('PhotoLibraryDetail', MessageEnum.PostDetailDataMessage, {
        eventId: id,
      });
      return;
    }
    if (accountId !== '' && accountId === this.state.userId) {
      this.props.navigation.navigate('PostDetails', {
        eventId: id,
        eventState: state,
      });
      return;
    }
    this.sendNavigation('AllEventDetailScreen', MessageEnum.HelpCentreMessageData, {
      eventId: id,
      eventState: state,
    });
  };

  sendNavigation = (target: string, payloadKey: MessageEnum, info: object) => {
    const message = new Message(getName(MessageEnum.NavigationMessage));
    message.addData(getName(MessageEnum.NavigationPropsMessage), this.props);
    message.addData(getName(MessageEnum.NavigationTargetMessage), target);
    const raise = new Message(getName(MessageEnum.NavigationPayLoadMessage));
    raise.addData(getName(payloadKey), info);
    message.addData(getName(MessageEnum.NavigationRaiseMessage), raise);
    this.send(message);
  };

  openUserProfile = async (userId: string, accountType: string) => {
    if (!userId) return;
    await setStorageData('profileIdToLoad', `${userId}`);
    const screen =
      accountType === 'Band' || accountType === 'Artist'
        ? 'UserProfileBasicBlockArtist2'
        : 'UserProfileBasicBlock2';
    this.props.navigation.push(screen, { isOtherUser: true });
  };

  goBack = () => this.props.navigation.goBack();
}

/** Someone asked to follow the user and is waiting for Confirm / Remove. */
export const needsFollowConfirm = (a: any) =>
  !a?.is_confirm && (a?.follow_back === null || a?.follow_back === '');

const lowerType = (value: unknown) =>
  typeof value === 'string' ? value.toLowerCase() : '';
