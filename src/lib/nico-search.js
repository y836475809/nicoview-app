import { NICO_URL } from "@lib/nico-url.js";
import { fetchGet } from "@lib/nico-fetch.js";

const search_max_offset = 100000;
const search_max_limit = 100;

export class MakeNicoSearchUrl {
    /**
     * 
     * @param {NicoSearchParams} params 
     * @param {number} page 
     * @param {string} context 
     */
    constructor(params, page, context="electron-app"){
        this._api = "snapshot";
        this._service = "video";
        this._params = params;
        this._page = page;
        this._limit = 32;
        /** @type {string[]} */
        this._targets = [];
        this._fields = [
            "contentId","title","tags",
            "viewCounter","commentCounter","startTime", 
            "thumbnailUrl","lengthSeconds"];
        this._context = context;
    }

    getUrl(){
        this._targets = this.target(this._params.target);
        const params = {
            q: this._params.query,
            targets: this._targets.join(","),
            fields: this._fields.join(","),
            _sort: `${this._params.sortOrder}${this._params.sortKind}`,
            _offset: this._calcOffset(),
            _limit: this._limit,
            _context: this._context
        };
        this._validation();

        const url = new URL(`${NICO_URL.SEARCH}/api/v2/snapshot/${this._service}/contents/search`);
        for(const [key, value] of Object.entries(params)){
            url.searchParams.append(key, `${value}`);
        }
        return url.href;
    }

    getLimit(){
        return this._limit;
    }

    // getParams(){
    //     return {
    //         query: this._query,
    //         sort_name: this._sort_name,
    //         sort_order: this._sort_order,
    //         search_target: this._search_target,
    //         page: this._page
    //     };
    // }

    isQueryEmpty(){
        return this._params.query.length === 0;
    }

    /**
     * 
     * @param {string} kind 
     * @returns {string[]}
     */
    target(kind){
        if(kind=="keyword"){
            return ["title", "description", "tags"];
        }
        if(kind=="tag"){
            return ["tagsExact"];
        }
        
        throw new Error("キーワードまたはタグが選択されていない");
    }

    _calcOffset(){
        return this._limit * (this._page - 1);
    }

    _validation(){
        const msgs = [];
        if(this._params.query == ""){
            msgs.push("検索語が空");
        }
        if(this._targets.length==0){
            msgs.push("検索対象のフィールドが設定されていない");
        }
        if(this._limit>search_max_limit){
            msgs.push(`コンテンツの最大数が"${this._limit}", 最大数は${search_max_limit}`);
        }
        if(this._page<1){ 
            msgs.push(`ページ数が"${this._page}", ページは1以上`);
        }
        const offset = this._calcOffset();
        if(offset>search_max_offset){ 
            msgs.push(`コンテンツの取得オフセットが"${offset}", 最大数は${search_max_offset}`);
        }
        if(msgs.length>0){
            throw new Error(msgs.join("\n"));
        }
    }
}

export class NicoSearch {
    constructor() { 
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
     * @param {string} url 
     * @param {number} page 
     * @param {number} limit 
     * @returns {Promise<NicoSearchResultItem>}
     */
    async search(url, page, limit){   
        try {
            this.cancel();
            this._abort = new AbortController();
            const timeoutSignal = AbortSignal.timeout(5000);
            const combinedSignal = AbortSignal.any([this._abort.signal, timeoutSignal]);
            const res = await fetchGet(url, combinedSignal);
            if (!res.ok) {
                throw new Error(`HTTPError status: ${res.status}`);
            }
            /** @type {NicoSearchResponse} */
            const result = await res.json();
            const search_limit = limit;
            const search_result_num = result.meta.totalCount;
            let total_page_num = 0;
            if(search_result_num < search_max_offset+search_limit){
                total_page_num = Math.ceil(search_result_num / search_limit);
            }else{
                total_page_num = Math.ceil((search_max_offset+search_limit) / search_limit);
            }

            const search_result = {};
            search_result.page_ifno = {
                page_num: page, 
                total_page_num: total_page_num, 
                search_result_num: search_result_num
            };
            search_result.list = result.data.map(value => {
                return {
                    thumbnailUrl: value.thumbnailUrl,
                    contentId: value.contentId,
                    title: value.title,
                    viewCounter: value.viewCounter,
                    commentCounter: value.commentCounter,
                    lengthSeconds: value.lengthSeconds,
                    startTime: value.startTime,
                    tags: value.tags,
                };
            });

            return search_result;
        } catch (error) {
            if (error instanceof DOMException) {
                if (error.name === 'TimeoutError') {
                    throw new Error('TimeoutError');
                }
                if (error.name === 'AbortError') {
                    // return;
                }
            }

            // 通常のネットワークエラー (TypeError)
            if (error instanceof TypeError) {
                throw new Error(`TypeError: ${error.message}`);
            }

            // その他一般的なエラー
            const unknownError = /** @type {any} */ (error);
            throw new Error(`UnknownError: ${unknownError?.message || error}`);
        }
    }
}
