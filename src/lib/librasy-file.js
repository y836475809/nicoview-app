import fs from 'fs';
import path  from 'path';
import * as cheerio from 'cheerio';
import { toTimeSec } from "#lib/time-format.js";

export class LibraryJsonFiles {
    /**
     * 
     * @param {string} dirPath 
     * @param {string} videoId 
     * @param {string} name 
     * @param {'filename'|'title'} nameType 
     * @param {'L'|'S'} thumbnailSize 
     */
    constructor(dirPath, videoId, name, nameType, thumbnailSize){
        this._dirPath = dirPath;
        this._videoType = 'mp4';
        this._filename = name;
        if(nameType === 'filename'){
            this._filename = name;
        }
        if(nameType === 'title'){
            this._filename = titleToFilename(name);;
        }
        this._commonFilename = `${this._filename} - [${videoId}]`;
        this._thumbnailSize = thumbnailSize;
    }

    /**
     * 
     * @returns {Promise<CommentChat[]>}
     */
    async getCommentChats(){
        const filePath = this.commentsPath;
        const text = await fs.promises.readFile(filePath, 'utf-8');
        /** @type {any[]} */
        const cts = JSON.parse(text);
        /** @type {CommentChat[]} */
        const cs = cts.filter(o=>Object.hasOwn(o, 'chat'))
        // .map(o => o.chat)
            .filter(c => !Object.hasOwn(c.chat, 'deleted'));
        return cs;
    }

    /**
     * 
     * @returns {Promise<ThumbInfo>}
     */
    async getThumbInfo(){
        const filePath = this.thumbInfoPath;
        const text = await fs.promises.readFile(filePath, 'utf-8');
        const thumbInfo = JSON.parse(text);
        return thumbInfo;
    }

    get filename(){
        return this._filename;
    }

    get videoPath(){
        return path.join(this._dirPath, `${this._commonFilename}.${this._videoType}`);
    }
    
    get thumbImgPath(){
        let ext = '[ThumbImg].L.jpeg';
        if(this._thumbnailSize === 'S'){
            ext = '[ThumbImg].jpeg';
        }
        return path.join(this._dirPath, `${this._commonFilename}${ext}`);
    }
    
    get commentsPath(){
        return path.join(this._dirPath, `${this._commonFilename}[Comment].json`);
    }

    get thumbInfoPath(){
        return path.join(this._dirPath, `${this._commonFilename}[ThumbInfo].json`);
    }
}

export class LibraryXmlFiles {
    /**
     * 
     * @param {string} dirPath
     * @param {string} videoId  
     * @param {string} filename 
     * @param {string} videoType 
     */
    constructor(dirPath, videoId, filename, videoType){
        this._dirPath = dirPath;
        this._commonFilename = `${filename} - [${videoId}]`;
        this._videoType = videoType;
    }

    /**
     * 
     * @returns {Promise<CommentChat[]>}
     */
    async getCommentChats(){
        const text = await fs.promises.readFile(this.commentsPath, 'utf-8');
        const chats = parseXmlCommentChats(text);
        const ownerText = await fs.promises.readFile(this.ownerCommentsPath, 'utf-8');
        const ownerChats = parseXmlCommentChats(ownerText);
        return [...chats, ...ownerChats];
    }

    /**
     * 
     * @returns {Promise<ThumbInfo>}
     */
    async getThumbInfo(){
        const filePath = this.thumbInfoPath;
        const text = await fs.promises.readFile(filePath, 'utf-8');
        const thumbInfo = parseXmlThumbInfo(text);
        return thumbInfo;
    }

    get videoPath(){
        return path.join(this._dirPath, `${this._commonFilename}.${this._videoType}`);
    }
    
    get thumbImgPath(){
        return path.join(this._dirPath, `${this._commonFilename}[ThumbImg].jpeg`);
    }
    
    get commentsPath(){
        return path.join(this._dirPath, `${this._commonFilename}.xml`);
    }

    get ownerCommentsPath(){
        return path.join(this._dirPath, `${this._commonFilename}[Owner].xml`);
    }

    get thumbInfoPath(){
        return path.join(this._dirPath, `${this._commonFilename}[ThumbInfo].xml`);
    }
}

/**
 * 
 * @param {string} xml 
 * @returns {CommentChat[]}
 */
export function parseXmlCommentChats(xml) {
    const $ = cheerio.load(xml);

    /** @type {CommentChat[]} */
    const commentChats = $('chat').filter((_, elm) => {
        return !$(elm).attr('deleted');
    }).map((_, elm) => {
        const chatElm = $(elm);
        const fork = chatElm.attr('fork');
        return {
            chat:{
                content: chatElm.text(),
                date: parseInt(chatElm.attr('date') ?? '0'),
                mail: chatElm.attr('mail') ?? '184',
                no: parseInt(chatElm.attr('no') ?? '0'),
                user_id: fork ? 'owner' : chatElm.attr('user_id') ?? 'user',
                vpos: parseInt(chatElm.attr('vpos') ?? '0'),
            }
        };
    }).get();
    return commentChats;
}

/**
 * 
 * @param {string} title 
 * @returns {string}
 */
export function titleToFilename(title){
    // \/:?*"<>|
    return title
        .replace(/\\/g, "＼")
        .replace(/\//g, "／")
        .replace(/:/g, "：")
        .replace(/\?/g, "？")
        .replace(/"/g, "”")
        .replace(/\*/g, "＊")
        .replace(/</g, "＜")
        .replace(/>/g, "＞")
        .replace(/\|/g, "｜")
        .replace(/#/g, "＃")
        .trimStart();
}

/**
 * 
 * @param {string} xml 
 * @returns {ThumbInfo}
 */
export function parseXmlThumbInfo(xml) {
    const $ = cheerio.load(xml);
    const video_id = $("video_id").text();
    const title = $("title").text();
    const description = $("description").text();
    const thumbnail_url = $("thumbnail_url").text();
    const first_retrieve = $("first_retrieve").text();
    const length = $("length").text();
    const movie_type = $("movie_type").text();

    const view_counter = parseInt($("view_counter").text());
    const comment_num = parseInt($("comment_num").text());
    const mylist_counter = parseInt($("mylist_counter").text());

    const tags = parseXmlVideoTags($);

    const user_id = $("user_id").text();
    const user_nickname = $("user_nickname").text();
    const user_icon_url = $("user_icon_url").text();

    return {
        owner: {
            id: user_id,
            nickname: user_nickname,
            iconURL: user_icon_url,
        },
        tags: tags,
        thread: {
            commentCount: comment_num
        },
        video: {
            description: description,
            duration: toTimeSec(length),
            largeThumbnailURL: thumbnail_url,
            mylistCount: mylist_counter,
            postedDateTime: first_retrieve,
            thumbnailURL: thumbnail_url,
            title: title,
            video_id: video_id,
            video_type: movie_type,
            viewCount: view_counter,
        },
        is_deleted: false,
        is_economy: false
    };
}

/**
 * 
 * @param {cheerio.CheerioAPI} $ 
 * @returns {VideoTag[]}
 */
function parseXmlVideoTags($) {
    /** @type {VideoTag[]} */
    const tags = $("tag").map((_, elm) => {
        const tagElm = $(elm);
        const text = tagElm.text();
        const lock = tagElm.attr("lock");
        return { 
            name: text, 
            isLocked: lock ? true : false 
        };
    }).get();
    return tags;
};

/**
 * 
 * @param {LibraryItem} item 
 * @returns {Promise<PlayData>}
 */
export async function getPlayDataFromLibrary(item){
    /** @type {string|null} */
    let sourceUrl;
    /** @type {ThumbInfo|null} */
    let thumbInfo;
    /** @type {CommentChat[]} */
    let commentChats = [];
    const dataType = item.data_type;
    if(dataType === 'json'){
        const lf = new LibraryJsonFiles(
            item.dirpath, item.video_id, 
            item.common_filename, 'filename',
            item.thumbnail_size);
        sourceUrl = lf.videoPath;
        thumbInfo = await lf.getThumbInfo();
        commentChats = await lf.getCommentChats();
    } else if(dataType === 'xml'){
        const lf = new LibraryXmlFiles(
            item.dirpath, item.video_id, item.common_filename, item.video_type);
        sourceUrl = lf.videoPath;
        thumbInfo = await lf.getThumbInfo();
        commentChats = await lf.getCommentChats();
    }else{
        throw new Error(`${dataType} is unkown`);
    }
    // nico_data.dirPath = item.dirpath;
    // nico_data.commonFilename = item.common_filename;
    // nico_data.videoType = item.video_type;
    // nico_data.thumbnailSize = item.thumbnail_size;
    // nico_data.is_deleted = item.is_deleted;
    // nico_data.is_economy = item.is_economy;
    // const thumb_info = nico_data.getThumbInfo();
    // const thumPpath = nico_data.thumbImgPath;
    // thumb_info.video.thumbnailURL = thumPpath;
    // thumb_info.video.largeThumbnailURL = thumPpath;
    return {
        sourceUrl: sourceUrl,
        thumbInfo: thumbInfo,
        commentChats: commentChats,
    };
}