import test from 'node:test';
import assert from 'node:assert/strict';
import { parseXmlCommentChats, parseXmlThumbInfo } from '#lib/librasy-file.js';

test('parse library xml comment', () => {
    const xml = `
<packet>
  <thread resultcode="0" thread="150" server_time="150" last_res="10" ticket="0x00" revision="1"/>
  <leaf thread="150" count="10"/>
  <leaf thread="150" leaf="1" count="2"/>
  <leaf thread="150" leaf="2" count="1"/>
  <leaf thread="150" leaf="4" count="1"/>
  <leaf thread="150" leaf="5" count="2"/>
  <leaf thread="150" leaf="8" count="1"/>
  <leaf thread="150" leaf="10" count="2"/>
  <thread resultcode="0" thread="150" server_time="150" last_res="10" ticket="0x00" revision="1"/>
  <chat thread="150" no="1" vpos="10" date="100" date_usec="0" premium="1" anonymity="1" user_id="user1" mail="naka medium 184">テスト1</chat>
  <chat thread="150" no="2" vpos="20" date="200" date_usec="0" premium="1" anonymity="1" user_id="user2" mail="184">テスト2</chat>
  <chat thread="150" no="3" vpos="30" date="300" date_usec="0" premium="1" anonymity="1" user_id="user3" mail="184">テスト3</chat>
  <chat thread="150" no="4" vpos="40" date="400" date_usec="0" premium="1" anonymity="1" user_id="user4" mail="184" deleted="2">テスト4</chat>
  <chat thread="150" no="5" vpos="50" date="500" date_usec="0" anonymity="1" user_id="user5" mail="184">テスト5</chat>
  <chat thread="150" no="6" vpos="60" leaf="1" date="600" date_usec="0" premium="1" anonymity="1" user_id="user6" mail="184">テスト6</chat>
</packet>
`;
    const chats = parseXmlCommentChats(xml);
    const exp = [1,2,3,5,6].map(i => {
        return {
            chat:{
                content: `テスト${i}`,
                date: i*100,
                mail: i===1?'naka medium 184':'184',
                no: i,
                user_id: `user${i}`,
                vpos: i*10
            }
        };
    });
    assert.deepStrictEqual(chats, exp);
});

test('parse library xml thumbInfo', () => {
    const xml = `
<nicovideo_thumb_response status="ok">
  <thumb>
    <video_id>sm1000</video_id>
    <title>sample.mp4</title>
    <description>投稿コメントサンプル。他sm2000リストmylist/3000</description>
    <thumbnail_url>http://tn-skr2.smilevideo.jp/smile?i=1000</thumbnail_url>
    <first_retrieve>2000-01-01T01:02:03+09:00</first_retrieve>
    <length>01:45</length>
    <movie_type>mp4</movie_type>
    <size_high>1000</size_high>
    <size_low>500</size_low>
    <view_counter>100</view_counter>
    <comment_num>10</comment_num>
    <mylist_counter>5</mylist_counter>
    <last_res_body>最新コメント1 最新コメント2</last_res_body>
    <watch_url>http://www.nicovideo.jp/watch/sm1000</watch_url>
    <thumb_type>video</thumb_type>
    <embeddable>1</embeddable>
    <no_live_play>0</no_live_play>
    <tags domain="jp">
      <tag lock="1">タグ1</tag>
      <tag>タグ2</tag>
      <tag>タグ3</tag>
    </tags>
    <user_id>00000</user_id>
    <user_nickname>ニックネーム</user_nickname>
    <user_icon_url>https://secure-dcdn.cdn.nimg.jp/blank_s.jpg</user_icon_url>
  </thumb>
</nicovideo_thumb_response>
`;
    const thumbInfo = parseXmlThumbInfo(xml);
    const exp = {
        owner: {
            id: "00000",
            nickname: "ニックネーム",
            iconURL: "https://secure-dcdn.cdn.nimg.jp/blank_s.jpg",
        },
        tags: [
            {name: "タグ1", isLocked: true},
            {name: "タグ2", isLocked: false},
            {name: "タグ3", isLocked: false},
        ],
        thread: {
            commentCount: 10
        },
        video: {
            description: "投稿コメントサンプル。他sm2000リストmylist/3000",
            duration: 105,
            largeThumbnailURL: "http://tn-skr2.smilevideo.jp/smile?i=1000",
            mylistCount: 5,
            postedDateTime: "2000-01-01T01:02:03+09:00",
            thumbnailURL: "http://tn-skr2.smilevideo.jp/smile?i=1000",
            title: "sample.mp4",
            video_id: "sm1000",
            video_type: "mp4",
            viewCount: 100,
        },
        is_deleted: false,
        is_economy: false
    };
    assert.deepStrictEqual(thumbInfo, exp);
});