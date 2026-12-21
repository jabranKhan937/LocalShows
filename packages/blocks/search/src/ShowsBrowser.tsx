import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import FastImage from '../../../components/src/SafeFastImage';
import { BlockComponent } from '../../../framework/src/BlockComponent';
import { IBlock } from '../../../framework/src/IBlock';
import { Message } from '../../../framework/src/Message';
import MessageEnum, { getName } from '../../../framework/src/Messages/MessageEnum';
import { runEngine } from '../../../framework/src/RunEngine';
import { getStorageData } from '../../../framework/src/Utilities';
import { lightTheme, redesignTheme } from '../../utilities/src/Colors';
import {
  CatalogEntity,
  describeEntity,
  formatShowDay,
  getLineupNames,
  getShowDistance,
  getShowGenres,
  getShowId,
  getShowImage,
  getVenueName,
  groupShows,
  isUpcomingShow,
  matchesWhen,
  normalizeName,
  showAttrs,
  showMatchesGenre,
  sortBySoonest,
  WHEN_OPTIONS,
  WhenFilter,
} from './showCatalog';

/**
 * Lists the upcoming shows of one genre, band or venue, narrowed down by
 * place (near me / a state / all of the US) and date. In genre mode the
 * results can also be seen grouped by band or by venue, so a band with many
 * shows is one row that opens all of its shows.
 *
 * Data: GET /get_all_show (the same catalog the Search screen uses), filtered
 * on the device.
 */

/** genre: a genre tile; band/venue: one band or venue; query: typed text. */
type Mode = 'genre' | 'band' | 'venue' | 'query';
type WhereFilter = 'near' | 'state' | 'all';
type ResultTab = 'shows' | 'bands' | 'venues';

const MILES_OPTIONS = [25, 50, 100, 250];
const CATALOG_ENDPOINT = '/get_all_show';

type Theme = Record<keyof typeof redesignTheme, string>;

interface Props {
  navigation: any;
  route?: any;
}

interface S {
  loading: boolean;
  failed: boolean;
  shows: any[];
  where: WhereFilter;
  miles: number;
  when: WhenFilter;
  tab: ResultTab;
  filterText: string;
  /** The user's state: passed in, or the one Home detected from GPS. */
  userState: string;
}

interface SS {}

const getParams = (props: Props) =>
  props.route?.params || props.navigation?.state?.params || {};

export default class ShowsBrowser extends BlockComponent<Props, S, SS> {
  catalogCallId = '';

  constructor(props: Props) {
    super(props);
    this.receive = this.receive.bind(this);
    this.subScribedMessages = [getName(MessageEnum.RestAPIResponceMessage)];
    const p = getParams(props);
    const hasCoords = this.hasCoords();
    const defaultWhere: WhereFilter =
      p.where ||
      (this.isBroadMode()
        ? hasCoords
          ? 'near'
          : p.state
            ? 'state'
            : 'all'
        : 'all');
    this.state = {
      loading: true,
      failed: false,
      shows: [],
      where: defaultWhere === 'near' && !hasCoords ? 'all' : defaultWhere,
      miles: Number(p.miles) || 50,
      when: p.when || (this.isBroadMode() ? 'month' : 'any'),
      tab: 'shows',
      filterText: '',
      userState: String(p.state || '').trim(),
    };
    runEngine.attachBuildingBlock(this as IBlock, this.subScribedMessages);
  }

  async componentDidMount() {
    super.componentDidMount();
    this.loadCatalog();
    if (!this.state.userState) {
      const stored = await getStorageData('device_location_state');
      const userState = typeof stored === 'string' ? stored.trim() : '';
      if (userState) {
        const p = getParams(this.props);
        const useState =
          !p.where && this.isBroadMode() && this.state.where === 'all';
        this.setState({
          userState,
          where: useState ? 'state' : this.state.where,
        });
      }
    }
  }

  // ------------------------------------------------------------- params

  getMode = (): Mode => {
    const mode = getParams(this.props).mode;
    return mode === 'band' || mode === 'venue' || mode === 'query'
      ? mode
      : 'genre';
  };

  /** Genre and typed searches can match many shows, so they start local. */
  isBroadMode = () => {
    const mode = this.getMode();
    return mode === 'genre' || mode === 'query';
  };

  getValue = (): string => String(getParams(this.props).value || '').trim();

  getUserState = (): string => this.state?.userState || String(getParams(this.props).state || '').trim();

  getCoords = () => {
    const p = getParams(this.props);
    return { lat: Number(p.latitude), lon: Number(p.longitude) };
  };

  hasCoords = () => {
    const { lat, lon } = this.getCoords();
    return Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0);
  };

  getTheme = (): Theme =>
    getParams(this.props).isDarkMode === false ? lightTheme : redesignTheme;

  // ------------------------------------------------------------ network

  loadCatalog = () => {
    this.setState({ loading: true, failed: false });
    const mode = this.getMode();
    // A band/venue name is a good server-side filter; a genre name is not
    // always part of the show text, so genres load the whole catalog.
    const endpoint =
      this.isBroadMode()
        ? CATALOG_ENDPOINT
        : `${CATALOG_ENDPOINT}?query=${encodeURIComponent(this.getValue())}`;
    const msg = new Message(getName(MessageEnum.RestAPIRequestMessage));
    msg.addData(getName(MessageEnum.RestAPIResponceEndPointMessage), endpoint);
    msg.addData(
      getName(MessageEnum.RestAPIRequestHeaderMessage),
      JSON.stringify({ 'Content-Type': 'application/json' }),
    );
    msg.addData(getName(MessageEnum.RestAPIRequestMethodMessage), 'GET');
    this.catalogCallId = msg.messageId;
    runEngine.sendMessage(msg.id, msg);
  };

  async receive(_from: string, message: Message) {
    if (getName(MessageEnum.RestAPIResponceMessage) !== message.id) return;
    const callId = message.getData(getName(MessageEnum.RestAPIResponceDataMessage));
    if (callId !== this.catalogCallId) return;
    this.catalogCallId = '';
    const json = message.getData(getName(MessageEnum.RestAPIResponceSuccessMessage));
    if (!json || json.errors) {
      this.setState({ loading: false, failed: true });
      return;
    }
    this.setState({ loading: false, failed: false, shows: this.flatten(json) });
  }

  /** /get_all_show returns { data: [ { <State>: [shows] } ] }. */
  flatten = (json: any): any[] => {
    const data = json?.data ?? json;
    const out: any[] = [];
    const visit = (value: any) => {
      if (Array.isArray(value)) {
        value.forEach(visit);
      } else if (value && typeof value === 'object') {
        if (value.id !== undefined || value.attributes) {
          out.push(value);
        } else {
          Object.values(value).forEach(visit);
        }
      }
    };
    visit(data);
    const seen = new Set<string>();
    return out.filter(show => {
      const id = getShowId(show);
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  };

  // ---------------------------------------------------------- filtering

  matchesSubject = (show: any) => {
    const mode = this.getMode();
    const value = this.getValue();
    if (mode === 'genre') return showMatchesGenre(show, value);
    if (mode === 'query') return this.matchesQuery(show, value);
    const target = normalizeName(value);
    if (mode === 'band') {
      return getLineupNames(show).some(n => normalizeName(n) === target);
    }
    return normalizeName(getVenueName(show)) === target;
  };

  /** Typed text: every word must appear in the band, venue, city or genre. */
  matchesQuery = (show: any, value: string) => {
    const a = showAttrs(show);
    const haystack = [
      ...getLineupNames(show),
      getVenueName(show),
      a.event_title,
      a.city,
      a.state,
      ...getShowGenres(show),
    ]
      .map(normalizeName)
      .join(' ')
      .replace(/[\/\-&]+/g, ' ');
    const words = normalizeName(value)
      .replace(/[\/\-&]+/g, ' ')
      .split(' ')
      .filter(Boolean);
    return words.length > 0 && words.every(word => haystack.includes(word));
  };

  matchesWhere = (show: any) => {
    const { where, miles } = this.state;
    if (where === 'all') return true;
    if (where === 'state') {
      const state = normalizeName(this.getUserState());
      return !state || normalizeName(showAttrs(show).state) === state;
    }
    const { lat, lon } = this.getCoords();
    const distance = getShowDistance(show, lat, lon);
    return distance !== null && distance <= miles;
  };

  matchesFilterText = (show: any) => {
    const needle = normalizeName(this.state.filterText);
    if (!needle) return true;
    const a = showAttrs(show);
    const haystack = [
      ...getLineupNames(show),
      getVenueName(show),
      a.event_title,
      a.city,
    ]
      .map(normalizeName)
      .join(' ');
    return haystack.includes(needle);
  };

  getFilteredShows = () =>
    sortBySoonest(
      this.state.shows.filter(
        show =>
          isUpcomingShow(show) &&
          this.matchesSubject(show) &&
          this.matchesWhere(show) &&
          matchesWhen(show, this.state.when) &&
          this.matchesFilterText(show),
      ),
    );

  // --------------------------------------------------------- navigation

  openShow = (show: any) => {
    const id = getShowId(show);
    if (!id) return;
    const message = new Message(getName(MessageEnum.NavigationMessage));
    message.addData(getName(MessageEnum.NavigationPropsMessage), this.props);
    message.addData(getName(MessageEnum.NavigationTargetMessage), 'AllEventDetailScreen');
    const raise = new Message(getName(MessageEnum.NavigationPayLoadMessage));
    raise.addData(getName(MessageEnum.HelpCentreMessageData), {
      eventId: id,
      eventState: showAttrs(show).state || '',
    });
    message.addData(getName(MessageEnum.NavigationRaiseMessage), raise);
    this.send(message);
  };

  openEntity = (entity: CatalogEntity) => {
    const p = getParams(this.props);
    const nav = this.props.navigation;
    const method = typeof nav.push === 'function' ? 'push' : 'navigate';
    nav[method]('ShowsBrowser', {
      ...p,
      state: this.state.userState,
      mode: entity.kind,
      value: entity.name,
      where: this.state.where,
      miles: this.state.miles,
      when: this.state.when,
    });
  };

  // ---------------------------------------------------------------- UI

  get styles() {
    return createStyles(this.getTheme());
  }

  getTitle = () => {
    const mode = this.getMode();
    if (mode === 'genre') return this.getValue().toUpperCase();
    if (mode === 'query') return `"${this.getValue()}"`;
    return this.getValue();
  };

  getSubtitle = (count: number) => {
    const mode = this.getMode();
    const noun = count === 1 ? 'show' : 'shows';
    const place =
      this.state.where === 'near'
        ? `within ${this.state.miles} mi`
        : this.state.where === 'state' && this.getUserState()
          ? `in ${this.getUserState()}`
          : 'across the US';
    const when = WHEN_OPTIONS.find(o => o.key === this.state.when);
    const whenLabel = this.state.when === 'any' ? '' : ` · ${when?.label.toLowerCase()}`;
    const kind =
      mode === 'band'
        ? 'Band'
        : mode === 'venue'
          ? 'Venue'
          : mode === 'query'
            ? 'Search'
            : 'Genre';
    return `${kind} · ${count} upcoming ${noun} ${place}${whenLabel}`;
  };

  renderChip = (label: string, active: boolean, onPress: () => void, testID: string) => (
    <TouchableOpacity
      key={testID}
      testID={testID}
      onPress={onPress}
      activeOpacity={0.85}
      style={[this.styles.chip, active && this.styles.chipActive]}
    >
      <Text style={[this.styles.chipText, active && this.styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );

  renderWhereRow = () => {
    const chips = [];
    if (this.hasCoords()) {
      chips.push(
        this.renderChip(
          `Near me · ${this.state.miles} mi`,
          this.state.where === 'near',
          () => {
            if (this.state.where === 'near') {
              // Tapping again cycles the radius.
              const i = MILES_OPTIONS.indexOf(this.state.miles);
              this.setState({ miles: MILES_OPTIONS[(i + 1) % MILES_OPTIONS.length] });
            } else {
              this.setState({ where: 'near' });
            }
          },
          'whereNear',
        ),
      );
    }
    if (this.getUserState()) {
      chips.push(
        this.renderChip(this.getUserState(), this.state.where === 'state', () => this.setState({ where: 'state' }), 'whereState'),
      );
    }
    chips.push(
      this.renderChip('All of US', this.state.where === 'all', () => this.setState({ where: 'all' }), 'whereAll'),
    );
    return (
      <View style={this.styles.filterBlock}>
        <Text style={this.styles.filterLabel}>WHERE</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={this.styles.chipRow}>
          {chips}
        </ScrollView>
      </View>
    );
  };

  renderWhenRow = () => (
    <View style={this.styles.filterBlock}>
      <Text style={this.styles.filterLabel}>WHEN</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={this.styles.chipRow}>
        {WHEN_OPTIONS.map(option =>
          this.renderChip(option.label, this.state.when === option.key, () => this.setState({ when: option.key }), `when_${option.key}`),
        )}
      </ScrollView>
    </View>
  );

  renderTabs = (shows: any[]) => {
    if (!this.isBroadMode()) return null;
    const bands = groupShows(shows, 'band').length;
    const venues = groupShows(shows, 'venue').length;
    const tabs: { key: ResultTab; label: string }[] = [
      { key: 'shows', label: `Shows (${shows.length})` },
      { key: 'bands', label: `Bands (${bands})` },
      { key: 'venues', label: `Venues (${venues})` },
    ];
    return (
      <View style={this.styles.tabsRow}>
        {tabs.map(tab => {
          const active = this.state.tab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              testID={`resultsTab_${tab.key}`}
              style={[this.styles.tab, active && this.styles.tabActive]}
              onPress={() => this.setState({ tab: tab.key })}
              activeOpacity={0.85}
            >
              <Text style={[this.styles.tabText, active && this.styles.tabTextActive]} numberOfLines={1}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  renderThumb = (uri: string) =>
    uri ? (
      <FastImage source={{ uri }} style={this.styles.thumb} resizeMode={FastImage.resizeMode.cover} />
    ) : (
      <View style={[this.styles.thumb, this.styles.thumbFallback]}>
        <Icon name="music" size={18} color={this.getTheme().muted} />
      </View>
    );

  renderShowRow = ({ item }: { item: any }) => {
    const lineup = getLineupNames(item);
    const a = showAttrs(item);
    const title =
      lineup.length > 0
        ? lineup.slice(0, 3).join(', ') + (lineup.length > 3 ? ` +${lineup.length - 3}` : '')
        : a.event_title || 'Show';
    const venue = [getVenueName(item), a.city].filter(Boolean).join(', ');
    const { lat, lon } = this.getCoords();
    const distance = getShowDistance(item, lat, lon);
    return (
      <TouchableOpacity testID="browserShowRow" activeOpacity={0.85} style={this.styles.row} onPress={() => this.openShow(item)}>
        {this.renderThumb(getShowImage(item))}
        <View style={this.styles.rowBody}>
          <Text style={this.styles.rowTitle} numberOfLines={2}>{title}</Text>
          {!!venue && <Text style={this.styles.rowMeta} numberOfLines={1}>{venue}</Text>}
        </View>
        <View style={this.styles.rowRight}>
          <Text style={this.styles.rowDay}>{formatShowDay(item)}</Text>
          {distance !== null && <Text style={this.styles.rowDistance}>{Math.round(distance)} mi</Text>}
        </View>
      </TouchableOpacity>
    );
  };

  renderEntityRow = ({ item }: { item: CatalogEntity }) => (
    <TouchableOpacity testID="browserEntityRow" activeOpacity={0.85} style={this.styles.row} onPress={() => this.openEntity(item)}>
      {this.renderThumb(item.image)}
      <View style={this.styles.rowBody}>
        <Text style={this.styles.rowTitle} numberOfLines={1}>{item.name}</Text>
        <Text style={this.styles.rowMeta} numberOfLines={2}>{describeEntity(item)}</Text>
      </View>
      <Icon name="chevron-right" size={18} color={this.getTheme().muted} />
    </TouchableOpacity>
  );

  renderEmpty = () => {
    if (this.state.loading) return null;
    if (this.state.failed) {
      return (
        <View style={this.styles.emptyView}>
          <Text style={this.styles.emptyText}>Couldn't load shows. Check your connection.</Text>
          <TouchableOpacity testID="browserRetry" style={this.styles.retryBtn} onPress={this.loadCatalog}>
            <Text style={this.styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      );
    }
    const canWiden = this.state.where !== 'all' || this.state.when !== 'any';
    return (
      <View style={this.styles.emptyView}>
        <Text style={this.styles.emptyText}>No upcoming shows match these filters.</Text>
        {canWiden && (
          <TouchableOpacity
            testID="browserWiden"
            style={this.styles.retryBtn}
            onPress={() => this.setState({ where: 'all', when: 'any', filterText: '' })}
          >
            <Text style={this.styles.retryText}>Show all dates and places</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  renderHeader = (shows: any[]) => {
    const theme = this.getTheme();
    return (
      <View>
        <View style={this.styles.header}>
          <TouchableOpacity
            testID="browserBack"
            style={this.styles.backBtn}
            onPress={() => this.props.navigation.goBack()}
            activeOpacity={0.8}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Icon name="arrow-left" size={18} color={theme.foreground} />
          </TouchableOpacity>
          <View style={this.styles.headerText}>
            <Text style={this.styles.title} numberOfLines={2}>{this.getTitle()}</Text>
            <Text style={this.styles.subtitle} numberOfLines={2}>
              {this.state.loading ? 'Loading shows…' : this.getSubtitle(shows.length)}
            </Text>
          </View>
        </View>
        {this.getMode() === 'genre' && (
          <View style={this.styles.searchBox}>
            <Icon name="search" size={16} color={theme.muted} />
            <TextInput
              testID="browserFilterInput"
              style={this.styles.searchInput}
              placeholder="Filter by band, venue or city"
              placeholderTextColor={theme.muted}
              value={this.state.filterText}
              onChangeText={filterText => this.setState({ filterText })}
              returnKeyType="search"
            />
            {!!this.state.filterText && (
              <TouchableOpacity onPress={() => this.setState({ filterText: '' })} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="x" size={16} color={theme.muted} />
              </TouchableOpacity>
            )}
          </View>
        )}
        {this.renderWhereRow()}
        {this.renderWhenRow()}
        {this.renderTabs(shows)}
      </View>
    );
  };

  render() {
    const theme = this.getTheme();
    const shows = this.getFilteredShows();
    const tab = this.isBroadMode() ? this.state.tab : 'shows';
    const data: any[] =
      tab === 'bands'
        ? groupShows(shows, 'band').sort((a, b) => b.shows.length - a.shows.length)
        : tab === 'venues'
          ? groupShows(shows, 'venue').sort((a, b) => b.shows.length - a.shows.length)
          : shows;
    return (
      <SafeAreaView style={this.styles.container} edges={['top']}>
        <StatusBar
          barStyle={theme.background === lightTheme.background ? 'dark-content' : 'light-content'}
          backgroundColor={theme.background}
        />
        <FlatList
          testID="showsBrowserList"
          data={data}
          keyExtractor={(item: any) => (item?.isCatalogEntity ? item.key : getShowId(item))}
          renderItem={tab === 'shows' ? this.renderShowRow : (this.renderEntityRow as any)}
          ListHeaderComponent={this.renderHeader(shows)}
          ListEmptyComponent={this.renderEmpty}
          contentContainerStyle={this.styles.listContent}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={15}
        />
        {this.state.loading && (
          <View style={this.styles.loader} pointerEvents="none">
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        )}
      </SafeAreaView>
    );
  }
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    listContent: { paddingHorizontal: 16, paddingBottom: 120, flexGrow: 1 },
    header: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 8, marginBottom: 14 },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      marginRight: 12,
    },
    headerText: { flex: 1 },
    title: { fontSize: 22, fontWeight: '800', color: theme.foreground },
    subtitle: { fontSize: 13, color: theme.muted, marginTop: 4 },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.input,
      borderRadius: 14,
      paddingHorizontal: 12,
      height: 44,
      marginBottom: 12,
      gap: 8,
    },
    searchInput: { flex: 1, color: theme.foreground, fontSize: 14 },
    filterBlock: { marginBottom: 10 },
    filterLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, color: theme.muted, marginBottom: 6 },
    chipRow: { gap: 8, paddingRight: 16 },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 18,
      backgroundColor: theme.input,
      borderWidth: 1,
      borderColor: theme.border,
    },
    chipActive: { backgroundColor: theme.primarySoft, borderColor: theme.primary },
    chipText: { fontSize: 13, fontWeight: '600', color: theme.foreground },
    chipTextActive: { color: theme.primary },
    tabsRow: { flexDirection: 'row', backgroundColor: theme.input, borderRadius: 14, padding: 4, marginTop: 4, marginBottom: 8 },
    tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10 },
    tabActive: { backgroundColor: theme.primary },
    tabText: { fontSize: 12, fontWeight: '600', color: theme.muted },
    tabTextActive: { color: '#FFFFFF' },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
      gap: 12,
    },
    thumb: { width: 56, height: 56, borderRadius: 10, backgroundColor: theme.input },
    thumbFallback: { alignItems: 'center', justifyContent: 'center' },
    rowBody: { flex: 1 },
    rowTitle: { fontSize: 15, fontWeight: '700', color: theme.foreground },
    rowMeta: { fontSize: 12, color: theme.muted, marginTop: 3 },
    rowRight: { alignItems: 'flex-end', minWidth: 76 },
    rowDay: { fontSize: 12, fontWeight: '700', color: theme.primary },
    rowDistance: { fontSize: 11, color: theme.muted, marginTop: 3 },
    emptyView: { alignItems: 'center', paddingTop: 48, paddingHorizontal: 24 },
    emptyText: { fontSize: 14, color: theme.muted, textAlign: 'center' },
    retryBtn: { marginTop: 14, paddingHorizontal: 18, paddingVertical: 9, borderRadius: 18, backgroundColor: theme.primary },
    retryText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
    loader: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  });
