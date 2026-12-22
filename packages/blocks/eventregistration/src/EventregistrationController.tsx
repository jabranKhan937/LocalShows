import { IBlock } from "../../../framework/src/IBlock";
import { Message } from "../../../framework/src/Message";
import { BlockComponent } from "../../../framework/src/BlockComponent";
import MessageEnum, {
  getName,
} from "../../../framework/src/Messages/MessageEnum";
import { runEngine } from "../../../framework/src/RunEngine";
import { CommonActions } from '@react-navigation/native';

// Customizable Area Start
import { getStorageData } from "../../../framework/src/Utilities";
import { imgPasswordInVisible, imgPasswordVisible } from "./assets";
import moment from "moment";
import { DeviceEventEmitter, ScrollView } from "react-native";
import { createRef } from "react";
import {
  lightTheme,
  PROFILE_THEME_CHANGED_EVENT,
  PROFILE_THEME_STORAGE_KEY,
  redesignTheme,
  selectableCountries,
} from "../../utilities/src/Colors";
import { flattenCatalog, normalizeName } from "../../search/src/showCatalog";
import {
  ALL_CATEGORIES,
  buildTripPayload,
  describeTastes,
  extractTastes,
  filterTripShows,
  formatTripDate,
  hasTastes,
  isTripOver,
  matchesTastes,
  showInCategory,
  Tastes,
  TripToSave,
} from "./travelShows";
export interface ItineraryProps {
    id ?: string;
    cityName: string;
    showsCount?: number;
    startDate : string;
    endDate: string;
    state?: string;
    countryCode ?: string;
    matchPreference ?: boolean;
    categoryId?: string;
}
export interface TopCityItem {
  id: string;
  name: string;
  state: string;
  countryCode: string;
  imageUri: string;
  showCount: number | null;
}

type TopCityApiItem = {
  city: string;
  state: string;
  country: string;
  show_count: number;
};

export const TOP_CITY_IMAGES: { [cityName: string]: string } = {
  'los angeles':
    'https://images.unsplash.com/photo-1444723121867-7a2415777008?auto=format&fit=crop&w=800&q=80',
  'new york':
    'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=800&q=80',
  chicago:
    'https://images.unsplash.com/photo-1494522855154-9297ac14b55f?auto=format&fit=crop&w=800&q=80',
  austin:
    'https://images.unsplash.com/photo-1531218150217-54595bc2b934?auto=format&fit=crop&w=800&q=80',
  pomona:
    'https://images.unsplash.com/photo-1444084316824-dc26d6657664?auto=format&fit=crop&w=800&q=80',
  'west hollywood':
    'https://images.unsplash.com/photo-1544413660-299165566b1d?auto=format&fit=crop&w=800&q=80',
  albany:
    'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=800&q=80',
  anaheim:
    'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=800&q=80',
  'garden grove':
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  washington:
    'https://images.unsplash.com/photo-1501466044933-677292648418?auto=format&fit=crop&w=800&q=80',
  'santa ana':
    'https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=800&q=80',
};

export const TOP_CITY_IMAGE_POOL: string[] = [
  'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1444723121867-7a2415777008?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1534430480872-3498386e7856?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1501466044933-677292648418?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1544413660-299165566b1d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1486325212027-8081e485255e?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1514924013411-cbf25faa35bb?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1444084316824-dc26d6657664?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1494522358652-f30e61a60313?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1515542622106-78bda8ba0e5b?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=800&q=80',
];

export const DEFAULT_TOP_CITY_IMAGE = TOP_CITY_IMAGE_POOL[0];
export const TOP_CITIES_PREVIEW_COUNT = 4;
export const TOP_CITY_SELECTED_EVENT = 'TOP_CITY_SELECTED';
interface Category {
  
  id: string,
  type: string,
  attributes: {
    id: number,
    name: string,
    created_at: string,
    updated_at: string
  }

}
type ItineraryResponseData = {
  id: number;
  city: string;
  start_date: string;
  end_date: string;
  show_count: number;
  country : string;
  state: string;
  match_preference: boolean;
  category_id : number;
}
// Customizable Area End

export const configJSON = require("./config");

export interface Props {
  navigation: any;
  id: string;
  // Customizable Area Start
  // Customizable Area End
}

interface S {
  txtInputValue: string;
  txtSavedValue: string;
  enableField: boolean;
  // Customizable Area Start
  startDate: string;
  endDate: string;
  displayedDate: any;
  showDateSelector: boolean;
  isPrivateAccount: boolean;
  markedDates: any;
  isClicked:boolean
  typeFieldClicked: boolean;
  isItineraryModalClicked: boolean;
  countryFieldClicked: boolean
  stateFieldClicked: boolean
  cityFieldClicked: boolean
  typesList: Category[]
  countriesList: {
    country_code: string,
    country_name: string
  }[],
  selectedType: string
  isLoading: boolean,
  states: {
    key: string,
    name: string
  }[],
  fieldNameBlank : 'Date' | 'Country' | 'State' | 'City' | '',
  selectedStartDateFormatted: string,
  selectedEndDateFormatted : string,
  cities: string[],
  selectedItinerary : ItineraryProps,
  selectedCountry: string,
  selectedState: string,
  selectedCity: string,
  otherCountrySelectedModal: boolean,
  itineraryList: ItineraryProps[]
  unreadNotificationCount: number;
  newNotification: boolean;
  isDarkMode: boolean;
  topCities: TopCityItem[];
  /** Every upcoming show, to count saved trips; null until loaded. */
  catalogShows: any[] | null;
  /** The user's saved tastes; null until loaded. */
  tastes: Tastes | null;
  isSavingTrip: boolean;
  // Customizable Area End
}

interface SS {
  id: any;
  // Customizable Area Start
  // Customizable Area End
}

export default class EventregistrationController extends BlockComponent<
  Props,
  S,
  SS
> {
  // Customizable Area Start
  getCountriesListAPICallID: string = "";
  postNewItineraryAPICallID: string = "";
  deleteItineraryAPICallID : string = "";
  getCityApiCallId: any;
  getStatesApiCallId: any;
  getShowsApiCallId: string = "";
  getCategoriesListAPICallID: string = "";
  getTravelsItineraryListAPICallID: string = "";
  checkUnreadNotificationsApiCallId: string = "";
  getTopCitiesAPICallID: string = "";
  getCatalogAPICallID: string = "";
  getTastesAPICallID: string = "";
  scrollRef: React.RefObject<ScrollView> = createRef<ScrollView>();
  // Customizable Area End

  constructor(props: Props) {
    super(props);
    this.receive = this.receive.bind(this);

    // Customizable Area Start
    this.subScribedMessages = [
      getName(MessageEnum.AccoutLoginSuccess),
      // Customizable Area Start
      getName(MessageEnum.RestAPIResponceMessage),
      // Customizable Area End
    ];

    this.state = {
      txtInputValue: "",
      txtSavedValue: "A",
      enableField: false,
      // Customizable Area Start
      startDate: "MM-DD-YYYY",
      endDate: "MM-DD-YYYY",
      markedDates: {},
      selectedType: '',
      selectedItinerary: {} as ItineraryProps,
      typesList: [],
      typeFieldClicked: false,
      isItineraryModalClicked: false,
      displayedDate: moment(),
      fieldNameBlank: '',
      selectedStartDateFormatted: '',
      selectedEndDateFormatted: '',
      showDateSelector: false,
      isPrivateAccount: false,
      isClicked:false,
      countryFieldClicked: false,
      stateFieldClicked: false,
      cityFieldClicked: false,
      otherCountrySelectedModal: false,
      countriesList : [{"country_code":"US",country_name:"United States"}],
      states: [],
      cities: [],
      isLoading: false,
      selectedCountry: "United States",
      selectedState: "",
      selectedCity: "",
      itineraryList: [],
      unreadNotificationCount: 0,
      newNotification: false,
      isDarkMode: true,
      topCities: [],
      catalogShows: null,
      tastes: null,
      isSavingTrip: false,

      // Customizable Area End
    };
    runEngine.attachBuildingBlock(this as IBlock, this.subScribedMessages);

    // Customizable Area Start
    // Customizable Area End
  }

  async receive(from: string, message: Message) {
    runEngine.debugLog("Message Recived", message);

    if (message.id === getName(MessageEnum.AccoutLoginSuccess)) {
      let value = message.getData(getName(MessageEnum.AuthTokenDataMessage));

      this.showAlert(
        "Change Value",
        "From: " + this.state.txtSavedValue + " To: " + value
      );

      this.setState({ txtSavedValue: value });
    }

    // Customizable Area Start
    this.handleRestAPIResponseMessage(message);
    // Customizable Area End
  }

  txtInputWebProps = {
    onChangeText: (text: string) => {
      this.setState({ txtInputValue: text });
    },
    secureTextEntry: false,
  };

  txtInputMobileProps = {
    ...this.txtInputWebProps,
    autoCompleteType: "email",
    keyboardType: "email-address",
  };

  txtInputProps = this.isPlatformWeb()
    ? this.txtInputWebProps
    : this.txtInputMobileProps;

  btnShowHideProps = {
    onPress: () => {
      this.setState({ enableField: !this.state.enableField });
      this.txtInputProps.secureTextEntry = !this.state.enableField;
      this.btnShowHideImageProps.source = this.txtInputProps.secureTextEntry
        ? imgPasswordVisible
        : imgPasswordInVisible;
    },
  };

  btnShowHideImageProps = {
    source: this.txtInputProps.secureTextEntry
      ? imgPasswordVisible
      : imgPasswordInVisible,
  };

  btnExampleProps = {
    onPress: () => this.doButtonPressed(),
  };

  doButtonPressed() {
    let msg = new Message(getName(MessageEnum.AccoutLoginSuccess));
    msg.addData(
      getName(MessageEnum.AuthTokenDataMessage),
      this.state.txtInputValue
    );
    this.send(msg);
  }

  // web events
  setInputValue = (text: string) => {
    this.setState({ txtInputValue: text });
  };

  setEnableField = () => {
    this.setState({ enableField: !this.state.enableField });
  };

  // Customizable Area Start
  async componentDidMount(){
    this.handleComponentDidMount();
    this.loadTravelTheme();
    
    if (this.isPlatformWeb() === false) {
      const unsubscribe = this.props.navigation.addListener('focus', () => {
        this.handleComponentDidMount();
        this.getUnreadNotificationsCount();
      });

      return unsubscribe;
    }
  }
  async handleComponentDidMount(){
    this.getCategoriesListAPI();
    this.getCountryList();
    this.getItineraryList();
    this.getUnreadNotificationsCount();
    this.fetchTopCitiesThisWeek();
    this.fetchCatalogAndTastes();
  }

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
        ...(token ? { token } : {}),
      }),
    );
    request.addData(
      getName(MessageEnum.RestAPIRequestMethodMessage),
      configJSON.validationApiMethodType,
    );
    runEngine.sendMessage(request.id, request);
    return request.messageId;
  };

  fetchCatalogAndTastes = async () => {
    this.getCatalogAPICallID = this.sendGetRequest(
      configJSON.getAllShowsEndPoint,
    );
    const token = await getStorageData('authToken');
    const userId = await getStorageData('user_id');
    if (token && userId) {
      this.getTastesAPICallID = this.sendGetRequest(
        `${configJSON.getUserProfileEndPoint}?id=${userId}`,
        token,
      );
    }
  };

  /** Text under "Match My Preferences". */
  getTastesSummary = () => {
    const { tastes } = this.state;
    if (!tastes) {
      return 'Using saved tastes';
    }
    return hasTastes(tastes)
      ? describeTastes(tastes)
      : 'No saved tastes yet. Add them from your profile.';
  };

  handleToggleMatchPreference = () => {
    const { tastes, isPrivateAccount } = this.state;
    if (!isPrivateAccount && tastes && !hasTastes(tastes)) {
      this.showAlert(
        'No saved tastes yet',
        'Choose your favorite categories and bands from your profile first. Then we can match shows to them.',
      );
      return;
    }
    this.setState({ isPrivateAccount: !isPrivateAccount });
  };

  /** Name of a saved trip's category; "All" when it has none. */
  getTripCategoryName = (trip: ItineraryProps) =>
    trip.categoryId
      ? this.state.typesList.find(item => item.id === String(trip.categoryId))
          ?.attributes.name ?? ''
      : ALL_CATEGORIES;

  /** "3 shows", "Trip ended", or '' while unknown. */
  getTripShowsLabel = (trip: ItineraryProps) => {
    if (isTripOver(trip.endDate)) {
      return 'Trip ended';
    }
    const { catalogShows, tastes } = this.state;
    let count = trip.showsCount;
    if (catalogShows) {
      const category = this.getTripCategoryName(trip);
      count = filterTripShows(catalogShows, {
        city: trip.cityName,
        state: trip.state,
        startDate: trip.startDate,
        endDate: trip.endDate,
      }).filter(
        show =>
          showInCategory(show, category) &&
          (!trip.matchPreference ||
            !tastes ||
            !hasTastes(tastes) ||
            matchesTastes(show, tastes)),
      ).length;
    }
    return typeof count === 'number'
      ? `${count} ${count === 1 ? 'show' : 'shows'}`
      : '';
  };


  profileThemeListener: any = null;
  topCitySelectedListener: any = null;

  async componentWillUnmount(): Promise<void> {
    if (this.profileThemeListener) {
      this.profileThemeListener.remove();
      this.profileThemeListener = null;
    }
    if (this.topCitySelectedListener) {
      this.topCitySelectedListener.remove();
      this.topCitySelectedListener = null;
    }
    await super.componentWillUnmount();
  }

  loadTravelTheme = async () => {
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
    if (!this.topCitySelectedListener) {
      this.topCitySelectedListener = DeviceEventEmitter.addListener(
        TOP_CITY_SELECTED_EVENT,
        (city: TopCityItem) => {
          if (city) {
            this.handleSelectTopCity(city);
          }
        },
      );
    }
  };

  getTravelTheme = () => {
    return this.state.isDarkMode ? redesignTheme : lightTheme;
  };
  handleRestAPIResponseMessage = (message: Message) => {
    const errorResponse = message.getData(getName(MessageEnum.RestAPIResponceErrorMessage));
    const successResponse = message.getData(getName(MessageEnum.RestAPIResponceSuccessMessage));

    const apiRequestCallId = message.getData(getName(MessageEnum.RestAPIResponceDataMessage)); 
    if (apiRequestCallId && successResponse) {
      this.handleSuccessfulAPIResponse(apiRequestCallId, successResponse);
    } else if (
      apiRequestCallId &&
      apiRequestCallId === this.postNewItineraryAPICallID
    ) {
      this.setState({ isSavingTrip: false });
      this.showAlert('Trip not saved', 'Please check your connection and try again.');
    } else if (
      apiRequestCallId &&
      apiRequestCallId === this.deleteItineraryAPICallID
    ) {
      this.handleCancelDeleteItinerary();
      this.showAlert('Trip not deleted', 'Please check your connection and try again.');
    } else {
      this.handleErrorResponse(errorResponse);
    }
  };
  handleSuccessfulAPIResponse = (apiRequestCallID: string, responseJson: any) => {
    switch (apiRequestCallID) {
      case this.getTravelsItineraryListAPICallID:
          return this.handleAllTravelsItinerariesAPIResponse(responseJson);
      case this.getCategoriesListAPICallID:
          return this.handleAllCategoriesAPIResponse(responseJson);
      case this.getCountriesListAPICallID:
        return this.handleCountryAPIResponse(responseJson);
      case this.getStatesApiCallId:
        return this.handleStateAPIResponse(responseJson);
      case this.getCityApiCallId:
        return this.handleCitiesResponse(responseJson);
      case this.postNewItineraryAPICallID:
        return this.handleItineraryPostResponse(responseJson);
      case this.deleteItineraryAPICallID:
        return this.handleItineraryDeleteResponse(responseJson);
      case this.checkUnreadNotificationsApiCallId:
        return this.handleUnreadNotificationsApiResponse(responseJson);
      case this.getTopCitiesAPICallID:
        return this.handleTopCitiesResponse(responseJson);
      case this.getCatalogAPICallID:
        if (!responseJson.errors) {
          this.setState({ catalogShows: flattenCatalog(responseJson) });
        }
        return;
      case this.getTastesAPICallID:
        if (!responseJson.errors) {
          this.setState({ tastes: extractTastes(responseJson) });
        }
        return;
    }
  }
  handleItineraryDeleteResponse = (responseJson: any) => {
    if(!responseJson.errors) {
      const currentItinerariesList = this.state.itineraryList.filter(itinerary => String(itinerary.id) !== String(this.state.selectedItinerary.id))
      return this.setState({
        itineraryList: currentItinerariesList,
        selectedItinerary: {} as ItineraryProps,
        isItineraryModalClicked: false
      })
    }

    this.handleCancelDeleteItinerary();
    this.parseApiErrorResponse(responseJson);
   }
  handleItineraryPostResponse = (responseJson: any) => {
    this.setState({ isSavingTrip: false });
    if (responseJson.errors) {
      return this.parseApiErrorResponse(responseJson);
    }
    const city = responseJson.data?.attributes?.city || this.state.selectedCity;
    this.getItineraryList();
    this.clearAllFieldsStates();
    this.showAlert(
      'Trip saved',
      `Your ${city.charAt(0).toUpperCase() + city.slice(1)} trip is in My Saved Trips below.`,
    );
  }
  handleAllTravelsItinerariesAPIResponse = (responseJson: any) => {
    if (!responseJson.errors) {
      const itineraryList = (responseJson.data || []).map((entry: any) => {
        const item: ItineraryResponseData = { id: entry.id, ...(entry.attributes || entry) };
        return {
          id: String(item.id),
          cityName: item.city || '',
          showsCount: item.show_count,
          startDate: formatTripDate(item.start_date),
          endDate: formatTripDate(item.end_date),
          countryCode: item.country,
          state: item.state,
          matchPreference: item.match_preference,
          categoryId: item.category_id ? String(item.category_id) : undefined,
        };
      })
     return this.setState({ itineraryList })
    }
   
     this.parseApiErrorResponse(responseJson);
 }

  handleAllCategoriesAPIResponse = (responseJson: any) => {
    if (!responseJson.errors) {
      const firstCategory : Category = {
        id: "",
        type: "category",
        attributes: {
          id: 0,
          name: "All",
          created_at: "2023-11-09T07:04:18.294Z",
          updated_at: "2023-11-09T07:29:26.573Z"
        }
      };

      let typesList = [firstCategory, ...responseJson.data];
      return this.setState({ typesList })
    }
   
     this.parseApiErrorResponse(responseJson);
}

  handleCountryAPIResponse = (responseJson: any) => {
      if (!responseJson.errors) {
        if(this.state.selectedCountry === 'United States'){
          this.getStateList('US')
        }

        const countriesList = selectableCountries(responseJson.countries).filter((country : {country_code: string}) => country.country_code !== "COUNTRY_ISO_CODE")
        return this.setState({ countriesList  });
      }
     
       return this.parseApiErrorResponse(responseJson);
  }
  handleStateAPIResponse = (responseJson: any) => {
    if (!responseJson.errors) {
      const { state } = responseJson;
      const states = Object.keys(state).map(key => ({
        key:state[key],
        name: state[key]
      }))

      return this.setState({ states });
    } 
      this.parseApiErrorResponse(responseJson);
    
  }
  handleCitiesResponse = (responseJson: any) => {
    if (!responseJson.errors) {
      const { city } = responseJson;
      this.setState({ cities: city });
    } else {
      this.parseApiErrorResponse(responseJson);
    }
  }
  getTopCityImage = (
    cityName: string,
    index: number,
    usedImages: Set<string>,
  ) => {
    const namedImage = TOP_CITY_IMAGES[cityName.toLowerCase().trim()];
    if (namedImage && !usedImages.has(namedImage)) {
      return namedImage;
    }
    for (let offset = 0; offset < TOP_CITY_IMAGE_POOL.length; offset++) {
      const candidate =
        TOP_CITY_IMAGE_POOL[(index + offset) % TOP_CITY_IMAGE_POOL.length];
      if (!usedImages.has(candidate)) {
        return candidate;
      }
    }
    return DEFAULT_TOP_CITY_IMAGE;
  };
  mapTopCityItem = (
    item: TopCityApiItem,
    index: number,
    usedImages: Set<string>,
  ): TopCityItem => {
    const cityName = item.city || '';
    const imageUri = this.getTopCityImage(cityName, index, usedImages);
    usedImages.add(imageUri);
    return {
      id: `${cityName}-${item.state || ''}`
        .toLowerCase()
        .replace(/\s+/g, '-'),
      name: cityName,
      state: item.state || '',
      countryCode: item.country || 'US',
      imageUri,
      showCount: typeof item.show_count === 'number' ? item.show_count : 0,
    };
  };
  handleTopCitiesResponse = (responseJson: any) => {
    if (!responseJson || responseJson.errors || !Array.isArray(responseJson.data)) {
      this.setState({ topCities: [] });
      return;
    }
    const usedImages = new Set<string>();
    this.setState({
      topCities: responseJson.data.map((item: TopCityApiItem, index: number) =>
        this.mapTopCityItem(item, index, usedImages),
      ),
    });
  };
  fetchTopCitiesThisWeek = async () => {
    const token = await getStorageData('authToken');
    if (!token) {
      return;
    }
    const weekStart = moment().startOf('week').format('YYYY-MM-DD');
    const weekEnd = moment().endOf('week').format('YYYY-MM-DD');
    const requestMessage = new Message(
      getName(MessageEnum.RestAPIRequestMessage),
    );
    this.getTopCitiesAPICallID = requestMessage.messageId;
    requestMessage.addData(
      getName(MessageEnum.RestAPIResponceEndPointMessage),
      `${configJSON.getTopCitiesEndPoint}?start_date=${weekStart}&end_date=${weekEnd}`,
    );
    requestMessage.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({
        'Content-Type': configJSON.validationApiContentType,
        token,
      }),
    );
    requestMessage.addData(
      getName(MessageEnum.RestAPIRequestMethodMessage),
      configJSON.validationApiMethodType,
    );
    runEngine.sendMessage(requestMessage.id, requestMessage);
  };
  handleSelectTopCity = (city: TopCityItem) => {
    this.setState({
      selectedCountry: 'United States',
      selectedState: city.state,
      selectedCity: city.name,
      fieldNameBlank: '',
    });
    this.getStateList('US');
    this.getCityList(city.state);
    this.scrollRef.current?.scrollTo({ y: 0, animated: true });
  };
  handleShowMoreTopCities = () => {
    if (typeof this.props.navigation?.navigate !== 'function') {
      return;
    }
    this.props.navigation.navigate('TopCitiesThisWeek', {
      topCities: this.state.topCities,
      isDarkMode: this.state.isDarkMode,
    });
  };
  handlePlanATripPress = () => {
    this.scrollRef.current?.scrollTo({ y: 0, animated: true });
  };
  handleErrorResponse = (errorResponse: any) => {
    this.setState({ isLoading: false });
    this.parseApiErrorResponse(errorResponse);
  };

  handleDeleteItinerary = async () => {
    const {selectedItinerary} = this.state
    const token = await getStorageData('authToken');
    if(selectedItinerary){
      const headers = {
        "Content-Type": configJSON.validationApiContentType,
        token
      };
  
      const deleteItineraryRequestMsg = new Message(
        getName(MessageEnum.RestAPIRequestMessage)
      );
  
      this.deleteItineraryAPICallID = deleteItineraryRequestMsg.messageId;
  
      deleteItineraryRequestMsg.addData(
        getName(MessageEnum.RestAPIResponceEndPointMessage),
        configJSON.deleteItineraryEndPoint + selectedItinerary.id
      );
  
      deleteItineraryRequestMsg.addData(
        getName(MessageEnum.RestAPIRequestHeaderMessage),
        JSON.stringify(headers)
      );
  
      deleteItineraryRequestMsg.addData(
        getName(MessageEnum.RestAPIRequestMethodMessage),
        configJSON.deleteApiMethodType
      );
  
      runEngine.sendMessage(deleteItineraryRequestMsg.id, deleteItineraryRequestMsg);
    }

  }
  handleNavigationToItineraryScreen = () => {
    if (this.handleSearchFieldsBlank()) {
      return;
    }
    const {
      selectedCity,
      selectedCountry,
      selectedState,
      startDate,
      endDate,
      countriesList,
      selectedType,
      typesList,
      isPrivateAccount,
    } = this.state;
    const selectedCountryCode = countriesList.find(
      country => country.country_name === selectedCountry,
    )?.country_code;
    if (selectedCountryCode !== 'US') {
      return;
    }
    this.openTripResults({
      selectedCity,
      selectedState,
      startDate: formatTripDate(startDate),
      endDate: formatTripDate(endDate),
      selectedCountryCode,
      selectedType: typesList.find(item => item.attributes.name === selectedType),
      matchPreference: isPrivateAccount,
    });
  };

  openTripResults = (params: object) => {
    const message: Message = new Message(getName(MessageEnum.NavigationMessage));
    message.addData(getName(MessageEnum.NavigationPropsMessage), this.props);
    message.addData(
      getName(MessageEnum.NavigationTargetMessage),
      'ItineraryDetails',
    );
    const raiseMessage: Message = new Message(
      getName(MessageEnum.NavigationPayLoadMessage),
    );
    raiseMessage.addData(getName(MessageEnum.HelpCentreMessageData), params);
    message.addData(getName(MessageEnum.NavigationRaiseMessage), raiseMessage);
    this.send(message);
  };
  handleBackNavigationPress = () => {
    const msg: Message = new Message(getName(MessageEnum.NavigationMessage));
    msg.addData(getName(MessageEnum.NavigationPropsMessage), this.props);
    msg.addData(getName(MessageEnum.NavigationTargetMessage), "Home");
    this.send(msg);
  }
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
    this.setState({ newNotification: false });
  }

  getUnreadNotificationsCount = async () => {
    const authToken = await getStorageData('authToken');
    if (!authToken) {
      return;
    }

    const header = {
      'Content-Type': configJSON.validationApiContentType,
      token: authToken,
    };
    const requestMessage = new Message(
      getName(MessageEnum.RestAPIRequestMessage),
    );
    this.checkUnreadNotificationsApiCallId = requestMessage.messageId;

    requestMessage.addData(
      getName(MessageEnum.RestAPIResponceEndPointMessage),
      configJSON.checkUnreadNotificationsEndpoint,
    );
    requestMessage.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify(header),
    );
    requestMessage.addData(
      getName(MessageEnum.RestAPIRequestMethodMessage),
      configJSON.validationApiMethodType,
    );

    runEngine.sendMessage(requestMessage.id, requestMessage);
  };

  handleUnreadNotificationsApiResponse = (responseJson: any) => {
    if (!responseJson) {
      return;
    }

    if (responseJson.errors) {
      this.setState({
        unreadNotificationCount: 0,
        newNotification: false,
      });
      return;
    }

    let unreadCount = 0;
    let hasUnread = false;

    if (responseJson.unread_count !== undefined) {
      unreadCount = responseJson.unread_count;
      hasUnread = !!responseJson.has_unread_notifications;
    } else if (
      responseJson.data &&
      typeof responseJson.data === 'object' &&
      !Array.isArray(responseJson.data)
    ) {
      unreadCount = responseJson.data.unread_count || 0;
      hasUnread = !!responseJson.data.has_unread_notifications;
    } else if (Array.isArray(responseJson.data) && responseJson.data.length > 0) {
      const firstItem = responseJson.data[0];
      unreadCount = firstItem.unread_count || 0;
      hasUnread = !!firstItem.has_unread_notifications;
    }

    const count =
      typeof unreadCount === 'number'
        ? unreadCount
        : parseInt(unreadCount, 10) || 0;

    this.setState({
      unreadNotificationCount: count,
      newNotification: hasUnread && count > 0,
    });
  };

  /** Saves the trip that is filled in to My Saved Trips. */
  handleAddToMyItinerary = async () => {
    if (this.state.isSavingTrip || this.handleAddItineraryFieldsBlank()) {
      return;
    }
    const {
      selectedCity,
      selectedCountry,
      selectedState,
      startDate,
      endDate,
      countriesList,
      selectedType,
      isPrivateAccount,
      typesList,
    } = this.state;
    const trip: TripToSave = {
      city: selectedCity,
      state: selectedState,
      startDate,
      endDate,
      countryCode: countriesList.find(
        country => country.country_name === selectedCountry,
      )?.country_code,
      categoryId: typesList.find(item => item.attributes.name === selectedType)?.id,
      matchPreference: isPrivateAccount,
    };
    if (this.isTripAlreadySaved(trip)) {
      this.showAlert('Already saved', 'This trip is already in My Saved Trips.');
      return;
    }
    this.setState({ isSavingTrip: true, fieldNameBlank: '' });
    const token = await getStorageData('authToken');
    if (!token) {
      this.setState({ isSavingTrip: false });
      this.showAlert('Log in needed', 'Please log in to save trips.');
      return;
    }
    this.createNewItinerary(buildTripPayload(trip));
  };

  isTripAlreadySaved = (trip: TripToSave) =>
    this.state.itineraryList.some(
      saved =>
        normalizeName(saved.cityName) === normalizeName(trip.city) &&
        normalizeName(saved.state) === normalizeName(trip.state) &&
        saved.startDate === formatTripDate(trip.startDate) &&
        saved.endDate === formatTripDate(trip.endDate) &&
        (saved.categoryId || '') === String(trip.categoryId || '') &&
        Boolean(saved.matchPreference) === Boolean(trip.matchPreference),
    );
  isTravelDateMissing = (value?: string) => {
    return !formatTripDate(value);
  }
  handleAddItineraryFieldsBlank = () => {
    let hasError = true;

    if(
      this.isTravelDateMissing(this.state.startDate) ||
      this.isTravelDateMissing(this.state.endDate)
    ){
      this.setState({fieldNameBlank: 'Date'})
      return hasError
    }
    if(this.state.selectedCountry === ''){
      this.setState({fieldNameBlank: 'Country'})
      return hasError
    }
    if(this.state.selectedState === ''){
      this.setState({fieldNameBlank: 'State'})
      return hasError
    }
    if(this.state.selectedCity === ''){
      this.setState({fieldNameBlank: 'City'})
      return hasError
    }
    hasError = false;
    return hasError
  }
  handleShowDateSelector = () => {
     this.setState({
           showDateSelector: true,
           displayedDate: moment(),
         });
    };
    handleSearchFieldsBlank = () => {
      let hasError = true;
  
      // Dates are optional here: without them all upcoming shows are listed.
      if(this.state.selectedCountry === ''){
        this.setState({fieldNameBlank: 'Country'})
        return hasError
      }
      if(this.state.selectedState === ''){
        this.setState({fieldNameBlank: 'State'})
        return hasError
      }

      this.setState({
        fieldNameBlank: ''
      })
      hasError = false;
      return hasError
    }

    handleSetDates = (dates: any) => {
        if (dates.startDate) {
          this.setState({
            startDate: moment(dates.startDate).format("MM/DD/YYYY"),
            selectedStartDateFormatted: moment(dates.startDate).format('MMM DD YYYY')
          });
        }
        if (dates.endDate) {
          this.setState({
            endDate: moment(dates.endDate).format("MM/DD/YYYY"),
            showDateSelector: false,
            selectedEndDateFormatted: moment(dates.endDate).format('MMM DD YYYY'),
          });
        }
        if (dates.displayedDate) {
          this.setState({
            displayedDate: dates.displayedDate,
          });
        }
      };
      getItineraryList = async() => {
        const getItineraryListMsg = new Message(getName(MessageEnum.RestAPIRequestMessage));
    
        this.getTravelsItineraryListAPICallID = getItineraryListMsg.messageId;
    
        getItineraryListMsg.addData(
          getName(MessageEnum.RestAPIResponceEndPointMessage),
          configJSON.getMyTravelsItinerariesEndPoint
        );
        const token = await getStorageData('authToken');

        getItineraryListMsg.addData(
          getName(MessageEnum.RestAPIRequestHeaderMessage),
          JSON.stringify({
            "Content-Type": configJSON.validationApiContentType,
            token
          })
        );
    
        getItineraryListMsg.addData(
          getName(MessageEnum.RestAPIRequestMethodMessage),
          configJSON.validationApiMethodType
        );
    
        runEngine.sendMessage(getItineraryListMsg.id, getItineraryListMsg);
      }
      getCategoriesListAPI = () => {
        const getCategoriesListMsg = new Message(getName(MessageEnum.RestAPIRequestMessage));
    
        this.getCategoriesListAPICallID = getCategoriesListMsg.messageId;
    
        getCategoriesListMsg.addData(
          getName(MessageEnum.RestAPIResponceEndPointMessage),
          configJSON.allCategoriesEndPoint
        );
    
        getCategoriesListMsg.addData(
          getName(MessageEnum.RestAPIRequestHeaderMessage),
          JSON.stringify({
            "Content-Type": configJSON.validationApiContentType,
          })
        );
    
        getCategoriesListMsg.addData(
          getName(MessageEnum.RestAPIRequestMethodMessage),
          configJSON.validationApiMethodType
        );
    
        runEngine.sendMessage(getCategoriesListMsg.id, getCategoriesListMsg);
      }
      getCityList(stateSelected: string) {

        const headers = {
          "Content-Type": configJSON.validationApiContentType,
        };
    
        const getCityListRequestMsg = new Message(
          getName(MessageEnum.RestAPIRequestMessage)
        );
    
        this.getCityApiCallId = getCityListRequestMsg.messageId;
    
        getCityListRequestMsg.addData(
          getName(MessageEnum.RestAPIResponceEndPointMessage),
          configJSON.getCitiesEndpoint + stateSelected
        );
    
        getCityListRequestMsg.addData(
          getName(MessageEnum.RestAPIRequestHeaderMessage),
          JSON.stringify(headers)
        );
    
        getCityListRequestMsg.addData(
          getName(MessageEnum.RestAPIRequestMethodMessage),
          configJSON.validationApiMethodType
        );
    
        runEngine.sendMessage(getCityListRequestMsg.id, getCityListRequestMsg);
      }
      getStateList(country: string) {

        const header = {
          "Content-Type": configJSON.validationApiContentType,
        };
        const requestMessage = new Message(
          getName(MessageEnum.RestAPIRequestMessage)
        );
    
        this.getStatesApiCallId = requestMessage.messageId;
        
        requestMessage.addData(
          getName(MessageEnum.RestAPIResponceEndPointMessage),
          configJSON.getStatesEndpoint + country
        );
    
        requestMessage.addData(
          getName(MessageEnum.RestAPIRequestHeaderMessage),
          JSON.stringify(header)
        );
    
        requestMessage.addData(
          getName(MessageEnum.RestAPIRequestMethodMessage),
          configJSON.validationApiMethodType
        );
    
        runEngine.sendMessage(requestMessage.id, requestMessage);
      }
      getCountryList = () => {
        const header = {
          "Content-Type": configJSON.validationApiContentType,
        };
        const requestMessage = new Message(
          getName(MessageEnum.RestAPIRequestMessage)
        );
    
        this.getCountriesListAPICallID = requestMessage.messageId;
    
        requestMessage.addData(
          getName(MessageEnum.RestAPIResponceEndPointMessage),
          configJSON.countriesList
        );
    
        requestMessage.addData(
          getName(MessageEnum.RestAPIRequestHeaderMessage),
          JSON.stringify(header)
        );
    
        requestMessage.addData(
          getName(MessageEnum.RestAPIRequestMethodMessage),
          configJSON.validationApiMethodType
        );
    
        runEngine.sendMessage(requestMessage.id, requestMessage);
      }
 
      createNewItinerary = async(data : any) => {
        const token = await getStorageData('authToken')

        const header = {
            "Content-Type": configJSON.validationApiContentType,
            token 
        };
        
        const requestMessage = new Message(
          getName(MessageEnum.RestAPIRequestMessage)
        );
    
        this.postNewItineraryAPICallID = requestMessage.messageId;
    
        requestMessage.addData(
          getName(MessageEnum.RestAPIResponceEndPointMessage),
          configJSON.postNewItinerary
        );
    
        requestMessage.addData(
          getName(MessageEnum.RestAPIRequestHeaderMessage),
          JSON.stringify(header)
        );
    
        requestMessage.addData(
          getName(MessageEnum.RestAPIRequestMethodMessage),
          configJSON.exampleAPiMethod
        );
        requestMessage.addData(
          getName(MessageEnum.RestAPIRequestBodyMessage),
          JSON.stringify(data)
        );
    
        runEngine.sendMessage(requestMessage.id, requestMessage);
      }
      handleToogleModalDeleteItinerary = (itineraryCardSelected : ItineraryProps) => {

        this.setState((prev) => ({ isItineraryModalClicked: !prev.isItineraryModalClicked ,selectedItinerary : itineraryCardSelected }))
      }
      handleCancelDeleteItinerary = () => {
        this.setState((prev) => ({ isItineraryModalClicked: false ,selectedItinerary : {} as ItineraryProps }))
      }
      handleToogleArrowIcon = () => {
        this.setState((prev) => ({ isClicked: !prev.isClicked }))
      }
      handleToogleModalTypeField = () => {
        this.setState((prev) => ({ typeFieldClicked: !prev.typeFieldClicked }))
      }

      handleToogleModalCountryField = () => {
        // Country stays locked to United States.
      }
      handleToogleModalStatesField = () => {
        this.setState((prev) => ({ stateFieldClicked: !prev.stateFieldClicked }))
      }
      handleToogleModalCitiesField = () => {
        this.setState((prev) => ({ cityFieldClicked: !prev.cityFieldClicked }))
      }
      hideCountryAlert = () => {
        this.setState({ otherCountrySelectedModal: false })
      }
      handleSelectedTypeIos = (selectedType : string) => {
        this.setState({typeFieldClicked: false, selectedType})
      }
      handleSelectedCountryiOS = (selectedCountry: string) => {
        const {fieldNameBlank} = this.state
        this.setState((prevState) => ({ countryFieldClicked: false , fieldNameBlank : fieldNameBlank === 'Country' ? '' : prevState.fieldNameBlank }))
        this.onCountrySelect(selectedCountry)
      
      }
      onCountrySelect = (selectedCountry: string) => {
        const selectedCountryObj = this.state.countriesList.find(item => item.country_code === selectedCountry || item.country_name === selectedCountry);
        const selectedCountryCode = selectedCountryObj?.country_code
        this.setState({ countryFieldClicked: false, selectedCountry})

        if(selectedCountryCode !== 'US'){
         return this.setState({  otherCountrySelectedModal: true })
        }
     
        this.getStateList(selectedCountryCode)

      }
      onSelectState = (selectedState: string) => {
        this.setState({ selectedState, selectedCity: "", cities: [] }, () => {
          this.getCityList(selectedState);
        });
      }
      handleSelectedCity = (selectedCity: string) => {
        this.setState({ selectedCity })
      }
      handleSelectedStateIOS = (selectedState: string) => {

        this.setState({ stateFieldClicked: false, selectedState, selectedCity: "", cities: [] }, () => {
          this.getCityList(selectedState);
        })

      }
      handleSelectedType = (selectedType : string) => {
        this.setState({selectedType})
      }
      handleSelectedCityIOS = (selectedCity: string) => {
        this.setState({ cityFieldClicked: false, selectedCity });
      }
      handleSelectedItineraryCard = (card : ItineraryProps) => {
        this.openTripResults({
          itineraryId: card.id,
          startDate: card.startDate,
          endDate: card.endDate,
          selectedCountryCode: card.countryCode,
          selectedState: card.state,
          selectedCity: card.cityName,
          selectedType: this.state.typesList.find(
            item => item.id === String(card.categoryId),
          ),
          matchPreference: card.matchPreference,
        });
      }
      clearAllFieldsStates = () => {
        this.setState({
          startDate: "MM/DD/YYYY",
          endDate: "MM/DD/YYYY",
          markedDates: {},
          fieldNameBlank: '',
          selectedType: '',
          selectedStartDateFormatted: '',
          selectedEndDateFormatted: '',
          selectedCountry: "United States",
          selectedState: "",
          selectedCity: "",
          isPrivateAccount: false
        })
      }
      getDateRange = (start:any, end:any) => {
        const PRIMARY_COLOR = '#3333cc';
        const range:any = {};
        const startMoment = moment(start, 'MM/DD/YYYY');
        const endMoment = moment(end, 'MM/DD/YYYY');
        let current = startMoment.clone();
    
        while (current.isSameOrBefore(endMoment)) {
          const formatted = current.format('YYYY-MM-DD');
          if (formatted === startMoment.format('YYYY-MM-DD')) {
            range[formatted] = {
              startingDay: true,
              color: PRIMARY_COLOR,
              textColor: 'white',
            };
          } else if (formatted === endMoment.format('YYYY-MM-DD')) {
            range[formatted] = {
              endingDay: true,
              color: PRIMARY_COLOR,
              textColor: 'white',
            };
          } else {
            range[formatted] = {
              color: `${PRIMARY_COLOR}55`,
              textColor: 'white',
            };
          }
          current.add(1, 'day');
        }
    
        return range;
      };
    
      handleDayPress = (day:any) => {
    const {startDate, endDate} = this.state;
        const selectedDate = moment(day.dateString).format('MM/DD/YYYY');
    
        if (!startDate || (startDate && endDate)) {
          this.setState({
            startDate: selectedDate,
            endDate: "",
            markedDates: {
              [day.dateString]: {
                startingDay: true,
                endingDay: true,
                color: '#3333cc',
                textColor: 'white',
              },
            },
          });
        } else {
          const startMoment = moment(startDate, 'MM/DD/YYYY');
          const endMoment = moment(selectedDate, 'MM/DD/YYYY');
          const from = moment.min(startMoment, endMoment);
          const to = moment.max(startMoment, endMoment);
          const range = this.getDateRange(from.format('MM/DD/YYYY'), to.format('MM/DD/YYYY'));
    
          this.setState({
            endDate: to.format('MM/DD/YYYY'),
            markedDates: range,
          });
    
          this.handleSetDates({
            startDate: from.toDate(),
            endDate: to.toDate(),
            displayedDate: moment().format('YYYY-MM-DD'),
          });
        }
      };
  // Customizable Area End
}
