export const site = {
  name: "Siren Xu",
  intro: "一名热爱山野与代码的前端开发者。",
  interests: "在这里分享编程心得、设计思考和生活随笔。",
  description: "记录前端开发、设计与日常生活中的思考和灵感。",
  url:
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
};
