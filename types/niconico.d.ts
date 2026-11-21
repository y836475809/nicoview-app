
// content json
type Client = {
  nicosid: string;
  watchId: string;
  watchTrackId: string;
};

type Video = {
  id: string;
  contentType: string;
  title: string;
  description: string;
  count: {
    view: number;
    comment: number;
    mylist: number;
    like: number;
  };
  duration: number;
  thumbnail: {
    url: string;
    middleUrl: string;
    largeUrl: string;
    player: string;
    ogp: string;
  };
  registeredAt: string;
  isDeleted: boolean;
};

type Owner = {
  id: string;
  nickname: string;
  iconURL: string;
};

type Thread = {
  id: number;
  fork: number;
  forkLabel: string;
  videoId: string;
  isActive: boolean;
  isDefaultPostTarget: boolean;
  isEasyCommentPostTarget: boolean;
  isLeafRequired: boolean;
  isOwnerThread: boolean;
  label: string;
};

// type NvComment = {
//   threadKey: string;
//   server: string;
//   params: {
//     targets: { id: string; fork: string }[];
//   };
// };

type MediaVideo = {
  id: string;
  isAvailable: boolean;
  label: string;
  bitRate: number;
  width: number;
  height: number;
  qualityLevel: number;
  recommendedHighestAudioQualityLevel: number;
};
type MediaAudio = {
  id: string;
  isAvailable: boolean;
  bitRate: number;
  samplingRate: number;
  integratedLoudness: number;
  truePeak: number;
  qualityLevel: number;
  loudnessCollection: {
    type: string;
    value: number;
  }[];
  label: {
    quality: string;
    bitrate: string;
  };
};

type Domand = {
  videos: MediaVideo[];
  audios: MediaAudio[];
  accessRightKey: string;
};

type TagItem = {
  name: string;
  isCategory: boolean;
  isCategoryCandidate: boolean;
  isNicodicArticleExists: boolean;
  isLocked: boolean;
};

type ContentData = {
    client: Client;
    comment: {
        threads: Thread[];
        nvComment: {
            threadKey: string;
            server: string;
            params: {
                targets: { id: string; fork: string }[];
            };
        };
    };
    media: {
        domand: Domand;
    };
    owner: Owner;
    tag: {
        items: TagItem[];
    };
    video: Video;
}

type ContentResponse = {
  data: {
    response: ContentData
  };
};

// nico comment
interface NvCommentResponse {
  meta: {
    status: number;
  };
  data: {
    globalComments: {
      id: string;
      count: number;
    }[];
    threads: NvCommentThread[];
  };
}

interface NvCommentThread {
  id: string;
  fork: string;
  commentCount: number;
  comments: NvComment[];
}

interface NvComment {
    id: string;
    no: number;
    vposMs: number;
    body: string;
    commands: string[];
    userId: string;
    isPremium: string;
    score: number;
    postedAt: string;
    nicoruCount: number;
    nicoruId: string;
    source: string;
    isMyPost: string;
}
