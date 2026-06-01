// Normalized shapes the rest of the app uses, independent of mock vs live.

export interface XAuthor {
  id: string;
  username: string;
  name?: string;
  bio?: string;
  followers?: number;
  verified?: boolean;
}

export interface XTweet {
  id: string;
  text: string;
  author: XAuthor;
  conversationId?: string;
  inReplyToId?: string;
  lang?: string;
  createdAt?: string; // ISO
  metrics?: {
    like_count?: number;
    reply_count?: number;
    retweet_count?: number;
    quote_count?: number;
    impression_count?: number;
  };
  source: "mentions" | "search" | "timeline";
}

export interface PostReplyInput {
  text: string;
  inReplyToTweetId: string;
}

export interface PostReplyResult {
  postedTweetId: string;
}

export interface XClient {
  /** Resolve a handle to an author profile. */
  resolveUser(username: string): Promise<XAuthor | null>;
  /** Tweets mentioning the authenticated user. */
  getMentions(xUserId: string, sinceId?: string): Promise<XTweet[]>;
  /** Recent search by keyword query. */
  searchRecent(query: string, max?: number): Promise<XTweet[]>;
  /** Recent tweets authored by a watched account. */
  getUserTimeline(author: XAuthor, sinceId?: string): Promise<XTweet[]>;
  /** Post a reply. */
  postReply(input: PostReplyInput): Promise<PostReplyResult>;
  /** Fetch current public metrics for tweets (engagement tracking). */
  getMetrics(tweetIds: string[]): Promise<Record<string, XTweet["metrics"]>>;
}
