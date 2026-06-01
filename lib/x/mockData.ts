// Deterministic sample tweets so the whole app runs without X credentials.
import type { XAuthor, XTweet } from "./types";

export const MOCK_AUTHORS: Record<string, XAuthor> = {
  paulg: {
    id: "u_paulg",
    username: "paulg",
    name: "Paul Graham",
    bio: "Co-founder of Y Combinator. Essays at paulgraham.com.",
    followers: 1900000,
    verified: true,
  },
  levelsio: {
    id: "u_levelsio",
    username: "levelsio",
    name: "@levelsio",
    bio: "Indie founder. Building startups in public. Nomad List, Photo AI.",
    followers: 600000,
    verified: true,
  },
  swyx: {
    id: "u_swyx",
    username: "swyx",
    name: "swyx",
    bio: "AI engineer. Latent Space podcast. devtools, agents, DX.",
    followers: 220000,
    verified: true,
  },
  sama: {
    id: "u_sama",
    username: "sama",
    name: "Sam Altman",
    bio: "OpenAI",
    followers: 3200000,
    verified: true,
  },
  randomvc: {
    id: "u_randomvc",
    username: "alex_vc",
    name: "Alex (investing in AI devtools)",
    bio: "Partner @ SeedFund. Early-stage AI, devtools, SaaS. Ex-founder.",
    followers: 48000,
    verified: true,
  },
  noise: {
    id: "u_noise",
    username: "hot_takes_daily",
    name: "Hot Takes",
    bio: "ratio enjoyer. politics. drama. 🔥",
    followers: 12000,
    verified: false,
  },
};

interface Seed {
  author: XAuthor;
  text: string;
  source: XTweet["source"];
  metrics: NonNullable<XTweet["metrics"]>;
}

const SEEDS: Seed[] = [
  {
    author: MOCK_AUTHORS.swyx,
    text: "AI agents are getting better, but companies still don't trust them with real actions. The missing layer isn't intelligence, it's permission and audit.",
    source: "timeline",
    metrics: { like_count: 420, reply_count: 38, retweet_count: 55, impression_count: 41000 },
  },
  {
    author: MOCK_AUTHORS.sama,
    text: "What happens when AI agents start pushing code directly to prod? We're closer than people think.",
    source: "timeline",
    metrics: { like_count: 5200, reply_count: 610, retweet_count: 420, impression_count: 980000 },
  },
  {
    author: MOCK_AUTHORS.levelsio,
    text: "Shipped a new feature in 2 hours with an AI agent doing most of the boilerplate. The bottleneck now is reviewing what it wrote, not writing it.",
    source: "timeline",
    metrics: { like_count: 1800, reply_count: 95, retweet_count: 120, impression_count: 210000 },
  },
  {
    author: MOCK_AUTHORS.randomvc,
    text: "Looking at 5 AI devtools startups this week. The ones that win won't have the smartest model — they'll have the best trust + control story for enterprises.",
    source: "search",
    metrics: { like_count: 240, reply_count: 19, retweet_count: 22, impression_count: 33000 },
  },
  {
    author: MOCK_AUTHORS.paulg,
    text: "The best founders I know treat building in public as a forcing function: it makes you ship, and it makes you honest about what's working.",
    source: "timeline",
    metrics: { like_count: 3100, reply_count: 140, retweet_count: 300, impression_count: 520000 },
  },
  {
    author: MOCK_AUTHORS.swyx,
    text: "Hot take: most 'AI SaaS' is a thin wrapper today. The durable moat is the data flywheel + the workflow you own, not the prompt.",
    source: "search",
    metrics: { like_count: 680, reply_count: 72, retweet_count: 88, impression_count: 92000 },
  },
  {
    author: MOCK_AUTHORS.randomvc,
    text: "@vinith curious how you're thinking about approval workflows for agents — is that a feature or a whole product?",
    source: "mentions",
    metrics: { like_count: 12, reply_count: 2, retweet_count: 0, impression_count: 1800 },
  },
  {
    author: MOCK_AUTHORS.noise,
    text: "everyone fighting in the replies about politics again 🍿 this app is cooked",
    source: "search",
    metrics: { like_count: 90, reply_count: 220, retweet_count: 4, impression_count: 30000 },
  },
];

let counter = 1000;

export function buildMockTweets(): XTweet[] {
  // Stable ids per run order; offset so re-seeding doesn't collide.
  return SEEDS.map((s, i) => {
    const id = `mock_${1700000000 + counter + i}`;
    return {
      id,
      text: s.text,
      author: s.author,
      conversationId: id,
      lang: "en",
      createdAt: new Date(0).toISOString(),
      metrics: s.metrics,
      source: s.source,
    } satisfies XTweet;
  });
}

export function freshMockTweet(): XTweet {
  counter += 1;
  const id = `mock_${1700000000 + counter}`;
  const authors = Object.values(MOCK_AUTHORS).filter((a) => a.username !== "hot_takes_daily");
  const author = authors[counter % authors.length];
  return {
    id,
    text: `New thought on AI agents and developer trust (sample tweet #${counter}). What's the right control layer before we let agents act autonomously?`,
    author,
    conversationId: id,
    lang: "en",
    createdAt: new Date(0).toISOString(),
    metrics: { like_count: 30, reply_count: 4, retweet_count: 2, impression_count: 5000 },
    source: counter % 2 === 0 ? "search" : "timeline",
  };
}
