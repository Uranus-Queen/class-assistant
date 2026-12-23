export default function ApiHomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6">
      <h1 className="text-2xl font-semibold">班级助手 API</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        当前产品客户端是微信小程序。请用微信开发者工具打开仓库根目录，后端继续由本 Next.js 服务提供
        /api 接口。健康检查：/api/health。
      </p>
    </main>
  );
}
