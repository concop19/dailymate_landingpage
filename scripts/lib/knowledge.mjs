import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './env.mjs';
import { CONDITION_PILLARS } from './categories.mjs';

function readJsonSafe(relPath, fallback = null) {
  const fullPath = path.join(ROOT_DIR, relPath);
  if (!fs.existsSync(fullPath)) return fallback;
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

function pickDishes(dishes, { condition, limit = 6 }) {
  if (!Array.isArray(dishes)) return [];
  const tag = condition ? CONDITION_PILLARS[condition]?.healthTag : null;

  let filtered = tag
    ? dishes.filter((d) => Array.isArray(d.healthTags) && d.healthTags.includes(tag))
    : dishes;

  if (filtered.length < 3) {
    filtered = dishes;
  }

  return filtered.slice(0, limit).map((d) => ({
    title: d.title,
    region: d.regionLabel,
    type: d.typeLabel,
    cookTimeMin: d.cookTime,
    cost: d.costLabel,
    calories: d.calories,
    badges: d.badges || [],
    summary: d.summary,
    ingredientsMain: (d.ingredientsMain || []).slice(0, 4),
    catNote: d.catNote,
  }));
}

function pickMeals(mealsGuide, { condition, limit = 4 }) {
  const trays = mealsGuide?.mealTrays || [];
  if (!Array.isArray(trays) || trays.length === 0) return [];
  const tag = condition ? CONDITION_PILLARS[condition]?.healthTag : null;

  let filtered = tag
    ? trays.filter((m) => Array.isArray(m.healthTags) && m.healthTags.includes(tag))
    : trays;

  if (filtered.length < 2) {
    filtered = trays;
  }

  return filtered.slice(0, limit).map((m) => ({
    mealTime: m.mealTimeLabel,
    title: m.title,
    totalKcal: m.totalKcal,
    prepTimeMin: m.prepTime,
    cost: m.cost,
    courses: (m.courses || []).map((c) => `${c.role}: ${c.name}`),
    whyGood: m.whyGood,
  }));
}

function summarizeConditionGuide(guide) {
  if (!guide) return null;
  const summary = {
    pageTitle: guide.pageTitle || '',
    eyebrow: guide.eyebrow || guide.subtitle || '',
    quickPills: guide.quickPills || (guide.heroBadges || []).map((b) => b.text),
    tips: (guide.mascotQuotes || []).slice(0, 4),
    overview: (guide.overviewQa || []).slice(0, 3).map((q) => ({
      q: q.question,
      a: q.answer,
    })),
  };

  if (Array.isArray(guide.principles)) {
    summary.principles = guide.principles.slice(0, 5).map((p) => `${p.title}: ${p.desc}`);
  }
  if (Array.isArray(guide.actionSteps)) {
    summary.principles = guide.actionSteps.slice(0, 5).map((p) => `${p.title}: ${p.desc}`);
  }
  if (Array.isArray(guide.foodGroups)) {
    summary.foodGroups = guide.foodGroups.slice(0, 4).map((g) => ({
      title: g.title || g.name,
      items: (g.items || g.foods || []).slice(0, 8),
    }));
  }
  if (Array.isArray(guide.foodTables)) {
    summary.foodTables = guide.foodTables.slice(0, 2).map((t) => ({
      title: t.title,
      rows: (t.rows || []).slice(0, 8),
    }));
  }
  if (Array.isArray(guide.purineTable)) {
    summary.purineHighlights = guide.purineTable.slice(0, 10);
  }
  if (Array.isArray(guide.vitaminCTable)) {
    summary.vitaminCHighlights = guide.vitaminCTable.slice(0, 8);
  }
  if (Array.isArray(guide.sampleMenu)) {
    summary.sampleMenu = guide.sampleMenu.slice(0, 5);
  }

  return summary;
}

/**
 * Xây dựng gói dữ liệu nền (grounding context) từ kho dữ liệu thật của repo
 * để DeepSeek viết bài bám sát món ăn Việt, giá tiền, thời gian nấu & số liệu Viện Dinh Dưỡng.
 */
export function buildGroundingContext(item, existingPosts = []) {
  const dishes = readJsonSafe('data/dishes.json', []);
  const mealsGuide = readJsonSafe('data/meals-guide.json', {});
  const conditionMeta = item.condition ? CONDITION_PILLARS[item.condition] : null;
  const conditionGuide = conditionMeta ? readJsonSafe(conditionMeta.guideFile, null) : null;

  const relatedPosts = existingPosts
    .filter((p) => {
      if (item.condition && p.condition === item.condition) return true;
      return p.category === item.category;
    })
    .slice(0, 5)
    .map((p) => ({
      title: p.title,
      url: `/blog/${p.slug}`,
      category: p.category,
    }));

  return {
    dishes: pickDishes(dishes, { condition: item.condition, limit: 6 }),
    mealTrays: pickMeals(mealsGuide, { condition: item.condition, limit: 4 }),
    conditionGuide: summarizeConditionGuide(conditionGuide),
    relatedExistingPosts: relatedPosts,
  };
}
