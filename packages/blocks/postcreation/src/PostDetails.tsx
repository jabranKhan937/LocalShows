import React from 'react';

// Customizable Area Start
import Svg, { Path, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import {
  ScrollView,
  StatusBar,
  View,
  Text,
  StyleSheet,
  Image,
  TouchableWithoutFeedback,
  TouchableOpacity,
  FlatList,
  Modal,
  ActivityIndicator,
  Linking,
  TextInput,
  Dimensions,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import moment from 'moment';
import FastImage from '../../../components/src/SafeFastImage';
import { defaultProfile } from '../../user-profile-basic/src/assets';
import {
  darkAllEventStyles,
  lightAllEventStyles,
} from '../../events/src/AllEventStyle';
import { getPosterPlacement } from '../../events/src/showPoster';
import {
  lightTheme,
  redesignTheme,
} from '../../utilities/src/Colors';
// Customizable Area End

import PostCreationController from './PostCreationController';
import { Props } from './PostCreationCommonController';
import { Message } from '../../../framework/src/Message';
import MessageEnum, {
  getName,
} from '../../../framework/src/Messages/MessageEnum';
import { runEngine } from '../../../framework/src/RunEngine';
import { getStorageData } from '../../../framework/src/Utilities';

export default class PostDetails extends PostCreationController {
  detailHeroAspectRatio: number | null = null;
  lastHeroImageUri: string | null = null;
  hasAutoOpenedHeroImageModal = false;

  constructor(props: Props) {
    super(props);
    this.state = {
      ...this.state,
      showReportModal: false,
      reportReason: '',
      reportComment: '',
      reportError: '',
      showRulesMoreModal: false,
      showRulesExpanded: true,
      showHeroImageModal: false,
      isDarkMode: true,
    };
  }
                        
  get eventStyles() {
    return this.state.isDarkMode ? darkAllEventStyles : lightAllEventStyles;
  }

  get localStyles() {
    return this.state.isDarkMode ? darkPostDetailStyles : lightPostDetailStyles;
  }

  getDetailTheme = () => {
    return this.state.isDarkMode ? redesignTheme : lightTheme;
  };

  loadDetailTheme = async () => {
    await this.loadPostTheme();
  };

  async componentDidMount() {
    await this.loadDetailTheme();
    await super.componentDidMount();
    this.maybeAutoOpenHeroImageModal();
  }

  componentDidUpdate(_prevProps: Props, prevState: { eventId?: string }) {
    if (prevState.eventId !== this.state.eventId) {
      this.hasAutoOpenedHeroImageModal = false;
      this.detailHeroAspectRatio = null;
      this.lastHeroImageUri = null;
    }
    this.maybeAutoOpenHeroImageModal();
  }

  async componentWillUnmount() {
    await super.componentWillUnmount();
  }

  reportReasons = [
    'Inappropriate Content',
    'Spam',
    'Harassment',
    'False Information',
    'Other',
  ];

  // Customizable Area Start
  isPicturePost = () => {
    const { eventDetail } = this.state;
    return (
      eventDetail?.type === 'post' ||
      eventDetail?.attributes?.model_name === 'BxBlockPosts::Post'
    );
  };

  getHeaderTitle = () => {
    return this.isPicturePost()
      ? "Picture's information"
      : `Shows in ${this.state.selectedState || ''}`;
  };

  getItemName = (item: any): string => {
    if (item == null || item === false) return '';
    if (typeof item === 'number') return String(item);
    if (typeof item === 'string') return item.trim();
    if (Array.isArray(item)) {
      return item
        .map((entry: any) => this.getItemName(entry))
        .filter((name: string) => name)
        .join(', ');
    }
    if (typeof item === 'object') {
      const direct =
        item.name ??
        item.title ??
        item.genre ??
        item.label ??
        item.attributes?.name ??
        item.attributes?.title ??
        item.first_name;
      if (direct != null && direct !== '') {
        return this.getItemName(direct);
      }
      if (item.data != null) {
        return this.getItemName(item.data);
      }
    }
    return '';
  };

  formatNamedList = (items: any): string => {
    if (!items) return '';
    if (typeof items === 'string') return items.trim();
    if (!Array.isArray(items)) return this.getItemName(items);
    return items
      .map((item: any) => this.getItemName(item))
      .filter((name: string) => name)
      .join(', ');
  };

  getShowTypeDisplay = () => {
    const fromState = this.formatNamedList(this.state.selectedTypeOfShows);
    if (fromState) return fromState;
    const attributes = this.state.eventDetail?.attributes;
    return this.formatNamedList(
      attributes?.type_of_show ?? attributes?.show_type ?? attributes?.show_types,
    );
  };

  getGenreRowDisplay = () => {
    const fromState = this.formatNamedList(this.state.selectedGenres);
    if (fromState) return fromState;
    const attributes = this.state.eventDetail?.attributes;
    return this.formatNamedList(attributes?.genre ?? attributes?.genres);
  };

  getGenreDisplay = () => {
    const genre = this.getGenreRowDisplay().replace(/, /g, ' - ');
    if (genre) return genre;
    return this.getShowTypeDisplay().replace(/, /g, ' - ');
  };

  getImageUri = () => {
    const raw = this.state.selectedImageData?.uri;
    if (Array.isArray(raw)) return raw[0];
    if (raw) return raw;
    return this.state.eventDetail?.attributes?.profile_image || '';
  };

  getFullAddress = () => {
    if (!this.state.address) return '';
    return `${this.state.address}, ${this.state.selectedCity}, ${this.state.selectedState} ${this.state.zipCode}, US`;
  };

  isShowTonight = () => {
    const date = this.state.eventDetail?.attributes?.date_of_the_show;
    if (!date || date === '2999-12-31' || this.state.undefinedDateSelected) {
      return false;
    }
    return moment.utc(date).isSame(moment(), 'day');
  };

  formatInfoCardDate = () => {
    if (this.state.undefinedDateSelected) return 'TBD';
    const iso = this.state.eventDetail?.attributes?.date_of_the_show;
    if (iso === '2999-12-31') return 'TBD';
    if (this.isShowTonight()) return 'Tonight';
    if (iso) return moment.utc(iso).format('MMM D');
    if (!this.state.dateOfShow) return '';
    const parsed = moment(this.state.dateOfShow, ['MM-DD-YYYY', 'YYYY-MM-DD']);
    return parsed.isValid() ? parsed.format('MMM D') : this.state.dateOfShow;
  };

  formatInfoCardTime = () => {
    if (this.state.undefinedDateSelected) return 'TBD';
    const iso = this.state.eventDetail?.attributes?.date_of_the_show;
    if (iso === '2999-12-31') return 'TBD';
    const time = this.state.time;
    if (!time) return '';
    const parsed = moment(time, ['HH[h]mm', 'HH:mm:ss', 'HH:mm', 'hh:mm A'], true);
    if (parsed.isValid()) return parsed.format('h:mm A');
    return this.changeTimeFormat(time);
  };

  getTicketPriceLabel = () => {
    const attributes = this.state.eventDetail?.attributes || {};
    const raw =
      attributes.ticket_price ??
      attributes.price ??
      attributes.cost ??
      attributes.ticket_cost;
    if (raw === null || raw === undefined || raw === '') return '';
    const numeric = Number(raw);
    if (!Number.isNaN(numeric)) {
      return `$${Number.isInteger(numeric) ? numeric : numeric.toFixed(2)}`;
    }
    const text = String(raw).trim();
    if (!text) return '';
    return text.startsWith('$') ? text : `$${text}`;
  };

  renderHeader = () => {
    const liked = this.state.eventDetail?.attributes?.like_by_me;
    return (
      <View style={this.eventStyles.detailHeroTopBar} pointerEvents="box-none">
        <SafeAreaView edges={['top']} pointerEvents="box-none">
          <View style={this.eventStyles.detailHeroTopBarInner}>
            <TouchableOpacity
              testID="backBtn"
              style={this.eventStyles.detailCircleBtn}
              onPress={() => this.props.navigation.goBack()}
              activeOpacity={0.8}
            >
              <Icon name="arrow-left" size={18} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={this.eventStyles.detailHeaderRight}>
              <TouchableOpacity
                testID="likeBtn"
                style={this.eventStyles.detailCircleBtn}
                onPress={this.likeDislikeEventAPI}
                activeOpacity={0.8}
              >
                <FontAwesome
                  name={liked ? 'heart' : 'heart-o'}
                  size={16}
                  color={liked ? this.getDetailTheme().primary : '#FFFFFF'}
                />
              </TouchableOpacity>
              <TouchableOpacity
                testID="threeDotsBtn"
                style={[
                  this.eventStyles.detailCircleBtn,
                  this.eventStyles.detailCircleBtnGap,
                ]}
                onPress={() =>
                  this.setState({ showMenu: !this.state.showMenu })
                }
                activeOpacity={0.8}
              >
                <Icon name="more-vertical" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </View>
    );
  };

  getDetailHeroHeight = () => {
    const { width, height } = Dimensions.get('window');
    const maxHeight = Math.round(height * 0.62);
    return Math.min(Math.round(width * (5 / 4)), maxHeight);
  };

  renderHeroFade = () => (
    <View
      pointerEvents="none"
      style={[
        this.eventStyles.detailHeroFadeWrap,
        this.isPicturePost()
          ? null
          : { height: Math.round(this.getDetailHeroHeight() * 0.82) },
      ]}
    >
      <Svg
        width="100%"
        height="100%"
        preserveAspectRatio="none"
        viewBox="0 0 100 100"
      >
        <Defs>
          <LinearGradient
            id="postDetailHeroFade"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <Stop offset="0" stopColor="#08080f" stopOpacity="0" />
            <Stop offset="0.35" stopColor="#08080f" stopOpacity="0.55" />
            <Stop offset="1" stopColor="#08080f" stopOpacity="0.92" />
          </LinearGradient>
        </Defs>
        <Rect
          x="0"
          y="0"
          width="100"
          height="100"
          fill="url(#postDetailHeroFade)"
        />
      </Svg>
    </View>
  );

  openHeroImageModal = () => {
    if (!this.getImageUri()) {
      return;
    }
    this.setState({ showHeroImageModal: true, showMenu: false });
  };

  closeHeroImageModal = () => {
    this.hasAutoOpenedHeroImageModal = true;
    this.setState({ showHeroImageModal: false });
  };

  maybeAutoOpenHeroImageModal = () => {
    if (this.isPicturePost()) {
      return;
    }
    if (this.hasAutoOpenedHeroImageModal || this.state.showHeroImageModal) {
      return;
    }
    if (this.state.isLoading) {
      return;
    }
    if (!this.getImageUri()) {
      return;
    }
    this.hasAutoOpenedHeroImageModal = true;
    this.setState({ showHeroImageModal: true, showMenu: false });
  };

  handleDetailHeroLoad = (event: any) => {
    const imageWidth = Number(event?.nativeEvent?.width);
    const imageHeight = Number(event?.nativeEvent?.height);
    if (!imageWidth || !imageHeight) {
      return;
    }
    const ratio = imageHeight / imageWidth;
    const uri = this.getImageUri() ? String(this.getImageUri()) : null;
    if (uri === this.lastHeroImageUri && this.detailHeroAspectRatio === ratio) {
      return;
    }
    this.lastHeroImageUri = uri;
    this.detailHeroAspectRatio = ratio;
    this.forceUpdate();
  };

  getHeroImageModalSize = () => {
    const { width, height } = Dimensions.get('window');
    const maxWidth = width - 48;
    const maxHeight = height - 160;
    const ratio =
      this.detailHeroAspectRatio && this.detailHeroAspectRatio > 0
        ? this.detailHeroAspectRatio
        : 5 / 4;
    let imageWidth = maxWidth;
    let imageHeight = Math.round(imageWidth * ratio);
    if (imageHeight > maxHeight) {
      imageHeight = maxHeight;
      imageWidth = Math.round(imageHeight / ratio);
    }
    return { width: imageWidth, height: imageHeight };
  };

  renderHeroImageModal = () => {
    const imageUri = this.getImageUri();
    const imageSize = this.getHeroImageModalSize();
    return (
      <Modal
        visible={this.state.showHeroImageModal}
        transparent
        animationType="fade"
        onRequestClose={this.closeHeroImageModal}
        statusBarTranslucent
      >
        <Pressable
          testID="heroImageModalBackdrop"
          style={this.eventStyles.detailHeroImageModalBackdrop}
          onPress={this.closeHeroImageModal}
        >
          {imageUri ? (
            <Pressable
              onPress={() => undefined}
              style={[this.eventStyles.detailHeroImageModalImageWrap, imageSize]}
            >
              <FastImage
                style={this.eventStyles.detailHeroImageModalImage}
                source={{
                  uri: String(imageUri),
                  priority: FastImage.priority.high,
                }}
                resizeMode={FastImage.resizeMode.contain}
              />
              <TouchableOpacity
                testID="closeHeroImageModal"
                style={[
                  this.eventStyles.detailCircleBtn,
                  this.eventStyles.detailHeroImageModalCloseBtn,
                ]}
                onPress={this.closeHeroImageModal}
                activeOpacity={0.8}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Icon name="x" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>
    );
  };

  renderEventImage = () => {
    const imageUri = this.getImageUri();
    const genre = this.getGenreDisplay();
    const priceLabel = this.getTicketPriceLabel();
    const isShow = !this.isPicturePost();
    return (
      <View
        style={
          this.state.showMenu ? { zIndex: 50, elevation: 50 } : undefined
        }
      >
        <View
          style={[
            this.eventStyles.detailHeroWrap,
            isShow ? { height: this.getDetailHeroHeight() } : null,
          ]}
        >
          {imageUri ? (
            <Pressable
              testID="detailHeroImageBtn"
              onPress={this.openHeroImageModal}
              style={this.eventStyles.detailHeroImage}
            >
              <FastImage
                source={{
                  uri: String(imageUri),
                  priority: FastImage.priority.high,
                }}
                style={this.eventStyles.detailHeroImage}
                resizeMode={FastImage.resizeMode.cover}
                onLoad={this.handleDetailHeroLoad}
              />
            </Pressable>
          ) : (
            <View style={this.eventStyles.detailHeroPlaceholder}>
              <Image
                source={require('../../../mobile/assets/images/gallery.png')}
                style={[this.localStyles.backButton, { tintColor: this.getDetailTheme().muted }]}
              />
            </View>
          )}
          <View pointerEvents="none" style={this.eventStyles.detailHeroScrim} />
          {this.renderHeroFade()}
          {this.renderHeader()}
          <View style={this.eventStyles.detailHeroMeta} pointerEvents="box-none">
            {this.isShowTonight() ? (
              <View style={this.eventStyles.detailHotBadge}>
                <MaterialCommunityIcons name="fire" size={13} color="#FFFFFF" />
                <Text style={this.eventStyles.detailHotBadgeText}>HOT TONIGHT</Text>
              </View>
            ) : null}
            <Text
              testID="titleTxt"
              style={this.eventStyles.detailStateCaption}
              numberOfLines={1}
            >
              {this.getHeaderTitle()}
            </Text>
            <Text style={this.eventStyles.detailHeroTitle} numberOfLines={4}>
              {this.state.eventTitle || ''}
            </Text>
            <View style={this.eventStyles.detailHeroMetaRow}>
              {genre ? (
                <View style={this.eventStyles.detailGenrePill}>
                  <Text style={this.eventStyles.detailGenrePillText} numberOfLines={1}>
                    {genre}
                  </Text>
                </View>
              ) : null}
              {priceLabel ? (
                <Text style={this.eventStyles.detailPriceText}>{priceLabel}</Text>
              ) : null}
            </View>
          </View>
        </View>
        {this.renderMenuPopup()}
      </View>
    );
  };

  renderStatusBadges = () => {
    const postponed =
      this.state.eventDetail?.attributes?.postpone_show ||
      this.state.undefinedDateSelected;
    const canceled = this.state.eventDetail?.attributes?.is_canceled;
    const soldOut = this.state.sold_out;
    if (!postponed && !canceled && !soldOut) {
      return null;
    }
    return (
      <View style={this.eventStyles.detailSection}>
        {canceled ? (
          <View style={this.localStyles.canceledBanner}>
            <View style={this.localStyles.canceledIconWrap}>
              <MaterialCommunityIcons name="close" size={20} color="#FFFFFF" />
            </View>
            <View style={this.localStyles.canceledTextWrap}>
              <Text style={this.localStyles.canceledTitle}>Show Canceled</Text>
              <Text style={this.localStyles.canceledSubtitle}>
                This show will not take place
              </Text>
            </View>
          </View>
        ) : null}
        {soldOut ? (
          <View style={this.localStyles.canceledBanner}>
            <View style={this.localStyles.canceledIconWrap}>
              <MaterialCommunityIcons
                name="ticket-confirmation"
                size={22}
                color="#FFFFFF"
              />
            </View>
            <View style={this.localStyles.canceledTextWrap}>
              <Text style={this.localStyles.canceledTitle}>Sold Out</Text>
              <Text style={this.localStyles.canceledSubtitle}>
                Tickets for this show are sold out
              </Text>
            </View>
          </View>
        ) : null}
        {postponed ? (
          <View style={this.eventStyles.detailBadgeRow}>
            <Image
              source={require('../../../mobile/assets/images/postponed.png')}
              style={this.eventStyles.detailStatusBadge}
            />
          </View>
        ) : null}
      </View>
    );
  };

  renderLikes = () => {
    const { eventDetail } = this.state;
    const liked = eventDetail?.attributes?.like_by_me;
    const likesCount = eventDetail?.attributes?.likes_count ?? 0;
    const commentsCount =
      parseInt(eventDetail?.attributes?.comments_count, 10) || 0;
    const sharesCount =
      eventDetail?.attributes?.shares_count ??
      eventDetail?.attributes?.share_count ??
      eventDetail?.attributes?.reposts_count ??
      0;
    const addedInCalendar = eventDetail?.attributes?.added_in_calendar;
    const iconColor = this.getDetailTheme().muted;

    return (
      <View style={this.eventStyles.detailSection}>
        <View style={this.eventStyles.detailStatsBar}>
          <View style={this.eventStyles.detailStatItem}>
            <TouchableOpacity
              onPress={this.likeDislikeEventAPI}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            >
              <FontAwesome
                name={liked ? 'heart' : 'heart-o'}
                size={18}
                color={liked ? this.getDetailTheme().primary : iconColor}
              />
            </TouchableOpacity>
            <TouchableOpacity
              testID="likeNavBtn"
              onPress={() => {
                if (eventDetail?.id && eventDetail?.type) {
                  this.handleLikeListScreenNav(eventDetail.id, eventDetail.type);
                }
              }}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            >
              <Text style={this.eventStyles.detailStatCount}>{likesCount}</Text>
            </TouchableOpacity>
          </View>
          <View style={this.eventStyles.detailStatItem}>
            <Icon name="message-circle" size={18} color={iconColor} />
            <Text style={this.eventStyles.detailStatCount}>{commentsCount}</Text>
          </View>
          <View style={this.eventStyles.detailStatItem}>
            <Icon name="repeat" size={18} color={iconColor} />
            <Text style={this.eventStyles.detailStatCount}>{sharesCount}</Text>
          </View>
          <View style={this.eventStyles.detailStatItem}>
            <Icon
              name="calendar"
              size={18}
              color={addedInCalendar ? this.getDetailTheme().primary : iconColor}
            />
          </View>
        </View>
      </View>
    );
  };

  renderLocation = () => {
    return this.renderVenueCard();
  };

  renderDate = () => {
    return this.renderMetaRow('calendar', 'Date', this.state.dateOfShow);
  };

  renderEndDate = () => {
    if (!this.state.endDate) return null;
    return this.renderMetaRow('calendar', 'End Date', this.state.endDate);
  };

  renderTime = () => {
    const value =
      this.state.time !== null && this.state.time !== ''
        ? this.changeTimeFormat(this.state.time)
        : 'To Be Determined';
    return this.renderMetaRow('clock', 'Time', value);
  };

  renderMetaRow = (
    icon: string,
    label: string,
    value: string,
    testID?: string,
  ) => {
    if (!value) return null;
    return (
      <View style={this.eventStyles.detailWebsiteRow}>
        <View
          style={[
            this.eventStyles.eventDetails,
            { alignItems: 'center', flex: 0 },
          ]}
        >
          <Icon name={icon} size={16} color={this.getDetailTheme().primary} />
          <Text style={[this.eventStyles.detailMetaLabel, { marginLeft: 8 }]}>
            {label}
          </Text>
        </View>
        <Text
          testID={testID}
          style={[
            this.eventStyles.detailMetaValue,
            { flex: 1, flexShrink: 1 },
          ]}
        >
          {value}
        </Text>
      </View>
    );
  };

  /** The label, promoter, agency… that posted the show. */
  renderPostedByRow = () => {
    if (this.getPosterPlacement() !== 'postedBy') return null;
    const attributes = this.state.eventDetail?.attributes || {};
    return (
      <View>
        <Text style={this.eventStyles.detailSectionLabel}>POSTED BY</Text>
        <View testID="postedByRow" style={this.eventStyles.detailVenueCard}>
          {this.renderVenueCreatorAvatar(attributes)}
          <TouchableOpacity
            testID="postedByProfileBtn"
            style={this.eventStyles.detailVenueTextWrap}
            onPress={() =>
              this.openEventCreatorProfileForCategoryRow(
                this.getVenueAccountId(attributes),
                attributes.event_creator?.account_type,
              )
            }
            activeOpacity={0.8}
          >
            <Text
              style={[this.eventStyles.detailVenueName, { marginBottom: 0 }]}
              numberOfLines={2}
            >
              {this.getEventCreatorDisplayName(attributes) || 'View profile'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  renderInfoCards = () => {
    return (
      <View style={this.eventStyles.detailInfoCardsRow}>
        <View
          style={[this.eventStyles.detailInfoCard, this.eventStyles.detailInfoCardFirst]}
        >
          <Icon name="calendar" size={16} color={this.getDetailTheme().primary} />
          <Text style={this.eventStyles.detailInfoCardLabel}>Date</Text>
          <Text style={this.eventStyles.detailInfoCardValue} numberOfLines={1}>
            {this.formatInfoCardDate() || '—'}
          </Text>
        </View>
        <View style={this.eventStyles.detailInfoCard}>
          <Icon name="clock" size={16} color={this.getDetailTheme().primary} />
          <Text style={this.eventStyles.detailInfoCardLabel}>Doors</Text>
          <Text style={this.eventStyles.detailInfoCardValue} numberOfLines={1}>
            {this.formatInfoCardTime() || '—'}
          </Text>
        </View>
        <View
          style={[this.eventStyles.detailInfoCard, this.eventStyles.detailInfoCardLast]}
        >
          <Icon name="map-pin" size={16} color={this.getDetailTheme().primary} />
          <Text style={this.eventStyles.detailInfoCardLabel}>City</Text>
          <Text style={this.eventStyles.detailInfoCardValue} numberOfLines={1}>
            {this.state.selectedCity || '—'}
          </Text>
        </View>
      </View>
    );
  };

  renderLineup = () => {
    if (
      this.state.selectedLineUp === null ||
      this.state.selectedLineUp.length === 0
    ) {
      return null;
    }
    return (
      <View>
        <Text style={this.eventStyles.detailSectionLabel}>LINEUP</Text>
        <FlatList
          testID="lineupFlatlist"
          data={this.state.selectedLineUp}
          scrollEnabled={false}
          renderItem={({ item, index }) => {
            const isHeadliner = index === 0;
            return (
              <TouchableOpacity
                testID="lineup"
                style={this.eventStyles.detailLineupRow}
                onPress={() => {
                  const accountId = this.getLineupAccountId(item);
                  if (!accountId) {
                    return;
                  }
                  this.openEventCreatorProfileForCategoryRow(
                    accountId,
                    item?.account_type,
                  );
                }}
                activeOpacity={item.id === '' ? 1 : 0.8}
              >
                <View
                  style={[
                    this.eventStyles.detailLineupIndex,
                    isHeadliner && this.eventStyles.detailLineupIndexActive,
                  ]}
                >
                  <Text
                    style={[
                      this.eventStyles.detailLineupIndexText,
                      isHeadliner && this.eventStyles.detailLineupIndexTextActive,
                    ]}
                  >
                    {index + 1}
                  </Text>
                </View>
                <Text style={this.eventStyles.detailLineupName}>
                  {item.first_name ? item.first_name.trim() : ''}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>
    );
  };

  renderShowType = () => {
    const value = this.getShowTypeDisplay();
    if (!value) return null;
    return this.renderMetaRow('music', 'Show type', value, 'typeOfShowFlatlist');
  };

  renderDescription = () => {
    if (!this.state.description) return null;
    return (
      <View style={{ marginTop: 8, marginBottom: 8 }}>
        <Text style={this.eventStyles.detailSectionLabel}>ABOUT</Text>
        <Text style={this.eventStyles.detailAboutText}>{this.state.description}</Text>
      </View>
    );
  };

  renderVenueCreatorAvatar = (attributes: any) => {
    const uri = this.getEventCreatorProfileImage();
    const creatorId = this.getVenueAccountId(attributes);
    const image = (
      <FastImage
        testID="eventCreatorAvatar"
        source={
          uri
            ? {
                uri,
                priority: FastImage.priority.normal,
              }
            : defaultProfile
        }
        style={this.eventStyles.detailVenueAvatar}
        resizeMode={FastImage.resizeMode.cover}
      />
    );

    if (!creatorId) {
      return <View style={this.eventStyles.detailVenueAvatarWrap}>{image}</View>;
    }

    return (
      <TouchableOpacity
        testID="eventCreatorAvatarBtn"
        style={this.eventStyles.detailVenueAvatarWrap}
        onPress={() =>
          this.openEventCreatorProfileForCategoryRow(
            creatorId,
            attributes?.event_creator?.account_type,
          )
        }
        activeOpacity={0.8}
      >
        {image}
      </TouchableOpacity>
    );
  };

  /** Where this show's poster belongs on the page; see showPoster.ts. */
  getPosterPlacement = () => {
    const attributes = this.state.eventDetail?.attributes || {};
    const accountId = this.getVenueAccountId(attributes);
    const lineup = this.state.selectedLineUp;
    return getPosterPlacement({
      accountId,
      accountType: attributes.event_creator?.account_type,
      isInLineup:
        Array.isArray(lineup) &&
        lineup.some((item: any) => this.getLineupAccountId(item) === accountId),
    });
  };

  /** Stands in for a venue's logo when the venue did not post the show. */
  renderVenuePin = () => (
    <View
      testID="venuePin"
      style={[this.eventStyles.detailVenueIconWrap, { borderRadius: 22 }]}
    >
      <Icon name="map-pin" size={18} color={this.getDetailTheme().primary} />
    </View>
  );

  renderVenueCard = () => {
    if (!this.state.location && !this.state.address) return null;
    const attributes = this.state.eventDetail?.attributes || {};
    const fullAddress = this.getFullAddress();
    // The poster's logo and profile only belong here when the venue itself
    // posted the show.
    const postedByVenue = this.getPosterPlacement() === 'venue';
    const creatorId = postedByVenue ? this.getVenueAccountId(attributes) : '';
    return (
      <View>
        <Text style={this.eventStyles.detailSectionLabel}>VENUE</Text>
        <View testID="openMap" style={this.eventStyles.detailVenueCard}>
          {postedByVenue
            ? this.renderVenueCreatorAvatar(attributes)
            : this.renderVenuePin()}
          {creatorId ? (
            <TouchableOpacity
              testID="venueDetailsProfileBtn"
              style={this.eventStyles.detailVenueTextWrap}
              onPress={() =>
                this.openEventCreatorProfileForCategoryRow(
                  creatorId,
                  attributes?.event_creator?.account_type,
                )
              }
              activeOpacity={0.8}
            >
              <Text style={this.eventStyles.detailVenueName} numberOfLines={1}>
                {this.state.location || 'Venue'}
              </Text>
              {fullAddress ? (
                <Text style={this.eventStyles.detailVenueAddress}>{fullAddress}</Text>
              ) : null}
            </TouchableOpacity>
          ) : (
            <View style={this.eventStyles.detailVenueTextWrap}>
              <Text style={this.eventStyles.detailVenueName} numberOfLines={1}>
                {this.state.location || 'Venue'}
              </Text>
              {fullAddress ? (
                <Text style={this.eventStyles.detailVenueAddress}>{fullAddress}</Text>
              ) : null}
            </View>
          )}
        </View>
      </View>
    );
  };

  getPostRules = () => {
    let rulesAndRegulationsIcons =
      this.state.rulesAndRegulationsIcons ||
      this.state.eventDetail?.attributes?.rules_and_regulations_icons ||
      [];

    if (
      rulesAndRegulationsIcons.length === 0 &&
      this.getPosterPlacement() === 'venue'
    ) {
      // A venue's show without rules of its own follows the venue's rules.
      rulesAndRegulationsIcons = this.state.venueCreatorRules || [];
    }

    if (!Array.isArray(rulesAndRegulationsIcons)) {
      if (
        rulesAndRegulationsIcons &&
        typeof rulesAndRegulationsIcons === 'object'
      ) {
        rulesAndRegulationsIcons = [rulesAndRegulationsIcons];
      } else if (typeof rulesAndRegulationsIcons === 'string') {
        rulesAndRegulationsIcons = [{ title: rulesAndRegulationsIcons }];
      } else {
        rulesAndRegulationsIcons = [];
      }
    }

    return rulesAndRegulationsIcons
      .map((item: any) => {
        let title = '';
        if (typeof item === 'string') {
          title = item;
        } else if (item && typeof item === 'object') {
          title = item.title || item.name || item.text || '';
        }
        return { ...(typeof item === 'object' ? item : {}), title };
      })
      .filter((item: any) => item.title);
  };

  splitKnownAndOtherRules = (postRules: any[]) => {
    const officialList = this.state.officialRulesAndRegulationsIconsList || [];
    const officialTitlesSet = new Set(
      officialList.map((i: any) => (i.title || '').trim().toLowerCase()),
    );
    const knownRules: any[] = [];
    const otherRules: any[] = [];
    postRules.forEach((item: any) => {
      const titleNorm = (item.title || '').trim().toLowerCase();
      if (officialTitlesSet.size === 0 || officialTitlesSet.has(titleNorm)) {
        knownRules.push(item);
      } else {
        otherRules.push(item);
      }
    });
    return { knownRules, otherRules };
  };
                                                                                             
  renderRulesAndRegulations = () => {
    const postRules = this.getPostRules();
    const expanded = (this.state as any).showRulesExpanded;
    const { knownRules, otherRules } =
      postRules.length > 0
        ? this.splitKnownAndOtherRules(postRules)
        : { knownRules: [], otherRules: [] };
    const hasRules = knownRules.length > 0 || otherRules.length > 0;
    if (!hasRules) {
      return null;
    }

    return (
      <View style={{ marginTop: 8 }}>
        <TouchableOpacity
          style={[
            this.eventStyles.detailRulesHeader,
            expanded ? this.eventStyles.detailRulesHeaderOpen : null,
          ]}
          onPress={() =>
            this.setState({
              showRulesExpanded: !expanded,
            } as any)
          }
          activeOpacity={0.8}
        >
          <Text style={this.eventStyles.detailRulesHeaderText}>
            Venue Rules & Regulations
          </Text>
          <Icon
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={this.getDetailTheme().foreground}
          />
        </TouchableOpacity>
        {expanded ? (
          <View style={this.eventStyles.detailRulesBody}>
            {knownRules.map((item: any, index: number) => (
              <View
                key={item.id?.toString() || item.title || index.toString()}
                style={this.eventStyles.detailRuleRow}
              >
                <Icon
                  name="check-circle"
                  size={16}
                  color={this.getDetailTheme().primary}
                  style={this.eventStyles.detailRuleIcon}
                />
                <Text style={this.eventStyles.detailRuleTitle}>{item.title}</Text>
              </View>
            ))}
            {otherRules.length > 0 && (
              <TouchableOpacity
                testID="showMoreRulesBtn"
                onPress={() => this.setState({ showRulesMoreModal: true })}
                style={{ marginTop: 8 }}
              >
                <Text
                  style={[
                    this.eventStyles.detailRuleTitle,
                    { color: this.getDetailTheme().primary, fontWeight: '700' },
                  ]}
                >
                  More info
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : otherRules.length > 0 ? (
          <TouchableOpacity
            testID="showMoreRulesBtn"
            onPress={() => this.setState({ showRulesMoreModal: true })}
            style={{ height: 0, overflow: 'hidden' }}
          />
        ) : null}
      </View>
    );
  };
                                                                                  
  closeRulesMoreModal = () => {
    this.setState({ showRulesMoreModal: false });
  };
                                                                
  renderRulesMoreModal = () => {
    const showRulesMoreModal = this.state.showRulesMoreModal;
    const postRules = this.getPostRules();
    const { otherRules } = this.splitKnownAndOtherRules(postRules);

    if (otherRules.length === 0) {
      return null;
    }

    const windowHeight = Dimensions.get('window').height;
    const modalMaxHeight = Math.min(windowHeight * 0.75, 500);

    return (
      <Modal
        transparent
        animationType="slide"
        visible={showRulesMoreModal}
        onRequestClose={this.closeRulesMoreModal}
      >
        <View style={[this.localStyles.centeredView, { backgroundColor: 'rgba(8, 8, 15, 0.72)' }]}>
          <TouchableWithoutFeedback onPress={this.closeRulesMoreModal}>
            <View style={StyleSheet.absoluteFill} />
          </TouchableWithoutFeedback>
          <View
            style={[
              this.localStyles.modalView,
              this.localStyles.reportModalContent,
              { height: modalMaxHeight },
            ]}
          >
            <View style={this.localStyles.reportHeader}>
              <Text style={this.localStyles.reportTitle}>Rules and Regulations</Text>
              <TouchableOpacity
                testID="closeRulesMoreModal"
                onPress={this.closeRulesMoreModal}
              >
                <Svg width={20} height={20} viewBox="0 0 14 14" fill={this.getDetailTheme().foreground}>
                  <Path
                    d="M13.3.71a.996.996 0 00-1.41 0L7 5.59 2.11.7A.996.996 0 10.7 2.11L5.59 7 .7 11.89a.996.996 0 101.41 1.41L7 8.41l4.89 4.89a.996.996 0 101.41-1.41L8.41 7l4.89-4.89c.38-.38.38-1.02 0-1.4z"
                    fill={this.getDetailTheme().foreground}
                  />
                </Svg>
              </TouchableOpacity>
            </View>
            <ScrollView
              style={this.localStyles.rulesModalScroll}
              contentContainerStyle={{ paddingBottom: 24 }}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
              bounces={true}
            >
              {otherRules.map((item: any, index: number) => (
                <View key={item.id?.toString() || index} style={{ marginBottom: 12 }}>
                  <Text style={[this.localStyles.text, { lineHeight: 22 }]}>
                    {item.title}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  handleBuyTicket = (link: string) => {
    this.setState({
      showDisclaimer: true,
      pendingTicketLink: link,
    });
  };

  handleOpenLink = async () => {
    const { pendingTicketLink } = this.state;
    this.setState({ showDisclaimer: false });

    if (!pendingTicketLink) {
      console.log('No ticket link to open');
      return;
    }

    let urlToOpen = pendingTicketLink.trim();
    if (!/^https?:\/\//i.test(urlToOpen)) {
      urlToOpen = `https://${urlToOpen}`;
    }

    try {
      const supported = await Linking.canOpenURL(urlToOpen);
      if (supported) {
        await Linking.openURL(urlToOpen);
      } else {
        console.log(`Don't know how to open this URL: ${urlToOpen}`);
        await Linking.openURL(urlToOpen);
      }
    } catch (error) {
      console.error('An error occurred while opening the link:', error);
    }
  };

  handleReportIssue = () => {
    (this as any).setState({ showDisclaimer: false, showReportModal: true });
  };

  closeReportModal = () => {
    (this as any).setState({
      showReportModal: false,
      reportReason: '',
      reportComment: '',
      reportError: '',
    });
  };

  selectReportReason = (reason: string) => {
    (this as any).setState({ reportReason: reason, reportError: '' });
  };

  handleReportCommentChange = (text: string) => {
    (this as any).setState({ reportComment: text });
  };

  submitReport = async () => {
    const { reportReason, reportComment } = this.state as any;

    if (!reportReason) {
      (this as any).setState({
        reportError: 'Please select a reason for reporting.',
      });
      return;
    }

    const reportPayload = {
      event_id: this.state.eventId,
      reason: reportReason,
      comment: reportComment || '',
    };

    const endpoint = `/reports`;
    const baseURL = 'https://api.localshows.com';
    const fullURL = `${baseURL}${endpoint}`;

    console.log('=== Report Show API Call ===');
    console.log('URL:', fullURL);
    console.log('Payload:', JSON.stringify(reportPayload, null, 2));

    try {
      const authToken = await getStorageData('authToken');

      const requestMessage = new Message(
        getName(MessageEnum.RestAPIRequestMessage),
      );

      (this as any).reportShowApiCallID = requestMessage.messageId;

      requestMessage.addData(
        getName(MessageEnum.RestAPIResponceEndPointMessage),
        endpoint,
      );

      const header = {
        'Content-Type': 'application/json',
        token: authToken,
      };

      requestMessage.addData(
        getName(MessageEnum.RestAPIRequestHeaderMessage),
        JSON.stringify(header),
      );

      requestMessage.addData(
        getName(MessageEnum.RestAPIRequestBodyMessage),
        JSON.stringify(reportPayload),
      );

      requestMessage.addData(
        getName(MessageEnum.RestAPIRequestMethodMessage),
        'POST',
      );

      runEngine.sendMessage(requestMessage.id, requestMessage);

      this.closeReportModal();
    } catch (error) {
      console.error('Error submitting report:', error);
      (this as any).setState({
        reportError: 'Failed to submit report. Please try again.',
      });
    }
  };

  renderReportModal = () => {
    const {
      showReportModal,
      reportReason,
      reportComment,
      reportError,
    } = this.state as any;

    return (
      <Modal
        transparent
        animationType="slide"
        visible={showReportModal}
        onRequestClose={this.closeReportModal}
      >
        <TouchableWithoutFeedback onPress={this.closeReportModal}>
          <View style={[this.localStyles.centeredView, { backgroundColor: 'rgba(8, 8, 15, 0.72)' }]}>
            <TouchableWithoutFeedback>
              <View style={[this.localStyles.modalView, this.localStyles.reportModalContent]}>
                <View style={this.localStyles.reportHeader}>
                  <Text style={this.localStyles.reportTitle}>{'Report Show'}</Text>
                  <TouchableOpacity
                    testID="closeReportModal"
                    onPress={this.closeReportModal}
                  >
                    <Svg
                      width={20}
                      height={20}
                      viewBox="0 0 14 14"
                      fill={this.getDetailTheme().foreground}
                    >
                      <Path
                        d="M13.3.71a.996.996 0 00-1.41 0L7 5.59 2.11.7A.996.996 0 10.7 2.11L5.59 7 .7 11.89a.996.996 0 101.41 1.41L7 8.41l4.89 4.89a.996.996 0 101.41-1.41L8.41 7l4.89-4.89c.38-.38.38-1.02 0-1.4z"
                        fill={this.getDetailTheme().foreground}
                      />
                    </Svg>
                  </TouchableOpacity>
                </View>
                <Text style={this.localStyles.reportSubtitle}>
                  {'Select a reason for reporting this show:'}
                </Text>
                <ScrollView
                  style={this.localStyles.reportReasonsContainer}
                  contentContainerStyle={{ paddingBottom: 8 }}
                  showsVerticalScrollIndicator={false}
                >
                  {this.reportReasons.map(reason => {
                    const isSelected = reportReason === reason;
                    return (
                      <TouchableOpacity
                        key={reason}
                        style={[
                          this.localStyles.reportReasonButton,
                          isSelected && this.localStyles.reportReasonButtonSelected,
                        ]}
                        onPress={() => this.selectReportReason(reason)}
                      >
                        <View
                          style={[
                            this.localStyles.reportRadioOuter,
                            isSelected && this.localStyles.reportRadioOuterSelected,
                          ]}
                        >
                          {isSelected && <View style={this.localStyles.reportRadioInner} />}
                        </View>
                        <Text
                          style={[
                            this.localStyles.reportReasonText,
                            isSelected && this.localStyles.reportReasonTextSelected,
                          ]}
                        >
                          {reason}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                {reportError ? (
                  <Text style={this.localStyles.reportErrorText}>{reportError}</Text>
                ) : null}
                <Text style={this.localStyles.reportSubtitle}>
                  {'Additional details (optional)'}
                </Text>
                <TextInput
                  testID="reportCommentInput"
                  style={this.localStyles.reportCommentInput}
                  placeholder={'Add any additional information...'}
                  placeholderTextColor={this.getDetailTheme().muted}
                  multiline
                  numberOfLines={4}
                  value={reportComment}
                  onChangeText={this.handleReportCommentChange}
                />
                <View style={this.localStyles.reportActions}>
                  <TouchableOpacity
                    testID="cancelReport"
                    style={[this.localStyles.reportButton, this.localStyles.reportCancelButton]}
                    onPress={this.closeReportModal}
                  >
                    <Text style={this.localStyles.reportCancelText}>{'Cancel'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    testID="submitReport"
                    style={[this.localStyles.reportButton, this.localStyles.reportSubmitButton]}
                    onPress={this.submitReport}
                  >
                    <Text style={this.localStyles.reportSubmitText}>
                      {'Submit Report'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    );
  };

  renderDisclaimerModal = () => {
    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={this.state.showDisclaimer}
        onRequestClose={() => this.setState({ showDisclaimer: false })}
      >
        <View style={this.localStyles.modalParentView}>
          <View style={this.localStyles.modalContainerView}>
            <TouchableOpacity
              testID="closeDisclaimerBtn"
              style={this.localStyles.disablePopupIconContainer}
              onPress={() => this.setState({ showDisclaimer: false })}
            >
              <Icon name="x" color={this.getDetailTheme().foreground} size={25} />
            </TouchableOpacity>
            <Text style={this.localStyles.txtCancelShowHeading}>Disclaimer</Text>
            <View>
              <Text style={this.localStyles.txtDelete}>
                You're about to open an external web-site. Be cautious and keep
                your personal information safe. This is a third-party website,
                over which Local Shows doesn't have responsibility or control. If
                a weblink brings you to a website which you believe contains
                illegal content or violates our community guidelines, please{' '}
                <Text
                  testID="reportItLink"
                  style={{
                    fontWeight: 'bold',
                    textDecorationLine: 'underline',
                    color: this.getDetailTheme().primary,
                  }}
                  onPress={this.handleReportIssue}
                  suppressHighlighting={false}
                >
                  report it
                </Text>{' '}
                immediately.
              </Text>
              <Text style={[this.localStyles.txtDelete, { marginTop: 10 }]}>
                Are you sure you want to continue?
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginTop: 20,
              }}
            >
              <TouchableOpacity
                testID="cancelDisclaimerBtn"
                style={[
                  this.localStyles.cancelShowButtonContainer,
                  this.localStyles.keepButtonContainer,
                  { width: '45%' },
                ]}
                onPress={() => this.setState({ showDisclaimer: false })}
              >
                <Text style={[this.localStyles.textCancelButton, this.localStyles.textKeepButton]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="confirmDisclaimerBtn"
                style={[this.localStyles.cancelShowButtonContainer, { width: '45%' }]}
                onPress={this.handleOpenLink}
              >
                <Text style={this.localStyles.textCancelButton}>Continue</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  renderMenuPopup = () => {
    const isPost = this.isPicturePost();

    return (
      <>
        {this.state.showMenu && (
          <View style={[this.eventStyles.detailMenuContainer, this.localStyles.menuContainer]}>
            {isPost ? (
              <>
                <TouchableOpacity
                  testID="editPost"
                  style={this.eventStyles.menuButton}
                  onPress={() => {
                    this.setState({ showMenu: false }, () => {
                      this.props.navigation.navigate('PhotoLibrary', {
                        eventId: this.state.eventId,
                      });
                    });
                  }}
                >
                  <Text style={this.eventStyles.detailMenuButtonText}>
                    {'Edit the picture'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  testID="deletePost"
                  style={[this.eventStyles.menuButton, { marginTop: 5 }]}
                  onPress={() => {
                    this.setState({ cancelPopup: true, showMenu: false });
                  }}
                >
                  <Text style={this.eventStyles.detailMenuButtonText}>
                    {'Delete picture'}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  testID="editShow"
                  style={this.eventStyles.menuButton}
                  onPress={() => {
                    this.setState({ showMenu: false }, () => {
                      this.props.navigation.navigate('PostCreation', {
                        eventId: this.state.eventId,
                        from: 'show',
                      });
                    });
                  }}
                >
                  <Text style={this.eventStyles.detailMenuButtonText}>
                    {'Edit the show'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  testID="postponeShow"
                  style={[this.eventStyles.menuButton, { marginTop: 5 }]}
                  onPress={() => {
                    this.setState({ showMenu: false }, () => {
                      this.props.navigation.navigate('PostPostpone', {
                        eventId: this.state.eventId,
                        eventTitle: this.state.eventTitle,
                        from: 'show',
                      });
                    });
                  }}
                >
                  <Text style={this.eventStyles.detailMenuButtonText}>
                    {'Postpone the show'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  testID="cancelShow"
                  disabled={this.state.eventDetail?.attributes?.is_canceled}
                  style={[
                    this.eventStyles.menuButton,
                    {
                      marginTop: 5,
                      opacity: this.state.eventDetail?.attributes?.is_canceled
                        ? 0.5
                        : 1,
                    },
                  ]}
                  onPress={() => {
                    this.setState({ cancelPopup: true, showMenu: false });
                  }}
                >
                  <Text style={this.eventStyles.detailMenuButtonText}>
                    {'Cancel show'}
                  </Text>
                </TouchableOpacity>
                {!this.state.sold_out && (
                  <TouchableOpacity
                    testID="markAsSoldOut"
                    style={[this.eventStyles.menuButton, { marginTop: 5 }]}
                    onPress={() => {
                      this.setState({ showMenu: false }, () => {
                        this.handleMarkAsSoldOut(this.state.eventId);
                      });
                    }}
                  >
                    <Text style={this.eventStyles.detailMenuButtonText}>
                      {'Mark as sold out'}
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        )}
      </>
    );
  };

  renderBuyTicketButton = () => {
    const isVerified = this.state.eventDetail?.attributes?.verified;
    const ticketLink = this.state.eventDetail?.attributes?.ticket_link;
    if (!ticketLink || !isVerified) return null;
    const priceLabel = this.getTicketPriceLabel();
    const ticketLabel = priceLabel
      ? `GET TICKETS — ${priceLabel}`
      : 'GET TICKETS';

    return (
      <TouchableOpacity
        testID="buyTicketBtn"
        style={this.eventStyles.detailPrimaryBtn}
        onPress={() => this.handleBuyTicket(ticketLink)}
        activeOpacity={0.85}
      >
        <MaterialCommunityIcons
          name="ticket-confirmation-outline"
          size={18}
          color="#FFFFFF"
        />
        <Text style={this.eventStyles.detailPrimaryBtnText}>{ticketLabel}</Text>
      </TouchableOpacity>
    );
  };

  renderDirectionsButton = () => {
    const isVerified = this.state.eventDetail?.attributes?.verified;
    const ticketLink = this.state.eventDetail?.attributes?.ticket_link;
    const isPrimary = !(ticketLink && isVerified);
    return (
      <TouchableOpacity
        testID="directionsBtn"
        style={
          isPrimary
            ? this.eventStyles.detailPrimaryBtn
            : this.eventStyles.detailSecondaryBtn
        }
        onPress={() => this.openGoogleMaps()}
        activeOpacity={0.85}
      >
        <Text
          style={
            isPrimary
              ? this.eventStyles.detailPrimaryBtnText
              : this.eventStyles.detailSecondaryBtnText
          }
        >
          Directions
        </Text>
      </TouchableOpacity>
    );
  };

  renderShowBody = () => {
    return (
      <View>
        {this.renderStatusBadges()}
        {this.renderLikes()}
        <View style={this.eventStyles.detailSection}>
          {this.renderInfoCards()}
          {this.renderLineup()}
          {this.renderDescription()}
          {this.renderVenueCard()}
          {this.renderPostedByRow()}
          {this.renderEndDate()}
          {this.renderShowType()}
          {this.renderRulesAndRegulations()}
          <View style={this.eventStyles.detailTicketsWrap}>
            {this.renderBuyTicketButton()}
            {this.renderDirectionsButton()}
          </View>
        </View>
      </View>
    );
  };

  renderPictureBody = () => {
    return (
      <View style={this.eventStyles.detailSection}>
        {this.renderLikes()}
        {this.renderDescription()}
      </View>
    );
  };
  // Customizable Area End

  render() {
    // Customizable Area Start
    const isPost = this.isPicturePost();
    // Customizable Area End
    return (
      <SafeAreaView style={this.eventStyles.detailScreen} edges={['bottom']}>
        {/* Customizable Area Start */}
        <StatusBar
          barStyle={this.state.isDarkMode ? 'light-content' : 'dark-content'}
          backgroundColor={this.getDetailTheme().background}
        />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={this.eventStyles.detailListContent}
        >
          <TouchableWithoutFeedback
            testID="containerFeedback"
            onPress={() => {
              this.setState({ showMenu: false });
            }}
          >
            <View>
              {this.renderEventImage()}
              {isPost ? this.renderPictureBody() : this.renderShowBody()}
              {this.renderDisclaimerModal()}
              {this.renderReportModal()}
              {this.renderRulesMoreModal()}
              <Modal
                animationType="slide"
                transparent={true}
                visible={this.state.cancelPopup}
              >
                <View style={this.localStyles.modalParentView}>
                  <View style={this.localStyles.modalContainerView}>
                    <TouchableOpacity
                      testID="crossBtn"
                      style={this.localStyles.disablePopupIconContainer}
                      onPress={() => this.setState({ cancelPopup: false })}
                    >
                      <Icon name="x" color={this.getDetailTheme().foreground} size={25} />
                    </TouchableOpacity>
                    <Text style={this.localStyles.txtCancelShowHeading}>
                      {isPost
                        ? 'Do you want to delete the picture ?'
                        : 'Do you want to delete the show ?'}
                    </Text>
                    <Text style={this.localStyles.txtDelete}>
                      {isPost
                        ? 'If you delete the picture, you will not be able to restore it again.'
                        : 'If you delete the show, you will not be able to restore the show again.'}
                    </Text>
                    <TouchableOpacity
                      testID="cancelBtn"
                      style={[
                        this.localStyles.cancelShowButtonContainer,
                        this.localStyles.keepButtonContainer,
                      ]}
                      onPress={() => this.setState({ cancelPopup: false })}
                    >
                      <Text
                        style={[
                          this.localStyles.textCancelButton,
                          this.localStyles.textKeepButton,
                        ]}
                      >
                        Cancel
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      testID="confirmBtn"
                      style={this.localStyles.cancelShowButtonContainer}
                      onPress={() => {
                        this.setState({ cancelPopup: false }, () => {
                          if (isPost) {
                            this.deletePostDetail(this.state.eventId);
                          } else {
                            this.handleCancelShowAPI();
                          }
                        });
                      }}
                    >
                      <Text style={this.localStyles.textCancelButton}>Confirm</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Modal>
            </View>
          </TouchableWithoutFeedback>
        </ScrollView>
        {this.renderHeroImageModal()}
        {this.state.isLoading && (
          <View style={this.eventStyles.detailLoadingContainer}>
            <ActivityIndicator size={'large'} color={this.getDetailTheme().primary} />
          </View>
        )}
        {/* Customizable Area End */}
      </SafeAreaView>
    );
  }
}

// Customizable Area Start
type DetailTheme = typeof redesignTheme;

const createPostDetailStyles = (theme: DetailTheme) =>
  StyleSheet.create({
    backButton: {
      width: 20,
      height: 20,
      resizeMode: 'contain',
    },
    canceledBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: 'rgba(255, 45, 107, 0.45)',
      paddingVertical: 14,
      paddingHorizontal: 16,
      marginTop: 12,
      marginBottom: 18,
    },
    canceledIconWrap: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 14,
    },
    canceledTextWrap: {
      flex: 1,
    },
    canceledTitle: {
      color: theme.foreground,
      fontSize: 17,
      fontWeight: '800',
    },
    canceledSubtitle: {
      color: theme.primary,
      fontSize: 13,
      fontWeight: '600',
      marginTop: 3,
    },
    text: {
      fontSize: 16,
      color: theme.foreground,
      fontWeight: '400',
    },
    menuContainer: {
      right: 16,
      top: 96,
    },
    showTypeFlatlist: {
      flex: 1,
      flexWrap: 'wrap',
    },
    modalParentView: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: 'rgba(8, 8, 15, 0.72)',
    },
    modalContainerView: {
      justifyContent: 'space-between',
      backgroundColor: theme.card,
      borderTopEndRadius: 20,
      borderTopStartRadius: 20,
      padding: 35,
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      elevation: 100,
    },
    disablePopupIconContainer: {
      position: 'absolute',
      right: 20,
      top: 20,
    },
    txtCancelShowHeading: {
      fontWeight: '700',
      fontSize: 26,
      lineHeight: 28,
      marginBottom: 10,
      marginTop: 25,
      color: theme.foreground,
    },
    txtDelete: {
      fontSize: 18,
      color: theme.muted,
    },
    cancelShowButtonContainer: {
      backgroundColor: theme.primary,
      width: '100%',
      padding: 15,
      borderRadius: 10,
      marginTop: 15,
    },
    textCancelButton: {
      color: '#FFFFFF',
      fontWeight: '700',
      fontSize: 18,
      alignSelf: 'center',
    },
    keepButtonContainer: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: theme.divider,
    },
    textKeepButton: {
      color: theme.foreground,
    },
    centeredView: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalView: {
      margin: 20,
      backgroundColor: theme.card,
      borderRadius: 20,
      padding: 35,
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      elevation: 5,
      width: '90%',
    },
    reportModalContent: {
      alignItems: 'stretch',
      padding: 24,
    },
    reportHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    reportTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.foreground,
    },
    reportSubtitle: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.muted,
      marginBottom: 12,
    },
    reportReasonsContainer: {
      maxHeight: 200,
      marginBottom: 20,
    },
    rulesModalScroll: {
      flex: 1,
      minHeight: 0,
      marginBottom: 0,
    },
    reportReasonButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 8,
      marginBottom: 8,
      backgroundColor: theme.input,
    },
    reportReasonButtonSelected: {
      borderColor: theme.primary,
      backgroundColor: theme.primarySoft,
    },
    reportRadioOuter: {
      height: 20,
      width: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: theme.muted,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    reportRadioOuterSelected: {
      borderColor: theme.primary,
    },
    reportRadioInner: {
      height: 10,
      width: 10,
      borderRadius: 5,
      backgroundColor: theme.primary,
    },
    reportReasonText: {
      fontSize: 14,
      color: theme.muted,
    },
    reportReasonTextSelected: {
      color: theme.foreground,
      fontWeight: '600',
    },
    reportErrorText: {
      color: theme.primary,
      fontSize: 12,
      marginBottom: 16,
      marginTop: -10,
    },
    reportCommentInput: {
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 8,
      padding: 12,
      height: 100,
      textAlignVertical: 'top',
      fontSize: 14,
      color: theme.foreground,
      marginBottom: 24,
      backgroundColor: theme.input,
    },
    reportActions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    reportButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    reportCancelButton: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: theme.divider,
      marginRight: 12,
    },
    reportSubmitButton: {
      backgroundColor: theme.primary,
    },
    reportCancelText: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.muted,
    },
    reportSubmitText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
  });

const darkPostDetailStyles = createPostDetailStyles(redesignTheme);
const lightPostDetailStyles = createPostDetailStyles(lightTheme);
// Customizable Area End
                                                                                 