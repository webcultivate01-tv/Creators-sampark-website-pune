import lighthouse from "lighthouse";
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--remote-debugging-port=9226"],
});
try {
  const { lhr } = await lighthouse("http://127.0.0.1:3100/", {
    port: 9226,
    logLevel: "error",
    onlyCategories: ["performance", "accessibility"],
    maxWaitForLoad: 60000,
  });
  let result = {
    url: lhr.finalDisplayedUrl,
    performance: lhr.categories.performance.score,
    accessibility: lhr.categories.accessibility.score,
    metrics: lhr.audits.metrics.details.items[0],
    tasks:lhr.audits["long-tasks"]?.details?.items?.slice(0,8),
    work:lhr.audits["mainthread-work-breakdown"]?.details?.items,
    scripts:lhr.audits["bootup-time"]?.details?.items?.slice(0,5),
    breakdown:lhr.audits["resource-summary"]?.details?.items,
    issues: Object.values(lhr.audits)
      .filter((a) => a.score !== null && a.score < 0.9)
      .map((a) => a.title),
  };
  writeFileSync("lighthouse.json", JSON.stringify(result, null, 2));
  console.log(result.performance, result.accessibility, result.issues);
} finally {
  await b.close();
}
