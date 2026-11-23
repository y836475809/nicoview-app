import { Parser } from 'm3u8-parser';
import { fetchGet } from "#lib/nico-fetch.js";

/**
 * @typedef {Object} NameUrl 
 * @property {string} name
 * @property {string} url
 */
/**
 * @typedef {Object} NameManifest 
 * @property {string} name
 * @property {string} manifest
 */
/**
 * @typedef {Object} ParsedData 
 * @property {NameUrl[]} nameUrlList
 * @property {NameManifest} localManifest
 */

export class NicoM3u8Parser {
    constructor() { 
        /** @type {AbortController?} */
        this._abort = null;
    }
    cancel(){   
        this._abort?.abort();
    }
    /**
     * 
     * @param {string} sourceUrl 
     * @returns {Promise<{video:ParsedData, audio:ParsedData, maxHeight:number}>}
     */
    async parse(sourceUrl){
        const manifest = await this._fetchText(sourceUrl);
        const {videoUrl, audioUrl, maxHeight} = this._parseManifest(manifest);

        const videoManifest = await this._fetchText(videoUrl);
        const autdioManifest = await this._fetchText(audioUrl);
        const video = this._parseMedia(videoManifest, videoUrl);
        const audio = this._parseMedia(autdioManifest, audioUrl);
        return {
            video,
            audio,
            maxHeight
        };
    }

    /**
     * 
     * @param {string} manifest 
     * @returns {{videoUrl:string, audioUrl:string, maxHeight:number}}
     */
    _parseManifest(manifest){
        const parser = new Parser();
        parser.push(manifest);
        parser.end();

        const playlists = parser.manifest.playlists;
        if(!playlists){
            throw new Error(`playlists is ${playlists}`);
        }
        const resolutions = playlists.map(p => p.attributes.RESOLUTION);
        const sizeList = resolutions.map(s => 
            (s?.height || 0)*(s?.width || 0));
        const maxSize = Math.max(...sizeList);
        if(maxSize === 0){
            throw new Error("Max resolutions is 0");
        }
        const maxIndex = sizeList.indexOf(maxSize);
        const maxHeight = resolutions[maxIndex]?.height || 0;
        const playlist = playlists[maxIndex];
        const videoUrl = playlist.uri;

        const audioName = playlist.attributes.AUDIO || '';
        const audioGroups = parser.manifest.mediaGroups?.AUDIO || {};
        if(!Object.hasOwn(audioGroups, audioName)) {
            throw new Error(`manifest AUDIO has not ${audioName}`);
        }
        const tracks = audioGroups[audioName];
        const trackNames = Object.keys(tracks);
        if(trackNames.length > 1) {
            throw new Error(`trackNames is ${trackNames}`);
        }
        const audioUrl = tracks[trackNames[0]].uri;
        if(!audioUrl){
            throw new Error(`audioUrl is ${audioUrl}`);
        }
        return {
            videoUrl,
            audioUrl,
            maxHeight
        };
    }

    /**
     * 
     * @param {string} manifest 
     * @param {string} manifestUrl 
     * @returns {ParsedData}
     */
    _parseMedia(manifest, manifestUrl){
        const parser = new Parser();
        parser.push(manifest);
        parser.end();

        const segments = parser.manifest.segments || [];
        const keys = [];
        const maps = [];
        const medias = [];
        const urlSet = new Set();
        for (const seg of segments) {
            const uri = seg.uri;
            const name = this._getName(uri);
            medias.push({
                name: name, 
                url: uri
            });

            if(seg.key?.uri){
                const uri = seg.key.uri;
                if(!urlSet.has(uri)){
                    const name = this._getName(uri);
                    keys.push({
                        name: name, 
                        url: uri
                    });
                    urlSet.add(uri);
                }
            }
            if(seg.map?.uri){
                const uri = seg.map.uri;
                if(!urlSet.has(uri)){
                    const name = this._getName(uri);
                    maps.push({
                        name: name, 
                        url: uri
                    });
                    urlSet.add(uri);
                }
            }
        }

        let localManifest = manifest;
        const merged = [...keys, ...maps, ...medias];
        for (const m of merged) {
            const {name, url} = m;
            localManifest = localManifest.replace(url, name);
        }
        const manifestFilename = new URL(manifestUrl).pathname.split('/').pop();
        if(!manifestFilename){
            throw new Error(`not found manifest filename, manifestUrl: ${manifestUrl}`);
        }
        return {
            nameUrlList: merged,
            localManifest: {
                name: manifestFilename,
                manifest: localManifest
            },
        };
    }

    /**
     * 
     * @param {string} uri 
     * @returns {string}
     */
    _getName(uri){
        const name = new URL(uri).pathname.split('/').pop();
        if(!name){
            throw new Error(`not found filename: ${uri}`);
        }
        return name;
    }

    /**
     * 
     * @param {string} url 
     * @returns {Promise<string>}
     */
    async _fetchText(url){
        this.cancel();
        this._abort = new AbortController();
        const res = await fetchGet(url, this._abort.signal);
        return await res.text();
    }
}