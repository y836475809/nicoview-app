import * as cheerio from 'cheerio';
import { fetchGet, fetchPost } from "#lib/nico-fetch.js";
import { getWatchURL } from "#lib/nico-url.js";
import { fetchContentUrl } from "#lib/nico-fetch.js";

/**
 * コメント(json)を古いフォーマットに変換する
 * @param {NvCommentResponse} nv_commnets 
 * @returns {CommentChat[]}
 */
const convToLegacyComments = (nv_commnets) => {
    /** @type {CommentChat[]} */
    const legacyComments = [];
    const threads = nv_commnets.data.threads;
    threads.forEach(thread => {
        const comments = thread.comments;
        comments.forEach(commnet => {
            legacyComments.push(convToLegacyComment(commnet));
        });
    });
    return legacyComments;
};

/**
 * コメント(json)を古いフォーマットに変換する
 * @param {NvComment} nv_commnet
 * @returns {CommentChat}
 */
const convToLegacyComment = (nv_commnet) => {
    const date_sec = Math.floor(Date.parse(nv_commnet.postedAt) / 1000);
    const cmds = nv_commnet.commands.join(" ");
    return {
        chat: {
            no: nv_commnet.no,
            vpos: nv_commnet.vposMs/10,
            date: date_sec,
            user_id: nv_commnet.userId,
            mail: cmds.toLowerCase(),
            content: nv_commnet.body
        }
    };
};

export class NicoAPI {
    getVideo(){
        return this._thumbInfo?.video;
    }

    isDeletedVideo(){
        return this._thumbInfo?.is_deleted;
    }

    getDomand(){
        return this._domand;
    }

    getwatchTrackId(){
        return this._watch_track_id;
    }
    
    getaccessRightKey(){
        return  this._domand?.accessRightKey;
    }

    getThumbInfo() {
        return this._thumbInfo;
    }

    getTags(){
        return this._thumbInfo?.tags || [];
    }

    getOwner(){
        return this._thumbInfo?.owner;
    }

    getNvComment(){
        return this._nvComment;
    }

    /**
     * 
     * @param { ContentData } contentData 
     */
    parse(contentData){
        // this._api_data = api_data.$watchV4.data;
        /** @type {ContentData} */
        this._api_data = contentData;
        const video = this._api_data.video;
        const owner = this._api_data.owner;

        /** @type {VideoTag[]} */
        const tags = this._api_data.tag.items.map((item, index) => {
            return {
                id: `${index}`,
                name: item.name,
                isLocked: item.isLocked
            };
        });

        /** @type {ThumbInfo} */
        this._thumbInfo = {
            video: {
                video_id: video.id,
                description:  video.description,
                duration: video.duration,
                thumbnailURL: video.thumbnail.url,
                largeThumbnailURL: video.thumbnail.largeUrl,
                mylistCount: video.count.mylist,
                postedDateTime: video.registeredAt,
                title: video.title,
                video_type: "mp4",
                viewCount: video.count.view
            },
            tags: tags,
            thread: {
                commentCount: video.count.comment
            },
            owner: {
                id: owner.id,
                nickname: owner.nickname,
                iconURL: owner.iconURL
            },
            is_deleted: video.isDeleted,
            is_economy: false
        };

        const threads = this._api_data.comment.threads;
        this._owner_threads = threads.filter(thread => thread.isActive && thread.isOwnerThread);
        this._user_threads = threads.filter(thread => thread.isActive && !thread.isOwnerThread);
        this._nvComment = this._api_data.comment.nvComment;

        this._domand = this._api_data.media.domand;
        this._watch_track_id = this._api_data.client.watchTrackId;
    }

    validate(){
        if(this._typeOf(this._api_data)!="object"){
            return false;
        }

        if(this._typeOf(this._video)!="object"){
            return false;
        } 

        if(this._typeOf(this._owner_threads)!="array"){
            return false;
        }

        if(this._typeOf(this._user_threads)!="array"){
            return false;
        }
        
        if(this._typeOf(this._owner)!="object"){
            return false;
        }   
        return true;
    }

    _typeOf(obj) {
        const toString = Object.prototype.toString;
        return toString.call(obj).slice(8, -1).toLowerCase();
    }
}

export class NicoWatch {
    constructor() { 
        /** @type {AbortController?} */
        this._abort = null;
    }

    cancel(){   
        if (this._abort) {
            this._abort.abort();
        }
    }

    async watch(video_id){
        const url = getWatchURL(video_id);
        this.cancel();
        this._abort = new AbortController();
        const res = await fetchGet(url, this._abort.signal);
        const body = await res.text();
        const $ = cheerio.load(body);
        const content = $("head > meta[name='server-response']").attr("content");
        if(!content){
            throw new Error("not find api-data");
        }
        /** @type {ContentResponse} */
        const contentResponse = JSON.parse(content);
        const nico_api = new NicoAPI();
        nico_api.parse(contentResponse.data.response);

        return { nico_api }; 
    }
}

export class NicoComment {
    /**
     * 
     * @param {NicoAPI} nico_api 
     */
    constructor(nico_api) {
        /** @type {NicoAPI} */
        this._nico_api = nico_api;
        /** @type {AbortController?} */
        this._abort = null;
    }

    cancel() {
        this._abort?.abort();
    }

    async getComment() {
        const nvCommnetResponse = await this._post();
        const chats = convToLegacyComments(nvCommnetResponse);
        return chats;
    }

    /**
     * 
     * @returns {Promise<NvCommentResponse>}
     */
    async _post(){
        const nvComment = this._nico_api.getNvComment();
        if(!nvComment){
            throw new Error("getNvComment is undefined");
        }
        const post_data = {
            "params": nvComment.params,
            "additionals": {},
            "threadKey": nvComment.threadKey
        };
        const url = `${nvComment.server}/v1/threads`;
        const headers = new Headers([
            ['X-Frontend-Id', '6'],
            ['X-Frontend-Version', '0'],
        ]);
        this.cancel();
        this._abort = new AbortController();
        const res = await fetchPost(url, headers, post_data, this._abort);
        return await res.json();
    }
}

export class NicoThumbnail {
    constructor() { 
        /** @type {AbortController?} */
        this._abort = null;
    }
    cancel(){
        if (this._abort) {
            this._abort.abort();
        }
    }  
    async getThumbImg(url){
        this.cancel();
        this._abort = new AbortController();   
        const res = await fetchGet(url, this._abort.signal);
        const arrsyBuf = await res.arrayBuffer();
        return arrsyBuf;
    }
}

export class NicoPlayData {
    /**
     * 
     * @param {string} videoId 
     */
    constructor(videoId){
        this._videoId = videoId;
    }

    cancel(){
        this._nico_watch?.cancel();
        this._nico_comment?.cancel(); 
        this._nicoThumbnail?.cancel();
    } 

    async watch(){
        this._nico_watch = new NicoWatch();
        const { nico_api } = await this._nico_watch.watch(this._videoId);  
        this._nico_api = nico_api;
    }

    async getSourceUrl(){
        if(!this._nico_api){
            throw new Error(`nico_api is null, videoId=${this._videoId}`);
        }
        const video_id = this._videoId;
        const domand = this._nico_api?.getDomand();
        const watchTrackId = this._nico_api?.getwatchTrackId();
        const accessRightKey = this._nico_api?.getaccessRightKey();
        const url = await fetchContentUrl(video_id, watchTrackId, accessRightKey, domand);
        return url; 
    }

    async getCommentChats(){
        if(!this._nico_api){
            throw new Error(`nico_api is null, videoId=${this._videoId}`);
        }
        this._nico_comment = new NicoComment(this._nico_api);
        const comments = await this._nico_comment.getComment();
        comments.sort((a, b) => {
            if (a.chat.vpos < b.chat.vpos) return -1;
            if (a.chat.vpos > b.chat.vpos) return 1;
            return 0;
        });
        return comments;
    }

    async getThumbInfo(){ 
        if(!this._nico_api){
            throw new Error(`nico_api is null, videoId=${this._videoId}`);
        }
        const thumb_info = this._nico_api.getThumbInfo();
        return thumb_info;
    }

    async getThumbnailUrl(){
        const largeUrl = this._nico_api?.getVideo()?.largeThumbnailURL;
        return largeUrl;
    } 

    async getThumbnailBuffer(){
        const largeUrl = this._nico_api?.getVideo()?.largeThumbnailURL;
        if(!largeUrl){
            throw new Error(`ThumbnailURL is null, videoId=${this._videoId}`);
        }
        this._nicoThumbnail = new NicoThumbnail();
        const body = await this._nicoThumbnail.getThumbImg(largeUrl);
        return body;
    } 
}
