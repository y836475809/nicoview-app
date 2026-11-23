
/**
 * 
 * @param {string} url 
 * @returns {string}
 */
const getCustomUrl = (url) => {
    return url.replace('https://', 'my-app://');
};

const getVideoAudioPairs = (domand) => {
    const videos = domand.videos.filter((v) => v.isAvailable);
    videos.sort((a, b) => b.qualityLevel - a.qualityLevel);

    const audios = domand.audios.filter((v) => v.isAvailable);
    audios.sort((a, b) => b.qualityLevel - a.qualityLevel);

    const videoAudioPairs = [];
    for (const video of videos) {
        for (const audio of audios) {
            videoAudioPairs.push([video.id, audio.id]);
        }
    }
    return videoAudioPairs;
};

/**
 * 
 * @param {string} url 
 * @param {AbortSignal|null} signal 
 * 
 * @returns {Promise<Response>}
 */
export const fetchGet = async (url, signal) => {
    const cutomUrl = getCustomUrl(url);
    try {
        const res = await fetch(cutomUrl, {
            method: 'GET',
            signal: signal
        });
        if (!res.ok) {
            throw new Error(`HTTPError status: ${res.status}`);
        }
        return res;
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
};

/**
 * 
 * @param {string} url  
 * @param {Headers} headers 
 * @param {any} json 
 * @param {AbortController?} abort 
 * 
 * @returns {Promise<Response>}
 */
export const fetchPost = async (url, headers, json, abort) => {
    const cutomUrl = getCustomUrl(url);
    const json_str = JSON.stringify(json);
    headers.append('Content-Type', 'application/json');
    headers.append('Content-Length', `${json_str.length}`);
    try{
        const res = await fetch(cutomUrl, {
            headers: headers,
            method: 'POST',
            body: json_str,
            signal: abort?.signal
        });
        if (!res.ok) {
            throw new Error(`HTTPError status: ${res.status}`);
        }
        return res;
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
};

/**
 * 
 * @param {string} videoId 
 * @param {string} watchTrackId 
 * @param {string} accessRightKey 
 * @param {any} domand 
 * @returns {Promise<string>}
 */
export const fetchContentUrl = async (videoId, watchTrackId, accessRightKey, domand) => {
    const quality = getVideoAudioPairs(domand);
    const url = `https://nvapi.nicovideo.jp/v1/watch/${videoId}/access-rights/hls?actionTrackId=${watchTrackId}`;
    const headers = new Headers([
        ['X-Access-Right-Key', accessRightKey],
        ['x-frontend-id', '6'],
        ['x-frontend-version', '0'],
        ['x-request-with', 'https://www.nicovideo.jp']
    ]);
    const res = await fetchPost(url, headers,
        {
            "outputs": quality
        }, null);
    const resJson = await res.json();
    const content_url = resJson.data.contentUrl;
    return content_url;
};
