# 班级助手 · class-assistant

> 面向班级协作场景的全栈 Web 应用：班级管理、作业收发、投票决策、通知触达、资料共享，单仓库 Next.js 全栈实现。

## ✨ 功能特性

- **班级空间**：创建 / 加入班级（邀请码），成员 RBAC 权限模型。
- **作业管理**：发布作业、设定命名规则与允许后缀、截止时间；学生提交（支持多版本）、查看记录。
- **投票决策**：发起单选 / 多选 / 匿名投票，实时查看结果。
- **通知中心**：班级范围内的通知发布与已读追踪。
- **资料共享**：按班级组织的文件夹 + 文件上传 / 下载（含下载计数）。

## 🧱 技术栈

| 层 | 选型 |
| --- | --- |
| 框架 | Next.js 16（App Router）+ React 19 + TypeScript |
| 样式 | Tailwind CSS v4 + shadcn/ui（Radix 基础组件） |
| 动效 | Framer Motion + lucide-react 图标 |
| 数据 | SQLite（`node:sqlite`）+ Drizzle ORM 0.45 |
| 鉴权 | `jose`（JWT HS256）+ `bcryptjs` + `zod` 校验 |
| 设计基线 | Apple HIG / shadcn/ui（已落地）；Liquidify、Magic UI 评估中 |

## 📁 目录结构

```
.
├── app/                  # App Router：页面 + API 路由
│   ├── login/            # 登录 / 注册页
│   ├── class/            # 班级、班级详情页
│   └── api/              # 后端接口（鉴权 + RBAC 守卫）
├── components/           # UI 组件（ui/ 基础组件 + landing/ 首页区块）
├── db/                   # Drizzle schema 与 SQLite 连接（首次运行自动建表）
├── lib/                  # auth / rbac / upload / validate 工具
├── docs/                 # 设计 / 架构 / 接口 / 状态机 / 部署 文档
├── public/               # 静态资源
├── data/                 # 本地 SQLite 库与上传文件（git 忽略，运行时生成）
├── .env.example          # 环境变量模板（入库）
└── ...                   # 配置：next.config.ts / tsconfig.json / 等
```

## 🚀 快速开始

**环境要求**：Node.js ≥ 22

```bash
# 1. 安装依赖
npm install

# 2. 准备环境变量
cp .env.example .env
#   编辑 .env，至少设置 JWT_SECRET（openssl rand -base64 48）

# 3. 启动开发服务器
npm run dev
# 打开 http://localhost:3000
```

**生产构建与运行**

```bash
npm run build
npm start
```

> 数据库表在首次连接时由 `db/index.ts` 自动创建（`CREATE TABLE IF NOT EXISTS`），无需手动迁移。

## 🔐 环境变量

见 `.env.example`：

| 变量 | 说明 | 必填 |
| --- | --- | --- |
| `DB_PATH` | SQLite 文件路径，默认 `./data/class-assistant.db` | 否 |
| `JWT_SECRET` | JWT 签名密钥（HS256），生产环境必须设为强随机值 | 是 |
| `UPLOAD_DIR` | 上传文件根目录，默认 `./data/uploads` | 否 |

> ⚠️ 真实 `.env` 与 `.env.*`（含密钥）均被 `.gitignore` 忽略，不会推送到云端；仅 `.env.example` 入库。

## 🗄️ 数据模型

共 11 张表：`users`、`classes`、`class_members`、`homework`、`submissions`、`resource_folders`、`resource_files`、`votes`、`vote_records`、`notifications`、`notification_reads`。完整 ER 与字段说明见 [docs/3-数据设计.md](docs/3-数据设计.md)。

## 🔒 权限模型（RBAC）

- `isLeader`：班级创建者（owner），具备写权限。
- `requireMember(userId, classId)`：班级私有作用域的读写须为成员（全站 14 个注入点已统一守卫）。

## 📦 部署

提供 `Dockerfile` 与 `docker-compose.yml`（Node 22 + standalone 输出 + 持久化卷），详见 [docs/6-部署运维.md](docs/6-部署运维.md)。部署前务必设置 `JWT_SECRET`。健康检查为 `GET /api/health`。

## 📚 文档索引

- [docs/0-上下文快照.md](docs/0-上下文快照.md) — 决策快照
- [docs/1-产品需求.md](docs/1-产品需求.md) — 需求
- [docs/2-架构设计.md](docs/2-架构设计.md) — 架构 / ADR
- [docs/3-数据设计.md](docs/3-数据设计.md) — 数据模型
- [docs/4-接口契约.yaml](docs/4-接口契约.yaml) — OpenAPI 3.1
- [docs/5-状态机设计.md](docs/5-状态机设计.md) — 状态机
- [docs/6-部署运维.md](docs/6-部署运维.md) — 部署
- [docs/7-废弃清理日志.md](docs/7-废弃清理日志.md) — 清理记录
- [docs/9-安全功能审计.md](docs/9-安全功能审计.md) — 安全审计

## 🤝 贡献与许可

欢迎 Issue / PR。本项目以仓库根作为统一工程根目录（无嵌套 `web/`），提交前请保持 `npm run lint` 与 `npm run build` 通过。
