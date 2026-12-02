import * as cheerio from 'cheerio';
import { fetchGet } from "#lib/nico-fetch.js";
import { NICO_URL } from "#lib/nico-url.js";

export class NicoMylist {
    constructor(){
        /** @type {AbortController?} */
        this._abort = null;
    }

    cancel(){   
        if (this._abort) {
            this._abort.abort();
        }
    }

    /**
     * 
     * @param {string} mylistId mylist/12345 or user/12345
     * @returns {Promise<MyListPage>}
     */
    async getMylistPage(mylistId){
        const xml = await this.requestXML(mylistId);
        const parser = new NicoMylistParser();
        const mylistPage = parser.parse(mylistId, xml);
        return mylistPage;
    }

    /**
     * 
     * @param {string} mylistId mylist/--- or user/---
     * @returns {Promise<MyListItem>}
     */
    async getMylistItem(mylistId){
        const mylistPage = await this.getMylistPage(mylistId);
        return {
            title: mylistPage.title,
            mylist_id: mylistId,
            creator: mylistPage.creator
        };
    }

    /**
     * 
     * @param {string} mylistId 
     * @returns {Promise<string>}
     */
    async requestXML(mylistId){
        const url = this._getURL(mylistId);
        this.cancel();
        this._abort = new AbortController();
        let res = await fetchGet(url, this._abort.signal);
        if(res.redirected){
            this.cancel();
            this._abort = new AbortController();
            res = await fetchGet(url, this._abort.signal);
        }
        return await res.text();
    }

    /**
     * 
     * @param {string} mylistId 
     * @returns {string}
     */
    _getURL(mylistId){
        const sort = 6; // 投稿が新しい順
        if(/^mylist\/\d+$/.test(mylistId)){
            return `${NICO_URL.VIDEO}/${mylistId}?rss=2.0&numbers=1&sort=${sort}`;
        }
        if(/^user\/\d+$/.test(mylistId)){
            return `${NICO_URL.VIDEO}/${mylistId}/video?rss=2.0&numbers=1&sort=${sort}`;
        }

        throw new Error(`fault NicoMylist._getURL mylist_id=${mylistId}`);
    }
}

export class NicoMylistParser {
    /**
     * 
     * @param {string} mylistId 
     * @param {string} xml 
     * @returns {MyListPage}
     */
    parse(mylistId, xml){
        const $ = cheerio.load(xml, {xmlMode: true});
        
        const title = $("channel > title").text();
        const link = $("channel > link").text();
        const description = $("channel > description").text();
        const creator = $("channel > dc\\:creator").text();

        /** @type {MyListVideoItem[]} */
        const items = $("channel > item").map((i, elm) => {
            const item = $(elm);
            const link = item.find("link").text();
            const videoId = this._getVideoIDFromLink(link);
            const cdata = this._parseCDATA(item.find("description").text());
            return {
                no: i+1,
                title: item.find("title").text(),
                video_id: videoId,
                link: link,
                description: cdata.description,
                thumb_img: cdata.thumbnail_src,
                length: cdata.length,
                date: cdata.date,
            }
        }).get();
        const mylist = {
            title: title,
            mylist_id: mylistId,
            link: link,
            creator: creator,
            description: description,
            items: items
        };

        if(items.length === 0){
            throw new Error(`${mylistId}のパース失敗`);
        }
        return mylist;
    }

    /**
     * 
     * @param {String} link 
     */
    _getVideoIDFromLink(link){
        const url = new URL(link);
        const videoId = url.pathname.split('/').filter(Boolean).pop();
        if(videoId){
            return videoId;
        }
        throw new Error(`not found videoId: ${link}`);
    }

    /**
     * 
     * @param {string} xml 
     * @returns 
     */
    _parseCDATA(xml){
        const $ = cheerio.load(xml, {xmlMode: true});
        let description = $(".nico-memo").text();
        if(description == ""){
            description = $(".nico-description").text();
        }
        return {
            description: description,
            thumbnail_src: $(".nico-thumbnail > img").attr("src") || '',
            length: $(".nico-info-length").text(),
            date: $(".nico-info-date").text(),
        };
    }
}
