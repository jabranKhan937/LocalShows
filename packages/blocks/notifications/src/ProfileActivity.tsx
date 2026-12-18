import React from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from 'react-native-vector-icons/Feather';
import FastImage from '../../../components/src/SafeFastImage';
import { redesignTheme } from '../../utilities/src/Colors';
import ProfileActivityController, {
  ACTIVITY_TABS,
  ActivityCommentRow,
  ActivityContentItem,
  ActivityShareRow,
  Props,
  needsFollowConfirm,
} from './ProfileActivityController';

type Theme = Record<keyof typeof redesignTheme, string>;

const GRID_COLUMNS = 3;
const GRID_GAP = 4;
const SCREEN_PADDING = 16;
const defaultAvatar = require('../../../mobile/assets/images/default_profile.png');

const EMPTY_TEXT: Record<string, string> = {
  likes: "Shows and posts you like will appear here.",
  comments: 'Comments on your shows and posts will appear here.',
  followBack: 'Nobody is waiting for you to follow them back.',
  shares: 'Shows you share, and shows shared with you, will appear here.',
};

const formatDate = (value: string) => {
  const d = new Date(value || '');
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const timeAgo = (value: string) => {
  const t = new Date(value || '').getTime();
  if (Number.isNaN(t)) return '';
  const diff = Math.max(0, Date.now() - t) / 1000;
  if (diff < 60) return 'now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return formatDate(value);
};

export default class ProfileActivity extends ProfileActivityController {
  constructor(props: Props) {
    super(props);
  }

  get styles() {
    return createStyles(this.getTheme());
  }

  // -------------------------------------------------------------- header

  renderHeader = () => {
    const theme = this.getTheme();
    return (
      <View style={this.styles.header}>
        <TouchableOpacity
          testID="profileActivityBack"
          style={this.styles.headerBtn}
          onPress={this.goBack}
          activeOpacity={0.8}
        >
          <Feather name="arrow-left" size={18} color={theme.foreground} />
        </TouchableOpacity>
        <Text style={this.styles.headerTitle}>Activity</Text>
        <View style={this.styles.headerBtnPlaceholder} />
      </View>
    );
  };

  renderTabs = () => (
    <View style={this.styles.tabsRow}>
      {ACTIVITY_TABS.map(tab => {
        const active = this.state.activeTab === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            testID={`profileActivityTab_${tab.key}`}
            style={[this.styles.tab, active && this.styles.tabActive]}
            onPress={() => this.selectTab(tab.key)}
            activeOpacity={0.85}
          >
            <Text
              style={[this.styles.tabText, active && this.styles.tabTextActive]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  // ------------------------------------------------------------ shared UI

  renderEmpty = () => {
    const tab = this.state.activeTab;
    if (this.state.loading[tab]) return null;
    return (
      <View style={this.styles.emptyView}>
        <Text style={this.styles.emptyText}>{EMPTY_TEXT[tab]}</Text>
      </View>
    );
  };

  renderAvatar = (uri: string, size = 44) => (
    <FastImage
      source={uri ? { uri } : defaultAvatar}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: this.getTheme().input,
      }}
    />
  );

  renderThumb = (uri: string, size = 52) => (
    <View style={[this.styles.thumb, { width: size, height: size }]}>
      {uri ? (
        <FastImage source={{ uri }} style={{ width: size, height: size }} />
      ) : (
        <Feather name="image" size={18} color={this.getTheme().muted} />
      )}
    </View>
  );

  refreshControl = () => (
    <RefreshControl
      refreshing={false}
      onRefresh={this.refreshActiveTab}
      tintColor={this.getTheme().primary}
    />
  );

  // --------------------------------------------------------------- likes

  renderLikeTile = ({ item }: { item: ActivityContentItem }) => {
    const size =
      (Dimensions.get('window').width -
        SCREEN_PADDING * 2 -
        GRID_GAP * (GRID_COLUMNS - 1)) /
      GRID_COLUMNS;
    return (
      <TouchableOpacity
        testID="likedItem"
        activeOpacity={0.85}
        style={[this.styles.tile, { width: size, height: size }]}
        onPress={() =>
          this.openContent(item.id, item.type, item.state, item.accountId)
        }
      >
        {item.image ? (
          <FastImage source={{ uri: item.image }} style={StyleSheet.absoluteFill} />
        ) : (
          <View style={this.styles.tileFallback}>
            <Text style={this.styles.tileFallbackText} numberOfLines={3}>
              {item.title}
            </Text>
          </View>
        )}
        <View style={this.styles.tileBadge}>
          <Feather name="heart" size={11} color="#FFFFFF" />
        </View>
      </TouchableOpacity>
    );
  };

  renderLikes = () => (
    <FlatList
      testID="likesGrid"
      key="likes-grid"
      data={this.state.likedItems}
      numColumns={GRID_COLUMNS}
      keyExtractor={item => item.key}
      renderItem={this.renderLikeTile}
      columnWrapperStyle={{ gap: GRID_GAP }}
      contentContainerStyle={this.styles.gridContent}
      ListEmptyComponent={this.renderEmpty}
      refreshControl={this.refreshControl()}
    />
  );

  // ------------------------------------------------------------ comments

  renderCommentRow = ({ item }: { item: ActivityCommentRow }) => (
    <TouchableOpacity
      testID="commentRow"
      activeOpacity={0.85}
      style={this.styles.row}
      onPress={() =>
        this.openContent(
          item.target.id,
          item.target.type,
          item.target.state,
          item.target.accountId,
        )
      }
    >
      <TouchableOpacity
        onPress={() => this.openUserProfile(item.authorId, item.authorType)}
      >
        {this.renderAvatar(item.authorImage)}
      </TouchableOpacity>
      <View style={this.styles.rowBody}>
        <Text style={this.styles.rowText} numberOfLines={3}>
          <Text style={this.styles.rowName}>{item.authorName || 'Someone'}</Text>
          {' commented: '}
          {item.comment}
        </Text>
        <Text style={this.styles.rowMeta} numberOfLines={1}>
          {item.target.title ? `on ${item.target.title} · ` : ''}
          {timeAgo(item.createdAt)}
        </Text>
      </View>
      {this.renderThumb(item.target.image)}
    </TouchableOpacity>
  );

  renderComments = () => (
    <FlatList
      testID="commentsList"
      key="comments-list"
      data={this.state.commentRows}
      keyExtractor={item => item.key}
      renderItem={this.renderCommentRow}
      contentContainerStyle={this.styles.listContent}
      ListEmptyComponent={this.renderEmpty}
      refreshControl={this.refreshControl()}
    />
  );

  // --------------------------------------------------------- follow back

  renderFollowRow = ({ item }: { item: any }) => {
    const a = item?.attributes ?? {};
    const needsConfirm = needsFollowConfirm(a);
    const canFollowBack = a.is_confirm && a.follow_back === 'true';
    const isPending = a.is_confirm && a.follow_back === 'pending';
    return (
      <View style={this.styles.row}>
        <TouchableOpacity
          testID="followRowProfile"
          onPress={() => this.openUserProfile(String(a.user_id ?? ''), '')}
        >
          {this.renderAvatar(a.profile_image)}
        </TouchableOpacity>
        <View style={this.styles.rowBody}>
          <Text style={this.styles.rowText} numberOfLines={2}>
            {(a.message || '').trim()}
          </Text>
          <Text style={this.styles.rowMeta}>{timeAgo(a.created_at)}</Text>
          {needsConfirm && (
            <View style={this.styles.actionsRow}>
              <TouchableOpacity
                testID="confirmFollow"
                style={this.styles.primaryBtn}
                onPress={() => this.confirmFollowRequest(item, true)}
              >
                <Text style={this.styles.primaryBtnText}>Confirm</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="removeFollow"
                style={this.styles.secondaryBtn}
                onPress={() => this.confirmFollowRequest(item, false)}
              >
                <Text style={this.styles.secondaryBtnText}>Remove</Text>
              </TouchableOpacity>
            </View>
          )}
          {(canFollowBack || isPending) && (
            <View style={this.styles.actionsRow}>
              <TouchableOpacity
                testID="followBackBtn"
                disabled={isPending}
                style={isPending ? this.styles.secondaryBtn : this.styles.primaryBtn}
                onPress={() => this.followBack(item)}
              >
                <Text
                  style={
                    isPending
                      ? this.styles.secondaryBtnText
                      : this.styles.primaryBtnText
                  }
                >
                  {isPending ? 'Requested' : 'Follow back'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  };

  renderFollowBack = () => (
    <FlatList
      testID="followBackList"
      key="follow-list"
      data={this.state.followItems}
      keyExtractor={item => String(item.id)}
      renderItem={this.renderFollowRow}
      contentContainerStyle={this.styles.listContent}
      ListEmptyComponent={this.renderEmpty}
      refreshControl={this.refreshControl()}
    />
  );

  // -------------------------------------------------------------- shares

  renderShareRow = ({ item }: { item: ActivityShareRow }) => (
    <TouchableOpacity
      testID="shareRow"
      activeOpacity={0.85}
      style={this.styles.row}
      onPress={() => this.openContent(item.contentId, item.contentType)}
    >
      {this.renderThumb(item.image, 56)}
      <View style={this.styles.rowBody}>
        <Text style={this.styles.rowName} numberOfLines={1}>
          {item.title || (item.contentType === 'post' ? 'Post' : 'Show')}
        </Text>
        {!!item.date && (
          <Text style={this.styles.rowMeta}>{formatDate(item.date)}</Text>
        )}
        <View style={this.styles.shareByRow}>
          <Feather
            name={item.sharedByMe ? 'corner-up-right' : 'corner-up-left'}
            size={12}
            color={this.getTheme().primary}
          />
          <Text style={this.styles.shareByText} numberOfLines={1}>
            {item.sharedByMe
              ? ` You shared with ${item.personName || 'a friend'}`
              : ` ${item.personName || 'A friend'} shared with you`}
            {item.createdAt ? ` · ${timeAgo(item.createdAt)}` : ''}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  renderShares = () => (
    <FlatList
      testID="sharesList"
      key="shares-list"
      data={this.state.shareRows}
      keyExtractor={item => item.key}
      renderItem={this.renderShareRow}
      contentContainerStyle={this.styles.listContent}
      ListEmptyComponent={this.renderEmpty}
      refreshControl={this.refreshControl()}
    />
  );

  renderActiveTab = () => {
    switch (this.state.activeTab) {
      case 'comments':
        return this.renderComments();
      case 'followBack':
        return this.renderFollowBack();
      case 'shares':
        return this.renderShares();
      default:
        return this.renderLikes();
    }
  };

  render() {
    const theme = this.getTheme();
    return (
      <SafeAreaView style={this.styles.container} edges={['top']}>
        <StatusBar
          barStyle={this.state.isDarkMode ? 'light-content' : 'dark-content'}
          backgroundColor={theme.background}
        />
        {this.renderHeader()}
        {this.renderTabs()}
        <View style={{ flex: 1 }}>
          {this.renderActiveTab()}
          {this.state.loading[this.state.activeTab] && (
            <View style={this.styles.loader} pointerEvents="none">
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          )}
        </View>
      </SafeAreaView>
    );
  }
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      width: '100%',
      maxWidth: 650,
      alignSelf: 'center',
      backgroundColor: theme.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: SCREEN_PADDING,
      paddingVertical: 10,
    },
    headerBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
    },
    headerBtnPlaceholder: { width: 38, height: 38 },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.foreground,
    },
    tabsRow: {
      flexDirection: 'row',
      marginHorizontal: SCREEN_PADDING,
      marginBottom: 12,
      padding: 4,
      borderRadius: 14,
      backgroundColor: theme.input,
    },
    tab: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 10,
      alignItems: 'center',
    },
    tabActive: { backgroundColor: theme.primary },
    tabText: { fontSize: 12, fontWeight: '600', color: theme.muted },
    tabTextActive: { color: '#FFFFFF' },
    gridContent: {
      paddingHorizontal: SCREEN_PADDING,
      paddingBottom: 32,
      gap: GRID_GAP,
      flexGrow: 1,
    },
    tile: {
      borderRadius: 6,
      overflow: 'hidden',
      backgroundColor: theme.card,
    },
    tileFallback: {
      flex: 1,
      padding: 8,
      justifyContent: 'center',
      backgroundColor: theme.primarySoft,
    },
    tileFallbackText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.foreground,
    },
    tileBadge: {
      position: 'absolute',
      top: 6,
      right: 6,
      width: 20,
      height: 20,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.45)',
    },
    listContent: {
      paddingHorizontal: SCREEN_PADDING,
      paddingBottom: 32,
      flexGrow: 1,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
      gap: 12,
    },
    rowBody: { flex: 1 },
    rowName: { fontSize: 14, fontWeight: '700', color: theme.foreground },
    rowText: { fontSize: 14, color: theme.foreground, lineHeight: 19 },
    rowMeta: { fontSize: 12, color: theme.muted, marginTop: 4 },
    thumb: {
      borderRadius: 8,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.input,
    },
    actionsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
    primaryBtn: {
      paddingVertical: 7,
      paddingHorizontal: 16,
      borderRadius: 16,
      backgroundColor: theme.primary,
    },
    primaryBtnText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
    secondaryBtn: {
      paddingVertical: 7,
      paddingHorizontal: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.input,
    },
    secondaryBtnText: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.foreground,
    },
    shareByRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 6,
    },
    shareByText: { fontSize: 12, color: theme.muted, flexShrink: 1 },
    emptyView: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 24 },
    emptyText: { fontSize: 14, color: theme.muted, textAlign: 'center' },
    loader: {
      ...StyleSheet.absoluteFillObject,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
