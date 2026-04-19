import { GoogleGenerativeAI } from '@google/generative-ai';
import type { Competitor, Post } from '@/lib/supabase/types';

async function callGemini(prompt: string, apiKey?: string | null) {
  const key = apiKey || process.env.GEMINI_API_KEY;
  if (!key) throw new Error('No Gemini API key configured');

  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: { temperature: 0.8, maxOutputTokens: 4096 },
  });

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  if (!text) throw new Error('Empty response from Gemini');
  return text;
}

export async function generateStrategy(
  competitor: Competitor,
  posts: Post[],
  apiKey?: string | null,
): Promise<string> {
  const topPosts = [...posts]
    .sort((a, b) => (b.likes || 0) - (a.likes || 0))
    .slice(0, 5);

  const totalLikes = posts.reduce((s, p) => s + (p.likes || 0), 0);
  const totalComments = posts.reduce((s, p) => s + (p.comments || 0), 0);
  const avgLikes = posts.length ? Math.round(totalLikes / posts.length) : 0;
  const avgComments = posts.length ? Math.round(totalComments / posts.length) : 0;
  const videoContent = posts.filter(p => p.views);
  const avgViews = videoContent.length
    ? Math.round(videoContent.reduce((s, p) => s + (p.views || 0), 0) / videoContent.length)
    : 0;

  const typeCounts = posts.reduce<Record<string, number>>((acc, p) => {
    const t = p.post_type || 'post';
    acc[t] = (acc[t] || 0) + 1;
    return acc;
  }, {});

  const followers = competitor.followers || 0;
  const engagementRate = followers > 0 && posts.length > 0
    ? (((totalLikes + totalComments) / posts.length) / followers * 100).toFixed(2)
    : '0';

  const prompt = `You are a social media strategist. Analyze this competitor and give me a sharp, actionable attack strategy I can use to outperform them.

COMPETITOR: @${competitor.handle} on ${competitor.platform}
Followers: ${followers.toLocaleString()}
Total posts analyzed: ${posts.length}
Avg likes: ${avgLikes.toLocaleString()}
Avg comments: ${avgComments.toLocaleString()}
${avgViews ? `Avg views: ${avgViews.toLocaleString()}` : ''}
Content mix: ${Object.entries(typeCounts).map(([t, c]) => `${t}(${c})`).join(', ')}
Engagement rate: ${engagementRate}%

TOP 5 POSTS BY LIKES:
${topPosts.map((p, i) => `${i + 1}. ${(p.likes || 0).toLocaleString()} likes, ${(p.comments || 0).toLocaleString()} comments${p.views ? `, ${p.views.toLocaleString()} views` : ''} — "${(p.caption || '').substring(0, 120)}"`).join('\n')}

Give me:
1. **What's working for them** (2-3 bullet points, be specific)
2. **Their weaknesses / gaps** (2-3 bullet points)
3. **My attack plan** (3-4 concrete actions I should take this week to beat them)
4. **Content angle to steal** (one specific content type or topic they're killing it on that I should copy and improve)

Be direct, specific, and ruthless. No fluff.`;

  return callGemini(prompt, apiKey);
}

export async function generateWeeklyBrief(
  competitors: Competitor[],
  apiKey?: string | null,
): Promise<string> {
  const summary = competitors.map(c =>
    `@${c.handle} (${c.platform}): ${(c.followers || 0).toLocaleString()} followers`,
  ).join('\n');

  const prompt = `You are a social media strategist. Give me a sharp weekly brief based on these competitors I'm tracking:

${summary}

Give me:
1. **This week's focus** — which competitor deserves most attention and why
2. **Trend alert** — any content patterns I should be riding right now
3. **3 post ideas** — specific, ready-to-execute ideas based on what's working for these accounts

Be direct and actionable. No fluff.`;

  return callGemini(prompt, apiKey);
}
