import React, { Component } from "react";
// Customizable Area Start
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StatusBar,
  FlatList,
  ActivityIndicator,
  Modal,
  TouchableWithoutFeedback,
  TextInput,
  ScrollView,
  Dimensions,
  StyleSheet,
  KeyboardAvoidingView,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  darkAllEventStyles,
  lightAllEventStyles,
} from "./AllEventStyle";
import {
  tick_circle_black,
  leftArrow,
} from "./assets";
import Svg, { Path, Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import FastImage from "../../../components/src/SafeFastImage";
import Icon from "react-native-vector-icons/Feather";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import FontAwesome from "react-native-vector-icons/FontAwesome";
import { defaultProfile } from "../../user-profile-basic/src/assets";
import { SwipeListView } from "react-native-swipe-list-view";
import moment from "moment-timezone";
// Customizable Area End

import AllEventController, { Props } from "./AllEventController";
import { getPosterPlacement } from "./showPoster";

export default class AllEventDetailScreen extends AllEventController {
  detailHeroAspectRatio: number | null = null;
  lastHeroImageUri: string | null = null;
  hasAutoOpenedHeroImageModal = false;

  constructor(props: Props) {
    super(props);
    // Customizable Area Start
    // Customizable Area End
  }

  get styles() {
    return this.state.isDarkMode ? darkAllEventStyles : lightAllEventStyles;
  }

  isEventDetailScreen = () => true;

  async componentDidMount() {
    await super.componentDidMount();

    if (this.isPlatformWeb() === false && this.props.navigation?.addListener) {
      const focusListener = this.props.navigation.addListener("focus", () => {
        if (this.isComponentMounted) {
          this.handlePayloadFromNav();
          this.confirmEventDetailParamsOrError();
        }
      });
      this.navigationListeners.push(focusListener);
    }
    this.setState({ showFullText: true }, this.maybeAutoOpenHeroImageModal);
  }

  componentDidUpdate(_prevProps: Props, prevState: { selectedEventId?: string }) {
    if (prevState.selectedEventId !== this.state.selectedEventId) {
      this.hasAutoOpenedHeroImageModal = false;
    }
    this.maybeAutoOpenHeroImageModal();
  }

  // Customizable Area Start
  defaultEmojisForSelectionBar = [
    "️💖",
    "🙌",
    "🔥",
    "👏",
    "😢",
    "😍",
    "😲",
    "😂",
  ];

  reportReasons = [
    "Incorrect Date/Time",
    "Offensive Content",
    "Duplicate Listing",
    "Spam",
    "Other",
  ];

  screenData = [
    { type: "image" },
    { type: "title" },
    { type: "like" },
    { type: "clickableItems" },
    { type: "description" },
    { type: "rulesRegulations" },
    { type: "showFeatures" },
    { type: "ticketsAndDirectionsButtons" },
  ];

  getDetailAttributes = () => this.state.eventDetail?.attributes || {};

  formatGenreLabel = (genre: any, separator = " - "): string => {
    if (genre == null || genre === false) return "";
    if (typeof genre === "number") return String(genre);
    if (typeof genre === "string") return genre.trim();
    if (Array.isArray(genre)) {
      const names = genre
        .map((item: any) => this.formatGenreLabel(item, separator))
        .filter((name: string) => name);
      return names.join(separator);
    }
    if (typeof genre === "object") {
      const direct =
        genre.name ??
        genre.title ??
        genre.genre ??
        genre.label ??
        genre.attributes?.name ??
        genre.attributes?.title;
      if (direct != null && direct !== "") {
        return this.formatGenreLabel(direct, separator);
      }
      if (genre.data != null) {
        return this.formatGenreLabel(genre.data, separator);
      }
    }
    return "";
  };

  getShowTypeDisplay = () => {
    const attributes = this.getDetailAttributes();
    return this.formatGenreLabel(
      attributes?.type_of_show ??
        attributes?.show_type ??
        attributes?.show_types,
      ", ",
    );
  };

  getGenreRowDisplay = () => {
    const attributes = this.getDetailAttributes();
    return this.formatGenreLabel(
      attributes?.genre ?? attributes?.genres,
      ", ",
    );
  };

  getGenreDisplay = () => {
    const genre = this.getGenreRowDisplay();
    if (genre) return genre;
    return this.getShowTypeDisplay();
  };

  getTicketPriceLabel = () => {
    const attributes = this.getDetailAttributes();
    const raw =
      attributes?.ticket_price ??
      attributes?.price ??
      attributes?.cost ??
      attributes?.ticket_cost;
    if (raw === null || raw === undefined || raw === "") return "";
    const numeric = Number(raw);
    if (!Number.isNaN(numeric)) {
      return `$${Number.isInteger(numeric) ? numeric : numeric.toFixed(2)}`;
    }
    const text = String(raw).trim();
    if (!text) return "";
    return text.startsWith("$") ? text : `$${text}`;
  };

  isShowTonight = () => {
    const date = this.getDetailAttributes()?.date_of_the_show;
    if (!date || date === "2999-12-31") return false;
    return moment.utc(date).isSame(moment(), "day");
  };

  formatInfoCardDate = () => {
    const date = this.getDetailAttributes()?.date_of_the_show;
    if (!date) return "";
    if (date === "2999-12-31") return "TBD";
    if (this.isShowTonight()) return "Tonight";
    return moment.utc(date).format("MMM D");
  };

  formatInfoCardTime = () => {
    const attributes = this.getDetailAttributes();
    if (attributes?.date_of_the_show === "2999-12-31") return "TBD";
    const time = attributes?.time;
    if (!time) return "";
    const parsed = moment(time, ["HH:mm:ss", "HH:mm", "hh:mm A"], true);
    if (parsed.isValid()) return parsed.format("h:mm A");
    return this.convertTime(time);
  };

  getFullAddress = () => {
    const attributes = this.getDetailAttributes();
    const cityStateZip = [attributes?.city, attributes?.state, attributes?.zip_code]
      .filter((part) => part !== null && part !== undefined && String(part).trim())
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    return [attributes?.address, cityStateZip, attributes?.country]
      .map((part) => (part === null || part === undefined ? "" : String(part).trim()))
      .filter((part) => part && part !== ",")
      .join(", ");
  };

  getMoreShowsAtVenue = () => {
    const attributes = this.getDetailAttributes();
    const venue = attributes?.location;
    const currentId = String(attributes?.id || this.state.selectedEventId || "");
    if (!venue) return [];
    const list = this.state.authenticatedEventsList || [];
    return list
      .filter((show: any) => {
        const data = show?.attributes || show;
        const id = String(show?.id || data?.id || "");
        const showVenue = data?.location || data?.city;
        return (
          id &&
          id !== currentId &&
          showVenue &&
          String(showVenue).toLowerCase() === String(venue).toLowerCase()
        );
      })
      .slice(0, 8);
  };

  getLineupName = (item: any) => {
    if (!item) return "";
    if (typeof item === "string") return item;
    return item?.first_name || item?.name || "";
  };

  toggleRulesAccordion = () => {
    this.setState({ showFullText: !this.state.showFullText });
  };

  renderItem = ({ item }: { item: any }) => {
    const content = this.renderSwitchItems(item.type);
    if (!content) {
      return null;
    }
    return (
      <TouchableWithoutFeedback
        testID="wholeUI"
        onPress={this.handleEntireScreen}
      >
        {content}
      </TouchableWithoutFeedback>
    );
  };

  renderSwitchItems = (type: string) => {
    switch (type) {
      case "image":
        return this.renderEventImage();
      case "title":
        return this.renderTitle();
      case "like":
        return this.renderLike();
      case "clickableItems":
        return this.renderClickableItems();
      case "description":
        return this.renderDescription();
      case "rulesRegulations":
        return this.renderRulesRegulations();
      case "showFeatures":
        return this.renderShowFeatures();
      case "ticketsAndDirectionsButtons":
        return this.renderTicketsAndDirectionsButtons();
      default:
        return null;
    }
  };

  renderHeader = () => {
    return (
      <View
        style={this.styles.detailOverlayHeaderWrap}
        pointerEvents="box-none"
      >
        <TouchableOpacity
          testID="backBtn"
          onPress={this.goBack}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
        <TouchableOpacity
          testID="hamburgerIcon"
          onPress={this.onPressDrawer}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      </View>
    );
  };

  renderHeroHeader = () => {
    const liked = this.getDetailAttributes()?.like_by_me;
    return (
      <View style={this.styles.detailHeroTopBar} pointerEvents="box-none">
        <SafeAreaView edges={["top"]} pointerEvents="box-none">
          <View style={this.styles.detailHeroTopBarInner}>
            <TouchableOpacity
              style={this.styles.detailCircleBtn}
              onPress={this.goBack}
              activeOpacity={0.8}
            >
              <Icon name="arrow-left" size={18} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={this.styles.detailHeaderRight}>
              <TouchableOpacity
                style={this.styles.detailCircleBtn}
                onPress={this.handleShareWithFriends}
                activeOpacity={0.8}
              >
                <Icon name="share-2" size={16} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[this.styles.detailCircleBtn, this.styles.detailCircleBtnGap]}
                onPress={this.handleLikeDislikePress}
                activeOpacity={0.8}
              >
                <FontAwesome
                  name={liked ? "heart" : "heart-o"}
                  size={16}
                  color={liked ? this.getHomeTheme().primary : "#FFFFFF"}
                />
              </TouchableOpacity>
              <TouchableOpacity
                testID="threeDotIcon"
                style={[this.styles.detailCircleBtn, this.styles.detailCircleBtnGap]}
                onPress={this.handleThreeDots}
                activeOpacity={0.8}
              >
                <Icon name="more-vertical" size={16} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[this.styles.detailCircleBtn, this.styles.detailCircleBtnGap]}
                onPress={this.onPressDrawer}
                activeOpacity={0.8}
              >
                <Icon name="menu" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </View>
    );
  };

  getDetailHeroHeight = () => {
    const { width, height } = Dimensions.get("window");
    const maxHeight = Math.round(height * 0.62);
    return Math.min(Math.round(width * (5 / 4)), maxHeight);
  };

  handleDetailHeroLoad = (event: any) => {
    const imageWidth = Number(event?.nativeEvent?.width);
    const imageHeight = Number(event?.nativeEvent?.height);
    if (!imageWidth || !imageHeight) {
      return;
    }
    const ratio = imageHeight / imageWidth;
    const uri = this.state.eventDetail?.attributes?.profile_image || null;
    if (
      uri === this.lastHeroImageUri &&
      this.detailHeroAspectRatio === ratio
    ) {
      return;
    }
    this.lastHeroImageUri = uri;
    this.detailHeroAspectRatio = ratio;
    this.forceUpdate();
  };

  getHeroLocationLabel = () => {
    const attributes = this.getDetailAttributes();
    const venue =
      attributes?.location != null ? String(attributes.location).trim() : "";
    const cityState = [attributes?.city, attributes?.state]
      .map((part) => (part == null ? "" : String(part).trim()))
      .filter((part) => part)
      .join(", ");
    if (venue && cityState) {
      return `${venue}, ${cityState}`;
    }
    return venue || cityState;
  };

  renderHeroFade = () => (
    <View
      pointerEvents="none"
      style={[
        this.styles.detailHeroFadeWrap,
        { height: Math.round(this.getDetailHeroHeight() * 0.82) },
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
            id="allEventDetailHeroFade"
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
          fill="url(#allEventDetailHeroFade)"
        />
      </Svg>
    </View>
  );

  renderEventImage = () => {
    const attributes = this.getDetailAttributes();
    const locationLabel = this.getHeroLocationLabel();
    return (
      <View style={this.state.showMenu ? { zIndex: 50, elevation: 50 } : undefined}>
        <View
          style={[
            this.styles.detailHeroWrap,
            { height: this.getDetailHeroHeight() },
          ]}
        >
          {attributes?.profile_image
            ? this.renderEventImageWithData()
            : this.renderEventImageWithoutData()}
          <View pointerEvents="none" style={this.styles.detailHeroScrim} />
          {this.renderHeroFade()}
          {this.renderHeroHeader()}
          <View style={this.styles.detailHeroMeta} pointerEvents="box-none">
            {this.isShowTonight() ? (
              <View style={this.styles.detailHotBadge}>
                <MaterialCommunityIcons
                  name="fire"
                  size={13}
                  color="#FFFFFF"
                />
                <Text style={this.styles.detailHotBadgeText}>HOT TONIGHT</Text>
              </View>
            ) : null}
            {attributes?.state ? (
              <Text style={this.styles.detailStateCaption} numberOfLines={1}>
                {`Shows in ${attributes.state}`}
              </Text>
            ) : null}
            <Text style={this.styles.detailHeroTitle} numberOfLines={3}>
              {attributes?.event_title || ""}
            </Text>
            <View style={this.styles.detailHeroMetaRow}>
              {this.getGenreDisplay() ? (
                <View style={this.styles.detailGenrePill}>
                  <Text style={this.styles.detailGenrePillText} numberOfLines={1}>
                    {this.getGenreDisplay()}
                  </Text>
                </View>
              ) : null}
              {this.getTicketPriceLabel() ? (
                <Text style={this.styles.detailPriceText}>
                  {this.getTicketPriceLabel()}
                </Text>
              ) : null}
            </View>
            {locationLabel ? (
              <Text style={this.styles.detailHeroLocation} numberOfLines={2}>
                {locationLabel}
              </Text>
            ) : null}
          </View>
        </View>
        {this.renderMenuPopup()}
      </View>
    );
  };

  renderStatusCard = (
    iconName: string,
    title: string,
    subtitle: string,
  ) => {
    return (
      <View style={this.styles.detailStatusCard}>
        <View style={this.styles.detailStatusIconWrap}>
          <MaterialCommunityIcons name={iconName} size={22} color="#FFFFFF" />
        </View>
        <View style={this.styles.detailStatusTextWrap}>
          <Text style={this.styles.detailStatusTitle}>{title}</Text>
          <Text style={this.styles.detailStatusSubtitle}>{subtitle}</Text>
        </View>
      </View>
    );
  };

  renderTitle = () => {
    const attributes = this.getDetailAttributes();
    const showPostponed = attributes?.date_of_the_show === "2999-12-31";
    const showSoldOut = Boolean(attributes?.sold_out);
    const showCanceled = Boolean(attributes?.is_canceled);
    if (!showPostponed && !showSoldOut && !showCanceled) {
      return <View />;
    }
    return (
      <View style={this.styles.detailSection}>
        {showCanceled
          ? this.renderStatusCard(
              "close",
              "Show Canceled",
              "This show will not take place",
            )
          : null}
        {showSoldOut
          ? this.renderStatusCard(
              "ticket-confirmation",
              "Sold Out",
              "Tickets for this show are sold out",
            )
          : null}
        {showPostponed ? (
          <View style={this.styles.detailBadgeRow}>
            <Image
              source={require("../../../mobile/assets/images/postponed.png")}
              style={this.styles.detailStatusBadge}
            />
          </View>
        ) : null}
      </View>
    );
  };

  renderEventImageWithData = () => {
    return (
      <Pressable
        testID="detailHeroImageBtn"
        onPress={this.openHeroImageModal}
        style={this.styles.detailHeroImage}
      >
        <FastImage
          style={this.styles.detailHeroImage}
          source={{
            uri: this.state.eventDetail.attributes.profile_image,
            priority: FastImage.priority.high,
          }}
          resizeMode={FastImage.resizeMode.cover}
          onLoad={this.handleDetailHeroLoad}
        />
      </Pressable>
    );
  };

  openHeroImageModal = () => {
    if (!this.state.eventDetail?.attributes?.profile_image) {
      return;
    }
    this.setState({ showHeroImageModal: true });
  };

  closeHeroImageModal = () => {
    this.hasAutoOpenedHeroImageModal = true;
    this.setState({ showHeroImageModal: false });
  };

  maybeAutoOpenHeroImageModal = () => {
    if (this.hasAutoOpenedHeroImageModal || this.state.showHeroImageModal) {
      return;
    }
    if (this.state.detailsLoading || !this.hasValidEventDetail()) {
      return;
    }
    const imageUri = this.state.eventDetail?.attributes?.profile_image;
    if (!imageUri) {
      return;
    }
    this.hasAutoOpenedHeroImageModal = true;
    this.setState({ showHeroImageModal: true });
  };

  getHeroImageModalSize = () => {
    const { width, height } = Dimensions.get("window");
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
    const imageUri = this.state.eventDetail?.attributes?.profile_image;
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
          style={this.styles.detailHeroImageModalBackdrop}
          onPress={this.closeHeroImageModal}
        >
          {imageUri ? (
            <Pressable
              onPress={() => undefined}
              style={[this.styles.detailHeroImageModalImageWrap, imageSize]}
            >
              <FastImage
                style={this.styles.detailHeroImageModalImage}
                source={{
                  uri: imageUri,
                  priority: FastImage.priority.high,
                }}
                resizeMode={FastImage.resizeMode.contain}
              />
              <TouchableOpacity
                testID="closeHeroImageModal"
                style={[
                  this.styles.detailCircleBtn,
                  this.styles.detailHeroImageModalCloseBtn,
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

  renderEventImageWithoutData = () => {
    return (
      <View style={this.styles.detailHeroPlaceholder}>
        <Image
          source={require("../../../mobile/assets/images/gallery.png")}
          style={[this.styles.gallery, { tintColor: this.getHomeTheme().muted }]}
        />
      </View>
    );
  };

  renderLike = () => {
    const attributes = this.getDetailAttributes();
    const liked = attributes?.like_by_me;
    const likesCount = attributes?.likes_count ?? 0;
    const listCount = (this.state.commentsList || []).length;
    const storedCount = parseInt(attributes?.comments_count, 10) || 0;
    const commentsCount = listCount > 0 ? listCount : storedCount;
    const sharesCount =
      attributes?.shares_count ??
      attributes?.share_count ??
      attributes?.reposts_count ??
      0;
    const addedInCalendar = attributes?.added_in_calendar;
    const iconColor = this.getHomeTheme().muted;

    return (
      <View style={this.styles.detailSection}>
        <View style={this.styles.detailStatsBar}>
          <View style={this.styles.detailStatItem}>
            <TouchableOpacity
              testID="likeDislikeBtn"
              onPress={this.handleLikeDislikePress}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            >
              <FontAwesome
                name={liked ? "heart" : "heart-o"}
                size={18}
                color={liked ? this.getHomeTheme().primary : iconColor}
              />
            </TouchableOpacity>
            <TouchableOpacity
              testID="likeText"
              onPress={this.handleLikeTextPress}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            >
              <Text style={this.styles.detailStatCount}>{likesCount}</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={this.styles.detailStatItem}
            onPress={this.handleOpenComments}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
          >
            <Icon name="message-circle" size={18} color={iconColor} />
            <Text style={this.styles.detailStatCount}>{commentsCount}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={this.styles.detailStatItem}
            onPress={this.handleShareWithFriends}
            activeOpacity={0.7}
          >
            <Icon name="repeat" size={18} color={iconColor} />
            <Text style={this.styles.detailStatCount}>{sharesCount}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={this.styles.detailStatItem}
            onPress={
              addedInCalendar
                ? this.openRemoveFromCalendarPopup
                : this.handleAddToCalendarPress
            }
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Icon
              name="calendar"
              size={18}
              color={addedInCalendar ? this.getHomeTheme().primary : iconColor}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  renderClickableItems = () => {
    const { attributes } = this.state.eventDetail;
    const fullAddress = this.getFullAddress();

    const details = [
      {
        icon: "calendar",
        label: "Date",
        value:
          attributes?.date_of_the_show === "2999-12-31"
            ? "To Be Determined"
            : attributes?.date_of_the_show,
        onPress: null,
        transformValue:
          attributes?.date_of_the_show !== "2999-12-31" &&
          this.convertDateFormat,
      },
      {
        icon: "clock",
        label: "Time",
        value:
          attributes?.date_of_the_show === "2999-12-31"
            ? "To Be Determined"
            : attributes?.time,
        onPress: null,
        transformValue:
          attributes?.date_of_the_show !== "2999-12-31" && this.convertTime,
      },
      {
        icon: "map-pin",
        label: "Location",
        value: attributes?.location,
        onPress: () => this.openGoogleMaps(attributes),
      },
      // {
      //   icon: "globe",
      //   label: "Website",
      //   value: attributes?.website,
      //   onPress: () => this.openWebsiteURL(attributes?.website),
      // },
      {
        icon: "headphones",
        label: "Line up",
        value: attributes?.line_ups?.length === 0 ? "" : attributes?.line_ups,
        onPress: null,
      },
    ];

    const lineupDetail = details.find((d) => d.label === "Line up");
    // const websiteDetail = details.find((d) => d.label === "Website");

    return (
      <View style={this.styles.detailSection}>
        <View style={this.styles.detailInfoCardsRow}>
          <View style={[this.styles.detailInfoCard, this.styles.detailInfoCardFirst]}>
            <Icon name="calendar" size={16} color={this.getHomeTheme().primary} />
            <Text style={this.styles.detailInfoCardLabel}>Date</Text>
            <Text style={this.styles.detailInfoCardValue} numberOfLines={1}>
              {this.formatInfoCardDate() || "—"}
            </Text>
          </View>
          <View style={this.styles.detailInfoCard}>
            <Icon name="clock" size={16} color={this.getHomeTheme().primary} />
            <Text style={this.styles.detailInfoCardLabel}>Doors</Text>
            <Text style={this.styles.detailInfoCardValue} numberOfLines={1}>
              {this.formatInfoCardTime() || "—"}
            </Text>
          </View>
          <View style={[this.styles.detailInfoCard, this.styles.detailInfoCardLast]}>
            <Icon name="map-pin" size={16} color={this.getHomeTheme().primary} />
            <Text style={this.styles.detailInfoCardLabel}>City</Text>
            <Text style={this.styles.detailInfoCardValue} numberOfLines={1}>
              {attributes?.city || "—"}
            </Text>
          </View>
        </View>

        {lineupDetail?.value ? (
          <>
            <Text style={this.styles.detailSectionLabel}>LINEUP</Text>
            {this.renderLineUp(lineupDetail)}
          </>
        ) : null}

        {this.renderAboutSection()}

        {this.renderVenueCard(attributes, fullAddress)}

        {this.renderPostedByRow()}
        {this.renderDetailMetaRow(
          "music",
          "Show type",
          this.getShowTypeDisplay(),
          "typeOfShowFlatlist",
        )}
        {/* {websiteDetail?.value
          ? this.renderClickableItem(websiteDetail, 4)
          : null} */}
      </View>
    );
  };

  renderVenueFollowButton = (attributes: any) => {
    if (!this.state.authToken) return null;
    const accountId = this.getVenueAccountId(attributes);
    if (!accountId || this.isOwnVenueAccount(accountId)) return null;
    return (
      <TouchableOpacity
        testID="venueFollowBtn"
        style={[
          this.styles.detailVenueFollowBtn,
          this.state.venueFollowLoading ||
          Boolean(this.state.lineupFollowLoadingMap?.[accountId])
            ? { opacity: 0.6 }
            : null,
        ]}
        onPress={this.handleVenueFollowPress}
        disabled={
          this.state.venueFollowLoading ||
          Boolean(this.state.lineupFollowLoadingMap?.[accountId])
        }
        activeOpacity={0.8}
      >
        <Text style={this.styles.detailVenueFollowBtnText} numberOfLines={1}>
          {this.getVenueFollowButtonLabel()}
        </Text>
      </TouchableOpacity>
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
        style={this.styles.detailVenueAvatar}
        resizeMode={FastImage.resizeMode.cover}
      />
    );

    if (!creatorId) {
      return <View style={this.styles.detailVenueAvatarWrap}>{image}</View>;
    }

    return (
      <TouchableOpacity
        testID="eventCreatorAvatarBtn"
        style={this.styles.detailVenueAvatarWrap}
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
    const lineup = attributes.line_ups;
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
      style={[this.styles.detailVenueIconWrap, { borderRadius: 22 }]}
    >
      <Icon name="map-pin" size={18} color={this.getHomeTheme().primary} />
    </View>
  );

  renderVenueCard = (attributes: any, fullAddress: string) => {
    const venueName = attributes?.location;
    if (!venueName && !fullAddress) return null;
    // The poster's logo, profile and Follow button only belong here when the
    // venue itself posted the show.
    const postedByVenue = this.getPosterPlacement() === "venue";
    const creatorId = postedByVenue ? this.getVenueAccountId(attributes) : "";
    return (
      <View>
        <Text style={this.styles.detailSectionLabel}>VENUE</Text>
        <View testID="clickableItem" style={this.styles.detailVenueCard}>
          {postedByVenue
            ? this.renderVenueCreatorAvatar(attributes)
            : this.renderVenuePin()}
          {creatorId ? (
            <TouchableOpacity
              testID="venueDetailsProfileBtn"
              style={this.styles.detailVenueTextWrap}
              onPress={() =>
                this.openEventCreatorProfileForCategoryRow(
                  creatorId,
                  attributes?.event_creator?.account_type,
                )
              }
              activeOpacity={0.8}
            >
              <Text style={this.styles.detailVenueName} numberOfLines={1}>
                {venueName || "Venue"}
              </Text>
              {fullAddress ? (
                <Text style={this.styles.detailVenueAddress}>{fullAddress}</Text>
              ) : null}
            </TouchableOpacity>
          ) : (
            <View style={this.styles.detailVenueTextWrap}>
              <Text style={this.styles.detailVenueName} numberOfLines={1}>
                {venueName || "Venue"}
              </Text>
              {fullAddress ? (
                <Text style={this.styles.detailVenueAddress}>{fullAddress}</Text>
              ) : null}
            </View>
          )}
          {postedByVenue ? this.renderVenueFollowButton(attributes) : null}
        </View>
      </View>
    );
  };

  renderDetailMetaRow = (
    icon: string,
    label: string,
    value: string,
    testID?: string,
  ) => {
    if (!value) return null;
    return (
      <View style={this.styles.detailWebsiteRow}>
        <View
          style={[this.styles.eventDetails, { alignItems: "center", flex: 0 }]}
        >
          <Icon name={icon} size={16} color={this.getHomeTheme().primary} />
          <Text style={[this.styles.detailMetaLabel, { marginLeft: 8 }]}>
            {label}
          </Text>
        </View>
        <Text
          testID={testID}
          style={[this.styles.detailMetaValue, { flex: 1, flexShrink: 1 }]}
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
        <Text style={this.styles.detailSectionLabel}>POSTED BY</Text>
        <View testID="postedByRow" style={this.styles.detailVenueCard}>
          {this.renderVenueCreatorAvatar(attributes)}
          <TouchableOpacity
            testID="postedByProfileBtn"
            style={this.styles.detailVenueTextWrap}
            onPress={() =>
              this.openEventCreatorProfileForCategoryRow(
                this.getVenueAccountId(attributes),
                attributes.event_creator?.account_type,
              )
            }
            activeOpacity={0.8}
          >
            <Text
              style={[this.styles.detailVenueName, { marginBottom: 0 }]}
              numberOfLines={2}
            >
              {this.getEventCreatorDisplayName(attributes) || 'View profile'}
            </Text>
          </TouchableOpacity>
          {this.renderVenueFollowButton(attributes)}
        </View>
      </View>
    );
  };

  renderClickableItem = (detail: any, index: number) => {
    const { label, value, onPress } = detail;

    if (
      value === null ||
      value === undefined ||
      value === "" ||
      (Array.isArray(value) && value.length === 0)
    ) {
      return null;
    }

    const textComponent = onPress ? (
      <>{this.renderClickableTextWithPress(detail)}</>
    ) : (
      <>{this.renderClickableTextWithoutPress(detail)}</>
    );

    return (
      <View
        testID="clickableID"
        key={index}
        style={this.styles.detailWebsiteRow}
      >
        <View
          style={[
            this.styles.eventDetails,
            { alignItems: "flex-start", flex: 0, paddingTop: 2 },
          ]}
        >
          <Icon name={detail.icon} size={16} color={this.getHomeTheme().primary} />
          <Text style={[this.styles.detailMetaLabel, { marginLeft: 8 }]}>
            {label}
          </Text>
        </View>
        {textComponent}
      </View>
    );
  };

  renderClickableTextWithPress = (detail: any) => {
    const { label, value } = detail;
    return (
      <TouchableOpacity
        testID="clickableItem"
        style={{ flex: 1 }}
        onPress={detail.onPress}
      >
        {label === "Location" ? (
          <Text style={[this.styles.detailMetaValue, { color: this.getHomeTheme().foreground }]}>
            At <Text style={{ color: this.getHomeTheme().primary }}>{`${value}`}</Text>
          </Text>
        ) : (
          <Text
            style={[
              this.styles.detailMetaValue,
              {
                color: label === "Website" ? this.getHomeTheme().primary : this.getHomeTheme().foreground,
              },
            ]}
          >
            {value}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  renderClickableTextWithoutPress = (detail: any) => {
    return (
      <View style={{ flex: 1 }}>
        {this.renderLineUpAndOthers(detail)}
      </View>
    );
  };

  renderAboutSection = () => {
    const description = this.state.eventDetail.attributes?.description;
    if (!description) {
      return null;
    }
    return (
      <View style={{ marginTop: 8, marginBottom: 8 }}>
        <Text style={this.styles.detailSectionLabel}>ABOUT</Text>
        <Text style={this.styles.detailAboutText}>{description}</Text>
      </View>
    );
  };

  renderDescription = () => {
    return <View />;
  };

  getRulesItems = () => {
    const attributes = this.state.eventDetail.attributes;
    const items = this.toRulesItems(
      attributes?.rules_and_regulations_icons ??
        attributes?.rules_and_regulations,
    );
    if (items.length > 0 || this.getPosterPlacement() !== "venue") {
      return items;
    }
    // A venue's show without rules of its own follows the venue's rules.
    return this.toRulesItems(this.state.venueCreatorRules);
  };

  toRulesItems = (raw: any) => {
    const list = Array.isArray(raw)
      ? raw
      : typeof raw === "string"
        ? [raw]
        : raw
          ? [raw]
          : [];
    return list
      .map((item: any) =>
        typeof item === "string"
          ? { title: item, description: "" }
          : {
              title: item?.title ?? item?.name ?? item?.text ?? "",
              description: item?.description ?? item?.detail ?? "",
            }
      )
      .filter(
        (item: { title: string }) =>
          item.title !== null &&
          item.title !== "" &&
          String(item.title).trim() !== ""
      );
  };

  renderRulesRegulations = () => {
    const items = this.getRulesItems();
    if (items.length === 0) {
      return null;
    }
    const expanded = this.state.showFullText;
    const maxInline = 5;
    const displayedInline = items.slice(0, maxInline);
    const otherRules = items.slice(maxInline);
    const hasMoreRules = otherRules.length > 0;
    const visibleItems = expanded ? items : displayedInline;

    return (
      <View style={[this.styles.detailSection, { marginTop: 8 }]}>
        <TouchableOpacity
          style={[
            this.styles.detailRulesHeader,
            expanded ? this.styles.detailRulesHeaderOpen : null,
          ]}
          onPress={this.toggleRulesAccordion}
          activeOpacity={0.8}
        >
          <Text style={this.styles.detailRulesHeaderText}>
            Venue Rules & Regulations
          </Text>
          <Icon
            name={expanded ? "chevron-up" : "chevron-down"}
            size={18}
            color={this.getHomeTheme().foreground}
          />
        </TouchableOpacity>
        {expanded ? (
          <View style={this.styles.detailRulesBody}>
            {visibleItems.map(
              (
                item: { title: string; description: string },
                index: number
              ) => (
                <View key={index} style={this.styles.detailRuleRow}>
                  <Icon
                    name="check-circle"
                    size={16}
                    color={this.getHomeTheme().primary}
                    style={this.styles.detailRuleIcon}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={this.styles.detailRuleTitle}>{item.title}</Text>
                    {item.description ? (
                      <Text style={this.styles.detailRuleText}>
                        {item.description}
                      </Text>
                    ) : null}
                  </View>
                </View>
              )
            )}
            {hasMoreRules && !expanded ? (
              <TouchableOpacity
                testID="showMoreRulesBtn"
                onPress={() => this.setState({ showRulesMoreModal: true })}
                style={{ marginTop: 8 }}
              >
                <Text
                  style={[
                    this.styles.detailRuleTitle,
                    { color: this.getHomeTheme().primary, fontWeight: "700" },
                  ]}
                >
                  Show more
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
        {hasMoreRules ? (
          <TouchableOpacity
            testID="showMoreRulesBtn"
            onPress={() => this.setState({ showRulesMoreModal: true })}
            style={{ height: 0, overflow: "hidden" }}
          />
        ) : null}
      </View>
    );
  };

  closeRulesMoreModal = () => {
    this.setState({ showRulesMoreModal: false });
  };

  renderRulesMoreModal = () => {
    const { showRulesMoreModal } = this.state;
    const items = this.getRulesItems();
    const otherRules = items.slice(5);
    if (otherRules.length === 0) return null;

    const windowHeight = Dimensions.get("window").height;
    const modalMaxHeight = Math.min(windowHeight * 0.75, 500);

    return (
      <Modal
        transparent
        animationType="fade"
        visible={showRulesMoreModal}
        onRequestClose={this.closeRulesMoreModal}
      >
        <View
          style={[
            this.styles.centeredView,
            {
              backgroundColor: "rgba(8, 8, 15, 0.72)",
              justifyContent: "center",
              alignItems: "center",
              paddingHorizontal: 20,
            },
          ]}
        >
          <TouchableWithoutFeedback onPress={this.closeRulesMoreModal}>
            <View style={StyleSheet.absoluteFill} />
          </TouchableWithoutFeedback>
          <View
            style={[
              this.styles.modalView,
              this.styles.reportModalContent,
              { height: modalMaxHeight, maxWidth: "100%" },
            ]}
          >
            <View style={this.styles.reportHeader}>
              <Text style={this.styles.reportTitle}>Rules and Regulations</Text>
              <TouchableOpacity
                testID="closeRulesMoreModal"
                onPress={this.closeRulesMoreModal}
              >
                <Svg width={20} height={20} viewBox="0 0 14 14" fill={this.getHomeTheme().foreground}>
                  <Path
                    d="M13.3.71a.996.996 0 00-1.41 0L7 5.59 2.11.7A.996.996 0 10.7 2.11L5.59 7 .7 11.89a.996.996 0 101.41 1.41L7 8.41l4.89 4.89a.996.996 0 101.41-1.41L8.41 7l4.89-4.89c.38-.38.38-1.02 0-1.4z"
                    fill={this.getHomeTheme().foreground}
                  />
                </Svg>
              </TouchableOpacity>
            </View>
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingBottom: 24 }}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
              bounces={true}
            >
              {otherRules.map(
                (
                  item: { title: string; description: string },
                  index: number
                ) => (
                  <View key={index} style={{ marginBottom: 12 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "flex-start",
                      }}
                    >
                      <Image
                        source={tick_circle_black}
                        style={{
                          width: 15,
                          height: 15,
                          marginRight: 8,
                          marginTop: 4,
                        }}
                      />
                      <Text
                        style={[
                          this.styles.boldText,
                          { lineHeight: 22, fontWeight: "400", flex: 1 },
                        ]}
                      >
                        {item.title}
                      </Text>
                    </View>
                  </View>
                )
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  renderShowFeatures = () => {
    return (
      <>
        {this.state.eventDetail.attributes?.show_features !== null && (
          <View style={this.styles.detailSection}>
            <FlatList
              testID="showFeaturesFlatlist"
              contentContainerStyle={{ marginTop: 8 }}
              data={this.state.eventDetail.attributes?.show_features}
              renderItem={({ item }: { item: any }) => {
                return (
                  <View style={this.styles.detailFeatureRow}>
                    <Icon
                      name="check-circle"
                      size={14}
                      color={this.getHomeTheme().primary}
                      style={{ marginRight: 6, marginTop: 4 }}
                    />
                    <Text style={this.styles.detailFeatureText}>
                      {item.feature_name}
                    </Text>
                  </View>
                );
              }}
              numColumns={2}
            />
          </View>
        )}
      </>
    );
  };

  renderLineUpAndOthers = (detail: any) => {
    const { value, transformValue, label } = detail;
    const transformedValue = transformValue ? transformValue(value) : value;
    return (
      <>
        {label === "Line up" ? (
          this.renderLineUp(detail)
        ) : (
          <Text
            style={[
              this.styles.detailMetaValue,
              { color: this.getHomeTheme().foreground, flexShrink: 1 },
            ]}
          >
            {transformedValue}
          </Text>
        )}
      </>
    );
  };

  renderLineupFollowButton = (item: any) => {
    if (!this.state.authToken) return null;
    const creatorId = this.getVenueAccountId();
    if (creatorId && this.isOwnVenueAccount(creatorId)) return null;
    const accountId = this.getLineupAccountId(item);
    if (!accountId || this.isOwnVenueAccount(accountId)) return null;
    const loading =
      Boolean(this.state.lineupFollowLoadingMap?.[accountId]) ||
      (this.isSameAsVenueAccount(accountId) && this.state.venueFollowLoading);
    return (
      <TouchableOpacity
        testID="lineupFollowBtn"
        style={[
          this.styles.detailVenueFollowBtn,
          loading ? { opacity: 0.6 } : null,
        ]}
        onPress={() => this.handleLineupFollowPress(accountId)}
        disabled={loading}
        activeOpacity={0.8}
      >
        <Text style={this.styles.detailVenueFollowBtnText} numberOfLines={1}>
          {this.getLineupFollowButtonLabel(accountId)}
        </Text>
      </TouchableOpacity>
    );
  };

  /** The lineup row of the band that posted the show, wherever it plays. */
  isPosterLineupItem = (item: any) =>
    this.getPosterPlacement() === "lineup" &&
    this.isSameAsVenueAccount(this.getLineupAccountId(item));

  renderLineUp = (detail: any) => {
    const { value } = detail;

    return (
      <FlatList
        testID="lineupFlatlist"
        data={value}
        scrollEnabled={false}
        renderItem={({ item, index }) => {
          const isHeadliner = index === 0;
          return (
            <View style={this.styles.detailLineupRow}>
              <TouchableOpacity
                testID="lineup"
                style={{ flex: 1, flexDirection: "row", alignItems: "center" }}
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
                activeOpacity={0.8}
              >
                <View
                  style={[
                    this.styles.detailLineupIndex,
                    isHeadliner && this.styles.detailLineupIndexActive,
                  ]}
                >
                  <Text
                    style={[
                      this.styles.detailLineupIndexText,
                      isHeadliner && this.styles.detailLineupIndexTextActive,
                    ]}
                  >
                    {index + 1}
                  </Text>
                </View>
                <Text style={this.styles.detailLineupName}>
                  {this.getLineupName(item)}
                </Text>
              </TouchableOpacity>
              {isHeadliner || this.isPosterLineupItem(item)
                ? this.renderLineupFollowButton(item)
                : null}
            </View>
          );
        }}
      />
    );
  };

  renderMoreShowsAtVenue = () => {
    const moreShows = this.getMoreShowsAtVenue();
    if (moreShows.length === 0) return null;

    return (
      <View style={{ marginTop: 16 }}>
        <Text
          style={[this.styles.detailSectionLabel, this.styles.detailSection]}
        >
          MORE SHOWS AT THIS VENUE
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={this.styles.detailMoreShowsRow}
        >
          {moreShows.map((show: any) => {
            const data = show?.attributes || show;
            const title =
              data?.event_title || data?.name || data?.band_name || "";
            const dateValue = data?.date_of_the_show;
            const dateLabel =
              dateValue === "2999-12-31"
                ? "TBD"
                : dateValue && moment.utc(dateValue).isSame(moment(), "day")
                  ? "Tonight"
                  : dateValue
                    ? moment.utc(dateValue).format("ddd, MMM D")
                    : "";
            return (
              <TouchableOpacity
                key={String(show?.id || data?.id)}
                style={this.styles.detailMoreShowCard}
                onPress={() => {
                  const launchShow = {
                    ...(show?.attributes || show),
                    id: show?.id || data?.id,
                    type: show?.type || data?.type || "show",
                    account_id: show?.account_id || data?.account_id,
                  };
                  this.handleEventLaunch(
                    launchShow,
                    data?.state || this.getDetailAttributes()?.state
                  );
                }}
                activeOpacity={0.85}
              >
                {data?.profile_image ? (
                  <FastImage
                    style={this.styles.detailMoreShowImage}
                    source={{
                      uri: data.profile_image,
                      priority: FastImage.priority.normal,
                    }}
                    resizeMode={FastImage.resizeMode.cover}
                  />
                ) : (
                  <View
                    style={[
                      this.styles.detailMoreShowImage,
                      { backgroundColor: this.getHomeTheme().input },
                    ]}
                  />
                )}
                <View pointerEvents="none" style={this.styles.detailMoreShowFade} />
                <View style={this.styles.detailMoreShowMeta}>
                  <Text style={this.styles.detailMoreShowTitle} numberOfLines={1}>
                    {title}
                  </Text>
                  {dateLabel ? (
                    <Text style={this.styles.detailMoreShowDate}>
                      {dateLabel}
                    </Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  };

  renderTicketsAndDirectionsButtons = () => {
    const renderButton = (
      testID: string,
      isPrimary: boolean,
      buttonText: string,
      onPress?: () => void,
      iconName?: string
    ) => (
      <TouchableOpacity
        testID={testID}
        style={isPrimary ? this.styles.detailPrimaryBtn : this.styles.detailSecondaryBtn}
        onPress={onPress || this.handleTicketDirectionButton}
        activeOpacity={0.85}
      >
        {iconName ? (
          <MaterialCommunityIcons name={iconName} size={18} color="#FFFFFF" />
        ) : null}
        <Text
          style={
            isPrimary
              ? this.styles.detailPrimaryBtnText
              : this.styles.detailSecondaryBtnText
          }
        >
          {buttonText}
        </Text>
      </TouchableOpacity>
    );

    const isVerified = this.state.eventDetail.attributes?.verified === true;
    const priceLabel = this.getTicketPriceLabel();
    const ticketLabel = priceLabel
      ? `GET TICKETS — ${priceLabel}`
      : "GET TICKETS";

    return (
      <View>
        {this.renderMoreShowsAtVenue()}
        <View style={[this.styles.detailSection, this.styles.detailTicketsWrap]}>
          {isVerified &&
            renderButton(
              "buyTicketBtn",
              true,
              ticketLabel,
              this.handleBuyTicketPress,
              "ticket-confirmation-outline"
            )}
          {renderButton("directionsBtn", !isVerified, "Directions")}
        </View>
      </View>
    );
  };

  renderLoginModal = () => {
    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={this.state.loginPopup}
        onRequestClose={this.handleCloseBtn}
      >
        <View
          style={[
            this.styles.centeredView,
            { backgroundColor: "rgba(8, 8, 15, 0.72)" },
          ]}
        >
          <TouchableWithoutFeedback onPress={this.handleCloseBtn}>
            <View style={{ flex: 1 }} />
          </TouchableWithoutFeedback>
          <View style={this.styles.loginSheet}>
            {this.renderCloseButton()}
            <SafeAreaView edges={["bottom"]}>
              <Text style={this.styles.welcomeToPopupText}>{"Welcome to"}</Text>
              <Text style={this.styles.localShowsPopupText}>{"Local Shows"}</Text>
              <Text style={this.styles.loginFirstPopupText}>
                {"You have to Log in first to access the events."}
              </Text>
              <TouchableOpacity
                testID="createAccountBtn"
                onPress={() => {
                  this.moveToLoginScreen("signup");
                }}
              >
                <Text style={this.styles.createAccountPopupText}>
                  {"Create new account"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="loginBtn"
                style={this.styles.loginBtnPopupText}
                onPress={() => {
                  this.moveToLoginScreen("login");
                }}
              >
                <Text style={this.styles.loginTxtPopupText}>{"Log in"}</Text>
              </TouchableOpacity>
            </SafeAreaView>
          </View>
        </View>
      </Modal>
    );
  };

  renderCloseButton = () => {
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        style={this.styles.closeBtn}
        testID="popupCloseButton"
        onPress={this.handleCloseBtn}
      >
        <Svg width={14} height={14} viewBox="0 0 14 14" fill={this.getHomeTheme().foreground}>
          <Path
            d="M13.3.71a.996.996 0 00-1.41 0L7 5.59 2.11.7A.996.996 0 10.7 2.11L5.59 7 .7 11.89a.996.996 0 101.41 1.41L7 8.41l4.89 4.89a.996.996 0 101.41-1.41L8.41 7l4.89-4.89c.38-.38.38-1.02 0-1.4z"
            fill={this.getHomeTheme().foreground}
          />
        </Svg>
      </TouchableOpacity>
    );
  };

  renderMenuPopup = () => {
    const addedInCalendar =
      this.state.eventDetail.attributes?.added_in_calendar;
    return (
      <>
        {this.state.showMenu && (
          <View style={this.styles.detailMenuContainer}>
            {addedInCalendar ? (
              <TouchableOpacity
                testID="removeFromCalendar"
                style={[this.styles.menuButton, { marginBottom: 5 }]}
                onPress={this.openRemoveFromCalendarPopup}
              >
                <Text style={this.styles.detailMenuButtonText}>
                  {"Remove event from calendar"}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                testID="addToCalendar"
                style={[this.styles.menuButton, { marginBottom: 5 }]}
                onPress={this.handleAddToCalendarPress}
              >
                <Text style={this.styles.detailMenuButtonText}>
                  {"Add event to calendar"}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              testID="shareWithFriend"
              style={this.styles.menuButton}
              onPress={this.handleShareWithFriends}
            >
              <Text style={this.styles.detailMenuButtonText}>
                {"Share with friend"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="reportShow"
              style={this.styles.menuButton}
              onPress={this.openReportModal}
            >
              <Text style={this.styles.detailMenuButtonText}>{"Report Show"}</Text>
            </TouchableOpacity>
          </View>
        )}
      </>
    );
  };

  renderRemoveEventFromCalendar = () => {
    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={this.state.removeEventModalVisible}
      >
        <View style={[this.styles.centeredView, { backgroundColor: "rgba(8, 8, 15, 0.72)" }]}>
          <View style={[this.styles.modalView, { height: "40%" }]}>
            <TouchableOpacity
              testID="btnHideModal"
              style={this.styles.disablePopupIconContainer}
              onPress={this.closeRemoveFromCalendar}
            >
              <Icon name="x" color={this.getHomeTheme().foreground} size={25} />
            </TouchableOpacity>
            <Text style={this.styles.textDeleteHeading}>{"Remove event?"}</Text>
            <Text style={[this.styles.txt, this.styles.textDelete]}>
              {"Are you sure you want to delete the event from the calendar."}
            </Text>
            <TouchableOpacity
              testID="btnKeepEventModal"
              style={[this.styles.deleteButtonContainer, this.styles.keepButtonContainer]}
              onPress={this.closeRemoveFromCalendar}
            >
              <Text
                style={[
                  this.styles.txt,
                  this.styles.textDeleteButton,
                  this.styles.textKeepButton,
                ]}
              >
                {"No, Keep it!"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="btnDeleteEventModal"
              style={this.styles.deleteButtonContainer}
              onPress={this.handleRemoveFromCalendar}
            >
              <Text style={[this.styles.txt, this.styles.textDeleteButton]}>
                {"Yes, Remove it!"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  handleOpenComments = () => {
    if (!this.state.authToken) {
      this.setState({ loginPopup: true });
      return;
    }
    const eventId =
      this.state.selectedEventId ||
      this.state.eventDetail?.data?.id ||
      this.state.eventDetail?.attributes?.id;
    if (!eventId) {
      return;
    }
    const type = this.state.eventDetail?.data?.type || "show";
    this.handleShowCommentClicked(String(eventId), type);
  };

  handleDetailSubmitComment = () => {
    const isNewComment =
      !this.state.replying &&
      !this.state.showReplies &&
      !this.state.isEditing;
    const hasText = this.state.commentText.trim() !== "";
    this.handleSubmitEditing();
    if (isNewComment && hasText) {
      const attributes = this.state.eventDetail?.attributes;
      if (attributes) {
        const currentCount = parseInt(attributes.comments_count, 10) || 0;
        this.setState({
          eventDetail: {
            ...this.state.eventDetail,
            attributes: {
              ...attributes,
              comments_count: currentCount + 1,
            },
          },
        });
      }
    }
  };

  renderCommentsModal = () => {
    return (
      <Modal
        animationType="none"
        transparent={true}
        visible={this.state.showComments}
      >
        <KeyboardAvoidingView
          behavior={this.isPlatformiOS() ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <View style={[this.styles.centeredView, this.styles.commentsParentView]}>
            <View style={[this.styles.modalView, this.styles.commentsView]}>
              <Pressable
                style={{ flex: 1 }}
                testID="commentsModalClick"
                onPress={() => this.hideKeyboard()}
              >
                <View style={this.styles.commentsHeader}>
                  <Text style={this.styles.commentsHeadingText}>Comments</Text>
                  <TouchableOpacity
                    testID="closeCommentsPopupButton"
                    onPress={this.handleCloseCommentPopup}
                  >
                    <Icon name="x" size={25} color={this.getHomeTheme().foreground} />
                  </TouchableOpacity>
                </View>
                <View style={this.styles.horizontalRuler} />
                {this.state.isLoadingComments ? (
                  <View style={this.styles.noCommentsContainer}>
                    <ActivityIndicator size="large" color={this.getHomeTheme().primary} />
                  </View>
                ) : (
                  this.handleCommentsRendering()
                )}
              </Pressable>
              <View style={this.styles.emojiSelectionBar}>
                {this.defaultEmojisForSelectionBar.map(
                  (emoji: string, i: number) => (
                    <TouchableOpacity
                      key={`comment-emoji-${i}`}
                      onPress={() => this.handleEmojiSelected(emoji)}
                    >
                      <Text style={this.styles.emojiSelectionBarIcon}>{emoji}</Text>
                    </TouchableOpacity>
                  )
                )}
              </View>
              <View style={this.styles.commentInputArea}>
                <View style={this.styles.userAvatarContainer}>
                  <FastImage
                    source={
                      this.state.userProfilePic
                        ? {
                            uri: this.state.userProfilePic,
                            priority: FastImage.priority.high,
                          }
                        : defaultProfile
                    }
                    style={this.styles.userAvatar}
                    resizeMode={FastImage.resizeMode.cover}
                  />
                </View>
                <TextInput
                  testID="commentTextInput"
                  ref={(input) => {
                    this.commentTextInput = input;
                  }}
                  style={this.styles.commentTextInput}
                  placeholder={
                    this.state.replying ? "Add a reply..." : "Add a comment..."
                  }
                  placeholderTextColor={this.getHomeTheme().muted}
                  value={this.state.commentText}
                  onChangeText={(commentText) =>
                    this.handleCommentTextChange(commentText)
                  }
                  multiline
                />
                <TouchableOpacity
                  testID="emojiComment"
                  style={this.styles.emojiButton}
                  onPress={this.handleDetailSubmitComment}
                  activeOpacity={0.7}
                >
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <MaterialIcons name="send" color={this.getHomeTheme().muted} size={28} />
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    );
  };

  handleCommentsRendering = () => {
    return (
      <>
        {(this.state.commentsList || []).length ? (
          <View style={this.styles.commentsListContainer}>
            <SwipeListView
              bounces={false}
              alwaysBounceVertical={false}
              alwaysBounceHorizontal={false}
              testID="swipeListView"
              data={this.state.commentsList || []}
              keyExtractor={(row: any, rowIndex: number) =>
                row?.id != null && row.id !== ""
                  ? String(row.id)
                  : `comment-${rowIndex}`
              }
              showsVerticalScrollIndicator={false}
              renderItem={this.renderCommentItem}
              renderHiddenItem={this.renderCommentsHiddenItem}
              rightOpenValue={-120}
              extraData={this.state.showRepliesFor}
              listKey="detail-comments"
            />
          </View>
        ) : (
          <View style={this.styles.noCommentsContainer}>
            <Icon name="message-square" size={60} color={this.getHomeTheme().muted} />
            <Text style={this.styles.commentsHeadingText}>No comments yet</Text>
            <Text style={this.styles.startConversationText}>
              Start the conversation
            </Text>
          </View>
        )}
        {this.state.commentsLoading && (
          <View
            style={{
              height: "100%",
              width: "100%",
              position: "absolute",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ActivityIndicator size="large" color={this.getHomeTheme().primary} />
          </View>
        )}
      </>
    );
  };

  renderCommentsHiddenItem = (data: any, rowMap: any) => (
    <>
      {this.state.userId === data.item?.attributes?.account_id?.toString() && (
        <View style={this.styles.rowBack}>
          <TouchableOpacity
            testID="editComment"
            style={[this.styles.backRightBtn, this.styles.backRightBtnLeft]}
            onPress={() => this.handleEditComments(data.item, rowMap)}
          >
            <Icon name="corner-up-left" size={25} color={"white"} />
          </TouchableOpacity>
          <TouchableOpacity
            testID="deleteComment"
            style={[this.styles.backRightBtn, this.styles.backRightBtnRight]}
            onPress={() => {
              this.deleteCommentAPI(data.item.id);
            }}
          >
            <Icon name="trash" size={25} color={"white"} />
          </TouchableOpacity>
        </View>
      )}
    </>
  );

  renderCommentItem = ({ item }: { item: any }) => {
    const replies = item?.attributes?.replies;
    const repliesCount = Array.isArray(replies) ? replies.length : 0;
    return (
      <View style={this.styles.rowFront}>
        <TouchableOpacity
          testID="imageShowProfile"
          style={this.styles.userAvatarContainer}
          onPress={() =>
            this.showProfile(
              item.attributes.account.id,
              item.attributes.account.account_type
            )
          }
        >
          <FastImage
            source={
              item.attributes.profile_image_url
                ? {
                    uri: item.attributes.profile_image_url,
                    priority: FastImage.priority.high,
                  }
                : defaultProfile
            }
            style={this.styles.userAvatar}
            resizeMode={FastImage.resizeMode.cover}
          />
        </TouchableOpacity>
        <View style={this.styles.commentContent}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={this.styles.commenterName}>
              {`${item.attributes.account.first_name}`}
            </Text>
            <Text
              style={[
                this.styles.commenterName,
                { fontWeight: "400", marginLeft: 5 },
              ]}
            >
              {this.timeAgo(item.attributes.created_at)}
            </Text>
          </View>
          <Text style={this.styles.commentText}>{item.attributes.comment}</Text>
          <TouchableOpacity
            testID="replyButton"
            style={this.styles.replyButton}
            onPress={() => this.handleReply(item.id)}
          >
            <Text style={this.styles.replyButtonText}>Reply</Text>
          </TouchableOpacity>
          {repliesCount !== 0 && (
            <TouchableOpacity
              testID="showReplyButton"
              style={this.styles.showReplyButton}
              onPress={() => this.handleReplyButton(item)}
            >
              <View style={this.styles.horizontalBar} />
              <Text style={this.styles.showReplyButtonText}>
                {`View ${repliesCount} more replies`}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={this.styles.likeContainer}>
          <TouchableOpacity
            testID="likeCommentButton"
            onPress={() => this.likeComment(item.id)}
          >
            <FontAwesome
              name={item.attributes.like_by_me ? "heart" : "heart-o"}
              size={15}
              color={item.attributes.like_by_me ? this.getHomeTheme().primary : this.getHomeTheme().muted}
            />
          </TouchableOpacity>
          <Text style={this.styles.likesCountText}>
            {item.attributes.likes_count}
          </Text>
        </View>
      </View>
    );
  };

  renderRepliesHiddenItem = (data: any, rowMap: any) => (
    <>
      {this.state.userId === data.item.account_id.toString() && (
        <View style={this.styles.rowBack}>
          <TouchableOpacity
            testID="editReply"
            style={[this.styles.backRightBtn, this.styles.backRightBtnLeft]}
            onPress={() => this.handleEditReply(data.item, rowMap)}
          >
            <Icon name="corner-up-left" size={25} color={"white"} />
          </TouchableOpacity>
          <TouchableOpacity
            testID="deleteReply"
            style={[this.styles.backRightBtn, this.styles.backRightBtnRight]}
            onPress={() => {
              this.deleteCommentAPI(data.item.id);
            }}
          >
            <Icon name="trash" size={25} color={"white"} />
          </TouchableOpacity>
        </View>
      )}
    </>
  );

  renderRepliesModal = () => {
    return (
      <Modal
        animationType="none"
        transparent={true}
        visible={this.state.showReplies}
      >
        <KeyboardAvoidingView
          behavior={this.isPlatformiOS() ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <View style={[this.styles.centeredView, this.styles.commentsParentView]}>
            <View style={[this.styles.modalView, this.styles.commentsView]}>
              <Pressable
                style={{ flex: 1 }}
                testID="repliesModalClick"
                onPress={() => this.hideKeyboard()}
              >
                <View style={this.styles.commentsHeader}>
                  <TouchableOpacity
                    testID="replyModalBackBtn"
                    onPress={this.handleReplyBackNav}
                  >
                    <Image
                      source={leftArrow}
                      style={{
                        width: 12,
                        left: 0,
                        resizeMode: "contain",
                        tintColor: this.getHomeTheme().foreground,
                      }}
                    />
                  </TouchableOpacity>
                  <Text style={this.styles.commentsHeadingText}>Replies</Text>
                  <TouchableOpacity
                    testID="closeReplyPopupButton"
                    onPress={this.closeReplyPopup}
                  >
                    <Icon name="x" size={25} color={this.getHomeTheme().foreground} />
                  </TouchableOpacity>
                </View>
                <View style={this.styles.horizontalRuler} />
                {this.renderReplies()}
              </Pressable>
              <View style={this.styles.emojiSelectionBar}>
                {this.defaultEmojisForSelectionBar.map(
                  (emoji: string, i: number) => (
                    <TouchableOpacity
                      testID="emojiReply"
                      key={`reply-emoji-${i}`}
                      onPress={() => this.handleEmojiSelected(emoji)}
                    >
                      <Text style={this.styles.emojiSelectionBarIcon}>{emoji}</Text>
                    </TouchableOpacity>
                  )
                )}
              </View>
              <View style={this.styles.commentInputArea}>
                <View style={this.styles.userAvatarContainer}>
                  <FastImage
                    source={
                      this.state.userProfilePic
                        ? {
                            uri: this.state.userProfilePic,
                            priority: FastImage.priority.high,
                          }
                        : defaultProfile
                    }
                    style={this.styles.userAvatar}
                    resizeMode={FastImage.resizeMode.cover}
                  />
                </View>
                <TextInput
                  testID="replyTextInput"
                  value={this.state.commentText}
                  ref={(input) => {
                    this.commentTextInput = input;
                  }}
                  onChangeText={(commentText) =>
                    this.handleCommentTextChange(commentText)
                  }
                  style={this.styles.commentTextInput}
                  placeholder={"Add a reply..."}
                  placeholderTextColor={this.getHomeTheme().muted}
                  multiline={true}
                />
                <TouchableOpacity
                  testID="emojiReplyBtn"
                  style={this.styles.emojiButton}
                  onPress={this.handleSubmitEditing}
                  activeOpacity={0.7}
                >
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <MaterialIcons name="send" color={this.getHomeTheme().muted} size={28} />
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    );
  };

  renderReplies = () => {
    if (!this.state.commentWithReply?.attributes) {
      return null;
    }
    return (
      <>
        <View style={[this.styles.rowFront]}>
          <TouchableOpacity
            testID="replies"
            style={this.styles.userAvatarContainer}
            onPress={() =>
              this.showProfile(
                this.state.commentWithReply.attributes.account.id,
                this.state.commentWithReply.attributes.account.account_type
              )
            }
          >
            <FastImage
              source={
                this.state.commentWithReply.attributes?.profile_image_url
                  ? {
                      uri: this.state.commentWithReply.attributes
                        ?.profile_image_url,
                      priority: FastImage.priority.high,
                    }
                  : defaultProfile
              }
              style={this.styles.userAvatar}
              resizeMode={FastImage.resizeMode.cover}
            />
          </TouchableOpacity>
          <View style={this.styles.commentContent}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={this.styles.commenterName}>
                {this.state.commentWithReply.attributes?.account.first_name}
              </Text>
              <Text
                style={[
                  this.styles.commenterName,
                  { fontWeight: "400", marginLeft: 5 },
                ]}
              >
                {this.timeAgo(
                  this.state.commentWithReply.attributes?.created_at
                )}
              </Text>
            </View>
            <Text style={this.styles.replyText}>
              {this.state.commentWithReply.attributes?.comment}
            </Text>
          </View>
        </View>
        <SwipeListView
          bounces={false}
          alwaysBounceVertical={false}
          alwaysBounceHorizontal={false}
          data={
            Array.isArray(this.state.commentWithReply.attributes?.replies)
              ? this.state.commentWithReply.attributes.replies
              : []
          }
          keyExtractor={(row: any, rowIndex: number) =>
            row?.id != null && row.id !== ""
              ? String(row.id)
              : `reply-${rowIndex}`
          }
          showsVerticalScrollIndicator={false}
          renderItem={this.renderRepliesItem}
          renderHiddenItem={this.renderRepliesHiddenItem}
          rightOpenValue={-120}
          disableRightSwipe
          listKey="detail-replies-thread"
        />
        {this.state.commentsLoading && (
          <View
            style={{
              height: "100%",
              width: "100%",
              position: "absolute",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ActivityIndicator size="large" color={this.getHomeTheme().primary} />
          </View>
        )}
      </>
    );
  };

  renderRepliesItem = ({ item }: { item: any }) => {
    return (
      <View
        style={[
          this.styles.rowFront,
          {
            width: "95%",
            alignSelf: "flex-end",
          },
        ]}
      >
        <TouchableOpacity
          style={this.styles.userAvatarContainer}
          onPress={() => this.showProfile(item.account_id, item.account_type)}
        >
          <FastImage
            source={
              item.profile_image
                ? {
                    uri: item.profile_image,
                    priority: FastImage.priority.high,
                  }
                : defaultProfile
            }
            style={this.styles.userAvatar}
            resizeMode={FastImage.resizeMode.cover}
          />
        </TouchableOpacity>
        <View style={this.styles.commentContent}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={this.styles.commenterName}>{item.account_name}</Text>
            <Text
              style={[
                this.styles.commenterName,
                { fontWeight: "400", marginLeft: 5 },
              ]}
            >
              {item.created_at ? this.timeAgo(item.created_at) : ""}
            </Text>
          </View>
          <Text style={this.styles.replyText}>{item.reply}</Text>
        </View>
      </View>
    );
  };

  renderDetailLoadError = () => {
    return (
      <View style={{ flex: 1, backgroundColor: this.getHomeTheme().background }}>
        {this.renderHeader()}
        {this.renderHeroHeader()}
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: 24,
          }}
        >
          <Text style={this.styles.detailErrorTitle}>{"Unable to load show"}</Text>
          <Text style={this.styles.detailErrorBody}>
            {this.state.detailsLoadError ||
              "Something went wrong. Please try again."}
          </Text>
          {this.state.selectedEventId ? (
            <TouchableOpacity
              testID="retryEventDetailBtn"
              onPress={this.retryEventDetailLoad}
              style={this.styles.detailRetryBtn}
            >
              <Text style={this.styles.detailRetryText}>{"Try Again"}</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity testID="errorGoBackBtn" onPress={this.goBack}>
            <Text style={this.styles.detailGoBackText}>{"Go Back"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Customizable Area End

  render() {
    // Customizable Area Start
    const statusBarColor = this.state.loginPopup ? "rgba(8, 8, 15, 0.72)" : this.getHomeTheme().background;
    const isAwaitingDetailData =
      Boolean(this.state.selectedEventId) &&
      !this.hasValidEventDetail() &&
      !this.state.detailsLoadError;
    const showLoader = this.state.detailsLoading || isAwaitingDetailData;
    const showError = !showLoader && Boolean(this.state.detailsLoadError);

    return (
      <SafeAreaView style={this.styles.detailScreen} edges={["bottom"]}>
        <StatusBar
          animated={true}
          hidden={false}
          barStyle={this.state.isDarkMode ? "light-content" : "dark-content"}
          backgroundColor={statusBarColor}
        />

        {showLoader ? (
          <View style={this.styles.detailLoadingContainer} testID="eventDetailLoader">
            <ActivityIndicator size={"large"} color={this.getHomeTheme().primary} />
          </View>
        ) : showError ? (
          this.renderDetailLoadError()
        ) : (
          <>
            <FlatList
              testID="mainFlatList"
              data={this.screenData}
              contentContainerStyle={this.styles.detailListContent}
              renderItem={this.renderItem}
              keyExtractor={(item) => item.type}
              showsVerticalScrollIndicator={false}
              ListHeaderComponent={this.renderHeader}
            />
            {this.renderLoginModal()}
            {this.renderRemoveEventFromCalendar()}
            {this.renderReportModal()}
            {this.renderRulesMoreModal()}
            {this.renderCommentsModal()}
            {this.renderRepliesModal()}
            {this.renderHeroImageModal()}
          </>
        )}
      </SafeAreaView>
    );
  };

  renderReportModal = () => {
    return (
      <Modal
        transparent
        animationType="slide"
        visible={this.state.showReportModal}
        onRequestClose={this.closeReportModal}
      >
        <KeyboardAvoidingView
          behavior={this.isPlatformiOS() ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <TouchableWithoutFeedback onPress={this.closeReportModal}>
            <View style={[this.styles.centeredView, { backgroundColor: "rgba(8, 8, 15, 0.72)" }]}>
              <TouchableWithoutFeedback>
                <View style={[this.styles.modalView, this.styles.reportModalContent]}>
                  <View style={this.styles.reportHeader}>
                    <Text style={this.styles.reportTitle}>{"Report Show"}</Text>
                    <TouchableOpacity
                      testID="closeReportModal"
                      onPress={this.closeReportModal}
                    >
                      <Svg width={20} height={20} viewBox="0 0 14 14" fill={this.getHomeTheme().foreground}>
                        <Path
                          d="M13.3.71a.996.996 0 00-1.41 0L7 5.59 2.11.7A.996.996 0 10.7 2.11L5.59 7 .7 11.89a.996.996 0 101.41 1.41L7 8.41l4.89 4.89a.996.996 0 101.41-1.41L8.41 7l4.89-4.89c.38-.38.38-1.02 0-1.4z"
                          fill={this.getHomeTheme().foreground}
                        />
                      </Svg>
                    </TouchableOpacity>
                  </View>
                  <ScrollView
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 8 }}
                  >
                    <Text style={this.styles.reportSubtitle}>
                      {"Select a reason for reporting this show:"}
                    </Text>
                    <View style={this.styles.reportReasonsContainer}>
                      {this.reportReasons.map((reason) => {
                        const isSelected = this.state.reportReason === reason;
                        return (
                          <TouchableOpacity
                            key={reason}
                            style={[
                              this.styles.reportReasonButton,
                              isSelected && this.styles.reportReasonButtonSelected,
                            ]}
                            onPress={() => this.selectReportReason(reason)}
                          >
                            <View
                              style={[
                                this.styles.reportRadioOuter,
                                isSelected && this.styles.reportRadioOuterSelected,
                              ]}
                            >
                              {isSelected && <View style={this.styles.reportRadioInner} />}
                            </View>
                            <Text
                              style={[
                                this.styles.reportReasonText,
                                isSelected && this.styles.reportReasonTextSelected,
                              ]}
                            >
                              {reason}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                    {this.state.reportError ? (
                      <Text style={this.styles.reportErrorText}>
                        {this.state.reportError}
                      </Text>
                    ) : null}
                    <Text style={this.styles.reportSubtitle}>
                      {"Additional details (optional)"}
                    </Text>
                    <TextInput
                      testID="reportCommentInput"
                      style={this.styles.reportCommentInput}
                      placeholder={"Add any additional information..."}
                      placeholderTextColor={this.getHomeTheme().muted}
                      multiline
                      numberOfLines={4}
                      value={this.state.reportComment}
                      onChangeText={this.handleReportCommentChange}
                    />
                    <View style={this.styles.reportActions}>
                      <TouchableOpacity
                        testID="cancelReport"
                        style={[this.styles.reportButton, this.styles.reportCancelButton]}
                        onPress={this.closeReportModal}
                      >
                        <Text style={this.styles.reportCancelText}>{"Cancel"}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        testID="submitReport"
                        style={[this.styles.reportButton, this.styles.reportSubmitButton]}
                        onPress={this.submitReport}
                      >
                        <Text style={this.styles.reportSubmitText}>{"Submit Report"}</Text>
                      </TouchableOpacity>
                    </View>
                  </ScrollView>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    );
  };

  // Customizable Area End
}
