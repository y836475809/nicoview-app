import { NicoDownloader } from '#lib/nico-downloader.js';
import { NicoSearch } from '#lib/nico-search.js';
import { DialogEmitter } from './events.js';

declare module 'riot' {
  interface RiotComponent<Props = any, State = any> {
    $$(selector: string): HTMLElement[];
  }
}

global {
    // ListView
    interface ListItem {
        id: Symbol;
        marked: boolean;
    }
    interface ListViewProps {
        items: ListItem[];
        actions: ListViewAcitons;
    } 
    interface ListViewState {
        items: ListItem[];
        selectedIndex: number|null;
    } 
    type ListViewBase = import('riot').RiotComponent<ListViewProps, ListViewState>;
    interface ListViewCustom extends ListViewBase {
        timerId: NodeJS.Timeout|undefined;

        getListItemElem(index: number): HTMLElement;
        moveItem(fromIndex: number, toIndex: number): void;
        showContextMenu(e: Event, index: number): void;
        getItemIconClass(index: number): string;
        onItemClick(e: MouseEvent, index: number): void;
        onItemKeyDown(e: KeyboardEvent, index: number): void;
        onItemDelete(index: number): void;
    }
    type ListViewComponent = Partial<ListViewCustom> & ThisType<ListViewCustom>;

    // bookmark
    type BookmarkState = {
    } & ListViewLogicState<BookmarkItem>;
    type BookmarkBase = import('riot').RiotComponent<
        {}, 
        BookmarkState>;
    interface BookmarkCustom extends BookmarkBase, 
            ListViewLogic<BookmarkItem> {
        getTitle(item: BookmarkItem): string;
        loadItems(): Promise<void>;    
    };
    type BookmarkComponent = Partial<BookmarkCustom> 
        & ThisType<BookmarkCustom>;

    // Library
    interface LibraryViewProps {
    } 
    type LibraryViewState = {
        num_filtered_items: number;
        num_items: number;
        searchIconActive: boolean;
        dialogEmitter: DialogEmitter;
    } & ListViewLogicState<LibrarySearchItem> 
      & GridTableLogicState;
    type LibraryViewBase = import('riot').RiotComponent<LibraryViewProps, LibraryViewState>;
    interface LibraryViewCustom extends LibraryViewBase,
            ListViewLogic<LibrarySearchItem>, 
            GridTableLogic<LibraryItem> {
        onGridContextMenu(id: string): void;

        loadItems(): Promise<void>;
        play(item: LibraryItem, online: boolean): Promise<void>;

        getSearchInputElem(): HTMLInputElement;
        getSearchInputValue(): string;
        setSearchInputValue(value: string): void;
   
        filterItems(words: string[]): void;
        onkeydownSearchInput(e: Event): void;
        onclickShowAll(e: Event): void;
        onclickSaveSearch(): void;
        deleteLibraryData(video_ids: string[]): Promise<void>;
        convertVideo(video_id: string): Promise<void>;
    }
    type LibraryViewComponent = 
        Partial<LibraryViewCustom> & ThisType<LibraryViewCustom>;

     
    // ListViewLogic
    interface ListViewAcitons {
        click: (index: number) => void;
        delete: (index: number) => void;
        move: (fromIndex: number, toIndex: number) => void;
        changeMark: (index: number, marked: boolean) => void;
        getIconClass: (index: number) => string;
        itemUpdated: () => void;
    }
    interface ListViewLogicState<T> {
         parentItems: T[]   
    }
    interface ListViewLogic<T> {
        state: ListViewLogicState<T>
        listActions: ListViewAcitons;
        onBeforeMount(props: any):void;
    }

    // GridTableLogic
    type cmdActions = 'play'|'playOnline'|'stack'|'bookmark'|'download'|'copyVideoUrl';
    type cmdTarget = 'videoId'|'title'|'thumbnailUrl';
    interface GridTableLogicState {
        columns: GridTableColumn[],
        tableRows: GridTableItem[],   
    }
    interface GridTableLogic<T> {
        state: GridTableLogicState,
        gridTableItems: Map<string, T>;

        getGridItem(id: string): T|undefined;
        getGridItemInfos(id: string): string[];
        getDateString(dateNumber: number): string;

        getCmdParam(item: T, target: cmdTarget): string;
        cmdButtonClick(id: string, action: cmdActions): void;
    }

    // nico search
    interface NicoSearchViewProps {
    } 
    type NicoSearchViewState = {
        pagination: {
            currentPageNum: number;
            totalPageNum: number;
            searchHitNum: number;
        };
        searchParams: {
            sortKind: NicoSortKind;
            sortOrder: NicoSortOrder;
            target: NicoTarget;
        };
        dialogEmitter: DialogEmitter;
        dummyId: string;
    } & ListViewLogicState<NicoSearchItem> 
      & GridTableLogicState;
    type NicoSearchViewBase = import('riot').RiotComponent<
        NicoSearchViewProps, 
        NicoSearchViewState>;
    interface NicoSearchViewCustom extends NicoSearchViewBase, 
            ListViewLogic<NicoSearchItem>, 
            GridTableLogic<NicoSearchResultGridItem> {
        nico_search: NicoSearch|null;
        doSearch: boolean;
        nicoSearchSelects: {
            sortKinds: {label: string; value: NicoSortKind}[];
            sortOrders: {label: string; value: NicoSortOrder}[];
            targets: {label: string; value: NicoTarget}[];
        };

        getGridItemInfos(id: string): string[];
        onGridContextMenu(id: string): Promise<void>;

        onChangeSearchSortKind(value: NicoSortKind): void;
        onChangeSearchSortOrder(value: NicoSortOrder): void;
        onChangeSearchTarget(value: NicoTarget): void;
        getNicoSearchParams(): NicoSearchParams;
        setNicoSearchParams(item:NicoSearchItem ): void;
        onChangePageInput(e: Event): void;
        onMovePage(move: number): void;
        
        loadItems(): Promise<void>;
        getSearchInputElem(): HTMLInputElement;
        canSearch(): boolean;
        search(): void;
        onCancelSearch(): void;
        setData(searchResult: NicoSearchResultItem): void;
        onclickSearch(): void;
        onkeydownInput(e: KeyboardEvent): void;
        onclickAddSearch(): void;
    };
    type NicoSearchViewComponent = Partial<NicoSearchViewCustom> 
        & ThisType<NicoSearchViewCustom>;
 
    // history
    type HistoryViewState = {
    } & GridTableLogicState;
    type HistoryViewBase = import('riot').RiotComponent<{}, GridTableLogicState>;
    interface HistoryViewCustom extends HistoryViewBase, GridTableLogic<HistoryItem> {
        initGridTable(): void;
        loadItems(): void;
        addData(item: HistoryItem): Promise<void>;
    }
    type HistoryViewComponent = Partial<HistoryViewCustom> 
        & ThisType<HistoryViewCustom>;

    // download
    type DownloadViewState = {
        dl_disabled: string;
        schedule: DownloadSchedule;
    } & GridTableLogicState;
    type DownloadViewBase = import('riot').RiotComponent<{}, DownloadViewState>;
    interface DownloadViewCustom extends DownloadViewBase, GridTableLogic<DownloadItem> {
        nicoDownloader: NicoDownloader|null;
        scheduled_task: ScheduledTask;
        downloading: boolean;
        isCancel: boolean;
        stateMessageMap: Map<string, string>;

        onGridContextMenu(id: string): Promise<void>;
        initSchedule(): Promise<void>;
        onChangeSchedule(hour: number, minute: number, enable: boolean): void
        getDownloadState(id: string): string;
        updateDownloadState(videoId: string, messgae: string, state: DownloadState): void;
        initGridTable(): void;
        loadItems(): Promise<void>;
        onclickStartDownload(e: Event): Promise<void>;
        onclickStopDownload(e: Event): void;
        onclickClearDownloadedItems(): void;
        onChangeDownloadItem(): Promise<void>;

        addDownloadItem(item: DownloadItem): Promise<void>;
        deleteDownloadItem(videoId: string): Promise<void>;
        clearDownloadItems(): Promise<void>;
        wait(wait_time: number, video_id: string, do_cancel: ()=>Promise<boolean>): Promise<void>;
        startDownload(): Promise<void>;
    }
    type DownloadViewComponent = Partial<DownloadViewCustom> 
        & ThisType<DownloadViewCustom>;
    
    // mylist
    interface MylistViewProps {
    } 
    type MylistViewState = {
        isCurrentFav: boolean;
        mylistDescription: string;
        dialogEmitter: DialogEmitter;
    } & ListViewLogicState<MyListItem> 
      & GridTableLogicState;
    type MylistViewBase = import('riot').RiotComponent<
        MylistViewProps, 
        MylistViewState>;
    interface MylistViewCustom extends MylistViewBase, 
            ListViewLogic<MyListItem>, 
            GridTableLogic<MyListVideoItem> {
        getGridItemInfos(id: string): string[];
        
        loadItems(): Promise<void>;

        getInputMylistId(): string;
        setInputMylistId(mylistId: string): void;
        hasMylistIdListItem(mylistId: string): boolean;

        getMylistPage(mylistId: string): Promise<MyListPage|null>;
        setMylistPage(mylistPage: MyListPage): Promise<void>;
        addMylistitem(item: MyListItem): Promise<void>;

        onkeydownMylistInput(e: KeyboardEvent): Promise<void>;
        onclickAddMylistItem(): Promise<void>;
    };
    type MylistViewComponent = Partial<MylistViewCustom> 
        & ThisType<MylistViewCustom>;

    // stack
    type StackViewState = {
        items: StackListItem[];
        isRemoving: symbol|null;
    }
    type StackViewBase = import('riot').RiotComponent<{}, StackViewState>;
    interface StackViewCustom extends StackViewBase {
        loaditems(): Promise<void>;
        getTime(index: number): string;
        saveStackItems(): Promise<void>;
        addItem(item: StackItem): Promise<void>;

        onclickItem(index: number): void;
        onclickDelete(index: number): void;
        handleAnimationEnd(e: Event, targetItem: StackListItem): void;
    }
    type StackViewComponent = Partial<StackViewCustom> 
        & ThisType<StackViewCustom>;

    // setting
    type SettingViewBase = import('riot').RiotComponent<{}, {}>;
    interface SettingViewCustom extends SettingViewBase {
        setInputValue(selector: string, value: string): void;
        getInputValue(selector: string): string;
        setCheckValue(selector: string, value: boolean): void;
        setupConfigValues(): Promise<void>;
        
        onclickSelectDataDir(): Promise<void>;
        onclickSelectDownloadDir(): Promise<void>;
        onclickSelectffmpegPath(): Promise<void>;
    }
    type SettingViewComponent = Partial<SettingViewCustom> 
        & ThisType<SettingViewCustom>;

    // Grid
    interface GridTableRow {
        id: string;
        index: number;
        top: number;
        data: GridTableItem;
    }
    interface GridTableProps {
        columns: GridTableColumn[];
        rows: GridTableItem[];
        rowHeight: number;
        viewportHeight: number;
        bufferCount: number;
        scrollPosReset: boolean;
        onContextMenu: (id: string) => void;
    }
    interface GridTableState {
        totalHeight: number;
        scrollTop: number;
        columns: GridTableColumn[];
        visibleRows: GridTableRow[];
        selectedId: string|null;
    }
    type GridTableBase = import('riot').RiotComponent<GridTableProps, GridTableState>;
    interface GridTablewCustom extends GridTableBase {
        lastRows: GridTableItem[];
        resizeObserver: ResizeObserver;
        scrollAnimationFrame: number|null;
        onItemClick: (id: string) => void;
        onContextMenu: (event: Event, id: string) => void;
        onScroll: (event: Event) => void;
        updateVisibleRows: (props: GridTableProps, state: GridTableState, viewportHeight: number) => void;
    }
    type GridTablewComponent = Partial<GridTablewCustom> & ThisType<GridTablewCustom>;
}
