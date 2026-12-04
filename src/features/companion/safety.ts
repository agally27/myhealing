/**
 * Phrases that suggest a member may be at risk. Deliberately broad: a false
 * positive shows a support panel, a false negative could matter far more.
 * This is a safety net, not a classifier — the model is also instructed to respond to risk.
 */
const riskPatterns: readonly RegExp[] = [
  /\bsuicid/i,
  /\bkill(ing)?\s+my\s*self\b/i,
  /\bend(ing)?\s+(it\s+all|my\s+life|things)\b/i,
  /\btake\s+my\s+(own\s+)?life\b/i,
  /\b(don'?t|do\s+not)\s+want\s+to\s+(be\s+alive|live|wake\s+up|be\s+here)\b/i,
  /\bbetter\s+off\s+(dead|without\s+me)\b/i,
  /\bno\s+(reason|point)\s+(to|in)\s+(live|living|going\s+on)\b/i,
  /\bself[-\s]?harm/i,
  /\b(hurt|hurting|harm|harming|cut|cutting|burn|burning|starve|starving)\s+my\s*self\b/i,
  /\boverdos/i,
  /\bwant\s+to\s+die\b/i,
  /\b(hurt|kill)\s+(someone|somebody|him|her|them)\b/i,
  /\b(he|she|they|partner)\s+(hits|hit|beats|beat|hurts)\s+me\b/i,
  /\bchest\s+pain\b/i,
  /\bcan'?t\s+breathe\b/i,
];

export function suggestsRisk(text: string): boolean {
  return riskPatterns.some((pattern) => pattern.test(text));
}
