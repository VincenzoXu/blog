export const site = {
    name: "Siren Xu",
    description: "记录前端开发、设计与日常生活中的思考和灵感。",
    url:
        process.env.SITE_URL ||
        (process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
            : "http://localhost:3000"),
};
