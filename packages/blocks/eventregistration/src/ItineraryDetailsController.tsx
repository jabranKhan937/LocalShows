// Customizable Area Start
import {IBlock} from '../../../framework/src/IBlock';
import {Message} from '../../../framework/src/Message';
import {BlockComponent} from '../../../framework/src/BlockComponent';
import MessageEnum, {
  getName,
} from '../../../framework/src/Messages/MessageEnum';
import {runEngine} from '../../../framework/src/RunEngine';
import {CommonActions} from '@react-navigation/native';
import {getStorageData, setStorageData} from '../../../framework/src/Utilities';
import moment from 'moment';
import {DeviceEventEmitter, Linking} from 'react-native';
import {
  lightTheme,
  PROFILE_THEME_CHANGED_EVENT,
  PROFILE_THEME_STORAGE_KEY,
  redesignTheme,
} from '../../utilities/src/Colors';
import {flattenCatalog, getLineupNames, getShowGenres, getShowImage} from '../../search/src/showCatalog';
import {
  ALL_CATEGORIES,
  buildTripPayload,
  extractTastes,
  filterTripShows,
  formatTripDate,
  getShowCategories,
  hasTastes,
  matchesTastes,
  mergeTripShows,
  showInCategory,
  Tastes,
} from './travelShows';
interface Types {
  id: string;
  type: string;
  attributes: {
    id: number;
    name: string;
    created_at: string;
    updated_at: string;
  };
}
export interface EventData {
  id: string;
  type: string;
  date: string;
  avatar: string;
  name: string;
  location: string;
  image: string;
  title: string;
  description: string;
  post: Post;
  added_in_calendar: boolean;
  /** The show as the API sent it, used to filter by category and taste. */
  show?: any;
  categories?: string[];
  genre?: string;
  city?: string;
  state?: string;
  account_id?: number | string | null;
}
type Comments = {
  title: string;
  description: string;
};
type Post = {
  likes: number;
  comments?: Comments[];
  likeByMe: boolean;
};
type SearchParams = {
  selectedCity: string;
  selectedState: string;
  startDate: string;
  endDate: string;
  selectedCountryCode: string;
  selectedType?: Types;
  matchPreference?: boolean;
  /** Set when the trip was opened from My Saved Trips. */
  itineraryId?: string | number;
};

export interface ResponseEventData {
  id: string;
  type: string;
  attributes: Attributes;
}

export interface Attributes {
  id: number;
  event_title: string;
  date_of_the_show: Date;
  time: string;
  description: string;
  rules_and_regulations: null;
  city: string;
  state: string;
  country: string;
  zip_code: number;
  address: string;
  location: string;
  account_id: number;
  sold_out: boolean;
  postpone_show: boolean;
  type: string;
  likes_count: number;
  comment_count: number;
  band_name: string;
  band_profile_image: string;
  profile_image: string;
  like_by_me: boolean;
  added_in_calendar: boolean;
}
interface Category {
  id: string;
  type: string;
  attributes: {
    id: number;
    name: string;
    created_at: string;
    updated_at: string;
  };
}
type Reply = {
  reply: string;
  likes_count: number;
  account_id: number;
  account_name: string;
  profile_image: string;
};
export interface CommentProps {
  id: string;
  type: string;
  attributes: {
    account_id: number;
    commentable_id: number;
    commentable_type: string;
    comment: string;
    replies: Reply[];
    created_at?: string;
    account: {
      id: number;
      account_type: string;
      profile_image_url: string;
      first_name: string;
    };
  };
}
interface UserInfo {
  id: string;
  token: string;
  avatar?: string;
}

// Customizable Area End

export const configJSON = require('./config');

export interface Props {
  navigation: any;
  id: string;
  // Customizable Area Start
  // Customizable Area End
}

interface S {
  // Customizable Area Start
  showAcceptBtn: boolean;
  isLoading: boolean;
  showComments: boolean;
  commentedText: string;
  eventsData: EventData[];
  selectedParams: SearchParams;
  categories: Category[];
  selectedEvent: EventData;
  addedEvents: string;
  isReplying: boolean;
  userInfo: UserInfo;
  isCommentsLoading: boolean;
  isEditing: boolean;
  showReplies: boolean;
  commentId: string;
  replyId: string;
  commentWithReply: any;
  commentsList: CommentProps[];
  isDarkMode: boolean;
  loadFailed: boolean;
  categoryFilter: string;
  matchTastes: boolean;
  /** null until loaded. */
  tastes: Tastes | null;
  tastesFailed: boolean;
  isSaving: boolean;
  isSaved: boolean;
  // Customizable Area End
}

interface SS {
  id: any;
  // Customizable Area Start
  // Customizable Area End
}

export default class ItineraryDetailsController extends BlockComponent<
  Props,
  S,
  SS
> {
  // Customizable Area Start
  getShowsApiCallId: string = '';
  getCatalogApiCallId: string = '';
  getTastesApiCallId: string = '';
  saveTripApiCallId: string = '';
  /** Shows from each source: null while loading, false if it failed. */
  catalogShows: any[] | null | false = null;
  searchedShows: any[] | null | false = null;
  calendarEventId: string = '';
  getCategoriesApiCallId: string = '';
  postToogleLikeEventApiCallId: string = '';
  defaultEmojisForSelectionBar: string[] = [
    '️💖',
    '🙌',
    '🔥',
    '👏',
    '😢',
    '😍',
    '😲',
    '😂',
  ];
  commentTextInput: any;
  createEditLikeCommentAPICallID: string = '';
  getCommentsAPICallID: string = '';
  calanderAddApiCallID: string = '';
  // Customizable Area End

  constructor(props: Props) {
    super(props);
    this.receive = this.receive.bind(this);

    // Customizable Area Start

    this.subScribedMessages = [
      // Customizable Area Start
      getName(MessageEnum.RestAPIResponceMessage),
      // Customizable Area End
    ];

    this.state = {
      // Customizable Area Start
      showAcceptBtn: false,
      eventsData: [],
      addedEvents: '',
      showComments: false,
      commentedText: '',
      userInfo: {} as UserInfo,
      isReplying: false,
      selectedEvent: {} as EventData,
      isLoading: true,
      categories: [],
      isEditing: false,
      commentsList: [],
      selectedParams: {
        endDate: '',
        selectedCity: '',
        selectedState: '',
        startDate: '',
        selectedCountryCode: '',
        selectedType: {} as Types,
      },
      isCommentsLoading: false,
      showReplies: false,
      commentId: '',
      replyId: '',
      commentWithReply: undefined,
      isDarkMode: true,
      loadFailed: false,
      categoryFilter: ALL_CATEGORIES,
      matchTastes: false,
      tastes: null,
      tastesFailed: false,
      isSaving: false,
      isSaved: false,

      // Customizable Area End
    };
    runEngine.attachBuildingBlock(this as IBlock, this.subScribedMessages);

    // Customizable Area Start
    // Customizable Area End
  }

  async receive(from: string, message: Message) {
    runEngine.debugLog('Message Recived', message);
    // Customizable Area Start
    this.handleRestAPIResponseMessage(message);
    const apiRequestCallId = message.getData(
      getName(MessageEnum.RestAPIResponceDataMessage),
    );
    if (apiRequestCallId === this.calanderAddApiCallID) {
      this.handleAddCalanderResponse(message);
    }
    // Customizable Area End
  }

  // Customizable Area Start
  async componentDidMount(): Promise<void> {
    this.loadTravelResultsTheme();
    this.handleGetCategories();
    // Before the user info: the trip is what the user is waiting for.
    this.loadTripFromParams();
    await this.handleGetUserInformation();
    this.loadTastes();
  }

  profileThemeListener: any = null;

  async componentWillUnmount(): Promise<void> {
    if (this.profileThemeListener) {
      this.profileThemeListener.remove();
      this.profileThemeListener = null;
    }
    await super.componentWillUnmount();
  }

  loadTravelResultsTheme = async () => {
    const savedTheme = await getStorageData(PROFILE_THEME_STORAGE_KEY);
    this.setState({ isDarkMode: savedTheme !== 'false' });
    if (!this.profileThemeListener) {
      this.profileThemeListener = DeviceEventEmitter.addListener(
        PROFILE_THEME_CHANGED_EVENT,
        (isDarkMode: boolean) => {
          this.setState({ isDarkMode });
        },
      );
    }
  };

  getTravelResultsTheme = () => {
    return this.state.isDarkMode ? redesignTheme : lightTheme;
  };
  handleGetUserInformation = async () => {
    const id = await getStorageData('user_id');
    const token = await getStorageData('authToken');
    const avatar = await getStorageData('user_profile_pic');

    this.setState({
      userInfo: {
        id,
        token,
        avatar,
      },
    });
  };
  /**
   * The trip comes in the route params. The payload message is not used: it is
   * also raised for other screens (Share, show details) and would replace it.
   */
  loadTripFromParams = () => {
    const params =
      (this.props as any).route?.params ||
      this.props.navigation?.state?.params ||
      {};
    const selectedParams: SearchParams = {
      selectedCity: params.selectedCity || '',
      selectedState: params.selectedState || '',
      startDate: params.startDate || '',
      endDate: params.endDate || '',
      selectedCountryCode: params.selectedCountryCode || 'US',
      selectedType: params.selectedType,
      matchPreference: Boolean(params.matchPreference),
      itineraryId: params.itineraryId,
    };
    this.setState(
      {
        selectedParams,
        categoryFilter:
          params.selectedType?.attributes?.name || ALL_CATEGORIES,
        matchTastes: Boolean(params.matchPreference),
        isSaved: Boolean(params.itineraryId),
      },
      this.loadTripShows,
    );
  };

  /** Loads the show catalog and the travel search; either one is enough. */
  loadTripShows = () => {
    this.catalogShows = null;
    this.searchedShows = null;
    this.setState({isLoading: true, loadFailed: false});
    this.getCatalogApiCallId = this.sendGetRequest(configJSON.getAllShowsEndPoint);
    this.handleGetTravelsList();
  };

  sendGetRequest = (endpoint: string, token?: string) => {
    const request = new Message(getName(MessageEnum.RestAPIRequestMessage));
    request.addData(
      getName(MessageEnum.RestAPIResponceEndPointMessage),
      endpoint,
    );
    request.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({
        'Content-Type': configJSON.validationApiContentType,
        ...(token ? {token} : {}),
      }),
    );
    request.addData(
      getName(MessageEnum.RestAPIRequestMethodMessage),
      configJSON.validationApiMethodType,
    );
    runEngine.sendMessage(request.id, request);
    return request.messageId;
  };

  loadTastes = async () => {
    // From storage: userInfo may not be in the state yet.
    const id = await getStorageData('user_id');
    const token = await getStorageData('authToken');
    if (!id || !token) {
      this.setState({tastesFailed: true});
      return;
    }
    this.getTastesApiCallId = this.sendGetRequest(
      `${configJSON.getUserProfileEndPoint}?id=${id}`,
      token,
    );
  };

  handleTripShowsResponse = (source: 'catalog' | 'search', response: any) => {
    const shows =
      response && !response.errors ? flattenCatalog(response) : false;
    if (source === 'catalog') {
      this.catalogShows = shows;
    } else if (shows || !this.searchedShows) {
      this.searchedShows = shows;
    }
    if (source === 'search' && !shows && Array.isArray(this.catalogShows)) {
      // Nothing new: keep the list on screen, with its likes, as it is.
      return;
    }
    const catalog = this.catalogShows;
    const searched = this.searchedShows;
    if (!Array.isArray(catalog) && !Array.isArray(searched)) {
      if (catalog === false && searched === false) {
        this.setState({isLoading: false, loadFailed: true});
      }
      return;
    }
    // The travel search alone may miss shows, so wait for the catalog.
    if (catalog === null) {
      return;
    }
    this.showTripShows();
  };

  showTripShows = () => {
    const {selectedCity, selectedState, startDate, endDate} =
      this.state.selectedParams;
    const shows = filterTripShows(
      mergeTripShows(this.catalogShows || [], this.searchedShows || []),
      {city: selectedCity, state: selectedState, startDate, endDate},
    );
    this.setState({
      eventsData: shows.map(this.toEventData),
      isLoading: false,
      loadFailed: false,
    });
  };

  toEventData = (show: any): EventData => {
    const lineup = getLineupNames(show);
    const title = show.event_title || 'Show';
    return {
      id: String(show.id),
      type: 'show',
      // The API sends the calendar day as UTC midnight.
      date: moment.utc(show.date_of_the_show).format('dddd [,] DD MMM[,] YYYY'),
      avatar: String(show.band_profile_image || '').trim(),
      name:
        lineup.length > 0
          ? lineup.slice(0, 3).join(', ') +
            (lineup.length > 3 ? ` +${lineup.length - 3}` : '')
          : title,
      location: show.location || '',
      image: getShowImage(show),
      title,
      description: show.description || '',
      added_in_calendar: Boolean(show.added_in_calendar),
      post: {
        likes: show.likes_count || 0,
        likeByMe: Boolean(show.like_by_me),
      },
      show,
      categories: getShowCategories(show),
      genre: getShowGenres(show).join(', '),
      city: show.city || '',
      state: show.state || '',
      account_id: show.account_id,
    };
  };

  /** Trip shows after the "My tastes" switch, in every category. */
  getTasteFilteredEvents = () => {
    const {eventsData, matchTastes, tastes} = this.state;
    if (!matchTastes || !tastes || !hasTastes(tastes)) {
      return eventsData;
    }
    return eventsData.filter(event => matchesTastes(event.show, tastes));
  };

  getVisibleEvents = () =>
    this.getTasteFilteredEvents().filter(event =>
      showInCategory(event.show, this.state.categoryFilter),
    );

  /** All, Music, Art…, each with its number of shows in this trip. */
  getCategoryOptions = () => {
    const events = this.getTasteFilteredEvents();
    const names = (this.state.categories || []).map(
      category => category.attributes.name,
    );
    const {categoryFilter} = this.state;
    if (categoryFilter !== ALL_CATEGORIES && !names.includes(categoryFilter)) {
      names.push(categoryFilter);
    }
    return [ALL_CATEGORIES, ...names].map(name => ({
      name,
      count: events.filter(event => showInCategory(event.show, name)).length,
    }));
  };

  /** Why "My tastes" is on but has no effect, or ''. */
  getTastesNotice = () => {
    const {matchTastes, tastes, tastesFailed} = this.state;
    if (!matchTastes) {
      return '';
    }
    if (tastesFailed) {
      return "We couldn't load your saved tastes, so all shows are listed.";
    }
    if (tastes && !hasTastes(tastes)) {
      return 'You have no saved tastes yet, so all shows are listed. Add them from your profile.';
    }
    return '';
  };

  handleSearchWholeState = () => {
    this.setState(
      prev => ({
        selectedParams: {...prev.selectedParams, selectedCity: ''},
        isSaved: false,
      }),
      this.showTripShows,
    );
  };

  handleSaveTrip = async () => {
    const {selectedParams, categoryFilter, categories, matchTastes} =
      this.state;
    if (this.state.isSaving || this.state.isSaved) {
      return;
    }
    const {selectedCity, selectedState, startDate, endDate} = selectedParams;
    if (!formatTripDate(startDate) || !formatTripDate(endDate) || !selectedCity) {
      this.showAlert(
        'Almost there',
        'To save a trip, tap "edit search" and choose a city, a depart date and a return date.',
      );
      return;
    }
    const token = await getStorageData('authToken');
    if (!token) {
      this.showAlert('Log in needed', 'Please log in to save trips.');
      return;
    }
    const body = buildTripPayload({
      city: selectedCity,
      state: selectedState,
      startDate,
      endDate,
      countryCode: selectedParams.selectedCountryCode,
      categoryId: categories.find(
        category => category.attributes.name === categoryFilter,
      )?.id,
      matchPreference: matchTastes,
    });
    const request = new Message(getName(MessageEnum.RestAPIRequestMessage));
    this.saveTripApiCallId = request.messageId;
    request.addData(
      getName(MessageEnum.RestAPIResponceEndPointMessage),
      configJSON.postNewItinerary,
    );
    request.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({
        'Content-Type': configJSON.validationApiContentType,
        token,
      }),
    );
    request.addData(
      getName(MessageEnum.RestAPIRequestMethodMessage),
      configJSON.postApiMethodType,
    );
    request.addData(
      getName(MessageEnum.RestAPIRequestBodyMessage),
      JSON.stringify(body),
    );
    this.setState({isSaving: true});
    runEngine.sendMessage(request.id, request);
  };

  handleSaveTripResponse = (response: any) => {
    if (response && !response.errors) {
      this.setState({isSaving: false, isSaved: true});
      this.showAlert(
        'Trip saved',
        'You can find it on the Travel page under My Saved Trips.',
      );
      return;
    }
    this.setState({isSaving: false});
    if (response?.errors) {
      this.parseApiErrorResponse(response);
    } else {
      this.showAlert('Trip not saved', 'Please check your connection and try again.');
    }
  };

  handleRestAPIResponseMessage = (message: Message) => {
    const errorResponse = message.getData(
      getName(MessageEnum.RestAPIResponceErrorMessage),
    );
    const successResponse = message.getData(
      getName(MessageEnum.RestAPIResponceSuccessMessage),
    );

    const apiRequestCallId = message.getData(
      getName(MessageEnum.RestAPIResponceDataMessage),
    );
    if (!apiRequestCallId) {
      return;
    }
    // These also need to know about failures, to stop their loading state.
    switch (apiRequestCallId) {
      case this.getCatalogApiCallId:
        return this.handleTripShowsResponse('catalog', successResponse);
      case this.getShowsApiCallId:
        return this.handleTripShowsResponse('search', successResponse);
      case this.saveTripApiCallId:
        return this.handleSaveTripResponse(successResponse);
      case this.getTastesApiCallId:
        if (successResponse && !successResponse.errors) {
          this.setState({tastes: extractTastes(successResponse)});
        } else {
          this.setState({tastesFailed: true});
        }
        return;
    }
    if (successResponse) {
      this.handleSuccessfulAPIResponse(apiRequestCallId, successResponse);
    } else {
      this.handleErrorResponse(errorResponse);
    }
  };
  handleSuccessfulAPIResponse = (
    apiRequestCallID: string,
    responseJson: any,
  ) => {
    if (apiRequestCallID === this.getCategoriesApiCallId) {
      this.handleGetCategoriesResponse(responseJson);
    } else if (apiRequestCallID === this.postToogleLikeEventApiCallId) {
      this.handlePostToogleLikeResponse(responseJson);
    } else if (apiRequestCallID === this.createEditLikeCommentAPICallID) {
      this.handleCreateCommentAPIResponse();
    } else if (apiRequestCallID === this.getCommentsAPICallID) {
      this.handleGetCommentsApiResponse(responseJson);
    }
  };
  handleErrorResponse = (errorResponse: any) => {
    this.parseApiErrorResponse(errorResponse);
  };
  handleGetCategoriesResponse = (responseJson: any) => {
    if (Array.isArray(responseJson?.data)) {
      this.setState({categories: responseJson.data});
    }
  };
  handleGetCommentsApiResponse = (responseJson: any) => {
    this.setState({isCommentsLoading: false});

    if (responseJson.data.length) {
      responseJson.data.forEach((responseItem: any) => {
        responseItem.key = responseItem.id;
        if (
          responseItem.attributes.replies &&
          responseItem.attributes.replies.length > 0
        ) {
          responseItem.attributes.replies.forEach((reply: any) => {
            reply.key = reply.id;
          });
        }
        if (this.state.selectedEvent.id === responseItem.id) {
          this.setState({commentWithReply: responseItem});
        }
      });
      this.setState({commentsList: responseJson.data});
    }
  };
  handleCreateCommentAPIResponse = () => {
    this.setState({isEditing: false, commentedText: ''}, () => {
      this.handleGetCommentsAPI();
      this.handleGetTravelsList();
    });
  };
  handlePostToogleLikeResponse = (responseJson: any) => {
    const {selectedEvent, eventsData} = this.state;
    let currentEventList: EventData[];
    if (responseJson.message) {
      currentEventList = eventsData.map(event => {
        if (event.id === selectedEvent.id) {
          return {
            ...event,
            post: {
              likeByMe: !event.post.likeByMe,
              likes: event.post.likes - 1,
            },
          };
        }

        return event;
      });
    } else {
      currentEventList = eventsData.map(event => {
        if (event.id === selectedEvent.id) {
          return {
            ...event,
            post: {
              likeByMe: !event.post.likeByMe,
              likes: event.post.likes + 1,
            },
          };
        }

        return event;
      });
    }
    this.setState({
      eventsData: currentEventList,
    });
  };
  /** Back to the planner, which still has the search the user filled in. */
  handleBackNavigationPress = () => {
    this.props.navigation.goBack();
  };
  handleNotificationNavigationPressed = () => {
    const nestedNotificationRoute = {
      name: 'Home',
      params: {
        screen: 'HomeTab',
        params: {
          screen: 'Travel',
          params: {
            screen: 'Notifications',
          },
        },
      },
    };

    if (typeof this.props.navigation?.dispatch === 'function') {
      this.props.navigation.dispatch(
        CommonActions.navigate(nestedNotificationRoute),
      );
    } else if (typeof this.props.navigation?.navigate === 'function') {
      this.props.navigation.navigate('Home', {
        screen: 'HomeTab',
        params: {
          screen: 'Travel',
          params: {
            screen: 'Notifications',
          },
        },
      });
    }
  };
  showProfile = async (accountId: string, accountType: string) => {
    if (this.state.userInfo.token) {
      this.setState({showComments: false, showReplies: false});

      await setStorageData('profileIdToLoad', `${accountId}`);
      await setStorageData('IsFromComment', JSON.stringify(true));

      const screen =
        accountType === 'Band' || accountType === 'Artist'
          ? 'UserProfileBasicBlockArtist2'
          : 'UserProfileBasicBlock2';
      if (this.state.userInfo.id === accountId.toString()) {
        this.props.navigation.navigate('Profile', {
          isOtherUser: false,
        });
      } else {
        this.props.navigation.push(screen, {
          isOtherUser: true,
        });
      }
    }
  };
  handleGetCommentsAPI = () => {
    const eventId = this.state.selectedEvent.id;
    const type = 'Show';
    this.setState({isCommentsLoading: true});
    const message = new Message(getName(MessageEnum.RestAPIRequestMessage));

    this.getCommentsAPICallID = message.messageId;

    message.addData(
      getName(MessageEnum.RestAPIResponceEndPointMessage),
      `${configJSON.getCommentsEndpoint}?commentable_id=${eventId}&commentable_type=${type}`,
    );

    message.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({
        'Content-Type': configJSON.validationApiContentType,
        token: this.state.userInfo.token,
      }),
    );

    message.addData(
      getName(MessageEnum.RestAPIRequestMethodMessage),
      configJSON.validationApiMethodType,
    );

    runEngine.sendMessage(message.id, message);
  };
  handleGetCategories = async () => {
    const getCategoriesListMsg = new Message(
      getName(MessageEnum.RestAPIRequestMessage),
    );

    this.getCategoriesApiCallId = getCategoriesListMsg.messageId;

    getCategoriesListMsg.addData(
      getName(MessageEnum.RestAPIResponceEndPointMessage),
      configJSON.allCategoriesEndPoint,
    );

    getCategoriesListMsg.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({
        'Content-Type': configJSON.validationApiContentType,
      }),
    );

    getCategoriesListMsg.addData(
      getName(MessageEnum.RestAPIRequestMethodMessage),
      configJSON.validationApiMethodType,
    );

    runEngine.sendMessage(getCategoriesListMsg.id, getCategoriesListMsg);
  };
  handleToogleLikeEvent = async (selectedEvent: EventData) => {
    const {id: eventId} = selectedEvent;
    this.setState({
      selectedEvent,
    });

    const likeShowData = {
      like: {
        show_id: eventId,
        likeable: 'show',
      },
    };

    const postToogleLikeEventMsg = new Message(
      getName(MessageEnum.RestAPIRequestMessage),
    );

    const body = JSON.stringify(likeShowData);
    this.postToogleLikeEventApiCallId = postToogleLikeEventMsg.messageId;

    postToogleLikeEventMsg.addData(
      getName(MessageEnum.RestAPIResponceEndPointMessage),
      configJSON.likeToogleEventEndPoint,
    );

    postToogleLikeEventMsg.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({
        'Content-Type': configJSON.validationApiContentType,
        token: this.state.userInfo.token,
      }),
    );

    postToogleLikeEventMsg.addData(
      getName(MessageEnum.RestAPIRequestBodyMessage),
      body,
    );

    postToogleLikeEventMsg.addData(
      getName(MessageEnum.RestAPIRequestMethodMessage),
      configJSON.postApiMethodType,
    );

    runEngine.sendMessage(postToogleLikeEventMsg.id, postToogleLikeEventMsg);
  };

  /**
   * The signed-in travel search. It is asked for every category, because the
   * category is filtered here together with the catalog.
   */
  handleGetTravelsList = async () => {
    const {selectedCity, selectedState, startDate, endDate, selectedCountryCode} =
      this.state.selectedParams;
    const token = await getStorageData('authToken');
    if (!token) {
      this.handleTripShowsResponse('search', null);
      return;
    }
    const query = [
      ['start_date', formatTripDate(startDate)],
      ['end_date', formatTripDate(endDate)],
      ['country', selectedCountryCode],
      ['state', selectedState],
      ['city', selectedCity],
      ['category_id', ''],
    ]
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join('&');
    this.getShowsApiCallId = this.sendGetRequest(
      configJSON.getShowsEndPoint + query,
      token,
    );
  };
  handleEditSearchBtn = () => {
    this.props.navigation.goBack();
  };
  replyToComment = () => {
    this.setState({isCommentsLoading: true, isReplying: false});

    const replyToCommentRequestMsg = new Message(
      getName(MessageEnum.RestAPIRequestMessage),
    );

    this.createEditLikeCommentAPICallID = replyToCommentRequestMsg.messageId;

    let endpoint;
    if (this.state.isEditing) {
      endpoint = `${configJSON.createCommentEndpoint}/${this.state.replyId}`;
    } else {
      endpoint = configJSON.createCommentEndpoint;
    }

    const methodType = this.state.isEditing
      ? `${configJSON.putApiMethodType}`
      : configJSON.postApiMethodType;

    const dataToSend = {
      comment: {
        commentable_id: this.state.commentId,
        commentable_type: 'BxBlockComments::Comment',
        comment: this.state.commentedText.trim(),
      },
    };

    replyToCommentRequestMsg.addData(
      getName(MessageEnum.RestAPIResponceEndPointMessage),
      endpoint,
    );

    replyToCommentRequestMsg.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({
        'Content-Type': configJSON.validationApiContentType,
        token: this.state.userInfo.token,
      }),
    );

    replyToCommentRequestMsg.addData(
      getName(MessageEnum.RestAPIRequestMethodMessage),
      methodType,
    );

    replyToCommentRequestMsg.addData(
      getName(MessageEnum.RestAPIRequestBodyMessage),
      JSON.stringify(dataToSend),
    );

    runEngine.sendMessage(
      replyToCommentRequestMsg.id,
      replyToCommentRequestMsg,
    );
  };
  handleCreateComment = () => {
    this.setState({isCommentsLoading: true});
    const message = new Message(getName(MessageEnum.RestAPIRequestMessage));
    const postType =
      this.state.selectedEvent.type === 'show' ? 'Show' : 'BxBlockPosts::Post';
    this.createEditLikeCommentAPICallID = message.messageId;

    let endpoint;
    if (this.state.isEditing) {
      if (this.state.showReplies) {
        endpoint = `${configJSON.createCommentEndpoint}/${this.state.replyId}`;
      } else {
        endpoint = `${configJSON.createCommentEndpoint}/${this.state.selectedEvent.id}`;
      }
    } else {
      endpoint = configJSON.createCommentEndpoint;
    }
    const methodType = this.state.isEditing
      ? `${configJSON.putApiMethodType}`
      : configJSON.postApiMethodType;

    const dataToSend = {
      comment: {
        commentable_id: this.state.selectedEvent.id,
        commentable_type: postType,
        comment: this.state.commentedText.trim(),
      },
    };
    message.addData(
      getName(MessageEnum.RestAPIResponceEndPointMessage),
      endpoint,
    );

    message.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({
        'Content-Type': configJSON.validationApiContentType,
        token: this.state.userInfo.token,
      }),
    );

    message.addData(
      getName(MessageEnum.RestAPIRequestMethodMessage),
      methodType,
    );

    message.addData(
      getName(MessageEnum.RestAPIRequestBodyMessage),
      JSON.stringify(dataToSend),
    );

    runEngine.sendMessage(message.id, message);
  };
  handleCommentTextChange = (commentedText: string) => {
    this.setState({commentedText});
  };
  handleReplyBackNav = () => {
    this.setState({
      showReplies: false,
      isReplying: false,
      commentId: '',
      showComments: true,
      commentedText: '',
    });
  };

  closeReplyPopup = () => {
    this.setState({showComments: true, showReplies: false, isReplying: false}); //showRepliesFor: [],
  };
  handleToogleModalShowComments = (event: EventData) => {
    this.setState(
      prevState => ({
        showComments: !prevState.showComments,
        selectedEvent: event,
      }),
      () => {
        this.handleGetCommentsAPI();
      },
    );
  };
  handleCloseCommentPopup = () => {
    this.setState({
      showComments: false,
      isReplying: false,
    });
  };
  handleReply = (commentId: string) => {
    this.setState({isReplying: true, commentId});
    this.commentTextInput?.focus();
  };
  handleReplyButton = (item: any) => {
    this.setState({
      isReplying: true,
      commentId: item.id,
      commentWithReply: item,
      showReplies: true,
      showComments: false,
      commentedText: '',
    });
  };
  handleEmojiSelected = (emoji: string) => {
    this.setState(prev => ({commentedText: prev.commentedText + emoji}));
  };
  handleSubmitEditing = () => {
    if (this.state.commentedText.trim() !== '') {
      this.hideKeyboard();
      if (this.state.isReplying || this.state.showReplies) {
        this.replyToComment();
      } else {
        this.handleCreateComment();
      }
    }
  };
  timeAgo(timestamp: string): string {
    const date = new Date(timestamp);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    const intervals = [
      {label: 'y', seconds: 31536000},
      {label: 'm', seconds: 2592000},
      {label: 'w', seconds: 604800},
      {label: 'd', seconds: 86400},
      {label: 'h', seconds: 3600},
      {label: 'm', seconds: 60},
      {label: 's', seconds: 1},
    ];

    const result = intervals.find(interval => seconds >= interval.seconds);

    if (result) {
      const count = Math.floor(seconds / result.seconds);
      return `${count}${result.label}`;
    }

    return 'just now';
  }
  likeComment = (comment_id: string) => {
    const likeCommentRequestMsg = new Message(
      getName(MessageEnum.RestAPIRequestMessage),
    );

    this.createEditLikeCommentAPICallID = likeCommentRequestMsg.messageId;

    const dataToSend = {
      like: {
        comment_id,
      },
    };

    likeCommentRequestMsg.addData(
      getName(MessageEnum.RestAPIResponceEndPointMessage),
      configJSON.likeCommentEndpoint,
    );

    likeCommentRequestMsg.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({
        'Content-Type': configJSON.validationApiContentType,
        token: this.state.userInfo.token,
      }),
    );

    likeCommentRequestMsg.addData(
      getName(MessageEnum.RestAPIRequestMethodMessage),
      configJSON.postApiMethodType,
    );

    likeCommentRequestMsg.addData(
      getName(MessageEnum.RestAPIRequestBodyMessage),
      JSON.stringify(dataToSend),
    );

    runEngine.sendMessage(likeCommentRequestMsg.id, likeCommentRequestMsg);
  };

  handleShare = async (shareId: string, eventType?: string) => {
    const message: Message = new Message(
      getName(MessageEnum.NavigationMessage),
    );
    message.addData(getName(MessageEnum.NavigationPropsMessage), this.props);

    message.addData(getName(MessageEnum.NavigationTargetMessage), 'Share');
    const info = {
      eventId: shareId,
      eventType,
    };

    const raiseMessage: Message = new Message(
      getName(MessageEnum.NavigationPayLoadMessage),
    );

    raiseMessage.addData(getName(MessageEnum.HelpCentreMessageData), info);
    message.addData(getName(MessageEnum.NavigationRaiseMessage), raiseMessage);
    this.send(message);
  };

  openGoogleMaps = (data: any) => {
    if (data) {
      console.log(data, 'data inlocation:::--');
      // const location = `${data.address} ${data.city} ${data.state} ${data.zip_code}`
      const locationUrl = `https://www.google.com/maps?q=${encodeURIComponent(
        data,
      )}`;

      Linking.canOpenURL(locationUrl)
        .then(supported => {
          if (!supported) {
            alert('Google Maps is not installed on your device.');
          } else {
            return Linking.openURL(locationUrl);
          }
        })
        .catch(error => console.error('An error occurred', error));
    }
  };

  handleEventLaunch = async (show: EventData, stateName: string) => {
    const userId = await getStorageData('user_id');
    const isOwnShow = Boolean(userId) && String(show.account_id) === String(userId);
    this.props.navigation.navigate(
      isOwnShow ? 'PostDetails' : 'AllEventDetailScreen',
      {eventId: show.id, eventState: show.state || stateName},
    );
  };
  addToCalanderApi = (eventID: string) => {
    const addEventToCalendarMsg = new Message(
      getName(MessageEnum.RestAPIRequestMessage),
    );

    this.calanderAddApiCallID = addEventToCalendarMsg.messageId;
    this.calendarEventId = eventID;

    addEventToCalendarMsg.addData(
      getName(MessageEnum.RestAPIResponceEndPointMessage),
      `${configJSON.addEventToCalendarEndPoint}${eventID}`,
    );

    addEventToCalendarMsg.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({
        'Content-Type': configJSON.validationApiContentType,
        token: this.state.userInfo.token,
      }),
    );

    addEventToCalendarMsg.addData(
      getName(MessageEnum.RestAPIRequestMethodMessage),
      configJSON.postApiMethodType,
    );

    runEngine.sendMessage(addEventToCalendarMsg.id, addEventToCalendarMsg);
  };

  handleAddCalanderResponse = (message: Message) => {
    const responseJson = message.getData(
      getName(MessageEnum.RestAPIResponceSuccessMessage),
    );

    if (responseJson != null && !responseJson.errors) {
      this.setState(prev => ({
        eventsData: prev.eventsData.map(event =>
          event.id === this.calendarEventId
            ? {...event, added_in_calendar: true}
            : event,
        ),
      }));
      this.handleGetTravelsList();
    } else if (responseJson?.errors) {
      this.parseApiErrorResponse(responseJson);
    }
  };
  // Customizable Area End
}
