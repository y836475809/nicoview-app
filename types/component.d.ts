import { DialogEmitter } from './events.js';

declare module 'riot' {
  interface RiotComponent<Props = any, State = any> {
    $$(selector: string): HTMLElement[];
  }
}

global {
    interface ListItem {
        id: Symbol;
    }
    interface ListViewProps {
        items: ListItem[];
        actions: {
            click: (index: number) => void;
            delete: (index: number) => void;
            move: (index1: number, index2: number) => void;
        };
    } 
    interface ListViewState {
        items: ListItem[];
        selectedIndex: number|null;
    } 
    type ListViewBase = import('riot').RiotComponent<ListViewProps, ListViewState>;
    // type ListViewBase = bb<ListViewProps, ListViewState>;
    interface ListViewCustom extends ListViewBase {
        moveFromTop: number;
        moveToIndex: number|null;
        getListItemElem(index: number): HTMLElement;
        moveItem(fromIndex: number, toIndex: number): void;
        showContextMenu(e: Event, index: number): void;
        onItemClick(index: number): void;
        onItemDelete(index: number): void;
    }
    type ListViewComponent = Partial<ListViewCustom> & ThisType<ListViewCustom>;


    interface ListViewAcitons {
        click: (index: number) => void;
        delete: (index: number) => void;
        move: (index1: number, index2: number) => void;
    }

    interface LibraryViewProps {
    } 
    interface LibraryViewState {
        num_filtered_items: number;
        num_items: number;
        dialogEmitter: DialogEmitter;
        parentItems: LibrarySearchItem[];
        // gridData:any;
    } 
    type LibraryViewBase = import('riot').RiotComponent<LibraryViewProps, LibraryViewState>;
    interface LibraryViewCustom extends LibraryViewBase {
        listActions: ListViewAcitons;
        search_targets: {title:string, id:string}[];
        // nico_grid_obs: any;

        itemClick(index: number): void;
        itemDelete(index: number): void;
        itemMove(index1: number, index2: number): void;
        loadItems(): Promise<void>;
        play(item: LibraryItem, online: boolean): Promise<void>;
        setSearchTargets(target_ids: string[]): void;
        getSearchTargetElm(target_id: string): HTMLInputElement;
        getSearchTargetElmID(id: string): string;
        getSearchTargetIDs(): string[];
        getSearchInputElm(): HTMLInputElement|null;
        getSearchTargetEnable(): boolean;
        setSearchTargetEnable(enable: boolean): void;
        filterItems(query: string, target_ids: string[]): void;
        onclickSearch(e: Event): void;
        onclickToggleSearchTargets(e: Event): void;
        onkeydownSearchInput(e: Event): void;
        onclickShowAll(e: Event): void;
        onclickSaveSearch(): void;
        loadLibraryItems(items: LibraryItem[]): Promise<void>;
        deleteLibraryData(video_ids: string[]): Promise<void>;
        convertVideo(video_id: string): Promise<void>;
    }
    type LibraryViewComponent = Partial<LibraryViewCustom> & ThisType<LibraryViewCustom>;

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
        resizeObserver: ResizeObserver;
        scrollAnimationFrame: number|null;
        onItemClick: (id: string) => void;
        onContextMenu: (event: Event, id: string) => void;
        onScroll: (event: Event) => void;
        updateVisibleRows: (props: GridTableProps, state: GridTableState, viewportHeight: number) => void;
    }
    type GridTablewComponent = Partial<GridTablewCustom> & ThisType<GridTablewCustom>;

}
