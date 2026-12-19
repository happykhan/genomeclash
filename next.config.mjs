/** @type {import('next').NextConfig} */
export default process.env.STATIC_EXPORT === "1" ? { output: "export" } : {};
