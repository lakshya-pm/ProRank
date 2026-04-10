import Groq from "groq-sdk";
import { GoogleGenerativeAI } from "@google/generative-ai"; // Kept ONLY for image generation
import { v2 as cloudinary } from "cloudinary";

// ═══════ GROQ CLIENT (primary AI engine) ═══════
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY! });

// Gemini kept ONLY for image generation (Groq doesn't support image gen)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
});

// ═══════ MODEL TIERS ═══════
const HEAVY_MODEL = "llama-3.3-70b-versatile";  // Complex reasoning: audits, competitor analysis
const LIGHT_MODEL = "llama-3.1-8b-instant";     // Simple content: captions, replies, descriptions

// ── Legacy Gemini accessor (kept commented for fallback reference) ──
// export function getTextModel() {
//   return genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
// }

// ═══════ GROQ CALL WITH RETRY ═══════
async function callGroqWithRetry(
  prompt: string,
  model: string = LIGHT_MODEL,
  maxRetries: number = 3
): Promise<string> {
  let lastError: any;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const completion = await groq.chat.completions.create({
        messages: [{ role: "user", content: prompt }],
        model,
        temperature: 0.7,
        max_tokens: 2048,
      });

      const text = completion.choices?.[0]?.message?.content;
      if (!text) throw new Error("Groq returned empty response");
      return text;
    } catch (error: any) {
      lastError = error;
      const status = error?.status || error?.statusCode;
      console.error(`[Groq] Attempt ${attempt + 1}/${maxRetries} failed (${status}):`, error?.message);

      // Rate limited — wait and retry
      if (status === 429) {
        const delay = Math.min(20_000 * Math.pow(2, attempt), 60_000);
        console.log(`[Groq] Rate limited. Retrying in ${delay / 1000}s...`);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }

      // Server errors — retry
      if (status >= 500) {
        const delay = 5_000 * (attempt + 1);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }

      // Client error (400, 401, 403) — don't retry
      throw error;
    }
  }

  throw lastError || new Error("Groq call failed after all retries");
}

// ═══════ SAFE JSON PARSE ═══════
function safeParseJSON(text: string): any {
  // Strip markdown code blocks if present
  let cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  // Sometimes LLMs wrap in extra whitespace or add trailing commas
  cleaned = cleaned.replace(/,\s*}/g, "}").replace(/,\s*]/g, "]");
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    console.error("[AI] Failed to parse JSON:", cleaned.substring(0, 500));
    throw new Error("AI returned invalid format. Please try again.");
  }
}

// ═══════ EXPORTED: getTextModel (for backward compat with agent-executor) ═══════
// Returns a shim object that mimics Gemini's generateContent interface
// but routes through Groq under the hood.
export function getTextModel() {
  return {
    async generateContent(prompt: string) {
      const text = await callGroqWithRetry(prompt, HEAVY_MODEL);
      return {
        response: {
          text: () => text,
        },
      };
    },
  };
}

// ═══════ POST CAPTION GENERATION ═══════
export async function generateCaption(
  prompt: string,
  keywords: string[],
  businessName: string
) {
  const fullPrompt = `
    You are an expert social media marketer for local businesses in India.
    
    Generate a Google Business Profile post for:
    - Business: ${businessName}
    - Post idea: ${prompt}
    - Keywords to include: ${keywords.join(", ")}
    
    Return ONLY valid JSON (no markdown, no code blocks):
    {
      "caption": "The post caption (150-300 chars, engaging, with emojis)",
      "hashtags": ["relevant", "hashtags", "5-8 total"],
      "callToAction": "LEARN_MORE | BOOK | ORDER | SHOP | SIGN_UP | CALL"
    }
  `;

  const text = await callGroqWithRetry(fullPrompt, LIGHT_MODEL);
  return safeParseJSON(text);
}

// ═══════ REVIEW REPLY GENERATION ═══════
export async function generateReviewReply(
  reviewContent: string,
  rating: number,
  businessName: string,
  tone: string = "professional"
) {
  const fullPrompt = `
    You are a reputation management expert.
    
    Generate a ${tone} reply to this ${rating}-star Google review for "${businessName}":
    "${reviewContent}"
    
    Rules:
    - Keep under 200 words
    - Personalize (mention specific things from the review)
    - For 1-2 stars: Apologize, acknowledge, offer resolution
    - For 3 stars: Thank, acknowledge areas for improvement
    - For 4-5 stars: Express gratitude, highlight positives
    - Never use generic/template language
    - Sign off as "The ${businessName} Team"
    
    Return ONLY the reply text, no JSON.
  `;

  const text = await callGroqWithRetry(fullPrompt, LIGHT_MODEL);
  return text.trim();
}

// ═══════ GMB HEALTH ANALYSIS ═══════
export async function analyzeGmbHealth(profileData: {
  businessName: string;
  phone: string | null;
  website: string | null;
  description: string | null;
  categories: string[];
  services: string[];
  totalReviews: number;
  avgRating: number;
  recentPostCount: number;
  lastPostDate: string | null;
  photos: number;
}) {
  const fullPrompt = `
    Analyze this Google Business Profile and provide an audit score.
    
    Profile Data: ${JSON.stringify(profileData)}
    
    Score each category:
    - profileBasics (out of 15): Name (5), Phone (5), Website (5)
    - servicesCat (out of 20): Services listed (10), Categories (10)
    - contentQuality (out of 15): Description quality and length
    - reviews (out of 25): Volume, rating, freshness
    - activity (out of 25): Posting frequency, recent media
    
    Return ONLY valid JSON:
    {
      "overall": <total out of 100>,
      "profileBasics": <0-15>,
      "servicesCat": <0-20>,
      "contentQuality": <0-15>,
      "reviews": <0-25>,
      "activity": <0-25>,
      "recommendations": [
        { "issue": "<problem>", "description": "<why it matters>", "priority": "HIGH|MEDIUM|LOW" }
      ],
      "doingRight": ["<category that scored well>"]
    }
  `;

  // Health audit is a complex analysis task — use heavy model
  const text = await callGroqWithRetry(fullPrompt, HEAVY_MODEL);
  return safeParseJSON(text);
}

// ═══════ COMPETITOR ANALYSIS ═══════
export async function analyzeCompetitors(
  businessName: string,
  category: string,
  location: string
) {
  const fullPrompt = `
You are a ruthless competitive intelligence analyst for local businesses in India. You know Google Maps, local SEO, and what actually moves the needle for ${category} businesses.

BUSINESS: "${businessName}" in "${location}"
CATEGORY: ${category}

Your job is to find SPECIFIC, EXPLOITABLE gaps and give CONCRETE actions — not generic "optimize your listing" advice. Every suggestion must pass this test: "Would the business owner read this and know EXACTLY what to do tomorrow morning?"

RULES:
- Be specific to "${location}" — mention actual neighborhoods, landmarks, competitors by name if you know them
- Give NUMBERS: "Post 3x/week", "Reply within 2 hours", "Target 50+ reviews"
- Focus on what competitors in "${category}" in "${location}" are likely doing WRONG that this business can exploit
- Mention specific Google Business Profile features (Q&A, Products, Services menu, Offers, Events)
- Include hyper-local long-tail keywords that people in "${location}" actually search for
- Content ideas should be specific enough to hand to a content writer — include angles, hooks, and formats

Return ONLY valid JSON (no markdown, no code blocks):
{
  "insights": [
    { "tip": "<SPECIFIC actionable insight with concrete numbers/steps>", "impact": "HIGH|MEDIUM|LOW" }
  ],
  "suggestedKeywords": ["<hyper-local long-tail keyword>"],
  "contentIdeas": ["<specific content piece with angle, hook, and format>"]
}

Give 6-8 insights, 8-10 keywords, and 5 content ideas.
  `;

  // Competitor analysis is a complex reasoning task — use heavy model
  const text = await callGroqWithRetry(fullPrompt, HEAVY_MODEL);
  return safeParseJSON(text);
}

// ═══════ AI BUSINESS DESCRIPTION ═══════
export async function generateBusinessDescription(
  businessName: string,
  category: string,
  city: string
) {
  const fullPrompt = `
    Write a Google Business Profile description for:
    - Business: "${businessName}"
    - Category: ${category || "local business"}
    - City: ${city || "India"}
    
    Rules:
    - 250-750 characters (Google's limit is 750)
    - Include 3-5 natural SEO keywords relevant to the business category
    - Mention the city/area naturally
    - Professional but friendly tone
    - Include what makes the business unique
    - End with a call-to-action
    - Do NOT include phone numbers, URLs, or promotional offers (Google prohibits these)
    
    Return ONLY valid JSON:
    { "description": "the description text", "keywords": ["keyword1", "keyword2"] }
  `;

  const text = await callGroqWithRetry(fullPrompt, LIGHT_MODEL);
  return safeParseJSON(text);
}

// ═══════ AI SERVICES SUGGESTION ═══════
export async function suggestBusinessServices(
  businessName: string,
  category: string
) {
  const fullPrompt = `
    Suggest services for a Google Business Profile:
    - Business: "${businessName}"
    - Category: ${category || "local business"}
    
    Return ONLY valid JSON — an array of 5-8 services:
    { "services": [
      { "name": "Service Name", "description": "Brief 1-line description" }
    ]}
  `;

  const text = await callGroqWithRetry(fullPrompt, LIGHT_MODEL);
  return safeParseJSON(text);
}

// ═══════ AI POST IMAGE GENERATION ═══════
// NOTE: Image generation STILL uses Gemini (Groq does not support image gen).
// If Gemini quota is exhausted, falls back to a Cloudinary-generated placeholder.
export async function generatePostImage(
  caption: string,
  businessName: string
): Promise<{ imageUrl: string }> {
  try {
    // Use Gemini 2.0 Flash with image generation
    const imageModel = genAI.getGenerativeModel({ 
      model: "gemini-2.0-flash-exp",
      generationConfig: {
        // @ts-ignore - responseModalities is valid for image gen
        responseModalities: ["TEXT", "IMAGE"],
      },
    });

    const prompt = `Create a professional, eye-catching social media post graphic for a business called "${businessName}".

The post caption is: "${caption}"

Design rules:
- Modern, clean design with vibrant gradients
- Bold, readable text overlay with the key message (not the full caption, just 5-8 impactful words)
- Professional business aesthetic
- The business name "${businessName}" should appear subtly (as a watermark or footer)
- Use brand-friendly colors (blues, greens, purples — nothing garish)
- Square format (1080x1080 ideal for Instagram/Facebook)
- Do NOT include any real photos of people
- Make it look like something a premium social media management tool would produce`;

    const result = await imageModel.generateContent(prompt);
    const response = result.response;

    // Extract image data from response
    let imageBase64: string | null = null;
    let mimeType = "image/png";

    if (response.candidates && response.candidates[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          imageBase64 = part.inlineData.data;
          mimeType = part.inlineData.mimeType || "image/png";
          break;
        }
      }
    }

    if (!imageBase64) {
      throw new Error("Gemini did not return an image");
    }

    // Upload to Cloudinary — always public, never signed
    const uploadResult = await cloudinary.uploader.upload(
      `data:${mimeType};base64,${imageBase64}`,
      {
        folder: "prorank/posts",
        public_id: `post_${Date.now()}`,
        resource_type: "image",
        type: "upload",          // Ensures public delivery
        overwrite: true,
      }
    );

    // Verify the URL is a clean public Cloudinary URL
    const imageUrl = uploadResult.secure_url;
    if (!imageUrl || !imageUrl.startsWith("https://res.cloudinary.com/")) {
      console.warn("[Cloudinary] Unexpected URL format:", imageUrl);
    }

    console.log("✅ Image generated and uploaded to Cloudinary:", imageUrl);
    return { imageUrl };
  } catch (error: any) {
    console.error("[Image Gen] Primary generation failed:", error?.message);
    
    // ── BUG 1 FIX: Fallback generates a real uploaded image, not a transformation URL ──
    // Create a simple SVG placeholder and upload it to Cloudinary as a real file.
    try {
      const safeBusinessName = businessName.replace(/[&<>"']/g, "");
      const safeCaptionSnippet = caption.substring(0, 60).replace(/[&<>"']/g, "");
      
      const svgContent = `
        <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
          <defs>
            <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style="stop-color:#10B981;stop-opacity:1" />
              <stop offset="100%" style="stop-color:#059669;stop-opacity:1" />
            </linearGradient>
          </defs>
          <rect width="1080" height="1080" fill="url(#bg)" />
          <text x="540" y="480" text-anchor="middle" font-family="Arial, sans-serif" font-size="56" font-weight="bold" fill="white">${safeBusinessName}</text>
          <text x="540" y="580" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" fill="rgba(255,255,255,0.85)">${safeCaptionSnippet}...</text>
          <text x="540" y="980" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" fill="rgba(255,255,255,0.5)">Powered by ProRank</text>
        </svg>
      `.trim();
      
      const svgBase64 = Buffer.from(svgContent).toString("base64");
      
      const fallbackUpload = await cloudinary.uploader.upload(
        `data:image/svg+xml;base64,${svgBase64}`,
        {
          folder: "prorank/posts",
          public_id: `post_fallback_${Date.now()}`,
          resource_type: "image",
          type: "upload",          // Public delivery — no signing
          format: "png",           // Convert SVG → PNG for Meta compatibility
          overwrite: true,
        }
      );
      
      const fallbackUrl = fallbackUpload.secure_url;
      console.log("⚠️ Using Cloudinary fallback image (uploaded, not transform URL):", fallbackUrl);
      return { imageUrl: fallbackUrl };
    } catch (fallbackErr: any) {
      console.error("[Image Gen] Fallback also failed:", fallbackErr?.message);
    }
    
    throw new Error(`Image generation failed: ${error?.message}`);
  }
}
