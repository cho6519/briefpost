import https from "https";
import fs from "fs";
import path from "path";
import { buildCleanupPlan } from "./clean-neon-production";

function fetchLiveArticles(): Promise<any[]> {
  return new Promise((resolve, reject) => {
    https.get("https://www.briefpost.kr/api/articles?limit=250", (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed.data?.articles || []);
        } catch (e) {
          reject(e);
        }
      });
    }).on("error", reject);
  });
}

async function verifyLivePartitions() {
  const rawArticles = await fetchLiveArticles();
  const articlesForPlan = rawArticles.map((a) => ({
    id: a.id,
    title: a.title,
    slug: a.slug,
    category: a.category,
    status: a.status || "PUBLISHED",
    len: a.len || 2000,
    source_url: a.sourceUrl || a.source_url,
    created_at: a.createdAt || a.created_at || "",
    updated_at: a.updatedAt || a.updated_at || "",
  }));

  const { plan, classifications } = buildCleanupPlan(articlesForPlan);

  const keepIds = classifications.filter((c) => c.action === "KEEP").map((c) => c.id);
  const toDraftIds = classifications.filter((c) => c.action === "TO_DRAFT").map((c) => c.id);
  const manualReviewIds = classifications.filter((c) => c.action === "MANUAL_REVIEW").map((c) => c.id);

  console.log("=== 1. ID 중복 및 교집합 검증 ===");
  console.log(`총 기사: ${rawArticles.length}`);
  console.log(`KEEP: ${keepIds.length}개`);
  console.log(`TO_DRAFT: ${toDraftIds.length}개`);
  console.log(`MANUAL_REVIEW: ${manualReviewIds.length}개`);
  console.log(`합계: ${keepIds.length + toDraftIds.length + manualReviewIds.length}`);

  // 교집합 확인
  const keepSet = new Set(keepIds);
  const toDraftSet = new Set(toDraftIds);
  const manualSet = new Set(manualReviewIds);

  const overlap1 = keepIds.filter((id) => toDraftSet.has(id));
  const overlap2 = keepIds.filter((id) => manualSet.has(id));
  const overlap3 = toDraftIds.filter((id) => manualSet.has(id));

  console.log(`KEEP ∩ TO_DRAFT: ${overlap1.length}개 ${overlap1.join(",")}`);
  console.log(`KEEP ∩ MANUAL_REVIEW: ${overlap2.length}개 ${overlap2.join(",")}`);
  console.log(`TO_DRAFT ∩ MANUAL_REVIEW: ${overlap3.length}개 ${overlap3.join(",")}`);

  const isDisjoint = overlap1.length === 0 && overlap2.length === 0 && overlap3.length === 0;
  console.log(`상호 배타성(Disjoint) 완벽 만족 여부: ${isDisjoint ? "✅ YES (중복 없음)" : "❌ NO"}`);

  // 2. 전체 매핑 데이터 저장 (CSV & JSON)
  const fullRows = rawArticles.map((a) => {
    const c = classifications.find((x) => x.id === a.id)!;
    return {
      id: a.id,
      title: a.title,
      currentCategory: a.category,
      currentStatus: a.status || "PUBLISHED",
      action: c.action,
      targetCategory: c.targetCategory || a.category,
      targetStatus: c.action === "TO_DRAFT" ? "DRAFT" : "PUBLISHED",
      reason: c.reason,
    };
  });

  const outDir = path.join(process.cwd(), "scripts", "__verify_data");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  fs.writeFileSync(path.join(outDir, "classification-all.json"), JSON.stringify(fullRows, null, 2), "utf-8");

  // CSV 생성
  const csvHeader = "id,action,currentCategory,targetCategory,currentStatus,targetStatus,title,reason\n";
  const csvBody = fullRows
    .map(
      (r) =>
        `${r.id},"${r.action}","${r.currentCategory}","${r.targetCategory}","${r.currentStatus}","${r.targetStatus}","${r.title.replace(/"/g, '""')}","${r.reason.replace(/"/g, '""')}"`
    )
    .join("\n");
  fs.writeFileSync(path.join(outDir, "articles-p0-classification.csv"), "\uFEFF" + csvHeader + csvBody, "utf-8");
  console.log(`\nCSV 보고서 생성 완료: scripts/__verify_data/articles-p0-classification.csv`);

  // MANUAL_REVIEW 8건의 슬러그 출력
  console.log("\n=== 2. MANUAL_REVIEW 8건 세부 정보 ===");
  const manualArticles = rawArticles.filter((a) => manualSet.has(a.id));
  manualArticles.forEach((a) => {
    console.log(`[ID ${a.id}] Slug: ${a.slug} | Title: ${a.title}`);
  });
}

verifyLivePartitions().catch(console.error);

