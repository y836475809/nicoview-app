
// 再生履歴
interface HistoryItem {
    thumb_img: string;
    video_id: string;
    title: string;
    play_date: number;
}

type DownloadState = 'wait'|'downloading'|'complete'|'skip'|'cancel'|'error';

// ダウンロード
interface DownloadItem {
    video_id: string;
    title: string;
    // TODO
    // state: 'wait'|'run'|'complete'|'error';
    state: DownloadState;
    thumb_img: string;
}

interface DownloadResult {
    message: string;
    state: DownloadState;
    libraryItem?: LibraryItem;
}

interface DownloadSchedule {
    hour: number;
    minute: number;
    enable: boolean;
}

// ダウンロード済みデータ
interface DownloadedNicoData {
    thumbInfo: ThumbInfo,
    thumbnailBuffer: ArrayBuffer,
    commentChats: CommentChat[],
    video: {
        name: string;
        localManifest: string;
    };
    audio: {
        name: string;
        localManifest: string;
    };  
}

/**
 *  ダウンロード完了時に通達されるダウンロードデータ
 * @typedef {Object} DownloadedItem 
 * @property {string} data_type json or xml
 * @property {string} dirpath
 * @property {string} video_id
 * @property {string} title
 * @property {string} video_type
 * @property {boolean} is_economy
 * @property {number} play_time
 * @property {number} pub_date
 * @property {string[]} tags
 * @property {boolean} is_deleted
 * @property {string} thumbnail_size S or L
 */
 
 

// mylistの見出し
interface MyListItem {
    title: string;
    mylist_id: string;
    creator: string;
    marked?: boolean;
}

// mylistの動画
interface MyListVideoItem {
    no: number;
    title: string;
    video_id: string;
    link: string;
    description: string;
    thumb_img: string;
    length: string;
    date: string;
}

// mylist
interface MyListPage {
    title: string;
    mylist_id: string;
    link: string;
    creator: string;
    description: string;
    items: MyListVideoItem[];
}

type NicoSortKind = 'startTime'|'viewCounter'|'commentCounter';
type NicoSortOrder = '-'|'+';
type NicoTarget = 'tag'|'keyword';

interface NicoSearchParams {
    query: string;
    sortKind: NicoSortKind;
    sortOrder: NicoSortOrder;
    target: NicoTarget;
}

interface NicoSearchItem {
    title: string;
    query: string;
    sort_name: NicoSortKind;
    sort_order: NicoSortOrder;
    search_target: NicoTarget;
    marked: boolean;
}

interface NicoSearchResponse {
    meta: {
        status: number;
        totalCount: number;
        id: string;
    };
    data: {
        thumbnailUrl: string;
        contentId: string;
        title: string;
        tags: string;
        viewCounter: number;
        commentCounter: number;
        lengthSeconds: number;
        startTime: string;
    }[];
}

// ニコニコ動画検索結果の検索数、ページ数情報
interface NicoSearchResultPageItem {
    page_num: number;
    total_page_num: number;
    search_result_num: number;
}

// ニコニコ動画検索結果の動画情報
interface NicoSearchResultVideoItem {
    thumbnailUrl: string;
    contentId: string;
    title: string;
    viewCounter: number;
    commentCounter: number;
    lengthSeconds: number;
    startTime: string;
    tags: string;
}

interface NicoSearchResultGridItem {
    thumbnailUrl: string;
    videoId: string;
    title: string;
    viewCounter: number;
    commentCounter: number;
    playTime: number;
    pubAt: string;
    tags: string[];
}

// ニコニコ動画検索結果
interface NicoSearchResultItem {
    page_ifno: NicoSearchResultPageItem;
    list: NicoSearchResultVideoItem[];
}

/**
 * 動画更新結果
 * @typedef {Object} NicoUpdateResult 
 * @property {string} video_id
 * @property {{}} props
 * @property {boolean} update_thumbnail
 */


// ブックマーク
interface BookmarkItem {
    title: string;
    video_id: string;
    time: number;
    marked: boolean;
}


// 後で見る(スタック)
interface StackItem {
    title: string;
    video_id: string;
    thumb_img: string;
    time: number;
}

// 後で見る(スタック)の表示用
interface StackListItem extends StackItem {
    id: symbol;
}

/**
 * ニコニコ動画コメントのスレッド情報
 * @typedef {Object} CommentThreadItem
 * @property {number} [fork]
 * @property {number} last_res 
 * @property {number} resultcode 
 * @property {number} revision
 * @property {number} server_time
 * @property {string} thread 
 * @property {string} ticket 
 */

/**
 * 動画コメント
 * @typedef {Object} CommentItem
 * @property {number} [id] 順番 コメントリスト表示時に追加される
 * @property {number} [anonymity] 未使用
 * @property {string} content 本文
 * @property {number} date
 * @property {number} [date_usec] 未使用 
 * @property {string} mail
 * @property {number} no
 * @property {string} [thread] 未使用
 * @property {string} user_id
 * @property {number} vpos
 */

/**
 * @typedef {Object} CommentThreadData
 * @property {CommentThreadItem} thread 
 */

/**
 * @typedef {Object} CommentChatData
 * @property {CommentItem} chat
 */

/**
 * 動画に流れるコメント要素
 * @typedef {Object} CommentElm
 * @property {string} content 本文 
 * @property {number} duration
 * @property {number} no
 * @property {string} user_id
 * @property {number} vpos
 * @property {string} type ue:固定、上に表示 shita:固定、下に表示 naka:流れる
 * @property {string} color 文字色
 * @property {string} font_size フォントサイズ
 */

// 動画タグ
interface VideoTag {
    // id: string;
    isLocked: boolean
    name: string;
}


// ニコニコ動画情報
// 動画情報
interface ThumbVideo {
    description: string;
    duration: number;
    largeThumbnailURL: string;
    mylistCount: number;
    postedDateTime: string;
    thumbnailURL: string;
    title: string;
    video_id: string;
    video_type: string;
    viewCount: number;
}


// ニコニコ動画情報
// オーナー、タグ、動画情報
interface ThumbInfo {
    owner: Owner;
    tags: VideoTag[];
    thread:{
        commentCount:number;
    };
    video: ThumbVideo;
    is_deleted: boolean;
    is_economy: boolean;
}

interface Chat {
  content: string;
  date: number;
  mail: string;
  no: number;
  user_id: string;
  vpos: number;
  deleted?: number;
}

interface CommentChat {
  chat: Chat;
}

/**
 * 動画再生で使用するオプション
 * @typedef {Object} VideoOption 
 * @property {boolean} [is_online] true:オンライン再生を優先
 * @property {boolean} [is_saved] true:動画保存済み
 * @property {number} [time] 再生開始時間(sec)
 */

/**
 * ビデオ要素に設定する値
 * @typedef {Object} VideoElemProp
 * @property {string} src 動画url
 * @property {string} type 動画形式
 */

/**
 * 動画再生情報
 * @typedef {Object} PlayData
 * @property {VideoElemProp} video_elem_prop ビデオ要素に設定する値
 * @property {CommentItem[]} comments 動画コメント
 * @property {VideoOption} video_option 再生状態
 */

/**
 * 現在再生中の動画情報
 * 再読み込み、ブックマーク、「後で見る」を実行に情報
 * @typedef {Object} CurrentPlayVideo 
 * @property {string} video_id
 * @property {string} title
 * @property {string} thumbnailURL
 * @property {boolean} online
 */

/**
 * コメント表示の設定
 * @typedef {Object} CommentConfig
 * @property {boolean} auto_sync_checked true:動画時間にコメント同期
 * @property {number} auto_sync_interval 同期チェック間隔(sec)
 * @property {number} auto_sync_threshold 同期ずれ時間閾値(sec) 同期チェック時これ以上ずれていたら同期調整する
 * @property {number} fps コメントfps, 大きいほど動きが滑らか
 * @property {boolean} do_limit true:一分間に表示するコメント数を制限する
 * @property {number} duration_sec コメント表示時間
 */


// NG comment item
interface NGCommentItem {
    type: 'text'|'user_id';
    value: string;
}


/**
 * NicoGrid SortParam
 * @typedef {Object} NicoGridSortParam
 * @property {string} id
 * @property {boolean} asc
 * @property {boolean} enable
 */

/**
 * NicoGrid columns state
 * @typedef {Object} NicoGridColumnsState
 * @property {string} id
 * @property {number} width
 */

/**
 * NicoGrid options
 * @typedef {Object} NicoGridOptions
 * @property {Number} [header_height]
 * @property {Number} [row_height] 
 * @property {NicoGridSortParam} [sort_param]
 * @property {string[]} [filter_target_ids]
 * @property {Number} [img_cache_capacity]
 * @property {Number} [view_margin_num]
 */


interface ConfigColumn {
    id: string;
    width: number;
};

interface WindowState {
    x: number;
    y: number;
    width: number;
    height: number;
    maximized: boolean;
}

interface AppConfig {
    data_dir: string|null;
    log: {
        level: string;
    };
    open_devtools: boolean;
    mouse_gesture: {
        search_page_back_page: string;
        search_page_forward_page: string;
        all_page_show_player: string;
    };
    user_icon_cache: boolean;
    ffmpeg_path: string|null;
    use_mouse_gesture: boolean;
    main: {
        window: {
            state: WindowState;
        };
    };
    player: {
        infoview_width: number;
        sync_comment: boolean;
        volume: number;
        window: {
            state: WindowState;
        };
        infoview_show: boolean;
        contextmenu: {
            history_num: number;
            stack_num: number;
        };
    };
    download: {
        dir: string|null;
        schedule: {
            hour: number;
            minute: number;
            enable: boolean;
        };
        wait_time: number;
    };
    search: {
        condition: {
            search_target: {
                target: string;
            };
            sort: {
                name: string;
                order: string;
            };
            api: string;
        };
    };
    comment: {
        auto_sync_checked: boolean;
        auto_sync_interval: number;
        auto_sync_threshold: number;
        fps: number;
        duration_sec: number;
        do_limit: boolean;
    };
    nndd: {
        librarydb: boolean;
        history: boolean;
        mylist: boolean;
        nglist: boolean;
        searchitems: boolean;
        system_path: string|null;
    };
    nico_grid_library: {
        columns: ConfigColumn[];
    };
    player_comment_nico_grid: {
        columns: ConfigColumn[];
    };
    player_ng_comment_nico_grid: {
        columns: ConfigColumn[];
    }
    download_nico_grid: {
        columns: ConfigColumn[];
    };
    mylist_nico_grid: {
        columns: ConfigColumn[];
    };
    library_nico_grid: {
        columns: ConfigColumn[];
        sort_param: {
            id: string;
            asc: boolean;
            enable: boolean;
        };
    };
    history_nico_grid: {
        columns: ConfigColumn[];
    };
    search_nico_grid: {
        columns: ConfigColumn[];
    };
};

interface HistoryItem {
    thumb_img: string;
    video_id: string;
    title: string;
    play_date: number;
    time: number;
};

const Status = {
  wait: 0,
  downloading: 1,
  complete: 2,
  error: 3
} as const;

interface DownloadItem {
 video_id: string;
 title: string;
 state: Status;
 thumb_img: string;
};

interface LibraryItem {
    data_type: 'json'|'xml';
    title: string;
    video_id: string;
    video_type: string;
    dirpath_id: string;
    dirpath: string;
    common_filename: string;
    thumbnail_size: 'L'|'S';
    thumb_img : string;
    modification_date: number;
    creation_date: number;
    pub_date: number;
    last_play_date: number;
    play_count: number;
    play_time: number;
    tags: string[];
    is_economy: boolean;
    is_deleted: boolean;
}

// ライブラリ検索条件
interface LibrarySearchItem {
    title: string;
    query: string;
    target_ids: string[];
    marked: boolean;
}

interface PlayData {
    sourceUrl: string;
    thumbInfo: ThumbInfo;
    commentChats: CommentChat[];
}

type StoreMap = {
    'bookmark': BookmarkItem;
    'download': DownloadItem;
    'history': HistoryItem;
    'library-search': LibrarySearchItem;
    'mylist': MyListItem;
    'nglist': NGCommentItem;
    'nico-search': NicoSearchItem;
    'stack': StackItem;
}

interface GridTableColumn {
    key: string;
    label: string;
    width: number;
}

interface GridTableItem {
    id: string;
    saved?: boolean;
    download?: boolean;
}

interface IpcResult<T> {
    result?: T;
    error?: {
        name: string;
        message: string;
        stack: string;  
    };
}

interface IpcError {
    name: string;
    message: string;
    stack: string;
}
