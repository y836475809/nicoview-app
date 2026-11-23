import test from 'node:test';
import assert from 'node:assert/strict';
import { NicoM3u8Parser } from '#lib/nico-m3u8-parser.js';

test('m3u8 parser manifest', () => {
    const manifest = `#EXTM3U
#EXT-X-VERSION:6
#EXT-X-INDEPENDENT-SEGMENTS
#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio-aac-192kbps",NAME="Main Audio",DEFAULT=YES,URI="https://delivery.domand.nicovideo.jp/hlsbid/65d5b/playlists/media/audio-aac-192kbps.m3u8?session=bc2ad2&Expires=1708605690&Signature=I-k5DHq__&Key-Pair-Id=K11RB80NFXU134"
#EXT-X-STREAM-INF:BANDWIDTH=1191315,AVERAGE-BANDWIDTH=851668,CODECS="avc1.4d401e,mp4a.40.2",RESOLUTION=480x360,FRAME-RATE=30.000,AUDIO="audio-aac-192kbps"
https://delivery.domand.nicovideo.jp/hlsbid/65d5b/playlists/media/video-h264-360p.m3u8?session=bc2ad231&Expires=1708605690&Signature=w9PqLUCp__&Key-Pair-Id=K11RB80NFXU134
#EXT-X-STREAM-INF:BANDWIDTH=467526,AVERAGE-BANDWIDTH=371478,CODECS="avc1.4d401e,mp4a.40.2",RESOLUTION=192x144,FRAME-RATE=30.000,AUDIO="audio-aac-192kbps"
https://delivery.domand.nicovideo.jp/hlsbid/65d5b/playlists/media/video-h264-144p.m3u8?session=bc2ad231&Expires=1708605690&Signature=t94IqoC__&Key-Pair-Id=K11RB80NFXU134
#EXT-X-STREAM-INF:BANDWIDTH=2844679,AVERAGE-BANDWIDTH=1877052,CODECS="avc1.4d4020,mp4a.40.2",RESOLUTION=640x480,FRAME-RATE=30.000,AUDIO="audio-aac-192kbps"
https://delivery.domand.nicovideo.jp/hlsbid/65d5b/playlists/media/video-h264-480p.m3u8?session=bc2ad231&Expires=1708605690&Signature=a5w2frqe__&Key-Pair-Id=K11RB80NFXU134
`;

    const parser = new NicoM3u8Parser();
    const {
        videoUrl,
        audioUrl,
        maxHeight
    } = parser._parseManifest(manifest);
    assert.deepEqual(true, URL.canParse(videoUrl));
    assert.deepEqual(true, URL.canParse(audioUrl));
    assert.deepEqual(true, videoUrl.includes('video-h264-480p.m3u8?'));
    assert.deepEqual(true, audioUrl.includes('audio-aac-192kbps.m3u8?'));
    assert.deepEqual(480, maxHeight);
});


test('m3u8 parser media', () => {
    const manifest = `#EXTM3U
#EXT-X-VERSION:6
#EXT-X-TARGETDURATION:6
#EXT-X-MEDIA-SEQUENCE:1
#EXT-X-PLAYLIST-TYPE:VOD
#EXT-X-MAP:URI="https://asset.domand.nicovideo.jp/65d5b/video/123/video-h264-144p/init1.cmfv?session=17e76a"
#EXT-X-KEY:METHOD=AES-128,URI="https://delivery.domand.nicovideo.jp/hlsbid/65d5b/keys/video-h264-144p.key?session=17e76a"
#EXTINF:6.000,
https://asset.domand.nicovideo.jp/65d5b/video/123/video-h264-144p/1.cmfv?session=17e76a
#EXTINF:6.000,
https://asset.domand.nicovideo.jp/65d5b/video/123/video-h264-144p/2.cmfv?session=17e76a
#EXTINF:6.000,
https://asset.domand.nicovideo.jp/65d5b/video/123/video-h264-144p/3.cmfv?session=17e76a
#EXT-X-ENDLIST
`;
    const videoUrl = 'https://delivery.domand.nicovideo.jp/media/video-h264-480p.m3u8?session=bc2ad231';
    const parser = new NicoM3u8Parser();
    const parseData = parser._parseMedia(manifest, videoUrl);
    const expUrls = getExpUrls();
    const expManifest = getExpManifest();
    parseData.nameUrlList.sort((a, b) => b.name.localeCompare(a.name));
    expUrls.sort((a, b) => b.name.localeCompare(a.name));
    assert.deepStrictEqual(parseData.nameUrlList, expUrls);
    assert.deepStrictEqual(parseData.localManifest, {
        name: 'video-h264-480p.m3u8',
        manifest: expManifest
    });
    
    function getExpUrls(){
        const baseUrl = 'https://asset.domand.nicovideo.jp/65d5b/video/123/video-h264-144p/';
        const urls = ['init1.cmfv', '1.cmfv', '2.cmfv', '3.cmfv', ].map(name => {
            return {
                name: name,
                url: `${baseUrl}${name}?session=17e76a`
            };
        })
        const keyUrl = 'https://delivery.domand.nicovideo.jp/hlsbid/65d5b/keys/video-h264-144p.key?session=17e76a'
        urls.push({
            name: 'video-h264-144p.key',
            url: keyUrl
        })
        return urls;
    }
    function getExpManifest(){
        return `#EXTM3U
#EXT-X-VERSION:6
#EXT-X-TARGETDURATION:6
#EXT-X-MEDIA-SEQUENCE:1
#EXT-X-PLAYLIST-TYPE:VOD
#EXT-X-MAP:URI="init1.cmfv"
#EXT-X-KEY:METHOD=AES-128,URI="video-h264-144p.key"
#EXTINF:6.000,
1.cmfv
#EXTINF:6.000,
2.cmfv
#EXTINF:6.000,
3.cmfv
#EXT-X-ENDLIST
`;
    }
});

