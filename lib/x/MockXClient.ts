import type {
  PostReplyInput,
  PostReplyResult,
  XAuthor,
  XClient,
  XTweet,
} from "./types";
import { MOCK_AUTHORS, buildMockTweets, freshMockTweet } from "./mockData";

// In-memory mock of the X API. Lets the whole pipeline run with no credentials.
export class MockXClient implements XClient {
  private pool: XTweet[] = buildMockTweets();

  async resolveUser(username: string): Promise<XAuthor | null> {
    const handle = username.replace(/^@/, "").toLowerCase();
    const found = Object.values(MOCK_AUTHORS).find(
      (a) => a.username.toLowerCase() === handle,
    );
    if (found) return found;
    // Synthesize a plausible author for any handle so watchlists work.
    return {
      id: `u_${handle}`,
      username: handle,
      name: handle,
      bio: "Founder / builder (mock profile).",
      followers: 5000,
      verified: false,
    };
  }

  async getMentions(): Promise<XTweet[]> {
    return this.pool.filter((t) => t.source === "mentions");
  }

  async searchRecent(query: string, max = 20): Promise<XTweet[]> {
    const q = query.toLowerCase();
    const matches = this.pool
      .filter((t) => t.source === "search")
      .filter((t) => q.split(/\s+OR\s+|\s+/i).some((kw) => t.text.toLowerCase().includes(kw.replace(/[()"']/g, ""))));
    // Always return at least the search-tagged tweets plus one fresh one.
    const base = matches.length ? matches : this.pool.filter((t) => t.source === "search");
    return [...base, freshMockTweet()].slice(0, max);
  }

  async getUserTimeline(author: XAuthor): Promise<XTweet[]> {
    return this.pool.filter(
      (t) => t.source === "timeline" && t.author.username === author.username,
    );
  }

  async postReply(input: PostReplyInput): Promise<PostReplyResult> {
    // Simulate a posted tweet id.
    const postedTweetId = `mock_posted_${input.inReplyToTweetId}_${input.text.length}`;
    return { postedTweetId };
  }

  async getMetrics(tweetIds: string[]): Promise<Record<string, XTweet["metrics"]>> {
    const out: Record<string, XTweet["metrics"]> = {};
    for (const id of tweetIds) {
      const t = this.pool.find((x) => x.id === id);
      // Simulate growth so engagement-tracking has something to record.
      out[id] = t?.metrics
        ? {
            ...t.metrics,
            like_count: (t.metrics.like_count ?? 0) + 7,
            reply_count: (t.metrics.reply_count ?? 0) + 1,
          }
        : { like_count: 0, reply_count: 0 };
    }
    return out;
  }
}
