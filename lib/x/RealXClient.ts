/* eslint-disable @typescript-eslint/no-explicit-any */
import { TwitterApi } from "twitter-api-v2";
import type {
  PostReplyInput,
  PostReplyResult,
  XAuthor,
  XClient,
  XTweet,
} from "./types";

// twitter-api-v2 types its field params as strict keyof unions that churn
// across versions. These param objects are typed `any` deliberately; the field
// names are standard X API v2 fields. This path runs only when X_MODE=live.
const TWEET_FIELDS = ["created_at", "public_metrics", "conversation_id", "lang", "author_id", "referenced_tweets"];
const USER_FIELDS = ["public_metrics", "description", "verified"];

// Live client backed by twitter-api-v2 using an OAuth2 user-context token.
// Reads cost ~$0.005/post, writes ~$0.01+/post under pay-per-use (2026).
export class RealXClient implements XClient {
  private api: TwitterApi;

  constructor(accessToken: string) {
    this.api = new TwitterApi(accessToken);
  }

  private mapTweet(t: any, author: XAuthor, source: XTweet["source"]): XTweet {
    return {
      id: t.id,
      text: t.text,
      author,
      conversationId: t.conversation_id,
      inReplyToId: t.referenced_tweets?.find((r: any) => r.type === "replied_to")?.id,
      lang: t.lang,
      createdAt: t.created_at,
      metrics: t.public_metrics,
      source,
    };
  }

  private mapAuthor(u: any): XAuthor {
    return {
      id: u.id,
      username: u.username,
      name: u.name,
      bio: u.description,
      followers: u.public_metrics?.followers_count,
      verified: u.verified ?? false,
    };
  }

  async resolveUser(username: string): Promise<XAuthor | null> {
    const handle = username.replace(/^@/, "");
    const res = await this.api.v2.userByUsername(handle, { "user.fields": USER_FIELDS } as any);
    if (!res.data) return null;
    return this.mapAuthor(res.data);
  }

  private authorMap(includes: any): Record<string, XAuthor> {
    const map: Record<string, XAuthor> = {};
    for (const u of includes?.users ?? []) map[u.id] = this.mapAuthor(u);
    return map;
  }

  async getMentions(xUserId: string, sinceId?: string): Promise<XTweet[]> {
    const res = await this.api.v2.userMentionTimeline(xUserId, {
      "tweet.fields": TWEET_FIELDS,
      "user.fields": USER_FIELDS,
      expansions: ["author_id"],
      since_id: sinceId,
      max_results: 25,
    } as any);
    const authors = this.authorMap((res as any).includes);
    return ((res as any).data?.data ?? []).map((t: any) =>
      this.mapTweet(t, authors[t.author_id] ?? { id: t.author_id, username: "unknown" }, "mentions"),
    );
  }

  async searchRecent(query: string, max = 20): Promise<XTweet[]> {
    const res = await this.api.v2.search(query, {
      "tweet.fields": TWEET_FIELDS,
      "user.fields": USER_FIELDS,
      expansions: ["author_id"],
      max_results: Math.min(Math.max(max, 10), 100),
    } as any);
    const authors = this.authorMap((res as any).includes);
    return ((res as any).data?.data ?? []).map((t: any) =>
      this.mapTweet(t, authors[t.author_id] ?? { id: t.author_id, username: "unknown" }, "search"),
    );
  }

  async getUserTimeline(author: XAuthor, sinceId?: string): Promise<XTweet[]> {
    if (!author.id) return [];
    const res = await this.api.v2.userTimeline(author.id, {
      "tweet.fields": TWEET_FIELDS,
      exclude: ["retweets", "replies"],
      since_id: sinceId,
      max_results: 20,
    } as any);
    return ((res as any).data?.data ?? []).map((t: any) => this.mapTweet(t, author, "timeline"));
  }

  async postReply(input: PostReplyInput): Promise<PostReplyResult> {
    const res = await this.api.v2.tweet(input.text, {
      reply: { in_reply_to_tweet_id: input.inReplyToTweetId },
    });
    return { postedTweetId: res.data.id };
  }

  async getMetrics(tweetIds: string[]): Promise<Record<string, XTweet["metrics"]>> {
    if (tweetIds.length === 0) return {};
    const res = await this.api.v2.tweets(tweetIds, { "tweet.fields": ["public_metrics"] } as any);
    const out: Record<string, XTweet["metrics"]> = {};
    for (const t of (res as any).data ?? []) out[t.id] = t.public_metrics;
    return out;
  }
}
