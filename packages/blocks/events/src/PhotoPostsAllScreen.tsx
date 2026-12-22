import React from 'react';
// Customizable Area Start
import {
  View,
  Text,
  TouchableOpacity,
  SectionList,
  StatusBar,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import moment from 'moment-timezone';
import FastImage from '../../../components/src/SafeFastImage';
import { leftArrow } from './assets';
import { PhotoPost, PhotoPostSection } from './photoPosts';
// Customizable Area End

import AllEventScreen from './AllEventScreen';

const SECTIONS: { key: PhotoPostSection; title: string }[] = [
  { key: 'following', title: 'FOLLOWING' },
  { key: 'recommended', title: 'RECOMMENDED FOR YOU' },
  { key: 'own', title: 'YOUR POSTS' },
];

/** "See all" of the latest posts row on Home: every shared photo. */
export default class PhotoPostsAllScreen extends AllEventScreen {
  async componentDidMount() {
    this.isComponentMounted = true;
    this.loadHomeTheme();
    this.loadPhotoPosts();
  }

  // This page lists photo posts instead of the home feed, so likes and the
  // reload after a new comment apply to those.
  applyShowLikeToggle = (postId: string) => {
    this.setState(prevState => ({
      photoPosts: prevState.photoPosts.map(post =>
        String(post.id) === String(postId) ? this.updateShowLike(post) : post,
      ),
    }));
  };

  getEventsListAPI = () => {
    this.loadPhotoPosts();
  };

  getPhotoSections = () =>
    SECTIONS.map(section => ({
      ...section,
      data: this.state.photoPosts.filter(post => post.section === section.key),
    })).filter(section => section.data.length > 0);

  renderPhotoFollowButton = (post: PhotoPost) => {
    const accountId = String(post.account_id ?? '');
    if (!accountId || post.section === 'own') return null;
    const loading = Boolean(this.state.lineupFollowLoadingMap[accountId]);
    return (
      <TouchableOpacity
        testID={`photoFollow-${post.id}`}
        style={[
          this.styles.detailVenueFollowBtn,
          loading ? { opacity: 0.6 } : null,
        ]}
        onPress={() => this.handlePhotoFollowPress(post)}
        disabled={loading}
        activeOpacity={0.8}
      >
        <Text style={this.styles.detailVenueFollowBtnText}>
          {this.getLineupFollowButtonLabel(accountId)}
        </Text>
      </TouchableOpacity>
    );
  };

  renderPhotoCard = ({ item }: { item: PhotoPost }) => {
    const avatar = this.resolveHomeFeedImageUrl(item.band_profile_image);
    const photo = this.resolveHomeFeedImageUrl(item.profile_image);
    const likes = Number(item.likes_count) || 0;
    const postedAt = moment(item.created_at);
    return (
      <View testID={`photoCard-${item.id}`} style={this.styles.photoCard}>
        <View style={this.styles.photoCardHeader}>
          <TouchableOpacity
            testID={`photoProfile-${item.id}`}
            style={this.styles.photoCardProfile}
            onPress={() => this.navigateToBandProfile(item.account_id)}
            activeOpacity={0.8}
          >
            {avatar ? (
              <FastImage
                style={this.styles.photoCardAvatar}
                source={{ uri: avatar, priority: FastImage.priority.normal }}
                resizeMode={FastImage.resizeMode.cover}
              />
            ) : (
              <View style={this.styles.photoCardAvatar}>
                <Icon name="user" size={18} color={this.getHomeTheme().primary} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={this.styles.photoCardName} numberOfLines={1}>
                {item.band_name || 'View profile'}
              </Text>
              {postedAt.isValid() ? (
                <Text style={this.styles.photoCardMeta}>
                  {postedAt.fromNow()}
                </Text>
              ) : null}
            </View>
          </TouchableOpacity>
          {this.renderPhotoFollowButton(item)}
        </View>

        {photo ? (
          <TouchableOpacity
            testID={`photoOpen-${item.id}`}
            onPress={() => this.handleEventLaunch(item, item.state_name)}
            activeOpacity={0.9}
          >
            <FastImage
              style={this.styles.photoCardImage}
              source={{ uri: photo, priority: FastImage.priority.normal }}
              resizeMode={FastImage.resizeMode.cover}
            />
          </TouchableOpacity>
        ) : null}

        <View style={this.styles.photoCardBody}>
          {item.description ? (
            <Text
              style={this.styles.photoCardText}
              numberOfLines={3}
              onPress={() => this.handleEventLaunch(item, item.state_name)}
            >
              {item.description}
            </Text>
          ) : null}
          <View style={this.styles.photoCardActions}>
            <TouchableOpacity
              testID={`photoLike-${item.id}`}
              onPress={() => this.handleLike(item.id, item.type)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Image
                source={
                  item.like_by_me
                    ? require('../../../mobile/assets/images/favourite_filled.png')
                    : require('../../../mobile/assets/images/image_favorite.png')
                }
                style={this.styles.compactShowLikeIcon}
              />
            </TouchableOpacity>
            <TouchableOpacity
              testID={`photoLikes-${item.id}`}
              disabled={likes === 0}
              onPress={() =>
                this.handleLikeNavigation(String(item.id), item.type)
              }
            >
              <Text style={this.styles.photoCardCount}>
                {likes === 1 ? '1 like' : `${likes} likes`}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID={`photoComments-${item.id}`}
              style={this.styles.photoCardAction}
              onPress={() => this.handleShowCommentClicked(item.id, item.type)}
            >
              <Icon
                name="message-square"
                size={18}
                color={this.getHomeTheme().muted}
              />
              <Text style={this.styles.photoCardCount}>
                {Number(item.comments_count) || 0} comments
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID={`photoShare-${item.id}`}
              onPress={() => this.handleShareNavigation(item.id, item.type)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon
                name="share-2"
                size={18}
                color={this.getHomeTheme().muted}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  render() {
    return (
      <SafeAreaView
        style={this.styles.container}
        edges={['top', 'left', 'right']}
      >
        <StatusBar
          barStyle={this.state.isDarkMode ? 'light-content' : 'dark-content'}
          backgroundColor={this.getHomeTheme().background}
        />
        <View style={this.styles.artistAllHeader}>
          <TouchableOpacity
            testID="photoPostsBackButton"
            style={this.styles.artistAllBackButton}
            onPress={this.goBack}
          >
            <Image source={leftArrow} style={this.styles.feedHeaderBackIcon} />
          </TouchableOpacity>
          <Text style={this.styles.artistAllHeaderTitle}>LATEST POSTS</Text>
          <View style={this.styles.artistAllBackButton} />
        </View>
        <SectionList
          testID="photoPostsList"
          sections={this.getPhotoSections()}
          extraData={this.state}
          keyExtractor={item => String(item.id)}
          renderItem={this.renderPhotoCard}
          renderSectionHeader={({ section }) => (
            <Text style={this.styles.photoSectionTitle}>{section.title}</Text>
          )}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={this.styles.artistAllListContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={false}
              onRefresh={this.loadPhotoPosts}
              tintColor={this.getHomeTheme().primary}
            />
          }
          ListEmptyComponent={
            this.state.photoPostsLoading ? (
              <ActivityIndicator
                testID="photoPostsLoading"
                size="large"
                color={this.getHomeTheme().primary}
                style={{ marginTop: 48 }}
              />
            ) : (
              <Text style={this.styles.artistAllEmpty}>No posts yet</Text>
            )
          }
        />
        {this.renderLoginModal()}
        {this.renderCommentsModal()}
        {this.renderRepliesModal()}
      </SafeAreaView>
    );
  }
}
